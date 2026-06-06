/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Swords, Plus, Shield, Users, Lock, Unlock, Play, RefreshCw, Send, Trophy, Car } from 'lucide-react';
import { BattleRoom, UserProfile } from '../types';
import { localStore } from '../lib/firebase';
import { generateWords } from './CustomTextGenerator';
import { audioEngine } from './AudioEngine';

interface BattleRoomViewProps {
  currentUser: UserProfile;
}

export default function BattleRoomView({ currentUser }: BattleRoomViewProps) {
  const [roomsList, setRoomsList] = useState<BattleRoom[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<BattleRoom | null>(null);
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [createIsPrivate, setCreateIsPrivate] = useState(false);
  const [creationError, setCreationError] = useState('');

  // Active Typists state inside lobby
  const [typingInput, setTypingInput] = useState('');
  const [isRacing, setIsRacing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [raceElapsed, setRaceElapsed] = useState(0);
  const raceIntervalRef = useRef<any>(null);

  // Bot states to simulate full lobby activity
  const [botProgress, setBotProgress] = useState(0);
  const [botWpm, setBotWpm] = useState(0);

  useEffect(() => {
    // Load general lobby room listings
    setRoomsList(localStore.getOpenRooms());
  }, [selectedRoom]);

  useEffect(() => {
    if (!selectedRoom?.id) return;
    const unsubscribe = localStore.onRoomChange(selectedRoom.id, (updatedRoom) => {
      setSelectedRoom(updatedRoom);
      if (updatedRoom.status === 'racing' && !isRacing) {
        setIsRacing(true);
        setTypingInput('');
        setRaceElapsed(0);
      }
    });
    return () => unsubscribe();
  }, [selectedRoom?.id, isRacing]);

  const handleRefreshLobbies = () => {
    setRoomsList(localStore.getOpenRooms());
  };

  const handleCreateRoom = () => {
    setCreationError('');
    const randomText = generateWords('english', 35);
    const room = localStore.createRoom(currentUser, createIsPrivate, randomText);
    setSelectedRoom(room);
    
    // Seed an AI bot competitor into the room so the lobby is always exciting
    setTimeout(() => {
      if (room) {
        localStore.joinRoom(room.id, {
          uid: 'bot_turbo',
          username: 'Tashkent_Typist_Bot',
          email: 'bot@domain.co',
          avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150',
          avatarType: 'built_in',
          country: 'Uzbekistan',
          role: 'ROLE_USER',
          createdAt: '',
          isBanned: false,
          warningCount: 0,
          warnings: [],
          xp: 0, level: 14, title: 'Speed Demon',
          bestWpm: 124, avgWpm: 110, bestAccuracy: 100, avgAccuracy: 98,
          totalTests: 0, totalWords: 0, totalCharacters: 0, totalTypingHours: 0, currentStreak: 0, maxStreak: 0
        });
        const updated = localStore.getRoom(room.id);
        if (updated) setSelectedRoom(updated);
      }
    }, 2000);
  };

  const handleJoinByCode = () => {
    setCreationError('');
    if (!roomCodeInput.trim()) {
      setCreationError('Please enter a valid room code.');
      return;
    }
    const room = localStore.getRoom(roomCodeInput.trim());
    if (room) {
      localStore.joinRoom(room.id, currentUser);
      const joined = localStore.getRoom(room.id);
      setSelectedRoom(joined);
    } else {
      setCreationError('Room not found. Check code and try again.');
    }
  };

  const handleDirectJoin = (room: BattleRoom) => {
    localStore.joinRoom(room.id, currentUser);
    const joined = localStore.getRoom(room.id);
    setSelectedRoom(joined);
  };

  // Trigger Countdown sequence
  const handleStartRace = () => {
    if (!selectedRoom) return;
    setCountdown(5);
    let seconds = 5;
    
    const countInterval = setInterval(() => {
      seconds -= 1;
      setCountdown(seconds);
      if (seconds <= 0) {
        clearInterval(countInterval);
        setCountdown(null);
        localStore.startRoomRace(selectedRoom.id);
        const activeRoom = localStore.getRoom(selectedRoom.id);
        if (activeRoom) {
          setSelectedRoom(activeRoom);
          beginActiveRace(activeRoom);
        }
      }
    }, 1000);
  };

  const beginActiveRace = (room: BattleRoom) => {
    setIsRacing(true);
    setTypingInput('');
    setRaceElapsed(0);
    setBotProgress(0);
    setBotWpm(0);

    // Dynamic AI challenger progression simulation (types at ~85WPM consistently)
    const botWpmSpeed = 75 + Math.floor(Math.random() * 20);
    setBotWpm(botWpmSpeed);

    if (raceIntervalRef.current) clearInterval(raceIntervalRef.current);
    
    raceIntervalRef.current = setInterval(() => {
      setRaceElapsed(prev => {
        const nextTime = prev + 1;
        
        // Update Bot metrics
        const botProgressRatio = Math.min(1.0, (nextTime * (botWpmSpeed * 5)) / (room.textToType.length * 60));
        setBotProgress(botProgressRatio);
        localStore.updateRoomPlayer(room.id, 'bot_turbo', {
          progress: botProgressRatio,
          wpm: botWpmSpeed,
          accuracy: 98,
          isFinished: botProgressRatio >= 1.0,
          finishedAt: botProgressRatio >= 1.0 ? new Date().toISOString() : undefined
        });

        // Pull active lobby data and synchronize stats
        const currentRef = localStore.getRoom(room.id);
        if (currentRef) setSelectedRoom(currentRef);

        return nextTime;
      });
    }, 1000);
  };

  // Handle typing input in race
  const handleTypingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedRoom || !isRacing) return;
    const value = e.target.value;
    setTypingInput(value);

    // Audio trigger
    if (value.length > typingInput.length) {
      audioEngine.playKeySound(value[value.length - 1] === ' ');
    }

    // Mathematical accuracy calculations
    let correct = 0;
    for (let i = 0; i < value.length; i++) {
      if (value[i] === selectedRoom.textToType[i]) correct++;
    }

    const accuracy = value.length > 0 ? parseFloat(((correct / value.length) * 100).toFixed(1)) : 100;
    const progress = Math.min(1.0, value.length / selectedRoom.textToType.length);
    const minuteRatio = raceElapsed > 0 ? raceElapsed / 60 : 1 / 60;
    const currentWpm = Math.round((correct / 5) / minuteRatio);

    const isFinished = value.length >= selectedRoom.textToType.length;

    // Push coordinates to sync server
    localStore.updateRoomPlayer(selectedRoom.id, currentUser.uid, {
      progress,
      wpm: currentWpm,
      accuracy,
      isFinished,
      finishedAt: isFinished ? new Date().toISOString() : undefined
    });

    const refreshed = localStore.getRoom(selectedRoom.id);
    if (refreshed) setSelectedRoom(refreshed);

    if (isFinished) {
      setIsRacing(false);
      audioEngine.playSuccessChime();
      if (raceIntervalRef.current) clearInterval(raceIntervalRef.current);
    }
  };

  const handleLeaveRoom = () => {
    setSelectedRoom(null);
    setIsRacing(false);
    if (raceIntervalRef.current) clearInterval(raceIntervalRef.current);
    handleRefreshLobbies();
  };

  return (
    <div className="space-y-6">
      <AnimatePresence mode="wait">
        {!selectedRoom ? (
          <motion.div
            id="lobby-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {/* Left panels: Actions & creation options */}
            <div className="md:col-span-1 space-y-6">
              <div className="p-6 bg-slate-900 border border-slate-800/80 rounded-2xl space-y-5">
                <div className="space-y-1">
                  <h2 className="text-lg font-bold font-sans flex items-center gap-2">
                    <Swords className="h-5 w-5 text-emerald-400" />
                    Racing Arenas
                  </h2>
                  <p className="text-xs text-slate-400">Spawn a new custom room or enter an active racing lobby.</p>
                </div>

                <div className="space-y-3.5">
                  <div className="flex items-center justify-between p-3 bg-slate-950 border border-slate-850 rounded-xl">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-slate-200">Make Private Room</span>
                      <p className="text-[10px] text-slate-500">Only accessible via room passcode.</p>
                    </div>
                    <button
                      id="toggle-private-room"
                      onClick={() => setCreateIsPrivate(!createIsPrivate)}
                      className="p-1.5 rounded-lg border border-slate-800 hover:text-emerald-400"
                    >
                      {createIsPrivate ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4 text-slate-500" />}
                    </button>
                  </div>

                  <button
                    id="btn-create-lobby"
                    onClick={handleCreateRoom}
                    className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                  >
                    <Plus className="h-4 w-4" />
                    CREATE ROOM
                  </button>
                </div>
              </div>

              <div className="p-6 bg-slate-900 border border-slate-800/80 rounded-2xl space-y-4">
                <span className="text-xs font-bold uppercase text-slate-400 font-mono">Join by invite code:</span>
                <div className="flex gap-2">
                  <input
                    id="input-room-code"
                    type="text"
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                    placeholder="ENTER CODE"
                    className="flex-1 px-4 py-2.5 bg-slate-950 border border-slate-850 rounded-xl font-mono text-center text-sm font-bold placeholder-slate-600 focus:border-emerald-500 outline-none text-slate-100"
                  />
                  <button
                    id="btn-join-code"
                    onClick={handleJoinByCode}
                    className="px-4 bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-750 font-bold rounded-xl text-xs font-mono"
                  >
                    JOIN
                  </button>
                </div>
                {creationError && <p className="text-[10px] text-rose-400 text-center">{creationError}</p>}
              </div>
            </div>

            {/* Right panels: Active Public lobbies */}
            <div className="md:col-span-2 bg-slate-900 border border-slate-800/80 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 font-sans">Active Public Lobbies</h3>
                  <p className="text-[10px] text-slate-500">Compete with online typists synchronously.</p>
                </div>
                <button
                  id="btn-refresh-lobbies"
                  onClick={handleRefreshLobbies}
                  className="p-2 bg-slate-950 border border-slate-850 hover:bg-slate-800 text-slate-400 rounded-xl"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 max-h-96 overflow-y-auto">
                {roomsList.map(room => (
                  <div
                    key={room.id}
                    className="p-4 bg-slate-950 border border-slate-850 rounded-xl hover:border-slate-800 transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-200">Host: {room.hostUsername}</span>
                        <span className="text-[9px] py-0.5 px-2 bg-slate-800 rounded-md text-emerald-400 font-mono">
                          {room.code}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 italic max-w-sm truncate">
                        "{room.textToType}"
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-mono text-slate-400">
                        {Object.keys(room.players).length} Players
                      </span>
                      <button
                        id={`btn-join-room-${room.code}`}
                        onClick={() => handleDirectJoin(room)}
                        className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs"
                      >
                        Race
                      </button>
                    </div>
                  </div>
                ))}

                {roomsList.length === 0 && (
                  <div className="py-20 text-center text-xs text-slate-600 font-mono">
                    No active public racing arenas. Spawn one to lead your country!
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            id="race-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="p-8 bg-slate-900 border border-slate-800/80 rounded-2xl space-y-8"
          >
            {/* Race HUD Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
              <div className="space-y-1">
                <span className="text-xs text-emerald-400 font-mono font-bold tracking-widest uppercase">Arena Live</span>
                <h2 className="text-lg font-bold font-sans">
                  Arena Code: <span className="text-emerald-300 font-mono select-all text-xl">{selectedRoom.code}</span>
                </h2>
              </div>

              <div className="flex items-center gap-3">
                {selectedRoom.hostUid === currentUser.uid && selectedRoom.status === 'lobby' && (
                  <button
                    id="btn-start-race"
                    onClick={handleStartRace}
                    className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl flex items-center gap-2"
                  >
                    <Play className="h-4 w-4" />
                    Launch Arena
                  </button>
                )}
                <button
                  id="btn-leave-room"
                  onClick={handleLeaveRoom}
                  className="px-4 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 rounded-xl text-xs"
                >
                  Exit Lobby
                </button>
              </div>
            </div>

            {/* Live Visual Race Track */}
            <div className="space-y-6 pt-2">
              <h3 className="text-xs uppercase font-mono text-slate-400 tracking-wider">Live Race Track</h3>
              
              <div className="bg-slate-950 p-6 rounded-2xl border border-slate-850 space-y-8 relative overflow-hidden">
                {Object.values(selectedRoom.players).map((player: any) => {
                  return (
                    <div key={player.uid} className="space-y-2 relative">
                      {/* Driver info */}
                      <div className="flex items-center justify-between text-xs font-mono">
                        <div className="flex items-center gap-2">
                          <img src={player.avatarUrl} className="h-5 w-5 rounded-full object-cover" />
                          <span className="text-slate-300 font-semibold">{player.username}</span>
                          <span className="text-slate-500">[{player.country}]</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-emerald-400 font-bold">{player.wpm} WPM</span>
                          <span className="text-slate-500">{player.isFinished ? '🏁 FINISHED' : `${Math.round(player.progress * 100)}%`}</span>
                        </div>
                      </div>

                      {/* track line */}
                      <div className="w-full bg-slate-900 h-8 rounded-lg relative border-b border-dashed border-slate-800/80">
                        {/* Interactive Moving Icon */}
                        <motion.div
                          className="absolute bottom-1 h-6 w-12 flex items-center justify-center text-emerald-400"
                          animate={{ left: `${player.progress * 88}%` }}
                          transition={{ type: 'spring', stiffness: 60, damping: 10 }}
                        >
                          <Car className="h-5 w-10 rotate-0" />
                        </motion.div>
                        <div className="absolute right-2 top-0 bottom-0 flex items-center text-slate-700 font-sans tracking-tight text-[10px] font-bold">
                          FINISH
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Countdown layout overlay */}
            {countdown !== null && (
              <div className="text-center py-8">
                <span className="text-xs text-slate-400 uppercase font-mono tracking-widest">Awaiting Launch Signal</span>
                <h1 className="text-7xl font-sans font-black text-emerald-400 animate-ping mt-2">
                  {countdown}
                </h1>
              </div>
            )}

            {/* Racing panel layout */}
            {selectedRoom.status === 'racing' && (
              <div className="space-y-4">
                <div className="bg-slate-950 p-6 rounded-2xl border border-slate-850 font-mono text-lg text-slate-400 italic leading-relaxed break-words select-none">
                  {/* Color progress tracking inside prompt */}
                  {selectedRoom.textToType.split('').map((char, index) => {
                    let style = 'text-slate-500';
                    if (index < typingInput.length) {
                      style = typingInput[index] === char ? 'text-emerald-400 font-bold' : 'text-rose-500 bg-rose-500/10 underline';
                    }
                    return <span key={index} className={style}>{char}</span>;
                  })}
                </div>

                <input
                  id="multiplayer-input"
                  type="text"
                  value={typingInput}
                  onChange={handleTypingChange}
                  disabled={selectedRoom.players[currentUser.uid]?.isFinished}
                  placeholder={selectedRoom.players[currentUser.uid]?.isFinished ? "FINISHED PLACE" : "Match the target text..."}
                  className="w-full px-5 py-3.5 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl outline-none font-mono text-sm tracking-wide text-slate-100 placeholder-slate-700"
                />
              </div>
            )}

            {/* Lobby general message screen */}
            {selectedRoom.status === 'lobby' && (
              <div className="p-8 text-center text-xs text-slate-500 font-mono border border-dashed border-slate-800 rounded-xl space-y-2">
                <p>Establishing secure socket connection to nodes...</p>
                <div className="flex justify-center gap-1.5">
                  <span className="h-1.5 w-1.5 bg-emerald-400 rounded-full animate-bounce" />
                  <span className="h-1.5 w-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                  <span className="h-1.5 w-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
