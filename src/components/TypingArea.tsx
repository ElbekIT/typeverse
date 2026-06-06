import React, { useState, useEffect, useRef } from 'react';
import { Play, RotateCcw, AlertTriangle, ShieldCheck, Waves, Info, HelpCircle, Award, CheckCircle2, ChevronRight, Keyboard } from 'lucide-react';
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

// Extensive, highly curated vocabularies of 120+ words for rich scrolling typing experience
const VOCABULARY: Record<Language, string[]> = {
  [Language.ENGLISH]: [
    "the", "be", "to", "of", "and", "a", "in", "that", "have", "i", "it", "for", "not", "on", "with", "he", "as", "you", "do", "at",
    "this", "but", "his", "by", "from", "they", "we", "say", "her", "she", "or", "an", "will", "my", "one", "all", "would", "there",
    "their", "what", "so", "up", "out", "if", "about", "who", "get", "which", "go", "me", "when", "make", "can", "like", "time", "no",
    "just", "him", "know", "take", "people", "into", "year", "your", "good", "some", "could", "them", "see", "other", "than", "then",
    "now", "look", "only", "come", "its", "over", "think", "also", "back", "after", "use", "two", "how", "our", "work", "first", "well",
    "way", "even", "new", "want", "because", "any", "these", "give", "day", "most", "us", "code", "programming", "software", "developer",
    "computer", "system", "algorithm", "design", "interface", "server", "data", "database", "network", "security", "engine", "execution",
    "online", "application", "compile", "terminal", "output", "input", "variable", "function", "array", "object", "string", "number",
    "boolean", "class", "react", "state", "effect", "render", "context", "style", "theme", "layout", "flexbox", "grid", "pixel", "vector",
    "clean", "solid", "focus", "logic", "syntax", "parse", "binary", "source", "library", "module", "import", "export", "package", "query",
    "index", "matrix", "cloud", "api", "token", "auth", "session", "cache", "latency", "protocol", "frame"
  ],
  [Language.UZBEK]: [
    "va", "u", "bu", "shuningdek", "bilan", "uchun", "ham", "barcha", "bir", "emas", "yana", "esa", "agar", "lekin", "ammo", "biroq",
    "dastur", "kod", "tizim", "kompyuter", "dasturchi", "ish", "vaqt", "yangi", "katta", "kichik", "tez", "sekin", "togri", "notogri",
    "ozbek", "dunyo", "hayot", "inson", "fikr", "bilim", "maqsad", "chegara", "tahlil", "ijod", "son", "soz", "yozish", "oqish", "oyin",
    "goyalar", "amaliyot", "loyixa", "tarmoq", "sayt", "foydalanuvchi", "sahifa", "aks-sado", "ulanish", "tarjimon", "lugat", "ozbekiston",
    "toshkent", "samarqand", "buxoro", "xorazm", "ilm-fan", "universitet", "maktab", "ustoz", "shogird", "kitob", "daftar", "qalam", "yurak",
    "yulduz", "quyosh", "oy", "osmon", "bulut", "yomgir", "tinchlik", "dost", "dostlik", "oila", "vatan", "mehnat", "baxt", "orzu", "umid",
    "shon-sharaf", "galaba", "matonat", "jasorat", "ijodkorlik", "mukofot"
  ],
  [Language.TURKISH]: [
    "bir", "ve", "bu", "icin", "ile", "o", "da", "de", "gibi", "daha", "cok", "ise", "kadar", "ama", "hic", "her", "yazilim", "kod",
    "sistem", "bilgisayar", "gelistirici", "is", "zaman", "yeni", "buyuk", "kucuk", "hizli", "yavas", "dogru", "yanlis", "turk", "turkiye",
    "dunya", "hayat", "insan", "fikir", "bilgi", "hedef", "sinir", "analiz", "yazmak", "okumak", "oyun", "tasarim", "arayuz", "sunucu",
    "veri", "veritabani", "ag", "guvenlik", "motor", "calisma", "cevrimiici", "uygulama", "derlemek", "cikti", "girdi", "degisken", "fonksiyon",
    "dizi", "nesne", "sinif", "durum", "etki", "bilesen", "baglam", "tarz", "tema", "duzen", "mantik", "kaynak", "kutuphane", "modul",
    "ithal", "ihrac", "paket", "sorgu", "dizin", "bulut", "belge", "protokol", "surec", "hizmet"
  ],
  [Language.RUSSIAN]: [
    "и", "в", "во", "не", "что", "он", "на", "я", "с", "со", "как", "а", "то", "все", "она", "так", "его", "но", "да", "ты", "к",
    "ко", "у", "же", "вы", "за", "бы", "по", "только", "ее", "мне", "было", "вот", "от", "меня", "еще", "о", "об", "из", "ему", "им",
    "код", "программа", "разработчик", "компьютер", "система", "алгоритм", "дизайн", "интерфейс", "сервер", "данные", "сеть", "безопасность",
    "движок", "исполнение", "онлайн", "приложение", "компиляция", "терминал", "вывод", "ввод", "переменная", "функция", "массив", "объект",
    "строка", "число", "класс", "состояние", "эффект", "контекст", "стиль", "тема", "макет", "логика", "синтаксис", "анализ", "бинарный",
    "источник", "библиотека", "модуль", "импорт", "экспорт", "пакет", "запрос", "индекс", "облако", "токен", "авторизация", "сессия",
    "кэш", "задержка", "протокол"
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
  // Test Options
  const [testMode, setTestMode] = useState<'time' | 'words'>('time');
  const [duration, setDuration] = useState<15 | 30 | 60 | 120>(15);
  const [wordsLimit, setWordsLimit] = useState<10 | 25 | 50 | 100>(25);

  // Core Word Engine States
  const [words, setWords] = useState<string[]>([]);
  const [typedWords, setTypedWords] = useState<string[]>(['']);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);

  // Active Live Running States
  const [isActive, setIsActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [isFocused, setIsFocused] = useState(true);

  // Live calculation stats
  const [liveWpm, setLiveWpm] = useState(0);
  const [liveRawWpm, setLiveRawWpm] = useState(0);
  const [liveAccuracy, setLiveAccuracy] = useState(100);

  // Timeline tracking for results charting
  const [wpmTimeline, setWpmTimeline] = useState<{ second: number; wpm: number; errors: number }[]>([]);
  const [currentSecondErrors, setCurrentSecondErrors] = useState(0);

  // End of test finalized stats view state
  const [results, setResults] = useState<{
    wpm: number;
    rawWpm: number;
    accuracy: number;
    consistency: number;
    timeline: { second: number; wpm: number; errors: number }[];
    totalCharacters: number;
    errorCount: number;
    correctCount: number;
    mistypedKeys: string[];
    antiCheatFlagged: boolean;
    reason?: string;
  } | null>(null);

  // Refs for tracking timestamps and delay rhythms
  const keyDelaysRef = useRef<number[]>([]);
  const lastKeyPressTimeRef = useRef<number>(0);
  const replayActionsRef = useRef<ReplayAction[]>([]);
  const startTimeRef = useRef<number>(0);
  const rawCharacterCountRef = useRef<number>(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Synthesize custom sound wave clicks mimicking premium custom mechanical switches
  const playClickSound = (isSpace = false) => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Spaces have lower octave; characters random frequency spread for authentic tactile feel
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isSpace ? 150 : 550 + Math.random() * 300, ctx.currentTime);

      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.06);
    } catch (e) {
      console.warn('Audio synthesis failed', e);
    }
  };

  // Generate words and wipe old states
  const resetTest = () => {
    const vocab = VOCABULARY[language] || VOCABULARY[Language.ENGLISH];
    let generatedList: string[] = [];

    // Select suitable count based on modes
    const count = testMode === 'words' ? wordsLimit : 150;
    while (generatedList.length < count) {
      const idx = Math.floor(Math.random() * vocab.length);
      generatedList.push(vocab[idx]);
    }

    setWords(generatedList);
    setTypedWords(['']);
    setCurrentWordIndex(0);
    setIsActive(false);
    setTimeLeft(testMode === 'time' ? duration : 0);
    setLiveWpm(0);
    setLiveRawWpm(0);
    setLiveAccuracy(100);
    setTotalAttempts(0);
    setWpmTimeline([]);
    setCurrentSecondErrors(0);
    setResults(null);

    keyDelaysRef.current = [];
    replayActionsRef.current = [];
    lastKeyPressTimeRef.current = 0;
    startTimeRef.current = 0;
    rawCharacterCountRef.current = 0;

    if (inputRef.current) {
      inputRef.current.value = '';
    }
    setTimeout(() => focusInput(), 20);
  };

  // Run initial reset and mode updates
  useEffect(() => {
    resetTest();
  }, [language, testMode, duration, wordsLimit]);

  // Main game interval timer tick
  useEffect(() => {
    let timerInterval: any = null;
    if (isActive) {
      const startMs = startTimeRef.current || Date.now();
      timerInterval = setInterval(() => {
        const elapsedS = Math.round((Date.now() - startMs) / 1000);

        // Capture live second stats for dynamic graphing timelines
        const totalCharacters = rawCharacterCountRef.current;
        const currentWpm = Math.round((totalCharacters / 5) / (Math.max(elapsedS, 1) / 60));

        setWpmTimeline((prev) => [
          ...prev,
          { second: elapsedS, wpm: currentWpm, errors: currentSecondErrors }
        ]);
        setCurrentSecondErrors(0); // flush interval error tracker

        if (testMode === 'time') {
          setTimeLeft((prev) => {
            if (prev <= 1) {
              clearInterval(timerInterval);
              handleTestComplete();
              return 0;
            }
            return prev - 1;
          });
        } else {
          // Words mode tracks elapsed counting upwards
          setTimeLeft(elapsedS);
        }
      }, 1000);
    }

    return () => clearInterval(timerInterval);
  }, [isActive, testMode, duration, currentSecondErrors]);

  // Handle outside window blur
  useEffect(() => {
    const handleWindowClick = (e: MouseEvent) => {
      if (containerRef.current && containerRef.current.contains(e.target as Node)) {
        setIsFocused(true);
      } else {
        setIsFocused(false);
      }
    };
    window.addEventListener('click', handleWindowClick);
    return () => window.removeEventListener('click', handleWindowClick);
  }, []);

  // Shortcut key bindings (Tab or Escape for rapid resetting)
  useEffect(() => {
    const handleShortcuts = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        resetTest();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        resetTest();
      }
    };
    window.addEventListener('keydown', handleShortcuts);
    return () => window.removeEventListener('keydown', handleShortcuts);
  }, [testMode, duration, wordsLimit, language]);

  const focusInput = () => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
    setIsFocused(true);
  };

  // Process key strokes delay metrics
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // If completed or out of boundaries
    if (results) return;

    if (!isActive) {
      setIsActive(true);
      setIsFocused(true);
      startTimeRef.current = Date.now();
      lastKeyPressTimeRef.current = Date.now();
    }

    const now = Date.now();
    const delay = now - lastKeyPressTimeRef.current;
    if (lastKeyPressTimeRef.current > 0 && e.key.length === 1) {
      keyDelaysRef.current.push(delay);
    }
    lastKeyPressTimeRef.current = now;

    // SFX Trigger
    playClickSound(e.key === ' ');

    // Spaces boundary trigger
    if (e.key === ' ') {
      e.preventDefault();
      const currentTyped = typedWords[currentWordIndex] || '';

      // Skip to next word if current word is typed or attempting space
      if (currentTyped.length > 0) {
        if (currentWordIndex === words.length - 1) {
          handleTestComplete();
        } else {
          setTypedWords((prev) => [...prev, '']);
          setCurrentWordIndex((prev) => prev + 1);
          if (inputRef.current) inputRef.current.value = '';
        }
      }
    }

    // Advanced previous word jump-back deletions (Freedom backspacing)
    if (e.key === 'Backspace') {
      const currentTyped = typedWords[currentWordIndex] || '';
      if (currentTyped.length === 0 && currentWordIndex > 0) {
        e.preventDefault();
        const prevWordVal = typedWords[currentWordIndex - 1];
        setCurrentWordIndex((prev) => prev - 1);
        setTypedWords((prev) => prev.slice(0, -1));
        if (inputRef.current) inputRef.current.value = prevWordVal;
      }
    }
  };

  // Capture typed values
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (results) return;

    const val = e.target.value;
    const targetWord = words[currentWordIndex] || '';

    // Track attempts
    const isDeletions = val.length < (typedWords[currentWordIndex] || '').length;
    if (!isDeletions) {
      setTotalAttempts((prev) => prev + 1);
      rawCharacterCountRef.current += 1;
    }

    // Save state
    setTypedWords((prev) => {
      const copy = [...prev];
      copy[currentWordIndex] = val;
      return copy;
    });

    // Capture errors counters inside timeline
    const expectedChar = targetWord[val.length - 1] || '';
    const actualChar = val[val.length - 1] || '';
    const isError = expectedChar !== actualChar && !isDeletions;

    let decisionType: 'correct' | 'error' | 'delete' = 'correct';
    if (isDeletions) decisionType = 'delete';
    else if (isError) {
      decisionType = 'error';
      setCurrentSecondErrors((prev) => prev + 1);
    }

    replayActionsRef.current.push({
      char: actualChar,
      time: Date.now() - startTimeRef.current,
      type: decisionType,
      index: currentWordIndex * 10 + val.length
    });

    // Multi-metrics live computation
    const elapsedSeconds = (Date.now() - startTimeRef.current) / 1000;
    if (elapsedSeconds > 0.5) {
      // Calculate true characters
      let correctCharCount = 0;
      let totalTypedLetters = 0;

      typedWords.forEach((tw, wIdx) => {
        const target = words[wIdx] || '';
        totalTypedLetters += tw.length;
        for (let i = 0; i < tw.length; i++) {
          if (tw[i] === target[i]) {
            correctCharCount++;
          }
        }
      });

      // Include current input active character check
      for (let i = 0; i < val.length; i++) {
        if (val[i] === targetWord[i]) {
          correctCharCount++;
        }
      }

      const activeWpm = Math.round((correctCharCount / 5) / (elapsedSeconds / 60));
      setLiveWpm(activeWpm || 0);

      const activeRawWpm = Math.round((rawCharacterCountRef.current / 5) / (elapsedSeconds / 60));
      setLiveRawWpm(activeRawWpm || 0);

      const computedAcc = Math.round((correctCharCount / (rawCharacterCountRef.current || 1)) * 100);
      setLiveAccuracy(Math.min(100, Math.max(0, computedAcc)));
    }

    // Auto complete triggers in words modes
    if (testMode === 'words' && currentWordIndex === wordsLimit - 1 && val === targetWord) {
      handleTestComplete([...typedWords.slice(0, currentWordIndex), val]);
    }
  };

  // Evaluate complete records and anti-cheat rhythm signatures
  const handleTestComplete = (customTypedWords?: string[]) => {
    setIsActive(false);
    const targetSet = customTypedWords || typedWords;
    const finalElapsed = startTimeRef.current ? (Date.now() - startTimeRef.current) / 1000 : duration;

    // Advanced characters statistics
    let calculatedCorrect = 0;
    let calculatedErrors = 0;
    const mistypedKeysMap: Record<string, number> = {};

    targetSet.forEach((tw, wIdx) => {
      const original = words[wIdx] || '';
      for (let i = 0; i < Math.max(tw.length, original.length); i++) {
        if (tw[i] === original[i]) {
          calculatedCorrect++;
        } else {
          calculatedErrors++;
          const wrongKey = tw[i] || original[i] || 'space';
          if (wrongKey.length === 1) {
            mistypedKeysMap[wrongKey] = (mistypedKeysMap[wrongKey] || 0) + 1;
          }
        }
      }
    });

    const finalRawCharactersCount = rawCharacterCountRef.current || calculatedCorrect + calculatedErrors;
    const finalWpm = Math.round((calculatedCorrect / 5) / (finalElapsed / 60)) || 0;
    const finalRawWpm = Math.round((finalRawCharactersCount / 5) / (finalElapsed / 60)) || 0;
    const finalAccuracy = Math.round((calculatedCorrect / (finalRawCharactersCount || 1)) * 100) || 100;

    // Standard deviation checker for anti-cheat uniform latency flags (e.g. constant 120ms rhythm is bot/macros)
    const delays = keyDelaysRef.current;
    let antiCheatFlagged = false;
    let antiCheatReason = '';

    let rhythmConsistency = 100;

    if (finalWpm > 240) {
      antiCheatFlagged = true;
      antiCheatReason = `Abnormally high physical writing velocity recorded: ${finalWpm} WPM.`;
    } else if (delays.length > 8) {
      const mean = delays.reduce((a, b) => a + b, 0) / delays.length;
      const variance = delays.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / delays.length;
      const stdDev = Math.sqrt(variance);

      // Higher std deviation means natural typing swing. Under 3.5ms indicates mechanical robot macros emulation
      rhythmConsistency = Math.max(0, Math.round(100 - (stdDev / (mean || 1)) * 100));

      const rapidClicks = delays.filter((d) => d < 3.5);
      if (stdDev < 5) {
        antiCheatFlagged = true;
        antiCheatReason = `Impeccably perfect key latency interval variance: ${stdDev.toFixed(1)}ms. Bot profile flagged.`;
      } else if (rapidClicks.length > 5) {
        antiCheatFlagged = true;
        antiCheatReason = `Physical click velocity under 3ms triggered consecutively ${rapidClicks.length} times. Keyboard emulation.`;
      }
    }

    const mistypedKeysList = Object.entries(mistypedKeysMap)
      .sort((a, b) => b[1] - a[1])
      .map(([k]) => k.toUpperCase())
      .slice(0, 5);

    // Timeline padding
    const completeTimeline = wpmTimeline.length > 0 ? wpmTimeline : [{ second: 1, wpm: finalWpm, errors: calculatedErrors }];

    const payloadStats = {
      wpm: finalWpm,
      rawWpm: finalRawWpm,
      accuracy: Math.min(100, finalAccuracy),
      consistency: rhythmConsistency,
      timeline: completeTimeline,
      totalCharacters: finalRawCharactersCount,
      errorCount: calculatedErrors,
      correctCount: calculatedCorrect,
      mistypedKeys: mistypedKeysList,
      antiCheatFlagged,
      reason: antiCheatReason
    };

    setResults(payloadStats);

    // Send final payload up to central database in App.tsx
    onFinish(finalWpm, Math.min(100, finalAccuracy), replayActionsRef.current, antiCheatFlagged, antiCheatReason || undefined);
  };

  // Typography font scale maps sizes
  const fontStyleClass = `font-mono tracking-[0.03em] ${
    fontSize === 'xs' ? 'text-sm sm:text-base' :
    fontSize === 'sm' ? 'text-base sm:text-lg' :
    fontSize === 'md' ? 'text-lg sm:text-xl md:text-2xl' :
    fontSize === 'lg' ? 'text-xl sm:text-2xl md:text-3xl' :
    'text-2xl sm:text-3xl md:text-4xl'
  } leading-[1.8]`;

  // Colors variable mapping depending on themes
  const getThemeColors = () => {
    if (theme === Theme.CYBERPUNK) {
      return {
        bg: 'border-[#ead123]',
        textDim: 'text-yellow-800/60',
        textWhite: 'text-[#ead123] font-bold',
        themeHex: '#ead123',
        textErr: 'text-[#ca4754] underline bg-[#ca4754]/10 rounded',
        caretClass: 'bg-[#ead123]'
      };
    }
    if (theme === Theme.NORD) {
      return {
        bg: 'border-blue-900',
        textDim: 'text-[#4c566a]',
        textWhite: 'text-[#88c0d0] font-medium',
        themeHex: '#88c0d0',
        textErr: 'text-[#bf616a] underline bg-[#bf616a]/15 rounded',
        caretClass: 'bg-blue-400'
      };
    }
    if (theme === Theme.SERIKA_DARK) {
      return {
        bg: 'border-amber-800',
        textDim: 'text-[#646669]',
        textWhite: 'text-[#e2b714] font-medium',
        themeHex: '#e2b714',
        textErr: 'text-[#ca4754] underline bg-[#ca4754]/15 rounded',
        caretClass: 'bg-[#e2b714]'
      };
    }
    if (theme === Theme.MOUSTACHE) {
      return {
        bg: 'border-stone-800',
        textDim: 'text-neutral-600',
        textWhite: 'text-[#e0cfb1] font-semibold',
        themeHex: '#c4a482',
        textErr: 'text-[#e86a6a] underline bg-[#e86a6a]/15 rounded',
        caretClass: 'bg-[#c4a482]'
      };
    }
    // Default Carbon Minimal Dark
    return {
      bg: 'border-emerald-800/40',
      textDim: 'text-[#52525b]',
      textWhite: 'text-white border-b-none',
      themeHex: '#10b981',
      textErr: 'text-rose-500 underline bg-rose-550/10 rounded',
      caretClass: 'bg-emerald-400'
    };
  };

  const scheme = getThemeColors();

  // Custom SVGs vector drawing for Monkeytype-like charts
  const renderTimelineChart = (timelineData: { second: number; wpm: number; errors: number }[]) => {
    if (timelineData.length < 2) return null;

    const width = 640;
    const height = 180;
    const paddingLeft = 38;
    const paddingRight = 18;
    const paddingTop = 20;
    const paddingBottom = 26;

    const maxWpm = Math.max(...timelineData.map((d) => d.wpm), 80);
    const minWpm = 0;

    const getX = (sec: number) => {
      const maxSec = timelineData[timelineData.length - 1].second || 1;
      return paddingLeft + (sec / maxSec) * (width - paddingLeft - paddingRight);
    };

    const getY = (w: number) => {
      return height - paddingBottom - ((w - minWpm) / (maxWpm - minWpm)) * (height - paddingTop - paddingBottom);
    };

    // Construct curve paths coordinates
    let linePath = '';
    let areaPath = '';

    timelineData.forEach((pt, idx) => {
      const cx = getX(pt.second).toFixed(1);
      const cy = getY(pt.wpm).toFixed(1);
      if (idx === 0) {
        linePath += `M ${cx} ${cy}`;
        areaPath += `M ${cx} ${height - paddingBottom} L ${cx} ${cy}`;
      } else {
        linePath += ` L ${cx} ${cy}`;
        areaPath += ` L ${cx} ${cy}`;
      }
    });

    const last = timelineData[timelineData.length - 1];
    areaPath += ` L ${getX(last.second).toFixed(1)} ${height - paddingBottom} Z`;

    const ticks = [50, 100, 150].filter(t => t < maxWpm);
    if (ticks.length === 0) ticks.push(Math.round(maxWpm / 2), maxWpm);

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[180px] overflow-visible">
        <defs>
          <linearGradient id="chartGradientGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={scheme.themeHex} stopOpacity="0.25" />
            <stop offset="100%" stopColor={scheme.themeHex} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Dynamic Horizontal Grids */}
        {ticks.map((tVal) => {
          const yPos = getY(tVal);
          return (
            <g key={tVal} className="opacity-10 text-[9px] font-mono">
              <line x1={paddingLeft} y1={yPos} x2={width - paddingRight} y2={yPos} stroke="white" strokeWidth="0.5" strokeDasharray="3,4" />
              <text x={paddingLeft - 8} y={yPos + 3} fill="white" textAnchor="end">{tVal}</text>
            </g>
          );
        })}

        {/* Bottom baseline */}
        <line x1={paddingLeft} y1={height - paddingBottom} x2={width - paddingRight} y2={height - paddingBottom} stroke="rgba(255,255,255,0.15)" strokeWidth="0.75" />

        {/* Shaded Area & Bold Curve */}
        <path d={areaPath} fill="url(#chartGradientGlow)" />
        <path d={linePath} fill="none" stroke={scheme.themeHex} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {/* Circles checkpoints */}
        {timelineData.map((pt, idx) => {
          const cx = getX(pt.second);
          const cy = getY(pt.wpm);
          return (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r="3.5"
              fill={scheme.themeHex}
              stroke="#000"
              strokeWidth="1.5"
              className="hover:r-5 transition-all cursor-pointer"
            />
          );
        })}

        {/* Red dot markers for errors */}
        {timelineData.map((pt, idx) => {
          if (!pt.errors) return null;
          const cx = getX(pt.second);
          return (
            <g key={idx} className="opacity-90">
              <line x1={cx} y1={height - paddingBottom} x2={cx} y2={height - paddingBottom + 7} stroke="#ef4444" strokeWidth="1.5" />
              <circle cx={cx} cy={height - paddingBottom + 7} r="2.5" fill="#ef4444" />
              <text x={cx} y={height - paddingBottom + 16} fill="#ef4444" className="font-mono text-[8px] text-center" textAnchor="middle">
                {pt.errors}x
              </text>
            </g>
          );
        })}

        <text x={width - paddingRight} y={height - 4} className="opacity-30 font-mono text-[9px]" textAnchor="end" fill="white">Elapsed seconds</text>
        <text x={paddingLeft} y={height - 4} className="opacity-30 font-mono text-[9px]" textAnchor="start" fill="white">0s</text>
      </svg>
    );
  };

  return (
    <div className="w-full flex flex-col space-y-6" ref={containerRef}>
      {/* Test completion Screen */}
      {results ? (
        <div className="bg-black/45 border border-neutral-900 rounded-2xl p-6 md:p-8 space-y-8 animate-fadeIn select-none shadow-2xl relative overflow-hidden">
          {/* Subtle decoration elements */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-neutral-900/10 rounded-full blur-[110px] pointer-events-none" />

          {/* Results top heading stats */}
          <div className="flex flex-wrap items-center justify-between gap-6 border-b border-neutral-900/80 pb-6 relative z-10">
            <div>
              <span className="text-[10px] text-gray-500 font-mono uppercase tracking-widest flex items-center gap-1.5 leading-none">
                <Award className="w-3.5 h-3.5 text-amber-500" />
                <span>Session Completed</span>
              </span>
              <h3 className="font-black text-gray-100 text-2xl tracking-tight mt-1.5">Speed Intelligence Audit</h3>
            </div>

            <div className="flex gap-3">
              <button
                onClick={resetTest}
                className="flex items-center gap-2 bg-neutral-900/90 border border-neutral-800 hover:bg-neutral-800 text-gray-200 hover:text-white px-5 py-3 rounded-xl text-xs font-black transition cursor-pointer shadow-md"
              >
                <RotateCcw className="w-4 h-4" />
                <span>TRY AGAIN (TAB / ESC)</span>
              </button>
            </div>
          </div>

          {/* Core WPM & Acc Dashboard row */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 relative z-10">
            <div className="bg-black/35 border border-neutral-900/60 p-5 rounded-xl text-left">
              <span className="text-[10px] uppercase font-mono text-gray-500 block leading-none">WPM Net</span>
              <span className="text-4xl md:text-5xl font-black text-white mt-2 block font-mono tracking-tighter" style={{ color: scheme.themeHex }}>
                {results.wpm}
              </span>
              <span className="text-[9px] font-mono text-gray-500 mt-1 block">words per minute</span>
            </div>

            <div className="bg-black/35 border border-neutral-900/60 p-5 rounded-xl text-left">
              <span className="text-[10px] uppercase font-mono text-gray-500 block leading-none">Accuracy</span>
              <span className="text-4xl md:text-5xl font-black text-white mt-2 block font-mono tracking-tighter">
                {results.accuracy}%
              </span>
              <span className="text-[9px] font-mono text-gray-500 mt-1 block">correct inputs</span>
            </div>

            <div className="bg-black/35 border border-neutral-900/60 p-5 rounded-xl text-left">
              <span className="text-[10px] uppercase font-mono text-gray-500 block leading-none">Raw WPM</span>
              <span className="text-3xl font-black text-[#52525b] mt-3.5 block font-mono">
                {results.rawWpm}
              </span>
              <span className="text-[9px] font-mono text-gray-500 mt-1.5 block">raw keypress scale</span>
            </div>

            <div className="bg-black/35 border border-neutral-900/60 p-5 rounded-xl text-left">
              <span className="text-[10px] uppercase font-mono text-gray-500 block leading-none">Consistency</span>
              <span className="text-3xl font-black text-neutral-300 mt-3.5 block font-mono">
                {results.consistency}%
              </span>
              <span className="text-[9px] font-mono text-gray-500 mt-1.5 block">rhythmic regularity</span>
            </div>

            <div className="bg-black/35 border border-neutral-900/60 p-5 rounded-xl text-left col-span-2 md:col-span-1">
              <span className="text-[10px] uppercase font-mono text-gray-500 block leading-none">Characters</span>
              <div className="flex items-baseline gap-1 mt-3.5">
                <span className="text-2xl font-black text-[#10b981] font-mono">{results.correctCount}</span>
                <span className="text-xs text-gray-500 font-mono">/</span>
                <span className="text-xl font-bold text-rose-500 font-mono">{results.errorCount}</span>
              </div>
              <span className="text-[9px] font-mono text-gray-500 mt-1.5 block">correct / typo scale</span>
            </div>
          </div>

          {/* SVG timeline chart block layout */}
          <div className="bg-black/25 border border-neutral-900/80 p-5 rounded-xl space-y-4">
            <span className="text-[10px] uppercase font-mono text-gray-500 tracking-wider block font-bold">WPM velocity Timeline graph</span>
            <div className="w-full">
              {renderTimelineChart(results.timeline)}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
            {/* Critical Keys to Train feedback panel */}
            <div className="bg-black/40 border border-neutral-900/80 p-5 rounded-xl text-left space-y-3.5">
              <span className="text-[10px] uppercase font-mono text-gray-400 font-bold block tracking-wider">PRACTICE SUGGESTION</span>
              {results.mistypedKeys.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs text-gray-400 leading-relaxed">
                    You logged slightly irregular micro-latencies on these specific keyboard targets. We suggest practicing:
                  </p>
                  <div className="flex gap-2.5 mt-2">
                    {results.mistypedKeys.map((k) => (
                      <span
                        key={k}
                        className="w-9 h-9 flex items-center justify-center font-bold font-mono bg-neutral-900 border border-neutral-800 text-rose-400 rounded-lg text-sm shadow"
                      >
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 py-1">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                  <p className="text-xs text-emerald-400 font-medium">
                    Flawless physical typing sequence. Clean accuracy and no distinct key bottlenecks logged!
                  </p>
                </div>
              )}
            </div>

            {/* Anti cheat flags security report desk */}
            <div className="bg-black/40 border border-neutral-900/80 p-5 rounded-xl text-left flex flex-col justify-between">
              <div>
                <span className="text-[10px] uppercase font-mono text-gray-400 font-bold block tracking-wider">SECURITY TELEMETRY LOG</span>
                {results.antiCheatFlagged ? (
                  <div className="mt-2.5 flex items-start gap-2.5 text-rose-400 bg-rose-950/20 border border-rose-900/30 rounded-lg p-3 text-xs leading-normal">
                    <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold uppercase block text-[10px]">Macro Emulators Warning</span>
                      <span>{results.reason} No scores logged.</span>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2.5 flex items-start gap-2.5 text-emerald-400 bg-emerald-950/20 border border-emerald-900/20 rounded-lg p-3 text-xs leading-normal">
                    <ShieldCheck className="w-4.5 h-4.5 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold uppercase block text-[10px]">Aura Verification Secure</span>
                      <span>Verified natural biological rhythm index. Scores registered on global rankings.</span>
                    </div>
                  </div>
                )}
              </div>
              <span className="text-[9px] font-mono text-gray-600 block mt-4">Security Protocol: Typeverse Anti-Cheat Active</span>
            </div>
          </div>
        </div>
      ) : (
        /* LIVE ACTIVE TYPING CONTAINER VIEW */
        <div className="space-y-6">
          {/* Top Options Menu configuration */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-3 bg-black/25 border border-neutral-900 rounded-2xl px-5 select-none animate-fadeIn">
            {/* Mode swapper buttons */}
            <div className="flex items-center gap-1.5 text-xs text-gray-400 bg-black/40 p-1 rounded-xl">
              <button
                id="mode-switch-time"
                disabled={isActive}
                onClick={() => setTestMode('time')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition cursor-pointer ${
                  testMode === 'time' ? 'bg-neutral-800 text-white font-extrabold shadow' : 'hover:text-neutral-200'
                }`}
              >
                <span>Time mode</span>
              </button>
              <button
                id="mode-switch-words"
                disabled={isActive}
                onClick={() => setTestMode('words')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition cursor-pointer ${
                  testMode === 'words' ? 'bg-neutral-800 text-white font-extrabold shadow' : 'hover:text-neutral-200'
                }`}
              >
                <span>Words mode</span>
              </button>
            </div>

            {/* Mode variables buttons */}
            <div className="flex items-center gap-2 text-xs">
              {testMode === 'time' ? (
                <div className="flex gap-1.5 bg-black/45 p-1 rounded-xl">
                  {([15, 30, 60, 120] as const).map((secs) => (
                    <button
                      id={`opt-time-${secs}`}
                      key={secs}
                      disabled={isActive}
                      onClick={() => setDuration(secs)}
                      className={`px-2.5 py-1.5 rounded-lg font-bold font-mono transition cursor-pointer ${
                        duration === secs && testMode === 'time' ? 'bg-neutral-800 text-white shadow' : 'text-gray-500 hover:text-gray-200'
                      }`}
                    >
                      {secs}s
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex gap-1.5 bg-black/45 p-1 rounded-xl">
                  {([10, 25, 50, 100] as const).map((wCount) => (
                    <button
                      id={`opt-words-${wCount}`}
                      key={wCount}
                      disabled={isActive}
                      onClick={() => setWordsLimit(wCount)}
                      className={`px-2.5 py-1.5 rounded-lg font-bold font-mono transition cursor-pointer ${
                        wordsLimit === wCount && testMode === 'words' ? 'bg-neutral-800 text-white shadow' : 'text-gray-500 hover:text-gray-200'
                      }`}
                    >
                      {wCount} words
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Display ghost name or anti-cheat indicator */}
            <div className="hidden sm:flex items-center gap-3">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-400 bg-emerald-950/15 border border-emerald-900/40 px-3.5 py-1.5 rounded-full uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Rhythm tracker active</span>
              </div>
              {ghostReplay && (
                <div className="flex items-center gap-1.5 text-xs text-purple-400 bg-purple-950/20 px-3.5 py-1.5 rounded-full border border-purple-900/30">
                  <Waves className="w-3.5 h-3.5 animate-pulse" />
                  <span>PB Ghost: {ghostName || 'Personal Best'}</span>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Words Canvas board */}
          <div
            id="typing-card-board"
            onClick={focusInput}
            className={`relative bg-black/20 border ${scheme.bg} rounded-2xl p-6 md:p-8 min-h-[190px] flex items-center justify-center transition-all duration-300 relative ${
              !isFocused ? 'blur-[3px]' : ''
            }`}
          >
            {/* Out-of-focus warning overlay */}
            {!isFocused && (
              <div className="absolute inset-0 bg-black/60 rounded-2xl flex flex-col items-center justify-center z-20 space-y-2 select-none pointer-events-auto cursor-pointer">
                <span className="flex items-center gap-1 text-[#f4cb14] font-black text-sm tracking-wide leading-none select-none uppercase">
                  <Keyboard className="w-4.5 h-4.5 animate-bounce" />
                  <span>Out of Focus</span>
                </span>
                <p className="text-[11px] text-gray-300 select-none">Click inside to resume typing!</p>
              </div>
            )}

            {/* Hidden Input field overlays perfectly */}
            <input
              id="hidden-type-input"
              ref={inputRef}
              type="text"
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              className="absolute inset-0 w-full h-full opacity-0 cursor-text pointer-events-auto z-10"
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              disabled={testMode === 'time' && timeLeft === 0}
            />

            {/* Wrapping Words Container */}
            <div className={`${fontStyleClass} flex flex-wrap gap-x-4 gap-y-1 w-full text-left select-none relative z-0`}>
              {words.map((word, wordIdx) => {
                const isCurrentWord = wordIdx === currentWordIndex;
                const userTypedThisWord = typedWords[wordIdx] || '';
                const isWordUpcoming = wordIdx > currentWordIndex;

                let wordColorStyle = isWordUpcoming ? scheme.textDim : '';
                let extraCharsToRender = '';

                // If user types past original word size, render extra chars in red
                if (userTypedThisWord.length > word.length) {
                  extraCharsToRender = userTypedThisWord.slice(word.length);
                }

                // Previous completed word stats coloring
                const isPrevCompleted = wordIdx < currentWordIndex;
                let isWordMistyped = false;
                if (isPrevCompleted) {
                  isWordMistyped = userTypedThisWord !== word;
                  wordColorStyle = isWordMistyped ? 'text-rose-500' : scheme.textWhite;
                }

                return (
                  <span
                    key={wordIdx}
                    className={`relative inline-block transition-all ${
                      isCurrentWord ? 'text-white border-b-2 border-neutral-700/40 bg-white/5 px-1.5 rounded-lg' : ''
                    } ${wordColorStyle}`}
                  >
                    {/* Character by character highlights */}
                    {word.split('').map((char, charIdx) => {
                      let charColor = '';
                      const isCharTyped = charIdx < userTypedThisWord.length;

                      if (isCurrentWord) {
                        if (isCharTyped) {
                          charColor = userTypedThisWord[charIdx] === char ? 'text-[#e4e4e7]' : scheme.textErr;
                        } else {
                          charColor = 'text-gray-600';
                        }
                      }

                      const isCaretPosition = isCurrentWord && charIdx === userTypedThisWord.length;

                      return (
                        <span key={charIdx} className={`relative inline ${charColor}`}>
                          {/* Pulsing customizable high-fidelity caretaker cursor */}
                          {isCaretPosition && caretStyle !== CaretStyle.HIDDEN && (
                            <span
                              className={`absolute bottom-0 left-0 animate-caret ${scheme.caretClass} ${
                                caretStyle === CaretStyle.BLOCK ? 'w-[1ch] opacity-45' :
                                caretStyle === CaretStyle.UNDERLINE ? 'h-0.5 w-[1ch]' :
                                'h-[1.12em] w-[2.5px]'
                              }`}
                              style={{ bottom: caretStyle === CaretStyle.UNDERLINE ? '0.1em' : '0.15em' }}
                            />
                          )}
                          {char}
                        </span>
                      );
                    })}

                    {/* Rendering extra characters typed past word limit */}
                    {extraCharsToRender && (
                      <span className={scheme.textErr}>{extraCharsToRender}</span>
                    )}

                    {/* Caret renders at end of word if user typed it full */}
                    {isCurrentWord && userTypedThisWord.length >= word.length && caretStyle !== CaretStyle.HIDDEN && (
                      <span
                        className={`absolute bottom-0 animate-caret ${scheme.caretClass} ${
                          caretStyle === CaretStyle.BLOCK ? 'w-[1ch] opacity-45' :
                          caretStyle === CaretStyle.UNDERLINE ? 'h-0.5 w-[1ch]' :
                          'h-[1.12em] w-[2.5px]'
                        }`}
                        style={{
                          left: `${Math.min(userTypedThisWord.length, word.length)}ch`,
                          bottom: caretStyle === CaretStyle.UNDERLINE ? '0.1em' : '0.15em'
                        }}
                      />
                    )}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Realtime Bottom Stats Bar */}
          <div className="flex items-center justify-between mt-2 px-1 select-none">
            {/* Quick manual reload */}
            <button
              id="reset-test-btn"
              onClick={resetTest}
              className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-gray-300 font-bold px-4 py-2.5 rounded-xl transition cursor-pointer shadow-sm text-xs"
              title="Shortcut: Tab or Escape key"
            >
              <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
              <span>RESTART (ESC)</span>
            </button>

            {/* Realtime velocity gauges */}
            <div className="flex items-center gap-8">
              <div className="text-right">
                <span className="text-[10px] text-gray-500 block uppercase font-mono tracking-wider">Words WPM</span>
                <span id="live-wpm" className="text-2xl font-black text-neutral-100 font-mono" style={{ color: scheme.themeHex }}>
                  {liveWpm}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-gray-500 block uppercase font-mono tracking-wider">Accuracy</span>
                <span id="live-accuracy" className="text-2xl font-black text-neutral-100 font-mono">
                  {liveAccuracy}%
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-gray-500 block uppercase font-mono tracking-wider">
                  {testMode === 'time' ? 'Time left' : 'Timer Log'}
                </span>
                <span id="time-left" className="text-2xl font-black text-emerald-400 font-mono animate-pulse">
                  {timeLeft}s
                </span>
              </div>
            </div>
          </div>

          {/* Quick tips label footer block */}
          <div className="flex items-center gap-2.5 bg-black/10 border border-neutral-900/60 p-3 rounded-xl">
            <Info className="w-4 h-4 text-gray-500 shrink-0" />
            <p className="text-[11px] text-gray-400 leading-normal text-left">
              Typeverse records your natural micro-delay rhythms to evaluate speed performance and verify anti-cheat integrity. Pressing <kbd className="bg-neutral-850 px-1.5 py-0.5 rounded border border-neutral-800 font-mono uppercase text-[9px] text-white">Tab</kbd> or <kbd className="bg-neutral-850 px-1.5 py-0.5 rounded border border-neutral-800 font-mono uppercase text-[9px] text-white">Esc</kbd> issues an instant system restart on any keyboard.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
