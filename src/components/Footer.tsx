/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Globe, Shield, Terminal } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="w-full bg-slate-950 border-t border-slate-900 py-8 font-sans">
      <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3 text-slate-500 font-mono">
          <span className="flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-emerald-400" />
            Tashkent, Uzbekistan
          </span>
          <span>•</span>
          <span className="text-[10px]">VER: 1.0.0-PROD</span>
        </div>

        <p className="text-slate-500 text-center font-mono text-[10px] sm:text-right uppercase">
          TYPEVERSE © 2026. Made with Absolute High-Contrast Design. Secure SSL encryption active.
        </p>
      </div>
    </footer>
  );
}
