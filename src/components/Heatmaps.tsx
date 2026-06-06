import React, { useState } from 'react';
import { Target, Keyboard as KeyIcon } from 'lucide-react';
import { KeyboardHeatmap, ActivityLog } from '../types';

interface HeatmapsProps {
  keyboardHeatmap?: KeyboardHeatmap;
  activityLog?: ActivityLog;
}

// 3 rows of Standard keyboard layout
const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/']
];

export default function Heatmaps({ keyboardHeatmap, activityLog }: HeatmapsProps) {
  const [heatmapMode, setHeatmapMode] = useState<'used' | 'mistyped'>('used');

  const mostUsed = keyboardHeatmap?.mostUsedKeys || {};
  const mostMistyped = keyboardHeatmap?.mostMistypedKeys || {};

  const currentDataset = heatmapMode === 'used' ? mostUsed : mostMistyped;
  const maxVal = Math.max(...Object.values(currentDataset).map(Number), 1);

  // Compute thermal intensity color
  const getKeyStyle = (key: string) => {
    const k = key.toLowerCase();
    const count = currentDataset[k] || 0;
    if (count === 0) return 'bg-neutral-900 border-neutral-800 text-neutral-400';

    const ratio = count / maxVal;
    if (heatmapMode === 'used') {
      // Emerald intensities
      if (ratio > 0.8) return 'bg-emerald-500 border-emerald-400 text-black font-extrabold';
      if (ratio > 0.5) return 'bg-emerald-600/80 border-emerald-500 text-neutral-100';
      if (ratio > 0.2) return 'bg-emerald-700/50 border-emerald-600 text-neutral-200';
      return 'bg-emerald-950/40 border-emerald-900/60 text-emerald-300';
    } else {
      // Rose intensities (Mistyped)
      if (ratio > 0.8) return 'bg-rose-500 border-rose-400 text-white font-extrabold';
      if (ratio > 0.5) return 'bg-rose-600/85 border-rose-500 text-neutral-100';
      if (ratio > 0.2) return 'bg-rose-700/50 border-rose-600 text-neutral-200';
      return 'bg-rose-950/40 border-rose-900/60 text-rose-300';
    }
  };

  // Generate date list for the last 12 weeks of activity grid (84 days)
  const generateActivityDays = () => {
    const days: { dateStr: string; label: string; count: number }[] = [];
    const today = new Date();
    for (let i = 83; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const date = String(d.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${date}`;
      const count = activityLog?.[dateStr] || 0;
      days.push({
        dateStr,
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        count
      });
    }
    return days;
  };

  const activityDays = generateActivityDays();

  const getActivityColor = (count: number) => {
    if (count === 0) return 'bg-neutral-900/60 border border-neutral-800/40';
    if (count < 3) return 'bg-emerald-900 border border-emerald-800';
    if (count < 6) return 'bg-emerald-700 border border-emerald-600';
    return 'bg-emerald-500 border border-emerald-400';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
      {/* Keyboard Heatmap Panel */}
      <div className="lg:col-span-7 bg-neutral-950/40 border border-neutral-800 rounded-xl p-5 shadow">
        <div className="flex items-center justify-between mb-4 border-b border-neutral-900 pb-3">
          <div className="flex items-center gap-2">
            <KeyIcon className="w-5 h-5 text-emerald-400" />
            <span className="font-semibold text-neutral-200 text-base">Tactile Heatmap</span>
          </div>

          <div className="flex gap-1.5 p-0.5 bg-black/40 rounded-lg border border-neutral-800">
            <button
              id="heatmap-used-tab"
              onClick={() => setHeatmapMode('used')}
              className={`px-3 py-1 text-xs rounded-md transition ${
                heatmapMode === 'used' ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Frequency
            </button>
            <button
              id="heatmap-mistyped-tab"
              onClick={() => setHeatmapMode('mistyped')}
              className={`px-3 py-1 text-xs rounded-md transition ${
                heatmapMode === 'mistyped' ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Mistypes
            </button>
          </div>
        </div>

        {/* Dynamic Tactile QWERTY Keyboard */}
        <div className="flex flex-col gap-2 max-w-full overflow-x-auto select-none py-1">
          {KEYBOARD_ROWS.map((row, rIdx) => (
            <div key={rIdx} className="flex justify-center gap-1.5 min-w-[340px]">
              {/* Optional offset padding for mechanical alignment */}
              {rIdx === 1 && <div className="w-3" />}
              {rIdx === 2 && <div className="w-6" />}
              {row.map((key) => (
                <div
                  key={key}
                  className={`w-9 h-9 md:w-10 md:h-10 rounded-md flex flex-col items-center justify-between p-1 border text-sm font-semibold transition-all duration-300 ${getKeyStyle(key)}`}
                >
                  <span>{key}</span>
                  <span className="text-[9px] opacity-60">
                    {(heatmapMode === 'used' ? mostUsed[key.toLowerCase()] : mostMistyped[key.toLowerCase()]) || 0}
                  </span>
                </div>
              ))}
            </div>
          ))}
          {/* Spacebar Row */}
          <div className="flex justify-center gap-1.5 mt-1 min-w-[340px]">
            <div className="w-14 h-9 bg-neutral-900 border border-neutral-800 rounded-md text-[10px] text-gray-500 flex items-center justify-center">ctrl</div>
            <div className="w-10 h-9 bg-neutral-900 border border-neutral-800 rounded-md text-[10px] text-gray-500 flex items-center justify-center">alt</div>
            <div
              className={`w-40 h-9 border rounded-md flex items-center justify-center font-bold text-xs transition duration-300 ${getKeyStyle(' ')}`}
            >
              spacebar
            </div>
            <div className="w-10 h-9 bg-neutral-900 border border-neutral-800 rounded-md text-[10px] text-gray-500 flex items-center justify-center">alt</div>
            <div className="w-14 h-9 bg-neutral-900 border border-neutral-800 rounded-md text-[10px] text-gray-500 flex items-center justify-center">ctrl</div>
          </div>
        </div>

        <div className="flex items-center justify-start gap-4 mt-4 text-[11px] text-neutral-400 px-1">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-neutral-900 border border-neutral-800" /> Insignificant counts
          </span>
          <span className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded ${heatmapMode === 'used' ? 'bg-emerald-600' : 'bg-rose-600'}`} /> Medium load
          </span>
          <span className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded ${heatmapMode === 'used' ? 'bg-emerald-400' : 'bg-rose-400'}`} /> Extreme heat
          </span>
        </div>
      </div>

      {/* Activity Heatmap Panel */}
      <div className="lg:col-span-5 bg-neutral-950/40 border border-neutral-800 rounded-xl p-5 shadow">
        <div className="flex items-center gap-2 mb-4 border-b border-neutral-900 pb-3">
          <Target className="w-5 h-5 text-emerald-400" />
          <span className="font-semibold text-neutral-200 text-base">Activity Streak Map</span>
        </div>

        {/* Activity Blocks Grid */}
        <div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto py-1">
          {activityDays.map((day, idx) => (
            <div
              key={idx}
              title={`${day.label}: ${day.count} typing session(s)`}
              className={`w-3.5 h-3.5 rounded-sm transition ${getActivityColor(day.count)}`}
            />
          ))}
        </div>

        <div className="flex justify-between items-center mt-6 text-xs text-neutral-400 border-t border-neutral-900 pt-3">
          <span>84-day history</span>
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <span>Less</span>
            <div className="w-3 h-3 bg-neutral-900/50 rounded-sm" />
            <div className="w-3 h-3 bg-emerald-900 rounded-sm" />
            <div className="w-3 h-3 bg-emerald-700 rounded-sm" />
            <div className="w-3 h-3 bg-emerald-500 rounded-sm" />
            <span>More</span>
          </div>
        </div>
      </div>
    </div>
  );
}
