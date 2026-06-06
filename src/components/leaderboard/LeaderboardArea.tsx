/**
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { UserProfile } from '../../types';
import { Trophy, Search, Earth, Medal, Award } from 'lucide-react';

interface LeaderboardProps {
  users: UserProfile[];
  onSelectUser: (user: UserProfile) => void;
}

const COUNTRIES = [
  { code: 'all', name: 'Global 🌍' },
  { code: 'Uzbekistan', name: 'Uzbekistan 🇺🇿' },
  { code: 'Kazakhstan', name: 'Kazakhstan 🇰🇿' },
  { code: 'Turkey', name: 'Turkey 🇹🇷' },
  { code: 'Russia', name: 'Russia 🇷🇺' }
];

const METRICS = [
  { id: 'bestWpm', label: 'WPM Highscore' },
  { id: 'avgWpm', label: 'Average WPM' },
  { id: 'xp', label: 'Experience Level' }
];

export const LeaderboardArea: React.FC<LeaderboardProps> = ({ users, onSelectUser }) => {
  const [selectedCountry, setSelectedCountry] = useState('all');
  const [selectedMetric, setSelectedMetric] = useState<'bestWpm' | 'avgWpm' | 'xp'>('bestWpm');
  const [searchQuery, setSearchQuery] = useState('');

  // 1. Filter and sort
  const filteredUsers = users
    .filter((user) => {
      const matchCountry = selectedCountry === 'all' || user.country === selectedCountry;
      const matchSearch = user.username.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCountry && matchSearch;
    })
    .sort((a, b) => {
      return (b[selectedMetric] || 0) - (a[selectedMetric] || 0);
    });

  // Top 3 positions (Podium)
  const podium = filteredUsers.slice(0, 3);
  const remaining = filteredUsers.slice(3);

  return (
    <div className="max-w-5xl mx-auto space-y-8 p-1 text-left" id="leaderboard-root">
      {/* Filters bar */}
      <div className="bg-slate-900/50 backdrop-blur-md rounded-2xl p-5 border border-slate-800 flex flex-col md:flex-row gap-4 items-center justify-between shadow-xl">
        {/* Metric switches */}
        <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {METRICS.map((metric) => (
            <button
              key={metric.id}
              onClick={() => setSelectedMetric(metric.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                selectedMetric === metric.id
                  ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                  : 'bg-slate-950 border-slate-850 text-slate-400 hover:border-slate-750'
              }`}
            >
              {metric.label}
            </button>
          ))}
        </div>

        {/* country selection */}
        <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {COUNTRIES.map((country) => (
            <button
              key={country.code}
              onClick={() => setSelectedCountry(country.code)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCountry === country.code
                  ? 'bg-indigo-600 text-white shadow'
                  : 'bg-slate-950/50 border border-slate-850 text-slate-400 hover:bg-slate-950'
              }`}
            >
              {country.name}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-60">
          <Search className="absolute left-3 top-2.5 w-4.5 h-4.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search typing speed..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-850 rounded-xl pl-9 pr-4 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Stunning Visual Podium (Top 3 players) */}
      {podium.length > 0 && searchQuery === '' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end pt-4 pb-2">
          {/* Rank 2 Podium Card */}
          {podium[1] && (
            <button
              onClick={() => onSelectUser(podium[1])}
              className="group relative bg-slate-900/40 border-t-2 border-slate-400 border-x border-b border-slate-800 rounded-3xl p-6 text-center shadow-lg hover:scale-103 hover:bg-slate-900/80 transition-all flex flex-col items-center justify-between md:h-64 h-auto"
            >
              <div className="space-y-3">
                <span className="w-14 h-14 rounded-full bg-gradient-to-tr from-slate-400 to-slate-200 text-slate-900 flex items-center justify-center font-bold text-lg shadow">
                  2
                </span>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-200 group-hover:text-indigo-400 truncate max-w-[180px]">{podium[1].username}</h4>
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5">{podium[1].activeTitle || 'Silver Racer'}</p>
                </div>
              </div>
              <div className="mt-4 font-mono">
                <span className="text-xl font-extrabold text-indigo-400">
                  {selectedMetric === 'xp' ? `${podium[1].level} Lvl` : selectedMetric === 'avgWpm' ? `${podium[1].avgWpm.toFixed(1)} WPM` : `${podium[1].bestWpm.toFixed(1)} WPM`}
                </span>
                <span className="text-[10px] text-slate-500 block">🌍 {podium[1].country}</span>
              </div>
            </button>
          )}

          {/* Rank 1 Podium Card (Centered & Taller) */}
          {podium[0] && (
            <button
              onClick={() => onSelectUser(podium[0])}
              className="group relative bg-slate-900/60 border-t-2 border-yellow-400 border-x border-b border-indigo-500/30 rounded-3xl p-7 text-center shadow-2xl hover:scale-103 hover:bg-slate-900/90 transition-all flex flex-col items-center justify-between md:h-72 h-auto md:-top-4"
            >
              <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-yellow-500 text-slate-950 font-extrabold text-[10px] px-3.5 py-0.5 rounded-full tracking-wider uppercase shadow flex items-center gap-1 animate-bounce">
                👑 CHAMPION
              </span>
              <div className="space-y-3">
                <span className="w-18 h-18 rounded-full bg-gradient-to-tr from-yellow-400 to-amber-500 text-slate-950 flex items-center justify-center font-extrabold text-2xl shadow-lg ring-4 ring-yellow-500/20">
                  1
                </span>
                <div>
                  <h4 className="text-base font-extrabold text-white group-hover:text-indigo-400 truncate max-w-[200px]">{podium[0].username}</h4>
                  <p className="text-[10px] text-yellow-400 font-bold font-mono mt-0.5">{podium[0].activeTitle || 'Golden Speedster'}</p>
                </div>
              </div>
              <div className="mt-4 font-mono">
                <span className="text-2xl font-black text-yellow-400">
                  {selectedMetric === 'xp' ? `${podium[0].level} Lvl` : selectedMetric === 'avgWpm' ? `${podium[0].avgWpm.toFixed(1)} WPM` : `${podium[0].bestWpm.toFixed(1)} WPM`}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">🌍 {podium[0].country}</span>
              </div>
            </button>
          )}

          {/* Rank 3 Podium Card */}
          {podium[2] && (
            <button
              onClick={() => onSelectUser(podium[2])}
              className="group relative bg-slate-900/40 border-t-2 border-amber-600 border-x border-b border-slate-800 rounded-3xl p-6 text-center shadow-lg hover:scale-103 hover:bg-slate-900/80 transition-all flex flex-col items-center justify-between md:h-64 h-auto"
            >
              <div className="space-y-3">
                <span className="w-14 h-14 rounded-full bg-gradient-to-tr from-amber-700 to-amber-500 text-slate-100 flex items-center justify-center font-bold text-lg shadow">
                  3
                </span>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-200 group-hover:text-indigo-400 truncate max-w-[180px]">{podium[2].username}</h4>
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5">{podium[2].activeTitle || 'Bronze Racer'}</p>
                </div>
              </div>
              <div className="mt-4 font-mono">
                <span className="text-xl font-extrabold text-indigo-400">
                  {selectedMetric === 'xp' ? `${podium[2].level} Lvl` : selectedMetric === 'avgWpm' ? `${podium[2].avgWpm.toFixed(1)} WPM` : `${podium[2].bestWpm.toFixed(1)} WPM`}
                </span>
                <span className="text-[10px] text-slate-500 block">🌍 {podium[2].country}</span>
              </div>
            </button>
          )}
        </div>
      )}

      {/* Main Leaderboard Rankings list */}
      <div className="bg-slate-900/50 rounded-3xl border border-slate-800/80 overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/40 flex justify-between items-center">
          <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-indigo-400" />
            Rankings Registry
          </h3>
          <span className="text-slate-500 text-[10px] font-mono leading-none">Showing {filteredUsers.length} records</span>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="py-16 text-center font-semibold text-xs text-slate-505">
            No active typing telemetry found for the selected filter specifications.
          </div>
        ) : (
          <div className="divide-y divide-slate-850">
            {filteredUsers.map((user, idx) => {
              const rankPos = idx + 1;
              return (
                <button
                  key={user.uid}
                  id={`leaderboard-row-${user.uid}`}
                  onClick={() => onSelectUser(user)}
                  className="w-full flex items-center justify-between px-6 py-3.5 text-left bg-transparent hover:bg-slate-950/40 border-none outline-none transition"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="w-6 text-center text-xs font-mono font-bold text-slate-500">
                      #{rankPos}
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-indigo-500/10 text-xs font-bold text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0 overflow-hidden">
                      {user.avatar && user.avatar.length > 5 ? (
                        <img src={user.avatar} alt="avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        user.username.substring(0,2).toUpperCase()
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-200 truncate leading-tight">{user.username}</span>
                        {user.activeTitle && (
                          <span className="hidden sm:inline-block bg-slate-950 border border-slate-800 text-slate-400 text-[9px] px-1.5 py-0.5 rounded leading-tight font-mono font-bold uppercase">
                            {user.activeTitle}
                          </span>
                        )}
                      </div>
                      <span className="text-[9px] text-slate-500 flex items-center gap-1 mt-0.5">
                        🌍 {user.country || 'Global'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 font-mono">
                    <div className="text-right">
                      {selectedMetric === 'xp' ? (
                        <span className="text-xs font-bold text-slate-200">Level {user.level}</span>
                      ) : selectedMetric === 'avgWpm' ? (
                        <span className="text-xs font-extrabold text-emerald-400">{user.avgWpm.toFixed(1)} WPM</span>
                      ) : (
                        <span className="text-xs font-extrabold text-emerald-400">{user.bestWpm.toFixed(1)} WPM</span>
                      )}
                      <span className="text-[10px] text-slate-550 block mt-0.5">Acc: {user.bestAccuracy.toFixed(1)}%</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
