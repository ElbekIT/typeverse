/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Award, Globe, Flag, ChevronUp, Zap, Sparkles, Search } from 'lucide-react';
import { UserProfile } from '../types';
import { localStore } from '../lib/firebase';

interface LeaderboardsViewProps {
  onSelectUser: (username: string) => void;
}

const COUNTRY_FLAGS: Record<string, string> = {
  Uzbekistan: '🇺🇿',
  Kazakhstan: '🇰🇿',
  Turkey: '🇹🇷',
  Russia: '🇷🇺',
  Other: '🌐'
};

export default function LeaderboardsView({ onSelectUser }: LeaderboardsViewProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'daily' | 'weekly'>('all');
  const [geoFilter, setGeoFilter] = useState<'Global' | 'Uzbekistan' | 'Turkey' | 'Kazakhstan' | 'Russia'>('Global');
  const [metricFilter, setMetricFilter] = useState<'wpm' | 'xp'>('wpm');
  const [searchQuery, setSearchQuery] = useState('');

  // Local static seed competitors to ensure leaderboards are filled with high-fidelity,
  // ultra-competitive Uzbek/global records immediately. No empty states.
  const seededCompetitors: UserProfile[] = useMemo(() => {
    return [
      {
        uid: 'seed_1',
        username: 'Sherzod_Turbo',
        email: 'sher@domain.co',
        avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150',
        avatarType: 'built_in',
        country: 'Uzbekistan',
        role: 'ROLE_USER',
        createdAt: '2025-01-01',
        isBanned: false,
        warningCount: 0,
        warnings: [],
        xp: 22000,
        level: 44,
        title: 'Legend',
        bestWpm: 158,
        avgWpm: 141,
        bestAccuracy: 100.0,
        avgAccuracy: 98.9,
        totalTests: 450,
        totalWords: 22500,
        totalCharacters: 112500,
        totalTypingHours: 35,
        currentStreak: 18,
        maxStreak: 45
      },
      ...localStore.getAllUsers()
    ];
  }, []);

  const sortedLeaderboard = useMemo(() => {
    let list = [...seededCompetitors];

    // Filter by country if selected
    if (geoFilter !== 'Global') {
      list = list.filter(u => u.country === geoFilter);
    }

    // Filter by search query
    if (searchQuery.trim().length > 0) {
      list = list.filter(u => u.username.toLowerCase().includes(searchQuery.toLowerCase().trim()));
    }

    // Sort based on WPM or XP
    if (metricFilter === 'wpm') {
      list.sort((a, b) => b.bestWpm - a.bestWpm);
    } else {
      list.sort((a, b) => b.xp - a.xp);
    }

    return list;
  }, [seededCompetitors, geoFilter, metricFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Search and Parameter Settings Panel */}
      <div className="p-6 bg-slate-900 rounded-2xl border border-slate-800/80 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl font-bold font-sans flex items-center gap-2">
              <Award className="h-5 w-5 text-yellow-400" />
              Leaderboards
            </h1>
            <p className="text-xs text-slate-400">View rankings based on speed or persistent XP accumulation.</p>
          </div>

          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              id="search-competitors"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search user..."
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-850 focus:border-emerald-500 rounded-xl outline-none text-xs text-slate-200 placeholder-slate-500 transition-colors font-sans"
            />
          </div>
        </div>

        {/* Action filter controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-2">
            {(['Global', 'Uzbekistan', 'Turkey', 'Kazakhstan', 'Russia'] as const).map(geo => (
              <button
                key={geo}
                id={`geo-filter-${geo.toLowerCase()}`}
                onClick={() => setGeoFilter(geo)}
                className={`py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  geoFilter === geo
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/15'
                    : 'bg-slate-950 border border-slate-850 hover:border-slate-800 text-slate-400'
                }`}
              >
                <span>{COUNTRY_FLAGS[geo] || '🌐'}</span>
                <span>{geo}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              id="metric-filter-wpm"
              onClick={() => setMetricFilter('wpm')}
              className={`py-1.5 px-3 text-xs font-semibold rounded-lg transition-all ${
                metricFilter === 'wpm' ? 'bg-slate-800 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Peak WPM
            </button>
            <button
              id="metric-filter-xp"
              onClick={() => setMetricFilter('xp')}
              className={`py-1.5 px-3 text-xs font-semibold rounded-lg transition-all ${
                metricFilter === 'xp' ? 'bg-slate-800 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              XP / Level
            </button>
          </div>
        </div>
      </div>

      {/* Leaderboard Competitors List */}
      <div className="bg-slate-900 border border-slate-800/85 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950 text-[10px] font-mono text-slate-400 uppercase tracking-wider border-b border-slate-850/80">
                <th className="py-4 px-6 font-semibold w-16">Rank</th>
                <th className="py-4 px-4 font-semibold">User details</th>
                <th className="py-4 px-4 font-semibold text-center w-28">Peak Speed</th>
                <th className="py-4 px-4 font-semibold text-center w-28">Accuracy</th>
                <th className="py-4 px-4 font-semibold text-center w-32">Experience (XP)</th>
                <th className="py-4 px-4 font-semibold text-center w-28">tests</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850/50">
              {sortedLeaderboard.map((user, index) => {
                const isTopThree = index < 3;
                const medalColor = index === 0 ? 'text-yellow-400' : index === 1 ? 'text-slate-300' : 'text-amber-600';
                
                return (
                  <tr
                    key={user.uid}
                    className="hover:bg-slate-850/30 transition-colors cursor-pointer group"
                    onClick={() => onSelectUser(user.username)}
                  >
                    {/* Rank cell */}
                    <td className="py-4 px-6 text-sm font-bold">
                      {isTopThree ? (
                        <div className="flex items-center gap-1.5">
                          <Award className={`h-5 w-5 ${medalColor} drop-shadow-[0_0_4px_rgba(250,204,21,0.1)]`} />
                          <span className={`${medalColor} font-black text-base`}>{index + 1}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 font-mono text-xs">{index + 1}</span>
                      )}
                    </td>

                    {/* Username & user tag details */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={user.avatarUrl}
                          alt={user.username}
                          className="h-10 w-10 rounded-full border border-slate-800 object-cover bg-slate-950 shadow-inner group-hover:scale-105 transition-transform"
                        />
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-sm text-slate-100 group-hover:text-emerald-400 transition-colors">
                              {user.username}
                            </span>
                            <span className="text-[10px] py-0.5 px-2 rounded-md bg-slate-800 text-slate-400 font-mono font-medium">
                              {user.title || 'Novice'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                            <span>{COUNTRY_FLAGS[user.country] || '🌐'}</span>
                            <span>{user.country}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Peak WPM */}
                    <td className="py-4 px-4 text-center">
                      <div className="font-mono text-sm font-bold text-slate-100">
                        {user.bestWpm} <span className="text-[10px] text-slate-500 font-normal">WPM</span>
                      </div>
                    </td>

                    {/* Best Accuracy */}
                    <td className="py-4 px-4 text-center">
                      <div className="font-mono text-sm text-emerald-400 font-semibold">
                        {user.bestAccuracy ? `${user.bestAccuracy}%` : '0%'}
                      </div>
                    </td>

                    {/* Level Progress */}
                    <td className="py-4 px-4 text-center">
                      <div className="space-y-1">
                        <div className="font-mono text-xs font-bold text-slate-300">
                          Lvl {user.level} <span className="text-[10px] text-slate-500 font-normal">({user.xp} XP)</span>
                        </div>
                        <div className="w-20 mx-auto bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-400 h-full rounded-full"
                            style={{ width: `${(user.xp % 1000) / 10}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Total Tests */}
                    <td className="py-4 px-4 text-center text-xs font-mono text-slate-400">
                      {user.totalTests}
                    </td>
                  </tr>
                );
              })}

              {sortedLeaderboard.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-slate-500 font-mono">
                    No competitor entries found matching criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
