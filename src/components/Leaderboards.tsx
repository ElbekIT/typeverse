import React, { useState, useEffect } from 'react';
import { Trophy, Globe, Filter, CalendarDays, Award } from 'lucide-react';
import { db, collection, getDocs, query, where, orderBy, limit, OperationType, handleFirestoreError } from '../firebase';
import { TypingRecord } from '../types';

export default function Leaderboards() {
  const [records, setRecords] = useState<TypingRecord[]>([]);
  const [duration, setDuration] = useState<15 | 30 | 60 | 120>(15);
  const [country, setCountry] = useState<'Uzbekistan' | 'Kazakhstan' | 'Turkey' | 'Russia' | 'Global'>('Global');
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly' | 'all'>('all');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setIsLoading(true);
      try {
        const recordsRef = collection(db, 'records');
        let q = query(recordsRef, where('duration', '==', duration));

        if (country !== 'Global') {
          q = query(recordsRef, where('duration', '==', duration), where('country', '==', country));
        }

        const snapshot = await getDocs(q);
        let results: TypingRecord[] = [];
        snapshot.forEach((doc) => {
          results.push(doc.data() as TypingRecord);
        });

        // Filter based on temporal timeframe
        const now = new Date();
        if (timeframe === 'daily') {
          const limitDate = new Date(now.setDate(now.getDate() - 1)).toISOString();
          results = results.filter(r => r.createdAt >= limitDate);
        } else if (timeframe === 'weekly') {
          const limitDate = new Date(now.setDate(now.getDate() - 7)).toISOString();
          results = results.filter(r => r.createdAt >= limitDate);
        } else if (timeframe === 'monthly') {
          const limitDate = new Date(now.setDate(now.getDate() - 30)).toISOString();
          results = results.filter(r => r.createdAt >= limitDate);
        }

        // Sort descending by WPM and then accuracy
        results.sort((a, b) => {
          if (b.wpm !== a.wpm) return b.wpm - a.wpm;
          return b.accuracy - a.accuracy;
        });

        setRecords(results.slice(0, 50)); // top 50
      } catch (e) {
        console.warn('Leaderboard fetch failed', e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchLeaderboard();
  }, [duration, country, timeframe]);

  return (
    <div className="bg-neutral-950/40 border border-neutral-800 rounded-xl p-5 md:p-6 shadow-md max-w-4xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-neutral-900">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-400" />
          <h2 className="font-semibold text-neutral-200 text-lg">Wired Championship Rankings</h2>
        </div>

        {/* Dynamic Filters bar */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Duration Selector */}
          <div className="flex bg-black/40 p-0.5 rounded-lg border border-neutral-800 text-xs">
            {([15, 30, 60, 120] as const).map((d) => (
              <button
                id={`lead-duration-${d}`}
                key={d}
                onClick={() => setDuration(d)}
                className={`px-3 py-1.5 rounded-md transition font-medium ${
                  duration === d ? 'bg-neutral-800 text-white shadow' : 'text-neutral-400 hover:text-white'
                }`}
              >
                {d}s
              </button>
            ))}
          </div>

          {/* Timeframe Selector */}
          <div className="flex bg-black/40 p-0.5 rounded-lg border border-neutral-800 text-xs">
            {(['daily', 'weekly', 'monthly', 'all'] as const).map((tf) => (
              <button
                id={`lead-timeframe-${tf}`}
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1.5 rounded-md transition font-medium uppercase text-[10px] tracking-wider ${
                  timeframe === tf ? 'bg-neutral-800 text-white shadow' : 'text-neutral-400 hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Country Filters */}
      <div className="flex flex-wrap gap-2 mb-6 bg-black/20 p-2.5 rounded-xl border border-neutral-900">
        <span className="text-xs text-neutral-500 font-medium flex items-center gap-1.5 px-2">
          <Globe className="w-3.5 h-3.5" />
          Geography:
        </span>
        {(['Global', 'Uzbekistan', 'Kazakhstan', 'Turkey', 'Russia'] as const).map((c) => (
          <button
            id={`lead-country-${c}`}
            key={c}
            onClick={() => setCountry(c)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-sans transition-all ${
              country === c
                ? 'bg-emerald-950/40 border border-emerald-800/65 text-emerald-400 shadow-sm'
                : 'bg-neutral-900/40 border border-neutral-800/50 text-gray-400 hover:text-white'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Ranking Table */}
      {isLoading ? (
        <div className="text-center py-20">
          <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-neutral-500">Querying leaderboard data indexes...</p>
        </div>
      ) : records.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-neutral-800 rounded-xl">
          <Award className="w-10 h-10 text-neutral-600 mx-auto mb-2" />
          <p className="text-neutral-400 text-sm">No records logged for this filter category.</p>
          <p className="text-neutral-500 text-xs mt-1">Submit a typing test score to claim a rank!</p>
        </div>
      ) : (
        <div className="relative overflow-x-auto rounded-xl border border-neutral-800/80 bg-black/20 max-h-[600px] overflow-y-auto">
          <table className="w-full text-left text-xs text-neutral-400">
            <thead className="bg-neutral-950 text-neutral-400 uppercase text-[10px] tracking-wider border-b border-neutral-900 sticky top-0">
              <tr>
                <th scope="col" className="px-5 py-3.5 text-center font-bold">Rank</th>
                <th scope="col" className="px-5 py-3.5">Typist</th>
                <th scope="col" className="px-5 py-3.5 text-center">Score (WPM)</th>
                <th scope="col" className="px-5 py-3.5 text-center">Accuracy</th>
                <th scope="col" className="px-5 py-3.5">Region</th>
                <th scope="col" className="px-5 py-3.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-900/60">
              {records.map((rec, index) => {
                const rankNum = index + 1;
                const isPodium = rankNum <= 3;
                return (
                  <tr
                    key={rec.recordId}
                    className={`hover:bg-neutral-900/30 transition-colors ${
                      isPodium ? 'bg-amber-950/5 font-semibold' : ''
                    }`}
                  >
                    <td className="px-5 py-4 text-center font-mono">
                      {rankNum === 1 ? '🥇' : rankNum === 2 ? '🥈' : rankNum === 3 ? '🥉' : `${rankNum}`}
                    </td>
                    <td className="px-5 py-4 font-bold text-neutral-200">
                      <a href={`#/u/${rec.username}`} className="hover:text-emerald-400 hover:underline">
                        {rec.username}
                      </a>
                    </td>
                    <td className="px-5 py-4 text-center text-emerald-400 font-extrabold font-mono text-sm">
                      {rec.wpm}
                    </td>
                    <td className="px-5 py-4 text-center font-mono">
                      {rec.accuracy}%
                    </td>
                    <td className="px-5 py-4 text-neutral-300 font-medium">
                      {rec.country}
                    </td>
                    <td className="px-5 py-4 text-neutral-500 font-mono text-[11px]">
                      {new Date(rec.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
