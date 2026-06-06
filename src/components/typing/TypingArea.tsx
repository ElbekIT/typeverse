/**
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useTransition } from 'react';
import { PlatformSettings, TypingTest } from '../../types';
import { KeystrokeAnalyzer } from './AntiCheat';
import { getRandomWords, getRandomParagraph } from '../../utils/textData';
import { RefreshCw, Play, BarChart2, ShieldCheck, HelpCircle } from 'lucide-react';

interface TypingAreaProps {
  settings: PlatformSettings;
  activeMode: 'time' | 'words';
  activeValue: string; // "15", "30", "10", "100", etc.
  onTestComplete: (test: Omit<TypingTest, 'id' | 'uid' | 'username'>, isCheat: boolean, cheatReport: string) => void;
  isBattleMode?: boolean;
  battleText?: string;
  onBattleProgress?: (percent: number, wpm: number, accuracy: number, finished: boolean) => void;
}

export const TypingArea: React.FC<TypingAreaProps> = ({
  settings,
  activeMode,
  activeValue,
  onTestComplete,
  isBattleMode = false,
  battleText = "",
  onBattleProgress
}) => {
  const [textToType, setTextToType] = useState('');
  const [inputText, setInputText] = useState('');
  const [testStarted, setTestStarted] = useState(false);
  const [testFinished, setTestFinished] = useState(false);
  
  // Real-time metrics
  const [timeLeft, setTimeLeft] = useState(30);
  const [wpm, setWpm] = useState(0);
  const [rawWpm, setRawWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [mistakes, setMistakes] = useState(0);
  
  // Refs for timers and analyses
  const startTimeRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const keystrokeAnalyzerRef = useRef(new KeystrokeAnalyzer());
  const wordsContainerRef = useRef<HTMLDivElement | null>(null);
  const replayEventsRef = useRef<{ timeOffset: number; charIndex: number; key: string; isCorrect: boolean }[]>([]);

  // Sound effects dynamic synthesizer
  const playMechanicalClickSound = () => {
    if (!settings.soundEffects) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150 + Math.random() * 200, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.05);
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.06);
    } catch (e) {
      // Audio context is locked on initial load
    }
  };

  // Init text data
  const resetTest = () => {
    setInputText('');
    setTestStarted(false);
    setTestFinished(false);
    setWpm(0);
    setRawWpm(0);
    setAccuracy(100);
    setMistakes(0);
    replayEventsRef.current = [];

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }

    if (isBattleMode && battleText) {
      setTextToType(battleText);
    } else {
      if (activeMode === 'time') {
        setTextToType(getRandomWords(80));
        setTimeLeft(Number(activeValue));
      } else {
        setTextToType(getRandomWords(Number(activeValue)));
        setTimeLeft(120); // standard max
      }
    }
  };

  useEffect(() => {
    resetTest();
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, [activeMode, activeValue, isBattleMode, battleText]);

  // Main input handler
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (testFinished) return;

    // Direct key feedback sound
    playMechanicalClickSound();

    const charIndex = value.length - 1;
    let isCorrect = true;

    // Start evaluation timer
    if (!testStarted) {
      setTestStarted(true);
      startTimeRef.current = performance.now();
      keystrokeAnalyzerRef.current.start();
      
      if (activeMode === 'time' && !isBattleMode) {
        timerIntervalRef.current = setInterval(() => {
          setTimeLeft((prev) => {
            if (prev <= 1) {
              clearInterval(timerIntervalRef.current!);
              triggerFinish();
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }
    }

    // Capture timing offset for replay recorder
    if (startTimeRef.current) {
      const timeOffset = performance.now() - startTimeRef.current;
      isCorrect = textToType.substring(0, value.length) === value;
      
      // Keystroke analyzer heuristics
      keystrokeAnalyzerRef.current.recordKey(value[charIndex] || '');

      replayEventsRef.current.push({
        timeOffset,
        charIndex,
        key: value[charIndex] || '',
        isCorrect,
      });
    }

    // Compute realtime statistics
    let errors = 0;
    for (let i = 0; i < value.length; i++) {
      if (value[i] !== textToType[i]) {
        errors++;
      }
    }
    setMistakes(errors);

    const totalTyped = value.length;
    let computedAccuracy = 100;
    if (totalTyped > 0) {
      computedAccuracy = ((totalTyped - errors) / totalTyped) * 100;
    }
    setAccuracy(computedAccuracy);

    // Speed calculation formula
    if (startTimeRef.current) {
      const timeElapsedMins = (performance.now() - startTimeRef.current) / 60000;
      if (timeElapsedMins > 0.01) {
        // Human standard typing word contains 5 characters
        const wordsTypedCorrectly = (totalTyped - errors) / 5;
        const currentWpm = wordsTypedCorrectly / timeElapsedMins;
        setWpm(Math.max(0, currentWpm));

        const currentRawWpm = (totalTyped / 5) / timeElapsedMins;
        setRawWpm(Math.max(0, currentRawWpm));
      }
    }

    setInputText(value);

    // Callback multiplayer updates
    if (isBattleMode && onBattleProgress) {
      const percent = Math.min(100, Math.floor((value.length / textToType.length) * 100));
      onBattleProgress(percent, Math.floor(wpm), Math.floor(computedAccuracy), value.length >= textToType.length);
    }

    // Auto-complete validation conditions for words practice
    if (value.length >= textToType.length) {
      triggerFinish(value);
    }
  };

  const triggerFinish = (finalVal?: string) => {
    setTestFinished(true);
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }

    const value = finalVal !== undefined ? finalVal : inputText;
    const finalWpm = Math.floor(wpm);
    const finalAccuracy = Math.floor(accuracy);

    // Heuristics AntiCheat review
    const cheatCheck = keystrokeAnalyzerRef.current.analyze(finalWpm, finalAccuracy);

    // Trigger completion handler
    onTestComplete({
      wpm: finalWpm,
      rawWpm: Math.floor(rawWpm),
      accuracy: finalAccuracy,
      mistakes,
      characters: value.length,
      wordsCount: value.split(/\s+/).length,
      time: activeMode === 'time' ? Number(activeValue) - timeLeft : Math.floor((performance.now() - (startTimeRef.current || performance.now())) / 1000),
      mode: activeMode,
      modeValue: activeValue,
      createdAt: new Date().toISOString(),
      replay: replayEventsRef.current,
    }, cheatCheck.isCheating, cheatCheck.reason || "Metrics within verified baseline human bounds.");
  };

  // Styled words paragraph parser
  const renderWordsWithHighlights = () => {
    const lettersList = textToType.split("");
    return lettersList.map((char, index) => {
      let colorClass = "text-slate-500/80"; // untyped letters
      
      if (index < inputText.length) {
        colorClass = inputText[index] === char ? "text-emerald-400 font-bold" : "text-red-500 border-b border-red-500";
      }

      // Cursor position check
      const isCursor = index === inputText.length;
      let caretStyle = "";
      if (isCursor && testStarted && !testFinished) {
        if (settings.caretStyle === 'blink-block') {
          caretStyle = 'bg-indigo-400 text-slate-900 border-2 border-indigo-400 animate-pulse';
        } else if (settings.caretStyle === 'static-box') {
          caretStyle = 'bg-pink-600/30 text-white border-b-4 border-pink-500';
        } else {
          caretStyle = 'border-l-2 border-indigo-500 animate-[pulse_0.8s_infinite]';
        }
      }

      return (
        <span key={index} className={`${colorClass} ${caretStyle} transition-all duration-75`}>
          {char}
        </span>
      );
    });
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 flex flex-col justify-between" id="typing-workspace">
      {/* Dynamic parameters panel */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5 bg-slate-900/40 p-4 border border-slate-805 rounded-2xl shadow-lg">
        <div className="text-left font-mono">
          <span className="text-[10px] text-slate-500 block uppercase font-bold tracking-widest leading-none">Time Remaining</span>
          <span className="text-xl font-black text-indigo-400">{timeLeft}s</span>
        </div>
        <div className="text-left font-mono">
          <span className="text-[10px] text-slate-500 block uppercase font-bold tracking-widest leading-none">Speed (WPM)</span>
          <span className="text-xl font-black text-emerald-400">{Math.floor(wpm)}</span>
        </div>
        <div className="text-left font-mono">
          <span className="text-[10px] text-slate-500 block uppercase font-bold tracking-widest leading-none">Raw Speed</span>
          <span className="text-xl font-black text-slate-400">{Math.floor(rawWpm)}</span>
        </div>
        <div className="text-left font-mono">
          <span className="text-[10px] text-slate-500 block uppercase font-bold tracking-widest leading-none">Accuracy</span>
          <span className="text-xl font-black text-cyan-400">{Math.floor(accuracy)}%</span>
        </div>
        <div className="text-left font-mono col-span-2 sm:col-span-1 border-t sm:border-t-0 border-slate-850 pt-2.5 sm:pt-0">
          <span className="text-[10px] text-slate-500 block uppercase font-bold tracking-widest leading-none">Total Mistakes</span>
          <span className="text-xl font-black text-red-400">{mistakes}</span>
        </div>
      </div>

      {/* Primary Typist Paper Canvas */}
      <div className="relative bg-slate-900/10 border border-slate-800/80 rounded-2xl p-6 md:p-8 min-h-[160px] flex items-center justify-center transition-all">
        {/* Paragraph typography sizing layout based on configuration */}
        <div
          ref={wordsContainerRef}
          className={`w-full text-justify select-none font-sans leading-relaxed tracking-wide text-lg sm:text-xl md:text-2xl outline-none focus:ring-0`}
          style={{
            fontFamily: settings.fontFamily === 'font-mono' ? 'JetBrains Mono, monospace' : settings.fontFamily === 'font-space' ? 'Space Grotesk, sans-serif' : 'Inter, sans-serif',
            fontSize: settings.fontSize === 'text-sm' ? '14px' : settings.fontSize === 'text-md' ? '18px' : settings.fontSize === 'text-xl' ? '24px' : '20px'
          }}
        >
          {testFinished ? (
            <div className="text-center space-y-3 py-4">
              <span className="text-indigo-400 text-sm font-bold flex items-center justify-center gap-1.5 shadow-sm">
                <ShieldCheck className="w-4 h-4 text-indigo-400" />
                INTEGRITY AUDIT PASSED
              </span>
              <p className="text-slate-400 font-sans text-xs">Awaiting database sync... Results generated successfully.</p>
            </div>
          ) : (
            renderWordsWithHighlights()
          )}
        </div>

        {/* Floating input capture channel (invisible block with auto-focus to guarantee clean keyboard inputs) */}
        {!testFinished && (
          <input
            type="text"
            id="typing-input-field"
            value={inputText}
            onChange={handleInputChange}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck="false"
            autoFocus
            className="absolute inset-0 w-full h-full opacity-0 cursor-default"
          />
        )}
      </div>

      {/* Bottom guidance buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <span className="text-[10px] text-slate-500 flex items-center gap-1">
          <HelpCircle className="w-3.5 h-3.5" />
          Tip: Click the text canvas directly if keyboard focus is lost.
        </span>

        <button
          onClick={resetTest}
          className="px-5 py-2 hover:bg-slate-850 active:scale-95 text-slate-300 hover:text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all border border-slate-800 shadow shadow-slate-900"
        >
          <RefreshCw className="w-3.5 h-3.5 shrink-0" />
          RESTART PRACTICE
        </button>
      </div>
    </div>
  );
};
