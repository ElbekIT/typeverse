import React, { useState, useEffect, useRef } from 'react';
import { Play, RotateCcw, AlertTriangle, ShieldCheck, Waves } from 'lucide-react';
import { Theme, CaretStyle, Language, ReplayAction } from '../types';

interface TypingAreaProps {
  theme: Theme;
  caretStyle: CaretStyle;
  fontSize: string;
  soundEnabled: boolean;
  language: Language;
  onFinish: (wpm: number, accuracy: number, replay: ReplayAction[], antiCheatFlagged: boolean, reason?: string) => void;
  ghostReplay?: ReplayAction[];
  ghostName?: string;
}

// Standalone generated text sets
const TEXTS: Record<Language, string[]> = {
  [Language.ENGLISH]: [
    "the quick brown fox jumps over the lazy dog",
    "developer focus comes from simple execution and clean design systems",
    "typing is the foundational link between creative thoughts and concrete software code",
    "artificial intelligence thrives when given specific objectives and elegant constraints",
    "high contrast display typography builds an instant rhythmic connection with viewers",
    "beautiful negative space defines standard layouts with calm minimalist aesthetic structures",
    "consistency outperforms raw intensity across every developmental and athletic pursuit",
    "always search for the underlying principles instead of blindly copying patterns"
  ],
  [Language.UZBEK]: [
    "tezkor oq tulki dangasa kuchuk ustidan sakrab otdi",
    "dasturchi diqqati oddiy bajarish va toza dizayn tizimlaridan kelib chiqadi",
    "yozish ijodiy fikrlar va aniq dasturiy kodlar ortasidagi poydevor lanjlikdir",
    "suniy intellekt aniq maqsadlar va oqilona cheklovlar berilganda rivojlanadi",
    "katta kontrastli displey tipografiyasi tomoshabinlar bilan tezkor boglanish yaratadi",
    "gozal salbiy makon barqaror tartiblarni xotirjam minimalist estetika bilan belgilaydi"
  ],
  [Language.TURKISH]: [
    "hizli kahverengi tilki tembel kopegin uzerinden Atlar",
    "yazilimci odaklanmasi basit yurutme ve temiz tasarim sistemlerinden gelir",
    "yazma becerisi yaratici dusunceler ve somut kod arasindaki temel baglantidir",
    "yapay zeka belirli hedefler ve zarif kisitlamalar verildiginde gelisir",
    "yuksek kontrastli ekran tipografisi izleyicilerle aninda ritmik bag kurar"
  ],
  [Language.RUSSIAN]: [
    "быстрая бурая лиса прыгает через ленивую собаку",
    "фокус разработчика исходит из простого исполнения и чистых систем дизайна",
    "печать это фундаментальная связь между творческими мыслями и кодом программы",
    "искусственный интеллект процветает при задании конкретных целей и ограничений",
    "красивое негативное пространство определяет макеты в минималистичном стиле"
  ]
};

export default function TypingArea({
  theme,
  caretStyle,
  fontSize,
  soundEnabled,
  language,
  onFinish,
  ghostReplay,
  ghostName
}: TypingAreaProps) {
  const [duration, setDuration] = useState<15 | 30 | 60 | 120>(15);
  const [text, setText] = useState('');
  const [typedText, setTypedText] = useState('');
  const [isActive, setIsActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);

  // States for ghost mode
  const [ghostTypedLength, setGhostTypedLength] = useState(0);

  // Stats arrays for Anti-cheat
  const keyDelaysRef = useRef<number[]>([]);
  const lastKeyPressTimeRef = useRef<number>(0);
  const replayActionsRef = useRef<ReplayAction[]>([]);
  const startTimeRef = useRef<number>(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Synthesize sound
  const playClickSound = (isSpace = false) => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isSpace ? 150 : 600 + Math.random() * 400, ctx.currentTime);

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch (e) {
      console.warn('Audio Context failed to start', e);
    }
  };

  // Setup text
  const resetTest = () => {
    const list = TEXTS[language] || TEXTS[Language.ENGLISH];
    const item = list[Math.floor(Math.random() * list.length)];
    setText(item);
    setTypedText('');
    setIsActive(false);
    setTimeLeft(duration);
    setWpm(0);
    setAccuracy(100);
    setGhostTypedLength(0);
    keyDelaysRef.current = [];
    replayActionsRef.current = [];
    lastKeyPressTimeRef.current = 0;
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  useEffect(() => {
    resetTest();
  }, [language, duration]);

  // Main timer tick
  useEffect(() => {
    let interval: any = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            handleTestComplete();
            return 0;
          }
          return prev - 1;
        });

        // Run live ghost state update
        if (ghostReplay && ghostReplay.length > 0) {
          const elapsedTime = Date.now() - startTimeRef.current;
          // Find closest ghost action up to elapsedTime
          let actionIndex = 0;
          for (let i = 0; i < ghostReplay.length; i++) {
            if (ghostReplay[i].time <= elapsedTime) {
              actionIndex = i;
            } else {
              break;
            }
          }
          const action = ghostReplay[actionIndex];
          if (action) {
            setGhostTypedLength(action.index + 1);
          }
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, ghostReplay]);

  // Handle keyboard inputs
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (timeLeft === 0) return;

    if (!isActive) {
      setIsActive(true);
      startTimeRef.current = Date.now();
      lastKeyPressTimeRef.current = Date.now();
    }

    const now = Date.now();
    const delay = now - lastKeyPressTimeRef.current;
    if (lastKeyPressTimeRef.current > 0 && e.key.length === 1) {
      keyDelaysRef.current.push(delay);
    }
    lastKeyPressTimeRef.current = now;

    // SFX
    playClickSound(e.key === ' ');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    // Don't let inputs go past initial text length
    if (val.length > text.length) return;

    const timeDiff = startTimeRef.current ? Date.now() - startTimeRef.current : 0;

    let actionType: 'input' | 'delete' | 'correct' | 'error' = 'input';
    const lastChar = val[val.length - 1] || '';

    if (val.length < typedText.length) {
      actionType = 'delete';
    } else {
      const expectedChar = text[val.length - 1];
      actionType = lastChar === expectedChar ? 'correct' : 'error';
    }

    // Save replay action
    replayActionsRef.current.push({
      char: lastChar,
      time: timeDiff,
      type: actionType,
      index: val.length - 1
    });

    setTypedText(val);

    // Live tracking calculation
    // WPM = (chars / 5) / (seconds / 60)
    const elapsedSeconds = (Date.now() - startTimeRef.current) / 1000;
    if (elapsedSeconds > 0) {
      const correctChars = val.split('').filter((c, idx) => c === text[idx]).length;
      const wpmCalc = Math.round((correctChars / 5) / (elapsedSeconds / 60));
      setWpm(wpmCalc || 0);

      const accCalc = Math.round((correctChars / val.length) * 100) || 100;
      setAccuracy(accCalc);
    }

    // Finished text early
    if (val.length === text.length) {
      handleTestComplete(val);
    }
  };

  const handleTestComplete = (currentVal?: string) => {
    setIsActive(false);
    const finalVal = currentVal !== undefined ? currentVal : typedText;
    const finalTime = startTimeRef.current ? (Date.now() - startTimeRef.current) / 1000 : duration;

    // Calculate final metrics
    const correctChars = finalVal.split('').filter((c, idx) => c === text[idx]).length;
    const finalWpm = Math.round((correctChars / 5) / (finalTime / 60)) || 0;
    const finalAccuracy = Math.round((correctChars / (finalVal.length || 1)) * 100) || 100;

    // Run Advanced Anti-Cheat rules
    const delays = keyDelaysRef.current;
    let antiCheatFlagged = false;
    let reason = '';

    if (finalWpm > 240) {
      antiCheatFlagged = true;
      reason = `Impossible typing speed index recorded: ${finalWpm} WPM.`;
    } else if (delays.length > 5) {
      // 1. Uniform Delays Check (Macros / Bots)
      // Natural typing delay standard deviation should be > 10ms
      const mean = delays.reduce((a, b) => a + b, 0) / delays.length;
      const variance = delays.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / delays.length;
      const stdDev = Math.sqrt(variance);

      // 2. Impossible Reaction Times (Reaction to first character or space < 5ms)
      const instantReactionTimes = delays.filter(d => d < 4);

      if (stdDev < 5) {
        antiCheatFlagged = true;
        reason = `Highly uniform key latency rhythm: variance ${stdDev.toFixed(2)}ms (Emulated profile behavior).`;
      } else if (instantReactionTimes.length > 3) {
        antiCheatFlagged = true;
        reason = `Extremely raw response delay under 4ms detected ${instantReactionTimes.length} times (Script/macro emulations).`;
      }
    }

    onFinish(finalWpm, finalAccuracy, replayActionsRef.current, antiCheatFlagged, reason);
  };

  const focusInput = () => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const fontStyle = `font-mono ${
    fontSize === 'xs' ? 'text-sm' :
    fontSize === 'sm' ? 'text-base' :
    fontSize === 'md' ? 'text-lg md:text-xl' :
    fontSize === 'lg' ? 'text-xl md:text-2xl' :
    'text-2xl md:text-3xl'
  } leading-relaxed`;

  // Dynamic caret tailwind styles helper
  const getCaretColorClass = () => {
    if (theme === Theme.CYBERPUNK) return 'bg-yellow-400 text-yellow-400';
    if (theme === Theme.NORD) return 'bg-blue-400 text-blue-400';
    if (theme === Theme.SERIKA_DARK) return 'bg-amber-500 text-amber-500';
    return 'bg-emerald-400 text-emerald-400';
  };

  return (
    <div className="w-full" ref={containerRef}>
      {/* Top Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 text-sm text-gray-400 border-b border-gray-800 pb-4">
        <div className="flex gap-2 p-1 bg-black/30 rounded-lg">
          {([15, 30, 60, 120] as const).map((d) => (
            <button
              id={`duration-btn-${d}`}
              key={d}
              onClick={() => {
                if (!isActive) {
                  setDuration(d);
                  setTimeLeft(d);
                }
              }}
              disabled={isActive}
              className={`px-3 py-1 rounded-md transition-colors ${
                duration === d ? 'bg-neutral-800 text-white font-medium' : 'hover:text-white'
              }`}
            >
              {d}s
            </button>
          ))}
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 text-xs bg-emerald-950/20 px-3 py-1.5 rounded-full border border-emerald-900/30 text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Anti-Cheat Shield Active</span>
          </div>
          {ghostReplay && (
            <div className="flex items-center gap-1.5 text-xs text-purple-400 bg-purple-950/20 px-3 py-1.5 rounded-full border border-purple-900/30">
              <Waves className="w-3.5 h-3.5 anim-pulse" />
              <span>Ghost: {ghostName || 'Personal Best'}</span>
            </div>
          )}
        </div>
      </div>

      {/* Typing Container */}
      <div
        id="typing-box"
        onClick={focusInput}
        className="relative bg-black/40 border border-neutral-800 rounded-xl p-6 min-h-[160px] cursor-text focus-within:border-neutral-700 transition"
      >
        {/* Transparent Input overlay */}
        <input
          id="hidden-type-input"
          ref={inputRef}
          type="text"
          value={typedText}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          disabled={timeLeft === 0}
          className="absolute inset-0 w-full h-full opacity-0 cursor-text pointer-events-auto"
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
        />

        {/* Display Text Characters */}
        <div className={`${fontStyle} tracking-wide select-none transition-all`}>
          {text.split('').map((char, index) => {
            let color = 'text-gray-500';
            let isCurrent = index === typedText.length;
            let isGhost = index === ghostTypedLength;

            if (index < typedText.length) {
              color = typedText[index] === char ? 'text-neutral-200' : 'text-rose-500 underline';
            }

            return (
              <span key={index} className="relative inline">
                {/* Visual cursor render */}
                {isCurrent && timeLeft > 0 && caretStyle !== CaretStyle.HIDDEN && (
                  <span
                    className={`absolute bottom-0 left-0 w-0.5 animate-pulse ${
                      caretStyle === CaretStyle.BLOCK ? 'w-[1ch] opacity-50 bg-emerald-400/50' :
                      caretStyle === CaretStyle.UNDERLINE ? 'h-0.5 w-[1ch] bg-emerald-400' :
                      'h-[1.2em] w-0.5 bg-emerald-400'
                    }`}
                    style={{ bottom: caretStyle === CaretStyle.UNDERLINE ? '0' : '0.1em' }}
                  />
                )}
                {/* Ghost cursor rendering */}
                {isGhost && ghostReplay && (
                  <span
                    className="absolute -top-6 left-0 text-[10px] bg-purple-600/90 text-white font-mono px-1 rounded animate-bounce shadow"
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    👻 {ghostName || 'Ghost'}
                  </span>
                )}
                <span className={color}>{char}</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Live Stats */}
      <div className="flex items-center justify-between mt-6">
        <button
          id="reset-test-btn"
          onClick={resetTest}
          className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-gray-300 font-medium px-4 py-2.5 rounded-xl transition"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Restart Test</span>
        </button>

        <div className="flex items-center gap-8">
          <div className="text-right">
            <span className="text-xs text-gray-500 block uppercase">WPM</span>
            <span id="live-wpm" className="text-3xl font-extrabold text-neutral-100 font-mono">{wpm}</span>
          </div>
          <div className="text-right">
            <span className="text-xs text-gray-500 block uppercase">Accuracy</span>
            <span id="live-accuracy" className="text-3xl font-extrabold text-neutral-100 font-mono">{accuracy}%</span>
          </div>
          <div className="text-right">
            <span className="text-xs text-gray-500 block uppercase">Time Left</span>
            <span id="time-left" className="text-3xl font-extrabold text-emerald-400 font-mono">{timeLeft}s</span>
          </div>
        </div>
      </div>
    </div>
  );
}
