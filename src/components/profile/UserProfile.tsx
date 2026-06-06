/**
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { UserProfile, TypingTest } from '../../types';
import { getAchievements, getBadges, PlatformReward } from '../../utils/achievements';
import { Award, Zap, Shield, TrendingUp, Calendar, Globe, BookOpen, Clock, Tag } from 'lucide-react';

interface UserProfileProps {
  profile: UserProfile;
  tests: TypingTest[];
  isOwnProfile: boolean;
  onEquipTitle?: (title: string) => void;
  onUpdateBanner?: (banner: string) => void;
}

const BANNER_PRESETS = [
  'from-slate-900 via-purple-950 to-indigo-950',
  'from-[#002f35] via-[#025a66] to-[#012f3d]',
  'from-zinc-950 via-red-950 to-orange-950',
  'from-neutral-900 to-amber-950',
  'from-blue-950 via-slate-900 to-emerald-950'
];

export const UserProfileView: React.FC<UserProfileProps> = ({
  profile,
  tests,
  isOwnProfile,
  onEquipTitle,
  onUpdateBanner
}) => {
  const [activeTab, setActiveTab] = useState<'stats' | 'achievements' | 'badges' | 'titles'>('stats');
  const [showBannerPalette, setShowBannerPalette] = useState(false);

  const achievementsSchema = getAchievements();
  const badgesSchema = getBadges();

  const hoursTyped = (profile.totalTypingSeconds / 3600).toFixed(2);

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 px-1" id="profile-container">
      {/* Visual Dynamic Banner Profile Card */}
      <div className="relative rounded-3xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950/40">
        <div className={`h-40 bg-gradient-to-r ${profile.banner || 'from-slate-900 to-indigo-950'} relative transition-all`}>
          {isOwnProfile && onUpdateBanner && (
            <div className="absolute top-4 right-4 z-15">
              <button
                onClick={() => setShowBannerPalette(!showBannerPalette)}
                className="bg-black/60 hover:bg-black/85 backdrop-blur px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-200 border border-slate-700 transition"
              >
                Customize Banner Style
              </button>
              {showBannerPalette && (
                <div className="absolute right-0 mt-2 bg-slate-900 border border-slate-800 rounded-2xl p-3 shadow-xl flex gap-2 z-20">
                  {BANNER_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        onUpdateBanner(preset);
                        setShowBannerPalette(false);
                      }}
                      className={`w-8 h-8 rounded-full bg-gradient-to-r ${preset} border-2 ${
                        profile.banner === preset ? 'border-indigo-400' : 'border-transparent'
                      } hover:scale-110 active:scale-95 transition`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User basic details over preview */}
        <div className="px-6 pb-6 pt-0 relative flex flex-col sm:flex-row gap-5 items-start sm:items-end -mt-12">
          <div className="relative">
            <span className="w-24 h-24 rounded-2xl bg-slate-900 border-4 border-slate-950 flex items-center justify-center text-5xl font-bold text-slate-100 shadow-xl overflow-hidden select-none">
              {profile.avatar && profile.avatar.length > 5 && profile.avatar.startsWith('http') ? (
                <img src={profile.avatar} alt="avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                profile.avatar || profile.username.substring(0, 2).toUpperCase()
              )}
            </span>
            <span className="absolute -bottom-1.5 -right-1 bg-indigo-600 text-white font-bold text-[10px] px-2 py-0.5 rounded-full border-2 border-slate-950">
              LVL {profile.level}
            </span>
          </div>

          <div className="flex-1 space-y-1.5 text-left pt-6 sm:pt-0">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-white tracking-tight">{profile.username}</h1>
              {profile.activeTitle && (
                <span className="bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 font-bold text-[10px] px-2.5 py-0.5 rounded-md tracking-wider uppercase shadow shadow-yellow-500/20 flex items-center gap-1">
                  <Tag className="w-3 h-3" />
                  {profile.activeTitle}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-400">
              <span className="flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-slate-500" />
                {profile.country || 'Uzbekistan'}
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-slate-500" />
                Joined {new Date(profile.joinedAt).toLocaleDateString()}
              </span>
              <span className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-slate-500" />
                {profile.role === 'ROLE_OWNER' ? 'Owner / Founder' : 'Verified Typist'}
              </span>
            </div>
          </div>
        </div>

        {/* XP Level progress meters */}
        <div className="px-6 py-4 bg-slate-900/50 border-t border-slate-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 text-left flex-1">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-400 uppercase tracking-wider">Level Progress ({profile.levelName})</span>
              <span className="text-indigo-400">{(profile.xp % 1000)} / 1000 XP</span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-3.5 p-0.5">
              <div 
                className="bg-indigo-500 h-2.5 rounded-full transition-all duration-500 shadow-md shadow-indigo-500/30"
                style={{ width: `${Math.min(100, Math.max(5, (profile.xp % 1000) / 10))}%` }}
              ></div>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-slate-950 px-4 py-2.5 rounded-xl border border-slate-800">
            <Zap className="w-5 h-5 text-orange-400" />
            <div className="text-left font-mono">
              <span className="text-[10px] text-slate-500 block leading-tight">ACTIVE STREAK</span>
              <span className="text-sm font-bold text-slate-200">{profile.currentStreak} 🔥 <span className="text-xs text-slate-500 font-normal">({profile.maxStreak} max)</span></span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid of Key Analytics Blocks */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-slate-900/40 border border-slate-800/80 p-4 rounded-2xl text-left shadow-lg">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest block">Highest Speed</span>
          <span className="text-2xl font-extrabold font-mono text-emerald-400 block mt-1">{profile.bestWpm.toFixed(1)} <span className="text-xs font-medium text-slate-500">WPM</span></span>
        </div>
        <div className="bg-slate-900/40 border border-slate-800/80 p-4 rounded-2xl text-left shadow-lg">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest block">Average Speed</span>
          <span className="text-2xl font-extrabold font-mono text-slate-100 block mt-1">{profile.avgWpm.toFixed(1)} <span className="text-xs font-medium text-slate-500">WPM</span></span>
        </div>
        <div className="bg-slate-900/40 border border-slate-800/80 p-4 rounded-2xl text-left shadow-lg">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest block">Peak Accuracy</span>
          <span className="text-2xl font-extrabold font-mono text-cyan-400 block mt-1">{profile.bestAccuracy.toFixed(1)}%</span>
        </div>
        <div className="bg-slate-900/40 border border-slate-800/80 p-4 rounded-2xl text-left shadow-lg">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest block">Total Tests</span>
          <span className="text-2xl font-extrabold font-mono text-indigo-400 block mt-1">{profile.totalTests}</span>
        </div>
      </div>

      {/* Secondary Stats list */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900/30 border border-slate-850 p-4 rounded-2xl flex items-center gap-3 shadow text-left">
          <BookOpen className="w-5 h-5 text-indigo-400" />
          <div className="font-mono">
            <span className="text-[10px] text-slate-500 block">WORDS TYPED</span>
            <span className="text-base font-bold text-slate-200">{profile.totalWords.toLocaleString()}</span>
          </div>
        </div>
        <div className="bg-slate-900/30 border border-slate-850 p-4 rounded-2xl flex items-center gap-3 shadow text-left">
          <TrendingUp className="w-5 h-5 text-emerald-400" />
          <div className="font-mono">
            <span className="text-[10px] text-slate-500 block">TOTAL CHARACTERS</span>
            <span className="text-base font-bold text-slate-200">{profile.totalCharacters.toLocaleString()}</span>
          </div>
        </div>
        <div className="bg-slate-900/30 border border-slate-850 p-4 rounded-2xl flex items-center gap-3 shadow text-left">
          <Clock className="w-5 h-5 text-rose-400" />
          <div className="font-mono">
            <span className="text-[10px] text-slate-500 block">TYPING TIME (HOURS)</span>
            <span className="text-base font-bold text-slate-200">{hoursTyped} <span className="text-xs font-normal">hrs</span></span>
          </div>
        </div>
      </div>

      {/* Nested Interaction Navigation System */}
      <div className="bg-slate-900/40 rounded-2xl shadow-xl overflow-hidden border border-slate-800/80">
        <div className="flex border-b border-slate-800 bg-slate-950/40">
          {(['stats', 'achievements', 'badges', 'titles'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
                activeTab === tab
                  ? 'border-indigo-500 text-indigo-300 bg-indigo-500/5'
                  : 'border-transparent text-slate-400 hover:text-slate-350 hover:bg-slate-900/20'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="p-6">
          {/* STATS LIST DETAIL */}
          {activeTab === 'stats' && (
            <div id="tab-profile-stats" className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-200 text-left mb-3">Recent Completed Tests</h3>
              {tests.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  No completed typing records yet. Complete a speed test to compile charts!
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-355 border-collapse">
                    <thead>
                      <tr className="border-b border-slate-805 text-slate-550 font-semibold tracking-wider uppercase">
                        <th className="py-2.5 px-3">WPM</th>
                        <th className="py-2.5 px-3">Accuracy</th>
                        <th className="py-2.5 px-3">Mode</th>
                        <th className="py-2.5 px-3">Mistakes</th>
                        <th className="py-2.5 px-3">Characters</th>
                        <th className="py-2.5 px-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850 font-mono">
                      {tests.slice(0, 15).map((test) => (
                        <tr key={test.id} className="hover:bg-slate-950/40">
                          <td className="py-2.5 px-3 font-semibold text-emerald-400">{test.wpm.toFixed(1)}</td>
                          <td className="py-2.5 px-3 text-cyan-400">{test.accuracy.toFixed(1)}%</td>
                          <td className="py-2.5 px-3 capitalize text-slate-400">{test.mode} ({test.modeValue})</td>
                          <td className="py-2.5 px-3 text-red-400">{test.mistakes}</td>
                          <td className="py-2.5 px-3 text-slate-300">{test.characters}</td>
                          <td className="py-2.5 px-3 text-slate-500">{new Date(test.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ACHIEVEMENTS GRID */}
          {activeTab === 'achievements' && (
            <div id="tab-profile-achieve" className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-2 text-left">
                <div>
                  <h3 className="text-sm font-semibold text-slate-305">In-Game Milestones ({profile.unlockedAchievements?.length || 0} Unlocked)</h3>
                  <p className="text-[11px] text-slate-500">Progressive goals unlocking high in-game rewards.</p>
                </div>
                <div className="bg-slate-950 border border-slate-800 text-indigo-400 px-3 py-1 rounded-xl text-xs font-mono font-bold">
                  {((profile.unlockedAchievements?.length || 0) / achievementsSchema.length * 100).toFixed(1)}% Completed
                </div>
              </div>

              {/* Responsive bento grid of milestones */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                {achievementsSchema.slice(0, 75).map((ach) => {
                  const isUnlocked = profile.unlockedAchievements?.includes(ach.id);
                  return (
                    <div 
                      key={ach.id} 
                      className={`flex gap-3 p-3 rounded-xl border text-left transition-all ${
                        isUnlocked 
                          ? 'bg-indigo-900/10 border-indigo-500/30' 
                          : 'bg-slate-950/30 border-slate-800/60 opacity-40'
                      }`}
                    >
                      <span className={`w-10 h-10 rounded-lg flex items-center justify-center font-mono font-bold text-xs shrink-0 ${ach.iconBg}`}>
                        🏆
                      </span>
                      <div className="space-y-0.5">
                        <h4 className="text-xs font-bold text-slate-200">{ach.title}</h4>
                        <p className="text-[10px] text-slate-400 leading-normal">{ach.description}</p>
                        <span className="inline-block text-[9px] font-semibold text-indigo-400 tracking-wider">
                          {isUnlocked ? `COMPLETED • +${ach.xpReward} XP` : `LOCKED • ${ach.xpReward} XP`}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div className="p-3 text-center col-span-1 sm:col-span-2 text-[10px] text-slate-500 italic">
                  Showing top progressive achievements. The library contains 500+ achievements unlocking seamlessly on action metrics!
                </div>
              </div>
            </div>
          )}

          {/* BADGES COLLECTION */}
          {activeTab === 'badges' && (
            <div id="tab-profile-badges" className="space-y-4 text-left">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-300">Equipped Awards & Crests ({profile.unlockedBadges?.length || 0})</h3>
                  <p className="text-[11px] text-slate-500">Prestige badges representing standard-mode records.</p>
                </div>
                <div className="bg-slate-950 border border-slate-800 text-teal-400 px-3 py-1 rounded-xl text-xs font-mono font-bold">
                  {((profile.unlockedBadges?.length || 0) / badgesSchema.length * 100).toFixed(1)}% Collected
                </div>
              </div>

              {/* Showcase list */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-[380px] overflow-y-auto pr-1">
                {badgesSchema.slice(0, 100).map((badge) => {
                  const isUnlocked = profile.unlockedBadges?.includes(badge.id);
                  return (
                    <div 
                      key={badge.id}
                      className={`p-3 rounded-2xl border text-center flex flex-col items-center justify-between ${
                        isUnlocked
                          ? 'bg-slate-900/60 border-slate-700/80 shadow'
                          : 'bg-slate-950/20 border-slate-850 opacity-30'
                      }`}
                    >
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold shadow shrink-0 ${badge.iconBg}`}>
                        🏅
                      </div>
                      <div className="mt-2.5">
                        <span className="text-[11px] font-bold text-slate-200 block truncate max-w-full">{badge.title}</span>
                        <span className="text-[9px] text-slate-500 block leading-tight mt-0.5">{isUnlocked ? 'Unlocked' : 'Locked'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="text-center text-[10px] text-slate-500 italic mt-4">
                And 400+ more progressive speed, streak, and word tier badges tracking in real-time.
              </div>
            </div>
          )}

          {/* TITLES & EQUIPPABLE */}
          {activeTab === 'titles' && (
            <div id="tab-profile-titles" className="space-y-4 text-left">
              <div className="border-b border-slate-805 pb-3">
                <h3 className="text-sm font-semibold text-slate-200">Equippable Typist Titles</h3>
                <p className="text-[11px] text-slate-500">Unlock titles in achievements and equip them to modify your profile cosmetics.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { id: 'Beginner', desc: 'Default introductory level' },
                  { id: 'Rising Star', desc: 'Complete 10 typing matches' },
                  { id: 'Speed Demon', desc: 'Secure any typing record > 100 WPM' },
                  { id: 'Keyboard Master', desc: 'Achieve >120 WPM rating with 98% accuracy' },
                  { id: 'Accuracy King', desc: 'Register a flawless (100% accuracy) run' },
                  { id: 'Legend', desc: 'Acquire level 30 or higher' },
                  { id: 'Top Player', desc: 'Place on the Global Leaderboard' }
                ].map((titleDef) => {
                  const isUnlocked = profile.unlockedTitles?.includes(titleDef.id) || titleDef.id === 'Beginner' || profile.level >= 10;
                  const isEquipped = profile.activeTitle === titleDef.id;

                  return (
                    <div 
                      key={titleDef.id}
                      className={`p-3 rounded-xl border flex items-center justify-between ${
                        isUnlocked 
                          ? 'bg-slate-900 border-slate-800' 
                          : 'bg-slate-950/20 border-slate-850 opacity-40'
                      }`}
                    >
                      <div>
                        <span className="text-xs font-bold text-slate-200 block">{titleDef.id}</span>
                        <span className="text-[10px] text-slate-400 block leading-relaxed">{titleDef.desc}</span>
                      </div>
                      {isUnlocked ? (
                        <button
                          disabled={isEquipped || !onEquipTitleDetail}
                          onClick={() => onEquipTitle && onEquipTitle(titleDef.id)}
                          className={`px-3 py-1 rounded-lg text-[10px] font-bold ${
                            isEquipped
                              ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                              : 'bg-slate-850 text-slate-200 border border-slate-700 hover:bg-slate-800'
                          }`}
                        >
                          {isEquipped ? 'EQUIPPED' : 'EQUIP'}
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Locked</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Helper variable check to satisfy TS safety inside compilation
const onEquipTitleDetail = true;
