import React from 'react';
import { Volume2, VolumeX, Type, Languages, Sparkles } from 'lucide-react';
import { Theme, CaretStyle, Language, UserStats } from '../types';

interface SettingsPageProps {
  currentUser: UserStats;
  onUpdateSettings: (updates: Partial<UserStats>) => void;
}

export default function SettingsPage({ currentUser, onUpdateSettings }: SettingsPageProps) {
  return (
    <div className="bg-neutral-950/40 border border-neutral-800 rounded-xl p-5 md:p-6 shadow-md max-w-3xl mx-auto w-full space-y-6">
      {/* Header */}
      <h2 className="font-extrabold text-neutral-100 text-lg border-b border-neutral-900 pb-4 flex items-center gap-2">
        <Sparkles className="w-5.5 h-5.5 text-emerald-450" />
        <span>Personalize Experience</span>
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Theme select option */}
        <div className="space-y-2">
          <label className="text-xs text-neutral-400 font-semibold uppercase font-mono tracking-wider block">Visual Canvas Theme</label>
          <div className="grid grid-cols-1 gap-2">
            {[
              { key: Theme.CARBON, name: 'Carbon Slate (Minimal Dark)', colors: 'bg-neutral-900 border-neutral-800' },
              { key: Theme.CYBERPUNK, name: 'Cyberpunk 2077 (Neon Gold)', colors: 'bg-yellow-950/30 border-yellow-800' },
              { key: Theme.NORD, name: 'Nordic Arctic (Calm Slate Blue)', colors: 'bg-sky-950/20 border-sky-900' },
              { key: Theme.SERIKA_DARK, name: 'Serika High-Contrast', colors: 'bg-amber-950/20 border-amber-800' },
              { key: Theme.MOUSTACHE, name: 'Moustache Retro (Soft Beige)', colors: 'bg-stone-900/40 border-stone-800' }
            ].map((th) => (
              <button
                id={`theme-select-${th.key}`}
                key={th.key}
                onClick={() => onUpdateSettings({ theme: th.key })}
                className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition cursor-pointer ${
                  (currentUser.theme || Theme.CARBON) === th.key
                    ? 'bg-neutral-800/80 border-neutral-200 text-white shadow-md'
                    : 'bg-black/25 hover:bg-black/40 border-neutral-900 text-gray-400 hover:text-white'
                }`}
              >
                <span className="text-xs font-semibold">{th.name}</span>
                <span className={`w-3 h-3 rounded-full ${th.colors} border`} />
              </button>
            ))}
          </div>
        </div>

        {/* Font selections */}
        <div className="space-y-4">
          {/* Typography font selector */}
          <div className="space-y-2">
            <label className="text-xs text-neutral-400 font-semibold uppercase font-mono tracking-wider block">Typing Font pairing</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { name: 'Inter Sans', value: 'Inter, sans-serif' },
                { name: 'JetBrains Mono', value: 'JetBrains Mono, monospace' },
                { name: 'Space Grotesk', value: 'Space Grotesk, sans-serif' },
                { name: 'Playfair Serif', value: 'Playfair Display, serif' }
              ].map((f) => (
                <button
                  id={`font-pair-${f.name}`}
                  key={f.name}
                  onClick={() => onUpdateSettings({ font: f.value })}
                  className={`p-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer text-center ${
                    (currentUser.font || 'Inter, sans-serif') === f.value
                      ? 'bg-neutral-800 border-neutral-300 text-white'
                      : 'bg-black/25 border-neutral-900 text-gray-400 hover:bg-black/40 hover:text-white'
                  }`}
                  style={{ fontFamily: f.value }}
                >
                  {f.name}
                </button>
              ))}
            </div>
          </div>

          {/* Font sizing scale selector */}
          <div className="space-y-2">
            <label className="text-xs text-neutral-400 font-semibold uppercase font-mono tracking-wider block">Font Scale size</label>
            <div className="flex bg-black/40 p-0.5 rounded-lg border border-neutral-800 text-xs">
              {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((sz) => (
                <button
                  id={`font-size-${sz}`}
                  key={sz}
                  onClick={() => onUpdateSettings({ fontSize: sz })}
                  className={`flex-1 py-2 text-center rounded-md font-semibold font-mono uppercase transition ${
                    (currentUser.fontSize || 'md') === sz
                      ? 'bg-neutral-800 text-white shadow-md'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {/* Sfx clicks oscillator selector */}
          <div className="space-y-2">
            <label className="text-xs text-neutral-400 font-semibold uppercase font-mono tracking-wider block">Audio indicators</label>
            <button
              id="soundfx-toggle-btn"
              onClick={() => onUpdateSettings({ soundEnabled: !currentUser.soundEnabled })}
              className={`w-full p-3.5 rounded-xl border flex items-center justify-between text-xs font-semibold transition ${
                currentUser.soundEnabled
                  ? 'bg-emerald-950/40 border-emerald-800 text-emerald-400'
                  : 'bg-rose-955/20 border-rose-900/40 text-rose-400'
              }`}
            >
              <span className="flex items-center gap-2">
                {currentUser.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span>{currentUser.soundEnabled ? 'Synthesizer Active' : 'Sound muted'}</span>
              </span>
              <span className="text-[10px] uppercase font-bold">{currentUser.soundEnabled ? 'On' : 'Off'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-black/25 p-4 rounded-xl border border-neutral-900">
        {/* Caret customizer style layout selector */}
        <div className="space-y-2">
          <span className="text-xs text-neutral-400 font-bold font-mono uppercase block">Target caret shape</span>
          <div className="flex bg-black/45 p-0.5 rounded-lg border border-neutral-800 text-xs">
            {([CaretStyle.LINE, CaretStyle.BLOCK, CaretStyle.UNDERLINE, CaretStyle.HIDDEN] as const).map((car) => (
              <button
                id={`caret-style-${car}`}
                key={car}
                onClick={() => onUpdateSettings({ caretStyle: car })}
                className={`flex-1 py-2 capitalize font-semibold rounded-md transition text-center ${
                  (currentUser.caretStyle || CaretStyle.LINE) === car
                    ? 'bg-neutral-800 text-white shadow-md'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {car}
              </button>
            ))}
          </div>
        </div>

        {/* Language dictionary switch selectors */}
        <div className="space-y-2">
          <span className="text-xs text-neutral-400 font-bold font-mono uppercase block">Vocabulary language</span>
          <div className="flex bg-black/45 p-0.5 rounded-lg border border-neutral-800 text-xs">
            {([Language.ENGLISH, Language.UZBEK, Language.TURKISH, Language.RUSSIAN] as const).map((lang) => (
              <button
                id={`lang-select-${lang}`}
                key={lang}
                onClick={() => onUpdateSettings({ language: lang })}
                className={`flex-1 py-2 font-bold font-mono rounded-md uppercase transition text-center ${
                  (currentUser.language || Language.ENGLISH) === lang
                    ? 'bg-neutral-800 text-white'
                    : 'text-neutral-405 hover:text-white'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
