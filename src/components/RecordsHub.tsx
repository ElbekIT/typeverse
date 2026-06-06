import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Award, Globe, History, Sparkles } from 'lucide-react';
import { db, collection, getDocs, query, where, orderBy, limit } from '../firebase';
import { TypingRecord, ReplayAction } from '../types';

export default function RecordsHub() {
  const [activeTab, setActiveTab] = useState<'records' | 'hall' | 'replay'>('records');

  // World records states
  const [durationCategory, setDurationCategory] = useState<15 | 30 | 60 | 120>(15);
  const [worldRecords, setWorldRecords] = useState<TypingRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Replay playback states
  const [selectedRecord, setSelectedRecord] = useState<TypingRecord | null>(null);
  const [playbackText, setPlaybackText] = useState('');
  const [playbackWpm, setPlaybackWpm] = useState(0);
  const [playbackAcc, setPlaybackAcc] = useState(100);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 1.5 | 2>(1);
  const actionTimerRef = useRef<number | null>(null);
  const currentActionIndexRef = useRef(0);

  // Load world records query
  useEffect(() => {
    const fetchWorldRecords = async () => {
      setIsLoading(true);
      try {
        const snap = await getDocs(
          query(collection(db, 'records'), where('duration', '==', durationCategory))
        );
        const results: TypingRecord[] = [];
        snap.forEach((doc) => {
          results.push(doc.data() as TypingRecord);
        });
        results.sort((a, b) => b.wpm - a.wpm);
        setWorldRecords(results.slice(0, 10)); // Top 10
      } catch (e) {
        console.warn('Failed to load world records', e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchWorldRecords();
  }, [durationCategory]);

  // Start/resume replay playback
  const runPlayback = () => {
    if (!selectedRecord || !selectedRecord.replayData || selectedRecord.replayData.length === 0) return;
    setIsPlaying(true);

    const actions = selectedRecord.replayData;
    const playNext = () => {
      if (currentActionIndexRef.current >= actions.length) {
        setIsPlaying(false);
        return;
      }

      const current = actions[currentActionIndexRef.current];
      const nextDelay = currentActionIndexRef.current === 0
        ? current.time
        : current.time - actions[currentActionIndexRef.current - 1].time;

      actionTimerRef.current = window.setTimeout(() => {
        // Construct text based on action
        setPlaybackText((prev) => {
          if (current.type === 'delete') {
            return prev.slice(0, -1);
          } else {
            return prev + current.char;
          }
        });

        // Simple estimate live statistics
        const actionsUpToNow = actions.slice(0, currentActionIndexRef.current + 1);
        const correctCount = actionsUpToNow.filter(a => a.type === 'correct').length;
        const totalInputs = actionsUpToNow.length;
        setPlaybackAcc(Math.round((correctCount / (totalInputs || 1)) * 100));

        // Estimate current speed index
        const minutes = current.time / 60000;
        if (minutes > 0) {
          setPlaybackWpm(Math.round((correctCount / 5) / minutes));
        }

        currentActionIndexRef.current += 1;
        playNext();
      }, Math.max(nextDelay / playbackSpeed, 10)); // throttle to 10ms minimum delay
    };

    playNext();
  };

  const pausePlayback = () => {
    setIsPlaying(false);
    if (actionTimerRef.current) {
      clearTimeout(actionTimerRef.current);
    }
  };

  const resetPlayback = () => {
    pausePlayback();
    currentActionIndexRef.current = 0;
    setPlaybackText('');
    setPlaybackWpm(0);
    setPlaybackAcc(100);
  };

  useEffect(() => {
    return () => {
      if (actionTimerRef.current) clearTimeout(actionTimerRef.current);
    };
  }, []);

  const startReplay = (rec: TypingRecord) => {
    setSelectedRecord(rec);
    setActiveTab('replay');
    currentActionIndexRef.current = 0;
    setPlaybackText('');
    setPlaybackWpm(0);
    setPlaybackAcc(100);
  };

  return (
    <div className="bg-neutral-950/40 border border-neutral-800 rounded-xl p-5 md:p-6 shadow-md max-w-4xl mx-auto w-full">
      {/* Dynamic Tab Controllers */}
      <div className="flex bg-black/40 p-0.5 rounded-xl border border-neutral-800 mb-6 text-sm">
        <button
          onClick={() => setActiveTab('records')}
          className={`flex-1 py-2.5 rounded-lg font-semibold text-xs tracking-wider uppercase transition ${
            activeTab === 'records' ? 'bg-neutral-800 text-white shadow' : 'text-neutral-400 hover:text-white'
          }`}
        >
          World Records
        </button>
        <button
          onClick={() => setActiveTab('hall')}
          className={`flex-1 py-2.5 rounded-lg font-semibold text-xs tracking-wider uppercase transition ${
            activeTab === 'hall' ? 'bg-neutral-800 text-white shadow' : 'text-neutral-400 hover:text-white'
          }`}
        >
          Hall of Fame
        </button>
        <button
          onClick={() => setActiveTab('replay')}
          className={`flex-1 py-2.5 rounded-lg font-semibold text-xs tracking-wider uppercase transition ${
            activeTab === 'replay' ? 'bg-neutral-800 text-white shadow' : 'text-neutral-400 hover:text-white'
          }`}
        >
          Replay Terminal
        </button>
      </div>

      {/* World records content tab */}
      {activeTab === 'records' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              <Globe className="w-5 h-5 text-emerald-400 font-bold" />
              <h3 className="font-semibold text-neutral-200">Ultimate Speed Milestones</h3>
            </div>

            {/* Time categories Selector */}
            <div className="flex bg-black/40 p-0.5 rounded-lg border border-neutral-800 text-xs">
              {([15, 30, 60, 120] as const).map((d) => (
                <button
                  id={`rec-duration-${d}`}
                  key={d}
                  onClick={() => setDurationCategory(d)}
                  className={`px-3 py-1 text-xs rounded-md transition font-semibold ${
                    durationCategory === d ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {d}s
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="text-center py-16">
              <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            </div>
          ) : worldRecords.length === 0 ? (
            <p className="text-xs text-neutral-400 py-10 text-center">No worldwide records found under this duration.</p>
          ) : (
            <div className="border border-neutral-900 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-950 text-neutral-400 border-b border-neutral-905 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="px-5 py-3 text-center font-bold">Rank</th>
                    <th className="px-5 py-3">Typist</th>
                    <th className="px-5 py-3 text-center">WPM</th>
                    <th className="px-5 py-3 text-center">Accuracy</th>
                    <th className="px-5 py-3">Country</th>
                    <th className="px-5 py-3 text-center">Replay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-900/60 bg-black/5 text-neutral-200 font-sans">
                  {worldRecords.map((rec, index) => (
                    <tr key={index} className="hover:bg-neutral-900/20 transition-colors">
                      <td className="px-5 py-3.5 text-center font-mono font-bold text-emerald-400">#{index + 1}</td>
                      <td className="px-5 py-3.5 font-bold text-neutral-100">{rec.username}</td>
                      <td className="px-5 py-3.5 text-center font-mono font-bold">{rec.wpm}</td>
                      <td className="px-5 py-3.5 text-center font-mono text-gray-400">{rec.accuracy}%</td>
                      <td className="px-5 py-3.5">{rec.country}</td>
                      <td className="px-5 py-3.5 text-center">
                        <button
                          id={`play-rep-btn-${rec.recordId}`}
                          onClick={() => startReplay(rec)}
                          className="text-xs bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-stone-200 px-2.5 py-1 rounded-md transition font-medium cursor-pointer"
                        >
                          Watch 🎬
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Hall of fame tab content */}
      {activeTab === 'hall' && (
        <div className="space-y-6">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-5 h-5 text-amber-500 fill-amber-500/10" />
            <h3 className="font-semibold text-neutral-200">The Pantheon Hall of Fame</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-black/40 border border-neutral-800 rounded-xl p-5 text-center relative overflow-hidden">
              <Award className="w-10 h-10 text-amber-400 mx-auto mb-2" />
              <h4 className="font-bold text-neutral-200 text-sm">Global Supreme Leader</h4>
              <p className="text-xl font-extrabold text-emerald-400 font-mono mt-1.5">elbekcode</p>
              <p className="text-[10px] text-gray-500 mt-1 uppercase">184 WPM Average Test Speed</p>
            </div>

            <div className="bg-black/40 border border-neutral-800 rounded-xl p-5 text-center relative overflow-hidden">
              <Award className="w-10 h-10 text-stone-300 mx-auto mb-2" />
              <h4 className="font-bold text-neutral-200 text-sm">Uzbekistan Champion #1</h4>
              <p className="text-xl font-extrabold text-amber-500 font-mono mt-1.5">sherzod_type</p>
              <p className="text-[10px] text-gray-500 mt-1 uppercase">162 WPM Tournament Best</p>
            </div>

            <div className="bg-black/40 border border-neutral-800 rounded-xl p-5 text-center relative overflow-hidden">
              <Award className="w-10 h-10 text-amber-655 mx-auto mb-2" />
              <h4 className="font-bold text-neutral-200 text-sm">Kazakhstan Champion #1</h4>
              <p className="text-xl font-extrabold text-purple-400 font-mono mt-1.5">arman_nur</p>
              <p className="text-[10px] text-gray-500 mt-1 uppercase">154 WPM Arena Score</p>
            </div>
          </div>

          <div className="bg-neutral-900/10 border border-neutral-800/80 p-4.5 rounded-xl text-xs text-neutral-400 leading-relaxed">
            <p className="font-semibold text-neutral-300 mb-1">Championship Entry Criterion</p>
            Pantheon inductees are carefully verified across multi-point anti-cheat rhythm trackers (confirming natural typing lag shifts, keyboard device variances, and keystroke errors profiles).
          </div>
        </div>
      )}

      {/* Replay View terminal tab */}
      {activeTab === 'replay' && (
        <div className="space-y-6">
          {!selectedRecord ? (
            <div className="text-center py-12 border border-dashed border-neutral-800 rounded-xl">
              <History className="w-10 h-10 text-neutral-600 mx-auto mb-2 animate-pulse" />
              <p className="text-neutral-400 text-sm font-medium">Replay Engine Dormant</p>
              <p className="text-neutral-500 text-xs mt-1">Select any World Record run above and click 'Watch' to watch typing playbacks.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between border-b border-neutral-905 pb-3">
                <div>
                  <h4 className="font-extrabold text-neutral-100 text-sm">Playback: {selectedRecord.username}</h4>
                  <p className="text-[10px] text-gray-500 mt-0.5">Recorded run: {selectedRecord.wpm} Max WPM | {selectedRecord.accuracy}% Acc | {selectedRecord.duration}s</p>
                </div>

                <div className="flex gap-2 p-1 bg-black/40 rounded-lg text-xs border border-neutral-800">
                  {([1, 1.5, 2] as const).map((sp) => (
                    <button
                      id={`rep-speed-${sp}`}
                      key={sp}
                      onClick={() => setPlaybackSpeed(sp)}
                      className={`px-2.5 py-1 rounded transition ${
                        playbackSpeed === sp ? 'bg-neutral-800 text-white font-semibold' : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Virtual Replay Text Screen Viewport */}
              <div className="bg-black border border-neutral-800 rounded-xl p-5 min-h-[140px] text-neutral-300 font-mono leading-relaxed select-none">
                <p className="text-gray-500 select-none text-[11px] mb-2 uppercase tracking-wide">Typing feedback feed</p>
                <div className="text-sm tracking-wide text-neutral-200">
                  {playbackText}
                  <span className="inline-block w-2 h-4 bg-emerald-400 animate-pulse transition ml-0.5" />
                </div>
              </div>

              {/* Diagnostics controls panel */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {!isPlaying ? (
                    <button
                      id="play-rep-control-btn"
                      onClick={runPlayback}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Start Replay</span>
                    </button>
                  ) : (
                    <button
                      id="pause-rep-control-btn"
                      onClick={pausePlayback}
                      className="bg-neutral-800 hover:bg-neutral-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      <span>Pause</span>
                    </button>
                  )}

                  <button
                    id="reset-rep-control-btn"
                    onClick={resetPlayback}
                    className="border border-neutral-800 text-gray-400 hover:text-white px-3.5 py-2 rounded-xl text-xs transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <span className="text-[10px] text-gray-500 uppercase block font-mono">Current Speed</span>
                    <span className="font-extrabold text-neutral-100 font-mono">{playbackWpm} WPM</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-gray-500 uppercase block font-mono">Run Accuracy</span>
                    <span className="font-extrabold text-neutral-100 font-mono">{playbackAcc}%</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
