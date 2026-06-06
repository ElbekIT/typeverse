/**
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PlatformSettings } from '../../types';
import { Layout, Type, Sparkles, Volume2, Globe } from 'lucide-react';

interface SettingsProps {
  settings: PlatformSettings;
  onUpdateSettings: (newSettings: PlatformSettings) => void;
}

export const THEME_PRESETS = [
  { id: 'carbon', name: 'Carbon Slate', bg: 'bg-[#121212]', text: 'text-[#e2e2e2]', accent: '#f57c00' },
  { id: 'matrix', name: 'Digital Matrix', bg: 'bg-[#020d04]', text: 'text-[#00ff41]', accent: '#00ff41' },
  { id: 'turquoise', name: 'O\'zbek Turquoise', bg: 'bg-[#002f35]', text: 'text-[#e6f1f2]', accent: '#00d2c4' },
  { id: 'purple', name: 'Cosmic Nebula', bg: 'bg-[#0f081d]', text: 'text-[#f1ebfc]', accent: '#d946ef' },
  { id: 'retro', name: 'Terminal Amber', bg: 'bg-[#1e140d]', text: 'text-[#f5a855]', accent: '#f5a855' },
  { id: 'chalk', name: 'Classic Minimalist', bg: 'bg-[#1e1e1e]', text: 'text-[#d4d4d4]', accent: '#3b82f6' }
];

export const FONT_PRESETS = [
  { id: 'font-sans', name: 'Inter Sans', family: 'Inter, sans-serif' },
  { id: 'font-space', name: 'Space Grotesk', family: 'Space Grotesk, sans-serif' },
  { id: 'font-mono', name: 'JetBrains Mono', family: 'JetBrains Mono, monospace' },
  { id: 'font-fira', name: 'Fira Code Mono', family: 'Fira Code, monospace' },
  { id: 'font-serif', name: 'Playfair Editorial', family: 'Playfair Display, serif' }
];

export const SettingsArea: React.FC<SettingsProps> = ({ settings, onUpdateSettings }) => {
  const handleChange = (key: keyof PlatformSettings, value: any) => {
    onUpdateSettings({
      ...settings,
      [key]: value
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 py-4 px-2" id="settings-area">
      {/* Platform Theme Grid */}
      <section className="bg-slate-900/50 backdrop-blur-md rounded-2xl p-6 border border-slate-800/60 shadow-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
          <Layout className="w-5 h-5 text-indigo-400" />
          <h2 className="text-lg font-semibold text-slate-100">Visual Theme</h2>
        </div>
        <p className="text-xs text-slate-400">
          Select an aesthetic backdrop to customize typing colors, backgrounds, and element accents.
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {THEME_PRESETS.map((theme) => {
            const isSelected = settings.theme === theme.id;
            return (
              <button
                key={theme.id}
                id={`theme-btn-${theme.id}`}
                onClick={() => handleChange('theme', theme.id)}
                className={`flex flex-col items-start p-4 rounded-xl border-2 text-left transition-all ${
                  isSelected 
                    ? 'border-indigo-500 bg-slate-900 shadow shadow-indigo-500/20' 
                    : 'border-slate-800 bg-slate-950/40 hover:border-slate-700 hover:bg-slate-950/70'
                }`}
              >
                <span className="text-sm font-medium text-slate-200">{theme.name}</span>
                <span className="mt-2 text-xs flex gap-1.5 items-center">
                  <span className={`w-3.5 h-3.5 rounded-full ${theme.bg} border border-slate-700 flex items-center justify-center`}>
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: theme.accent }}></span>
                  </span>
                  <span className="text-slate-400 text-[11px]">Preview Style</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Typography Configuration */}
      <section className="bg-slate-900/50 backdrop-blur-md rounded-2xl p-6 border border-slate-800/60 shadow-xl space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
          <Type className="w-5 h-5 text-indigo-400" />
          <h2 className="text-lg font-semibold text-slate-100">Typography Settings</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Font Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300 block">Font Family</label>
            <select
              value={settings.fontFamily}
              onChange={(e) => handleChange('fontFamily', e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
            >
              {FONT_PRESETS.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>

          {/* Font Size */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300 block">Font Size</label>
            <div className="grid grid-cols-4 gap-2">
              {['text-sm', 'text-base', 'text-lg', 'text-xl'].map((sz) => {
                const label = sz === 'text-sm' ? 'Small' : sz === 'text-base' ? 'Medium' : sz === 'text-lg' ? 'Large' : 'Extra';
                return (
                  <button
                    key={sz}
                    onClick={() => handleChange('fontSize', sz)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition-all ${
                      settings.fontSize === sz
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Auxiliary Settings */}
      <section className="bg-slate-900/50 backdrop-blur-md rounded-2xl p-6 border border-slate-800/60 shadow-xl space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
          <Sparkles className="w-5 h-5 text-indigo-400" />
          <h2 className="text-lg font-semibold text-slate-100">Caret & Mechanics</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Sound toggle */}
          <div className="flex flex-col justify-between p-4 bg-slate-950/40 rounded-xl border border-slate-800/80">
            <div className="flex items-center gap-2 mb-2">
              <Volume2 className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-medium text-slate-300">Sound Feedback</span>
            </div>
            <p className="text-[11px] text-slate-500 mb-4">Plays gentle click action feeds upon keyboard registers.</p>
            <button
              onClick={() => handleChange('soundEffects', !settings.soundEffects)}
              className={`w-full py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                settings.soundEffects
                  ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              {settings.soundEffects ? 'ENABLED' : 'DISABLED'}
            </button>
          </div>

          {/* Caret custom style */}
          <div className="col-span-2 flex flex-col justify-between p-4 bg-slate-950/40 rounded-xl border border-slate-800/80">
            <div className="flex items-center gap-2 mb-2">
              <Type className="w-4 h-4 text-pink-400" />
              <span className="text-sm font-medium text-slate-300">Caret Style</span>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {[
                { id: 'blink-block', label: 'Blink Block' },
                { id: 'smooth-line', label: 'Smooth Line' },
                { id: 'static-box', label: 'Static Box' }
              ].map((style) => (
                <button
                  key={style.id}
                  onClick={() => handleChange('caretStyle', style.id)}
                  className={`py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                    settings.caretStyle === style.id
                      ? 'bg-pink-600/20 border-pink-500 text-pink-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {style.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Language customization */}
        <div className="pt-4 border-t border-slate-850 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-indigo-400" />
            <div className="text-left">
              <span className="text-sm font-medium text-slate-300 block">Interface Language</span>
              <span className="text-[11px] text-slate-500 block">Localize instructions and menus.</span>
            </div>
          </div>
          <div className="flex gap-2">
            {[
              { id: 'en', name: 'English 🇬🇧' },
              { id: 'uz', name: 'O\'zbekcha 🇺🇿' }
            ].map((lang) => (
              <button
                key={lang.id}
                onClick={() => handleChange('language', lang.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  settings.language === lang.id
                    ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {lang.name}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
