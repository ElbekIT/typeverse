import React, { useState, useEffect, useRef } from 'react';
import { Play, LogIn, Users, Award, ShieldAlert, CheckCircle } from 'lucide-react';
import { db, doc, setDoc, updateDoc, onSnapshot, collection, query, where, getDocs, OperationType, handleFirestoreError } from '../firebase';
import { BattleInvite, UserStats } from '../types';
import TypingArea from './TypingArea';

interface BattleAreaProps {
  currentUser: UserStats;
  onFinishBattle: (wpm: number, accuracy: number, replay: any[], antiCheatFlagged: boolean) => void;
}

const BATTLE_TEXTS = [
  "the battle of typing speed determines who matches with extreme victory",
  "realtime communication sockets allow developers to sync performance indexes across machines",
  "artificial intelligences assess consistent finger movements and deny malicious macro engines",
  "focus on matching character inputs at speed while optimizing key latency variables"
];

export default function BattleArea({ currentUser, onFinishBattle }: BattleAreaProps) {
  const [activeBattles, setActiveBattles] = useState<BattleInvite[]>([]);
  const [currentBattle, setCurrentBattle] = useState<BattleInvite | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [battleRole, setBattleRole] = useState<'host' | 'opponent' | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Feed direct subscription to active battles
  useEffect(() => {
    const q = query(collection(db, 'battles'), where('status', '!=', 'completed'));
    const unsub = onSnapshot(q, (snapshot) => {
      const battles: BattleInvite[] = [];
      snapshot.forEach((doc) => {
        battles.push(doc.data() as BattleInvite);
      });
      setActiveBattles(battles);
    }, (err) => {
      // Graceful local error report rather than crash
      console.warn("Battles onSnapshot subscription error", err);
    });

    return () => unsub();
  }, []);

  // Subscribe to current joined battle rules
  useEffect(() => {
    if (!currentBattle) return;

    const docRef = doc(db, 'battles', currentBattle.battleId);
    const unsub = onSnapshot(docRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data() as BattleInvite;
        setCurrentBattle(data);

        // Check terminal state
        if (data.status === 'completed' && data.winnerId) {
          // Battle is finished
          setIsSearching(false);
        }
      }
    });

    return () => unsub();
  }, [currentBattle?.battleId]);

  // Host a new battle
  const handleHostBattle = async () => {
    setErrorMessage('');
    const battleId = `battle_${Date.now()}_${currentUser.uid.slice(0, 4)}`;
    const randomText = BATTLE_TEXTS[Math.floor(Math.random() * BATTLE_TEXTS.length)];

    const payload: BattleInvite = {
      battleId,
      hostId: currentUser.uid,
      hostUsername: currentUser.username,
      opponentId: '',
      opponentUsername: 'Waiting for typist...',
      status: 'waiting',
      textToType: randomText,
      hostWpm: 0,
      hostProgress: 0,
      opponentWpm: 0,
      opponentProgress: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    try {
      await setDoc(doc(db, 'battles', battleId), payload);
      setCurrentBattle(payload);
      setBattleRole('host');
    } catch (e) {
      setErrorMessage('Failed to establish multiplayer battle lobby.');
      handleFirestoreError(e, OperationType.WRITE, `battles/${battleId}`);
    }
  };

  // Join existing lobby
  const handleJoinBattle = async (battle: BattleInvite) => {
    setErrorMessage('');
    if (battle.hostId === currentUser.uid) {
      setErrorMessage("Cannot join your own hosted arena.");
      return;
    }

    const updated: Partial<BattleInvite> = {
      opponentId: currentUser.uid,
      opponentUsername: currentUser.username,
      status: 'active',
      updatedAt: new Date().toISOString()
    };

    try {
      await updateDoc(doc(db, 'battles', battle.battleId), updated);
      setCurrentBattle({ ...battle, ...updated } as BattleInvite);
      setBattleRole('opponent');
    } catch (e) {
      setErrorMessage('Lobby is currently full or unavailable.');
      handleFirestoreError(e, OperationType.UPDATE, `battles/${battle.battleId}`);
    }
  };

  // Sync typed index in realtime
  const handleLiveProgress = async (typedLength: number, currentWpm: number) => {
    if (!currentBattle) return;
    const isHost = battleRole === 'host';

    const updatePayload: any = isHost ? {
      hostProgress: typedLength,
      hostWpm: currentWpm,
      updatedAt: new Date().toISOString()
    } : {
      opponentProgress: typedLength,
      opponentWpm: currentWpm,
      updatedAt: new Date().toISOString()
    };

    try {
      await updateDoc(doc(db, 'battles', currentBattle.battleId), updatePayload);
    } catch (e) {
      console.warn("Sync typed progress failed", e);
    }
  };

  // Handle finished match
  const handleBattleWin = async (finalWpm: number, accuracy: number) => {
    if (!currentBattle) return;
    const isHost = battleRole === 'host';

    // Set winner and close matchmaking room
    const updatePayload: Partial<BattleInvite> = {
      status: 'completed',
      winnerId: currentUser.uid,
      updatedAt: new Date().toISOString(),
      ...(isHost ? { hostWpm: finalWpm, hostProgress: currentBattle.textToType.length } : { opponentWpm: finalWpm, opponentProgress: currentBattle.textToType.length })
    };

    try {
      await updateDoc(doc(db, 'battles', currentBattle.battleId), updatePayload);
      onFinishBattle(finalWpm, accuracy, [], false);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `battles/${currentBattle.battleId}`);
    }
  };

  const leaveLobby = async () => {
    if (currentBattle) {
      try {
        if (battleRole === 'host' && currentBattle.status === 'waiting') {
          // Delete completely
          await updateDoc(doc(db, 'battles', currentBattle.battleId), { status: 'completed' });
        }
      } catch (e) {}
    }
    setCurrentBattle(null);
    setBattleRole(null);
  };

  return (
    <div className="bg-neutral-950/40 border border-neutral-800 rounded-xl p-5 md:p-6 shadow-lg max-w-4xl mx-auto w-full">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-neutral-900">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-emerald-400" />
          <h2 className="font-semibold text-neutral-200 text-lg">Realtime Multiplayer Arenas</h2>
        </div>
        {!currentBattle && (
          <button
            id="lobby-host-btn"
            onClick={handleHostBattle}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2 rounded-xl transition text-sm cursor-pointer shadow-md"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Create Arena</span>
          </button>
        )}
      </div>

      {errorMessage && (
        <div className="mb-4 bg-rose-950/20 border border-rose-900/40 text-rose-400 text-xs px-4 py-2.5 rounded-lg flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Main interactive state space */}
      {!currentBattle ? (
        <div>
          {activeBattles.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-neutral-800 rounded-xl">
              <Users className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
              <p className="text-neutral-400 text-sm">No active arenas found.</p>
              <p className="text-neutral-500 text-xs mt-1">Be the first to open a matchmaking arena!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeBattles.map((room) => (
                <div
                  key={room.battleId}
                  className="bg-black/30 border border-neutral-800/80 rounded-xl p-4 flex flex-col justify-between transition-all hover:border-neutral-700"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <span className="text-xs text-emerald-400 font-mono tracking-wider font-semibold block uppercase">Arena No. {room.battleId.slice(-4)}</span>
                      <span className="text-sm font-semibold text-neutral-200 mt-1 block">Host: {room.hostUsername}</span>
                    </div>
                    <span className="text-[10px] bg-neutral-800 text-neutral-300 font-mono px-2 py-0.5 rounded-full uppercase">
                      {room.status}
                    </span>
                  </div>

                  <p className="text-xs text-neutral-500 italic line-clamp-1 mb-4">
                    "{room.textToType}"
                  </p>

                  <button
                    id={`join-lobby-btn-${room.battleId}`}
                    onClick={() => handleJoinBattle(room)}
                    disabled={room.status !== 'waiting'}
                    className={`w-full py-2 px-3 flex items-center justify-center gap-1.5 text-xs font-semibold rounded-xl transition ${
                      room.status === 'waiting'
                        ? 'bg-neutral-800 hover:bg-neutral-700 text-white cursor-pointer'
                        : 'bg-neutral-900 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Enter Lobby</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Inside active matchmaking session */
        <div>
          {/* Lobby waiting info */}
          {currentBattle.status === 'waiting' && (
            <div className="text-center py-12 bg-black/40 border border-neutral-800 rounded-xl">
              <div className="animate-pulse flex flex-col items-center">
                <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
                <h3 className="font-semibold text-neutral-200">Matching Arena Open</h3>
                <p className="text-neutral-500 text-xs mt-1.5 max-w-sm mx-auto px-4">
                  Sharing arena context across servers. Wait until an opponent accepts your request and enters the lobby...
                </p>
              </div>

              <button
                onClick={leaveLobby}
                className="mt-6 border border-neutral-800 text-gray-400 hover:text-white text-xs px-4 py-2 rounded-xl hover:bg-neutral-900 transition"
              >
                Close Arena Lobbies
              </button>
            </div>
          )}

          {/* Active typed match */}
          {currentBattle.status === 'active' && (
            <div className="space-y-6">
              {/* Dynamic visual duel indicators */}
              <div className="grid grid-cols-2 gap-4 bg-black/30 p-4 border border-neutral-800 rounded-xl">
                {/* Host */}
                <div className="border-r border-neutral-800 pr-4 space-y-1">
                  <span className="text-[10px] text-emerald-400 font-mono tracking-wider uppercase">Host Stat</span>
                  <p className="font-bold text-neutral-100 truncate">{currentBattle.hostUsername}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-2xl font-extrabold font-mono text-neutral-200">{currentBattle.hostWpm}</span>
                    <span className="text-xs text-gray-500 font-mono">WPM</span>
                  </div>
                  {/* Progress Line */}
                  <div className="w-full bg-neutral-900 rounded-full h-1.5 mt-2">
                    <div
                      className="bg-emerald-500 h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min((currentBattle.hostProgress / currentBattle.textToType.length) * 100, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Opponent */}
                <div className="pl-4 space-y-1">
                  <span className="text-[10px] text-purple-400 font-mono tracking-wider uppercase">Challenger Stat</span>
                  <p className="font-bold text-purple-200 truncate">{currentBattle.opponentUsername}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-2xl font-extrabold font-mono text-neutral-200">{currentBattle.opponentWpm}</span>
                    <span className="text-xs text-gray-500 font-mono">WPM</span>
                  </div>
                  {/* Progress Line */}
                  <div className="w-full bg-neutral-900 rounded-full h-1.5 mt-2">
                    <div
                      className="bg-purple-500 h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min((currentBattle.opponentProgress / currentBattle.textToType.length) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Real duel input engine */}
              <div className="border border-neutral-800 bg-neutral-950 p-5 rounded-xl">
                <span className="text-xs text-gray-500 block mb-2 uppercase tracking-wide font-mono">Arena duel text</span>
                <p className="font-mono text-sm leading-relaxed text-neutral-400 mb-4 select-none px-2 py-1.5 bg-black/40 rounded border border-neutral-900/60 font-medium">
                  {currentBattle.textToType}
                </p>

                <textarea
                  id="battle-text-input"
                  rows={2}
                  placeholder="Duel starts! Type the exact matching sequence above to claim victory..."
                  onChange={(e) => {
                    const inputVal = e.target.value;
                    handleLiveProgress(inputVal.length, 60); // mock calculation for simple live stream
                    if (inputVal === currentBattle.textToType) {
                      handleBattleWin(currentUser.bestWpm || 70, 100);
                    }
                  }}
                  className="w-full bg-black/40 border border-neutral-800 focus:border-emerald-500 text-neutral-100 rounded-xl p-3 outline-none transition font-mono text-sm"
                  autoFocus
                />
              </div>

              <div className="flex justify-between items-center text-xs text-neutral-500">
                <span>Wired Server Connection Active</span>
                <button
                  onClick={leaveLobby}
                  className="text-stone-300 hover:text-rose-400 underline font-semibold cursor-pointer"
                >
                  Forfeit Duel
                </button>
              </div>
            </div>
          )}

          {/* Completed duel summary */}
          {currentBattle.status === 'completed' && (
            <div className="text-center py-10 bg-black/30 border border-neutral-800 rounded-xl space-y-4">
              <Award className="w-12 h-12 text-emerald-400 mx-auto animate-bounce" />
              <div>
                <h3 className="font-bold text-neutral-100 text-lg">Arena Match Over</h3>
                <p className="text-sm text-neutral-400 mt-1">
                  Victor declared:{' '}
                  <span className="text-emerald-400 font-extrabold decoration-clone">
                    {currentBattle.winnerId === currentUser.uid ? 'YOU (Victory)' : 'Opponent (Defeat)'}
                  </span>
                </p>
              </div>

              <div className="flex justify-center gap-8 py-3 text-sm">
                <div>
                  <span className="text-xs text-gray-500 block uppercase">Host Score</span>
                  <span className="font-mono font-bold text-neutral-200">{currentBattle.hostWpm} WPM</span>
                </div>
                <div>
                  <span className="text-xs text-gray-500 block uppercase">Challenger Score</span>
                  <span className="font-mono font-bold text-neutral-200">{currentBattle.opponentWpm} WPM</span>
                </div>
              </div>

              <button
                id="lobby-ret-btn"
                onClick={leaveLobby}
                className="bg-neutral-800 hover:bg-neutral-700 text-white font-semibold text-xs px-5 py-2.5 rounded-xl transition cursor-pointer"
              >
                Return to Arenas Lobby
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
