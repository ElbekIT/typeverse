/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Timer, RefreshCw, Volume2, Sparkles, AlertCircle, CheckCircle, Flame, Target } from 'lucide-react';
import { TypingStats, TypingMode, UserProfile } from '../types';
import { generateWords, generateParagraph } from './CustomTextGenerator';
import { audioEngine } from './AudioEngine';
import { antiCheat } from './AntiCheatEngine';
import { localStore } from '../lib/firebase';

interface TypingEngineProps {
  currentUser: UserProfile;
  onTestComplete: (stats: TypingStats) => void;
  preferredLanguage?: string;
  caretStyle?: 'line' | 'block' | 'underline' | 'none';
  soundType?: 'mechanical' | 'bubble' | 'click' | 'none';
  soundVolume?: number;
}

export default function TypingEngine({
  currentUser,
  onTestComplete,
  preferredLanguage = 'english',
  caretStyle = 'line',
  soundType = 'mechanical',
  soundVolume = 0.5
}: TypingEngineProps) {
  // Config state
  const [mode, setMode] = useState<TypingMode>('time');
  const [modeValue, setModeValue] = useState<number>(30); // default 30s or 25 words

  // Text logic
  const [rawText, setRawText] = useState<string>('');
  const [wordsList, setWordsList] = useState<string[]>([]);
  const [inputVal, setInputVal] = useState<string>('');
  
  // Game states
  const [isActive, setIsActive] = useState<boolean>(false);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [startTime, setStartTime] = useState<number>(0);
  
  // Historical stats tracking for graphing
  const [wpmHistory, setWpmHistory] = useState<number[]>([]);
  const [accHistory, setAccHistory] = useState<number[]>([]);

  // Detailed telemetry metrics
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [incorrectCount, setIncorrectCount] = useState<number>(0);
  const [extraCount, setExtraCount] = useState<number>(0);
  const [keypressCount, setKeypressCount] = useState<number>(0);
  const [errorHeatmap, setErrorHeatmap] = useState<Record<string, number>>({});
  const [errorsByChar, setErrorsByChar] = useState<Record<string, number>>({});
  
  // Internal tracking variables
  const inputRef = useRef<HTMLInputElement>(null);
  const intervalRef = useRef<any>(null);

  useEffect(() => {
    // Configure audio engine volume & type
    audioEngine.setVolume(soundVolume);
    audioEngine.setSoundType(soundType);
  }, [soundType, soundVolume]);

  // Restart trigger when mode, language, or values change
  useEffect(() => {
    resetTest();
  }, [mode, modeValue, preferredLanguage]);

  const resetTest = () => {
    setIsActive(false);
    setIsFinished(false);
    setInputVal('');
    setWpmHistory([]);
    setAccHistory([]);
    setCorrectCount(0);
    setIncorrectCount(0);
    setExtraCount(0);
    setKeypressCount(0);
    setErrorHeatmap({});
    setErrorsByChar({});
    antiCheat.reset();

    // Generate test letters
    let text = "";
    if (mode === 'time') {
      text = generateWords(preferredLanguage, 120);
      setTimeLeft(modeValue);
    } else {
      text = generateWords(preferredLanguage, modeValue);
      setTimeLeft(0);
    }
    setRawText(text);
    setWordsList(text.split(" "));
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  const handleFocusClick = () => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const incomingChar = value[value.length - 1];

    if (isFinished) return;

    // Trigger audio feed on keystrokes
    if (value.length > inputVal.length) {
      const isSpace = incomingChar === ' ';
      const targetChar = rawText[value.length - 1];
      const isError = incomingChar !== targetChar;
      
      audioEngine.playKeySound(isSpace, isError);
      antiCheat.recordKeypress(false);
      setKeypressCount(prev => prev + 1);

      if (isError && incomingChar) {
        // Track key coordinate to plot precision layout
        setErrorHeatmap(prev => ({
          ...prev,
          [incomingChar.toLowerCase()]: (prev[incomingChar.toLowerCase()] || 0) + 1
        }));
        if (targetChar) {
          setErrorsByChar(prev => ({
            ...prev,
            [targetChar.toLowerCase()]: (prev[targetChar.toLowerCase()] || 0) + 1
          }));
        }
      }
    } else {
      // Detected backspace
      antiCheat.recordKeypress(true);
    }

    // Initialize clock when first letter is types
    if (!isActive && value.length > 0) {
      setIsActive(true);
      setStartTime(Date.now());
      startInterval();
    }

    // Process exact char matching
    let correct = 0;
    let incorrect = 0;
    for (let i = 0; i < value.length; i++) {
      if (value[i] === rawText[i]) {
        correct++;
      } else {
        incorrect++;
      }
    }

    setCorrectCount(correct);
    setIncorrectCount(incorrect);
    setInputVal(value);

    // End condition for Word Limit Mode
    if (mode === 'words' && value.length >= rawText.length) {
      endTest(value, correct, incorrect);
    }
  };

  const startInterval = () => {
    let elapsed = 0;
    if (intervalRef.current) clearInterval(intervalRef.current);
    
    intervalRef.current = setInterval(() => {
      elapsed += 1;
      
      // Calculate real-time stats
      const currentInput = inputRef.current?.value || '';
      const currentCorrect = Array.from(currentInput).filter((c, idx) => c === rawText[idx]).length;
      
      // Standard typing calculation: 1 word = 5 characters
      const timeTakenSec = elapsed;
      const currentWpm = timeTakenSec > 0 ? Math.round((currentCorrect / 5) / (timeTakenSec / 60)) : 0;
      const acc = currentInput.length > 0 ? parseFloat(((currentCorrect / currentInput.length) * 100).toFixed(1)) : 100;
      
      setWpmHistory(prev => [...prev, currentWpm]);
      setAccHistory(prev => [...prev, acc]);

      if (mode === 'time') {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(intervalRef.current);
            endTest(currentInput, currentCorrect, currentInput.length - currentCorrect);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
  };

  const endTest = (finalInput: string, correct: number, incorrect: number) => {
    setIsActive(false);
    setIsFinished(true);
    if (intervalRef.current) clearInterval(intervalRef.current);

    const timeTaken = mode === 'time' ? modeValue : Math.max(1, Math.round((Date.now() - startTime) / 1000));
    
    // Accurate speed computations
    const finalWpm = Math.round((correct / 5) / (timeTaken / 60)) || 0;
    const finalRawWpm = Math.round((finalInput.length / 5) / (timeTaken / 60)) || 0;
    const finalAccuracy = finalInput.length > 0 ? parseFloat(((correct / finalInput.length) * 100).toFixed(1)) : 100;

    const stats: TypingStats = {
      wpm: finalWpm,
      rawWpm: finalRawWpm,
      accuracy: finalAccuracy,
      correctChars: correct,
      incorrectChars: incorrect,
      extraChars: extraCount,
      missedChars: Math.max(0, rawText.length - finalInput.length),
      totalKeypresses: keypressCount || finalInput.length,
      timeTaken,
      mode,
      modeValue,
      wpmHistory: wpmHistory.length > 0 ? wpmHistory : [finalWpm],
      accuracyHistory: accHistory.length > 0 ? accHistory : [finalAccuracy],
      errorsByChar: errorsByChar,
      heatmap: errorHeatmap,
    };

    // Verify Anti Cheat telemetry
    const audit = antiCheat.analyze(finalWpm, finalAccuracy, currentUser.username, currentUser.uid);
    if (audit.isCheat) {
      stats.wpm = Math.min(stats.wpm, 42); // limit malicious stats
      stats.accuracy = Math.min(stats.accuracy, 80);
      
      // Log cheating alert to database
      const systemLogAlert = {
        id: 'cheat_' + Date.now(),
        uid: currentUser.uid,
        username: currentUser.username,
        testWpm: finalWpm,
        testAccuracy: finalAccuracy,
        reason: audit.reason,
        timestamp: new Date().toISOString(),
        correctChars: correct,
        keyDelaysStdDev: audit.metrics.keyDelaysStdDev || 0
      };
      
      localStore.addCheatLog(systemLogAlert);
      
      // Auto sanction/caution warning message
      localStore.addNotification({
        id: 'warning_' + Date.now(),
        recipientUid: currentUser.uid,
        type: 'warning',
        title: 'Anti-Cheat Advisory Warning',
        message: audit.reason,
        createdAt: new Date().toISOString(),
        read: false
      });
    }

    audioEngine.playSuccessChime();
    onTestComplete(stats);
  };

  // Render text helper to display elegant mechanical green styling
  const renderLetters = () => {
    return Array.from(rawText).map((char, index) => {
      let letterClass = 'text-slate-500 transition-colors duration-150'; // untyped
      let isCurrent = index === inputVal.length;

      if (index < inputVal.length) {
        if (inputVal[index] === char) {
          letterClass = 'text-emerald-400 font-medium drop-shadow-[0_0_4px_rgba(52,211,153,0.15)]'; // correct
        } else {
          letterClass = 'text-rose-500 border-b border-rose-500/50 bg-rose-500/5'; // error
        }
      }

      return (
        <span key={index} className="relative inline font-mono text-xl sm:text-2xl tracking-normal">
          {isCurrent && (
            <motion.span
              layoutId="cursor"
              className={`absolute top-1 bottom-1 w-[2.5px] bg-emerald-400 ${
                caretStyle === 'block' ? 'w-[14px] bg-emerald-500/45' : ''
              } ${caretStyle === 'underline' ? 'h-[3px] top-auto bottom-0 w-full' : ''}`}
              animate={{ opacity: [1, 0.2, 1] }}
              transition={{ repeat: Infinity, duration: 0.9, ease: 'easeInOut' }}
            />
          )}
          {char}
        </span>
      );
    });
  };

  return (
    <div className="w-full space-y-6">
      {/* Settings Selector bar above the engine layout */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800/60 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            id="mode-time"
            onClick={() => { setMode('time'); setModeValue(30); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
              mode === 'time' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Time Limit
          </button>
          <button
            id="mode-words"
            onClick={() => { setMode('words'); setModeValue(25); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
              mode === 'words' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Word Count
          </button>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'time' ? (
            [15, 30, 60, 120].map(val => (
              <button
                key={val}
                id={`time-val-${val}`}
                onClick={() => setModeValue(val)}
                className={`w-10 h-8 rounded-lg text-xs font-mono font-medium transition-all ${
                  modeValue === val ? 'bg-slate-700 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {val}s
              </button>
            ))
          ) : (
            [10, 25, 50, 100].map(val => (
              <button
                key={val}
                id={`words-val-${val}`}
                onClick={() => setModeValue(val)}
                className={`w-10 h-8 rounded-lg text-xs font-mono font-medium transition-all ${
                  modeValue === val ? 'bg-slate-700 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {val}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Main interactive board */}
      <div
        id="typing-field"
        onClick={handleFocusClick}
        className="w-full relative min-h-48 bg-slate-950 p-8 rounded-2xl border border-slate-800 hover:border-slate-700/80 transition-all shadow-xl hover:shadow-emerald-500/[0.01] cursor-pointer"
      >
        <input
          id="hidden-typed-input"
          ref={inputRef}
          type="text"
          value={inputVal}
          onChange={handleInputChange}
          autoComplete="off"
          autoCapitalize="none"
          className="absolute inset-0 w-full h-full opacity-0 cursor-default"
          placeholder="Start typing..."
        />

        {/* HUD Stats */}
        <div className="absolute top-4 right-6 flex items-center gap-4 text-xs font-mono text-slate-400">
          {isActive && (
            <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              LIVE TEST ACTIVE
            </div>
          )}

          <div className="flex items-center gap-1">
            <Timer className="h-4 w-4 text-slate-500" />
            <span className="text-slate-300 font-bold text-sm">
              {mode === 'time' ? `${timeLeft}s` : `${inputVal.length}/${rawText.length}`}
            </span>
          </div>
        </div>

        {/* Text Area display layout */}
        <div className="leading-relaxed leading-8 sm:leading-10 select-none overflow-hidden max-h-40 break-words mt-4">
          {renderLetters()}
        </div>

        {/* Blur focus shield */}
        <AnimatePresence>
          {!isActive && inputVal.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] rounded-2xl pointer-events-none"
            >
              <div className="bg-slate-900 border border-slate-800/80 px-5 py-3 rounded-xl shadow-lg flex items-center gap-3">
                <Sparkles className="h-4 w-4 text-emerald-400" />
                <span className="text-xs text-slate-300 font-semibold uppercase tracking-wider">
                  Click inside board area to start typing
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Controller Actions bar */}
      <div className="flex items-center justify-center p-2">
        <button
          id="btn-restart-engine"
          onClick={resetTest}
          className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 hover:text-emerald-400 transition-all text-xs font-mono font-semibold flex items-center gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          Reset Calibration
        </button>
      </div>
    </div>
  );
}
