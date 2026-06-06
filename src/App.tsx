/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Trophy, RefreshCw, Volume2, Globe, Flag, Shield, Laptop, Flame, BrainCircuit, Type, Keyboard } from 'lucide-react';
import { UserProfile, TypingStats } from './types';
import { localStore } from './lib/firebase';
import AuthScreen from './components/AuthScreen';
import Header from './components/Header';
import Footer from './components/Footer';
import TypingEngine from './components/TypingEngine';
import LeaderboardsView from './components/LeaderboardsView';
import BattleRoomView from './components/BattleRoomView';
import ProfileView from './components/ProfileView';
import OwnerPanelView from './components/OwnerPanelView';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentView, setCurrentView] = useState<string>('practice');

  // Viewing other competitors profiles
  const [viewedProfileUser, setViewedProfileUser] = useState<UserProfile | null>(null);

  // Completed Test stats state
  const [lastStats, setLastStats] = useState<TypingStats | null>(null);

  // Customizer preferences settings
  const [preferredLanguage, setPreferredLanguage] = useState<string>('english');
  const [caretStyle, setCaretStyle] = useState<'line' | 'block' | 'underline' | 'none'>('line');
  const [soundType, setSoundType] = useState<'mechanical' | 'bubble' | 'click' | 'none'>('mechanical');
  const [soundVolume, setSoundVolume] = useState<number>(0.5);

  // Run initial session restore checks immediately on mount
  useEffect(() => {
    try {
      const persisted = localStore.getCurrentSessionUser();
      if (persisted) {
        setCurrentUser(persisted);
      }
    } catch (e) {
      console.warn("Session restore failed.", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleAuthSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    setCurrentView('practice');
  };

  const handleLogout = () => {
    localStore.setCurrentSessionUser(null);
    setCurrentUser(null);
  };

  const handleTestComplete = (stats: TypingStats) => {
    setLastStats(stats);

    // Save typing session stats to DB and level up
    if (currentUser) {
      localStore.addResult({
        id: 'test_' + Date.now(),
        uid: currentUser.uid,
        username: currentUser.username,
        stats,
        timestamp: new Date().toISOString()
      });

      // Reload refreshed user metadata
      const refreshed = localStore.getUser(currentUser.uid);
      if (refreshed) {
        setCurrentUser(refreshed);
      }
    }
  };

  const handleSelectCompetitor = (username: string) => {
    const matched = localStore.getUserByUsername(username);
    if (matched) {
      setViewedProfileUser(matched);
      setCurrentView('profile');
    }
  };

  const handleTitleUpdate = (newTitle: string) => {
    if (currentUser) {
      const updated = { ...currentUser, title: newTitle };
      localStore.saveUser(updated);
      setCurrentUser(updated);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="h-10 w-10 border-2 border-emerald-500/80 border-t-transparent rounded-full animate-spin mb-3" />
        <span className="text-xs font-mono font-medium text-slate-400 uppercase tracking-widest">
          Securing Typeverse Modules...
        </span>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-400 selection:text-slate-950">
      {/* Dynamic top header */}
      <Header
        currentUser={currentUser}
        currentView={currentView}
        onNavigate={(view) => {
          setViewedProfileUser(null);
          setLastStats(null);
          setCurrentView(view);
        }}
        onLogout={handleLogout}
      />

      {/* Main app body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 relative z-10 space-y-8">
        <AnimatePresence mode="wait">
          {/* Practice Panel View */}
          {currentView === 'practice' && !lastStats && (
            <motion.div
              key="practice"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              {/* Wallpaper Hero Title */}
              <div className="p-8 bg-slate-900 border border-slate-800 rounded-2xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl">
                <div className="space-y-2 max-w-xl">
                  <span className="text-xs text-emerald-400 font-bold font-mono tracking-widest uppercase">
                    Practice Arena
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-sans text-slate-100">
                    Slam Your Keycaps. Build Infinite Reflexes.
                  </h1>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans">
                    Train with raw words generator or multi-lingual texts including local Uzbek architecture reviews. Live anti-cheat cognitive tracking active. No lag, all focus.
                  </p>
                </div>

                {/* Dashboard statistics summaries */}
                <div className="flex gap-4 p-4 bg-slate-950 border border-slate-850 rounded-xl relative">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-slate-500 font-mono font-bold">BEST SPEED</span>
                    <h3 className="text-xl font-bold font-mono text-emerald-400">{currentUser.bestWpm || 0} WPM</h3>
                  </div>
                  <div className="w-px bg-slate-850 h-8 self-center" />
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-slate-500 font-mono font-bold">XP TOTAL</span>
                    <h3 className="text-xl font-bold font-mono text-slate-300">{currentUser.xp || 0} XP</h3>
                  </div>
                </div>
              </div>

              {/* Setting Controls before engine */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
                {/* Typing preferences card */}
                <div className="p-6 bg-slate-900 border border-slate-800/80 rounded-2xl space-y-5 md:col-span-1">
                  <span className="text-xs uppercase font-mono text-slate-400 font-extrabold block">Preferences</span>
                  
                  {/* Language */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-slate-500 font-bold uppercase flex items-center gap-1.5">
                      <Globe className="h-3.5 w-3.5" /> Language Dictionary
                    </label>
                    <select
                      id="language-select"
                      value={preferredLanguage}
                      onChange={(e) => setPreferredLanguage(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-850 py-2 px-3 rounded-lg text-xs font-semibold outline-none focus:border-emerald-500 text-slate-300 transition-colors"
                    >
                      <option value="english">🇺🇸 English Pro</option>
                      <option value="uzbek">🇺🇿 Uzbek Tarix</option>
                      <option value="turkish">🇹🇷 Turkish Dil</option>
                      <option value="russian">🇷🇺 Russian Slova</option>
                    </select>
                  </div>

                  {/* Caret style selection */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-slate-500 font-bold uppercase flex items-center gap-1.5">
                      <Type className="h-3.5 w-3.5" /> Caret Indicator
                    </label>
                    <select
                      id="caret-select"
                      value={caretStyle}
                      onChange={(e) => setCaretStyle(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-850 py-2 px-3 rounded-lg text-xs font-semibold outline-none focus:border-emerald-500 text-slate-300 transition-colors"
                    >
                      <option value="line">▎ Flashing Line</option>
                      <option value="block">█ Pulsing Block</option>
                      <option value="underline">▂ Underline indicator</option>
                      <option value="none">Ø Hidden cursor</option>
                    </select>
                  </div>

                  {/* Sound Switch type Selection */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-slate-500 font-bold uppercase flex items-center gap-1.5">
                      <Keyboard className="h-3.5 w-3.5" /> Mechanical Switch Click
                    </label>
                    <select
                      id="sound-select"
                      value={soundType}
                      onChange={(e) => setSoundType(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-850 py-2 px-3 rounded-lg text-xs font-semibold outline-none focus:border-emerald-500 text-slate-300 transition-colors"
                    >
                      <option value="mechanical">Cherry MX Mechanical click</option>
                      <option value="bubble">Tactile bubble pop</option>
                      <option value="click">Snappy mouse clicker</option>
                      <option value="none">Silent (No feedback)</option>
                    </select>
                  </div>

                  {/* Sound feedback volume controller bar */}
                  {soundType !== 'none' && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex justify-between text-[10px] font-mono font-bold text-slate-500">
                        <span>VOLUME:</span>
                        <span>{Math.round(soundVolume * 100)}%</span>
                      </div>
                      <input
                        id="sound-volume-slider"
                        type="range"
                        min="0"
                        max="1"
                        step="0.1"
                        value={soundVolume}
                        onChange={(e) => setSoundVolume(parseFloat(e.target.value))}
                        className="w-full accent-emerald-500 bg-slate-950 h-1.5 rounded-lg border-none"
                      />
                    </div>
                  )}
                </div>

                {/* Main responsive engine typing arena layout */}
                <div className="md:col-span-3">
                  <TypingEngine
                    currentUser={currentUser}
                    onTestComplete={handleTestComplete}
                    preferredLanguage={preferredLanguage}
                    caretStyle={caretStyle}
                    soundType={soundType}
                    soundVolume={soundVolume}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* Test finished summary results card layout */}
          {lastStats && (
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-2xl mx-auto p-8 bg-slate-900 border border-slate-800 rounded-2xl space-y-8 shadow-2xl relative"
            >
              {/* Ambient neon radial graphics */}
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.06),transparent_60%)] pointer-events-none" />

              <div className="text-center space-y-1">
                <span className="text-xs uppercase font-mono text-emerald-400 font-bold tracking-widest block">Session calibrated</span>
                <h1 className="text-2xl font-extrabold tracking-tight font-sans">Practice Session Complete</h1>
              </div>

              {/* Peak speed and accuracy grids */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4">
                {[
                  { value: lastStats.wpm, label: 'WPM', desc: 'Standard speed unit' },
                  { value: lastStats.rawWpm, label: 'RAW WPM', desc: 'Including key corrections' },
                  { value: `${lastStats.accuracy}%`, label: 'ACCURACY', desc: 'Spelling precision ratio' },
                  { value: lastStats.timeTaken, label: 'PRACTICE TIME', desc: 'Duration seconds' }
                ].map((stat, idx) => (
                  <div key={idx} className="p-4 bg-slate-950 border border-slate-850 rounded-xl text-center space-y-1 z-10">
                    <span className="text-[9px] font-mono text-slate-500 font-bold uppercase block">{stat.label}</span>
                    <h3 className="text-xl sm:text-2xl font-mono font-black text-slate-100">{stat.value}</h3>
                    <p className="text-[8px] text-slate-400 leading-none">{stat.desc}</p>
                  </div>
                ))}
              </div>

              {/* Characters counters info drawer breakdown */}
              <div className="p-5 bg-slate-950 border border-slate-850 rounded-xl space-y-3 z-10 relative">
                <span className="text-[10px] uppercase font-mono text-slate-500 font-bold tracking-wider block">Character key stats:</span>
                <div className="grid grid-cols-4 gap-2 text-center text-xs font-mono">
                  <div className="py-2.5 bg-slate-900/60 rounded-lg">
                    <span className="text-emerald-400 font-bold block text-sm">{lastStats.correctChars}</span>
                    <p className="text-[8px] text-slate-500 uppercase mt-1">Correct</p>
                  </div>
                  <div className="py-2.5 bg-slate-900/60 rounded-lg">
                    <span className="text-rose-400 font-bold block text-sm">{lastStats.incorrectChars}</span>
                    <p className="text-[8px] text-slate-500 uppercase mt-1">Incorrect</p>
                  </div>
                  <div className="py-2.5 bg-slate-900/60 rounded-lg">
                    <span className="text-slate-400 font-bold block text-sm">{lastStats.totalKeypresses}</span>
                    <p className="text-[8px] text-slate-500 uppercase mt-1">Keypresses</p>
                  </div>
                  <div className="py-2.5 bg-slate-900/60 rounded-lg">
                    <span className="text-teal-400 font-bold block text-sm">
                      +{Math.round(lastStats.wpm * (lastStats.accuracy / 100) * 1.5)}
                    </span>
                    <p className="text-[8px] text-slate-500 uppercase mt-1">XP Earned</p>
                  </div>
                </div>
              </div>

              {/* Level progress bar showing leveling up */}
              <div className="p-5 bg-slate-950 border border-slate-850 rounded-xl space-y-2 z-10 relative">
                <div className="flex justify-between text-xs font-mono text-slate-400 font-bold">
                  <span>LEVEL {currentUser.level}</span>
                  <span>{currentUser.xp} XP total accumulated</span>
                </div>
                <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full"
                    style={{ width: `${(currentUser.xp % 1000) / 10}%` }}
                  />
                </div>
              </div>

              <div className="flex justify-center pt-2">
                <button
                  id="btn-close-results"
                  onClick={() => setLastStats(null)}
                  className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-emerald-500/10 active:scale-[0.98] transition-all"
                >
                  Return to Practice Track
                </button>
              </div>
            </motion.div>
          )}

          {/* Realtime Battles Lobby and racetracks */}
          {currentView === 'battles' && (
            <motion.div key="battles" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <BattleRoomView currentUser={currentUser} />
            </motion.div>
          )}

          {/* Leaderboard Competitors rankings */}
          {currentView === 'leaderboards' && (
            <motion.div key="leaderboards" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <LeaderboardsView onSelectUser={handleSelectCompetitor} />
            </motion.div>
          )}

          {/* Users profiles (with custom selective lookups) */}
          {currentView === 'profile' && (
            <motion.div key="profile" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <ProfileView
                profileUser={viewedProfileUser || currentUser}
                isCurrentUser={!viewedProfileUser}
                onUpdateTitle={handleTitleUpdate}
              />
            </motion.div>
          )}

          {/* Admin Owner moderation cockpit panels */}
          {currentView === 'owner' && (
            <motion.div key="owner" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <OwnerPanelView currentUser={currentUser} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
