/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AntiCheatLog } from '../types';

export class AntiCheatAnalyzer {
  private keypressTimes: number[] = [];
  private keypressDelays: number[] = [];
  private backspaceCount: number = 0;
  private startTime: number = 0;

  reset() {
    this.keypressTimes = [];
    this.keypressDelays = [];
    this.backspaceCount = 0;
    this.startTime = Date.now();
  }

  recordKeypress(isBackspace: boolean = false) {
    const now = Date.now();
    this.keypressTimes.push(now);

    if (isBackspace) {
      this.backspaceCount++;
    }

    if (this.keypressTimes.length > 1) {
      const delay = now - this.keypressTimes[this.keypressTimes.length - 2];
      this.keypressDelays.push(delay);
    }
  }

  analyze(finalWpm: number, finalAccuracy: number, username: string, uid: string): {
    isCheat: boolean;
    reason: string;
    metrics: Partial<AntiCheatLog>;
  } {
    if (this.keypressDelays.length < 10) {
      return { isCheat: false, reason: '', metrics: {} };
    }

    // 1. Impossible Human Typing Speed
    // Ultimate world-record human burst speed is ~210-250 WPM.
    // Anything above 240 WPM is immediately flagged as highly suspicious, and above 280 WPM is certified cheat.
    if (finalWpm > 240) {
      return {
        isCheat: true,
        reason: `Flagged: Impossible Typing Speed of ${finalWpm} WPM (Human maximum ~240 WPM).`,
        metrics: {
          uid,
          username,
          testWpm: finalWpm,
          testAccuracy: finalAccuracy,
          reason: 'Impossible WPM speed ceiling exceeded',
          impossibleWpm: true,
          rhythmVariance: 0,
          correctionsCount: this.backspaceCount,
          keyDelaysStdDev: 0,
          timestamp: new Date().toISOString()
        }
      };
    }

    // 2. Detection of Auto-Typers & Scripts (Delay StdDev analysis)
    // Human typing is naturally "imperfect" and fluid - rhythm varies according to finger placement, dictionary familiarity, and fatigue.
    // Standard deviation of key press intervals for humans is always > 12ms.
    // If the standard deviation is < 3ms, the user is utilizing an automated keyboard injector (auto-typer) with perfectly rigid timing!
    const n = this.keypressDelays.length;
    const mean = this.keypressDelays.reduce((a, b) => a + b, 0) / n;
    const variance = this.keypressDelays.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / n;
    const stdDev = Math.sqrt(variance);

    // Filter out macro bots that write all text instantly (0ms delay)
    const zeroDelays = this.keypressDelays.filter(d => d <= 1.5).length;
    const zeroDelayPercentage = (zeroDelays / n) * 100;

    let isCheat = false;
    let reason = '';

    if (stdDev < 5.0 && finalWpm > 100) {
      isCheat = true;
      reason = `Flagged: Keyboard Macro detected. Typing cadence standard deviation (${stdDev.toFixed(1)}ms) is mathematically indicative of a robotic script.`;
    } else if (zeroDelayPercentage > 35.0) {
      isCheat = true;
      reason = `Flagged: Auto-Typing script detected. ${zeroDelayPercentage.toFixed(1)}% of letters were typed with 0ms delay.`;
    } else if (finalWpm > 180 && finalAccuracy === 100.0 && this.backspaceCount === 0) {
      // Flawless typing at extreme ranges without errors or corrections
      isCheat = true;
      reason = `Flagged: Extreme bot behavior. 100% accuracy at ${finalWpm} WPM without a single key correction.`;
    }

    return {
      isCheat,
      reason,
      metrics: {
        uid,
        username,
        testWpm: finalWpm,
        testAccuracy: finalAccuracy,
        reason: reason || 'Analyzed clean',
        impossibleWpm: finalWpm > 240,
        rhythmVariance: parseFloat(variance.toFixed(1)),
        correctionsCount: this.backspaceCount,
        keyDelaysStdDev: parseFloat(stdDev.toFixed(2)),
        timestamp: new Date().toISOString()
      }
    };
  }
}

export const antiCheat = new AntiCheatAnalyzer();
