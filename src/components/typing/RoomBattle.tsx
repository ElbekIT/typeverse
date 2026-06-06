/**
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { RoomBattle, PlayerProgress, Friend, UserProfile } from '../../types';
import { Users, Swords, Plus, LogIn, Lock, Globe, Trophy, Play, CheckCircle2 } from 'lucide-react';

interface RoomBattleProps {
  rooms: RoomBattle[];
  activeRoom: RoomBattle | null;
  onCreateRoom: (type: 'public' | 'private') => Promise<void>;
  onJoinRoom: (roomId: string) => Promise<void>;
  onLeaveRoom: () => Promise<void>;
  onStartBattle: () => Promise<void>;
  onUpdateProgress: (percent: number, wpm: number, accuracy: number, finished: boolean) => Promise<void>;
  onSubmitRoomInvite: (friendId: string) => Promise<void>;
  currentUser: UserProfile;
  friendsList: Friend[];
}

export const RoomBattleView: React.FC<RoomBattleProps> = ({
  rooms,
  activeRoom,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onStartBattle,
  onUpdateProgress,
  onSubmitRoomInvite,
  currentUser,
  friendsList
}) => {
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCodeInput.trim()) return;
    try {
      setLoading(true);
      await onJoinRoom(roomCodeInput.toUpperCase().trim());
      setRoomCodeInput('');
    } catch (err: any) {
      alert(err.message || "Failed to join battle lobby.");
    } finally {
      setLoading(false);
    }
  };

  // Lobby lists
  const openPublicRooms = rooms.filter((r) => r.type === 'public' && r.status === 'waiting');

  return (
    <div className="max-w-5xl mx-auto space-y-6 text-left p-1" id="battle-view-root">
      {/* If NOT currently inside an active battle room lobby */}
      {!activeRoom ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Lobbies Builder */}
          <div className="md:col-span-1 bg-slate-900/50 border border-slate-800 p-5 rounded-2xl shadow-xl space-y-5">
            <h3 className="text-sm font-semibold text-slate-200 border-b border-slate-850 pb-2.5 flex items-center gap-2">
              <Swords className="w-5 h-5 text-indigo-400" />
              Start a Typing Battle
            </h3>

            <div className="space-y-3">
              <button
                disabled={loading}
                onClick={async () => {
                  try {
                    setLoading(true);
                    await onCreateRoom('public');
                  } catch (e: any) {
                    alert(e.message);
                  } finally {
                    setLoading(false);
                  }
                }}
                className="w-full flex items-center justify-between p-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-97 text-white font-bold text-xs transition"
              >
                <span>CREATE PUBLIC BATTLE</span>
                <Globe className="w-4 h-4 shrink-0" />
              </button>

              <button
                disabled={loading}
                onClick={async () => {
                  try {
                    setLoading(true);
                    await onCreateRoom('private');
                  } catch (e: any) {
                    alert(e.message);
                  } finally {
                    setLoading(false);
                  }
                }}
                className="w-full flex items-center justify-between p-3.5 rounded-xl bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 hover:text-white font-bold text-xs transition active:scale-97"
              >
                <span>CREATE PRIVATE DUEL</span>
                <Lock className="w-4 h-4 text-slate-500 shrink-0" />
              </button>
            </div>

            {/* Direct code manual join */}
            <form onSubmit={handleJoinSubmit} className="space-y-3 pt-3 border-t border-slate-850">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Or Join with Battle Code</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. BYXP7"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none uppercase"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-slate-850 hover:bg-indigo-600 border border-indigo-500/20 rounded-xl text-white font-bold text-xs transition"
                >
                  JOIN
                </button>
              </div>
            </form>
          </div>

          {/* Public Lobby list matches */}
          <div className="md:col-span-2 bg-slate-900/50 border border-slate-800 p-6 rounded-2xl shadow-xl flex flex-col justify-between min-h-[350px]">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-200 border-b border-slate-850 pb-2 flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  Open Public Battledoms
                </span>
                <span className="text-[10px] text-slate-550 font-mono tracking-wider font-normal">REALTIME TOURNAMENT LOBBIES</span>
              </h3>

              {openPublicRooms.length === 0 ? (
                <div className="py-16 text-center space-y-2 border border-dashed border-slate-850 rounded-2xl">
                  <Users className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-xs text-slate-400 font-semibold">No open public rooms found</p>
                  <p className="text-[10px] text-slate-500">Be the first to build a public room and wait for direct challengers!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {openPublicRooms.map((room) => {
                    const plCount = Object.keys(room.players || {}).length;
                    return (
                      <div
                        key={room.id}
                        className="flex items-center justify-between p-3.5 rounded-xl border border-slate-850 bg-slate-950/40 hover:border-slate-700 hover:bg-slate-950 transition"
                      >
                        <div>
                          <span className="text-xs font-bold text-slate-205 block leading-tight">Room #{room.id}</span>
                          <span className="text-[10px] text-slate-505 block mt-0.5 leading-none">by @{room.creatorName}</span>
                          <span className="text-[9px] text-indigo-400 font-bold block mt-2 font-mono uppercase">{plCount} contender{plCount !== 1 ? 's' : ''} inside</span>
                        </div>
                        <button
                          onClick={() => onJoinRoom(room.id)}
                          className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition tracking-wider flex items-center gap-1 shadow shadow-indigo-600/20"
                        >
                          <LogIn className="w-3.5 h-3.5" />
                          ENTER
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-850 text-[10px] text-slate-505 italic text-center mt-6">
              Invite friends to duels using private codes to race without outside interruptions.
            </div>
          </div>
        </div>
      ) : (
        /* ACTIVE BATTLE LOBBY INTERFACE */
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-8" id="lobby-interior">
          {/* Header controls */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="text-left space-y-1">
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block font-mono">BATTLE LOBBY</span>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                Room Code: <span className="font-mono text-yellow-500 uppercase tracking-wider">{activeRoom.id}</span>
                <span className={`text-[9px] font-semibold tracking-wider font-mono px-2 py-0.5 rounded border uppercase ${
                  activeRoom.type === 'private' ? 'bg-amber-950 text-amber-300 border-amber-900' : 'bg-emerald-950 text-emerald-300 border-emerald-900'
                }`}>
                  {activeRoom.type} Dual
                </span>
              </h2>
              <p className="text-xs text-slate-400">Invite your peers using code to join your platform session before clicking starts.</p>
            </div>

            <div className="flex items-center gap-2.5">
              {currentUser.uid === activeRoom.creatorId && activeRoom.status === 'waiting' && (
                <button
                  onClick={onStartBattle}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition tracking-wider flex items-center gap-1.5 shadow-md shadow-indigo-600/30 font-bold"
                >
                  <Play className="w-4 h-4 fill-white" />
                  START RACE
                </button>
              )}
              <button
                onClick={onLeaveRoom}
                className="px-4 py-2 bg-slate-850 hover:bg-slate-800 text-slate-300 font-bold text-xs rounded-xl transition"
              >
                LEAVE LOBBY
              </button>
            </div>
          </div>

          {/* Active Player Live tracks (Racer Arena) */}
          <div className="space-y-6">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 flex items-center justify-between">
              <span>Race Status Arena</span>
              <span className="text-[10px] text-indigo-400 lowercase">{activeRoom.status} mode</span>
            </h3>

            {/* List all players progress in custom UI */}
            <div className="space-y-5 bg-slate-950/40 p-5 rounded-2xl border border-slate-850/80">
              {Object.values(activeRoom.players || {}).map((progress: PlayerProgress) => {
                const completePct = progress.completedPercent || 0;
                return (
                  <div key={progress.uid} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-extrabold text-slate-200 flex items-center gap-2">
                        🏁 @{progress.username}
                        <span className="text-[10px] font-normal text-slate-500">🌍 {progress.country}</span>
                      </span>
                      <span className="text-slate-300 font-bold">
                        {progress.finished ? (
                          <span className="text-emerald-400 uppercase font-extrabold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            FINISHED ({((progress.finishedTime || 0) / 1000).toFixed(2)}s)
                          </span>
                        ) : (
                          `${progress.currentWpm} WPM • ${completePct}%`
                        )}
                      </span>
                    </div>

                    {/* Progress slider track bar */}
                    <div className="w-full bg-slate-900 rounded-full h-8 relative p-0.5 border border-slate-800 overflow-hidden flex items-center">
                      <div
                        className="bg-indigo-600 h-7 rounded-sm transition-all duration-300 shadow-md shadow-indigo-600/20 relative flex justify-end items-center px-2 shrink-0 border-r border-indigo-400/50"
                        style={{ width: `${Math.min(100, Math.max(8, completePct))}%` }}
                      >
                        <span className="text-[10px] font-mono text-white font-bold select-none">{completePct.toFixed(0)}%</span>
                      </div>
                      <span className="absolute left-4 text-[10px] text-slate-500 font-bold select-none truncate max-w-[200px]">
                        {progress.username}'s car
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Peer Lobby Invitation Sidebar inside active matches */}
          {activeRoom.status === 'waiting' && friendsList.length > 0 && (
            <div className="pt-6 border-t border-slate-850">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-3 block">Invite online friends</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {friendsList.map((friend) => (
                  <button
                    key={friend.friendId}
                    id={`invite-friend-${friend.friendId}`}
                    onClick={() => {
                      onSubmitRoomInvite(friend.friendId);
                      alert(`Battle notification shot to @${friend.friendUsername}`);
                    }}
                    className="flex justify-between items-center px-3 py-2 bg-slate-950 border border-slate-850 hover:border-indigo-500 rounded-xl transition text-left"
                  >
                    <span className="text-xs truncate font-semibold text-slate-300 pr-1">@{friend.friendUsername}</span>
                    <Plus className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Instructions when starting countdown */}
          {activeRoom.status === 'starting' && (
            <div className="p-8 text-center bg-indigo-500/5 border border-indigo-500/20 rounded-2xl animate-pulse space-y-2">
              <h2 className="text-xl font-bold text-indigo-400">DUEL COMMENCING</h2>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">Prepare your fingers over home-row keys. The synchronized battlefield test paragraph will load shortly!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
