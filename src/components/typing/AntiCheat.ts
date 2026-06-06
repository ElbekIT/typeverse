/**
 * SPDX-License-Identifier: Apache-2.0
 */

export interface KeystrokeRecord {
  key: string;
  timestamp: number; // millisecond timestamp
  delay: number; // ms since previous key
}

export class KeystrokeAnalyzer {
  private records: KeystrokeRecord[] = [];
  private startTime: number | null = null;
  private lastKeyTime: number | null = null;

  public start() {
    this.records = [];
    this.startTime = performance.now();
    this.lastKeyTime = null;
  }

  public recordKey(key: string) {
    const now = performance.now();
    if (this.startTime === null) {
      this.startTime = now;
    }

    let delay = 0;
    if (this.lastKeyTime !== null) {
      delay = now - this.lastKeyTime;
    }

    this.records.push({
      key,
      timestamp: now,
      delay,
    });

    this.lastKeyTime = now;
  }

  /**
   * Performs high-precision heuristic audits on the raw keystroke timing logs
   */
  public analyze(wpm: number, accuracy: number): {
    isCheating: boolean;
    reason: string;
    metrics: {
      avgDelay: number;
      stdDev: number;
      minDelay: number;
      pastedRatio: number;
    };
  } {
    if (this.records.length < 5) {
      return {
        isCheating: false,
        reason: "",
        metrics: { avgDelay: 0, stdDev: 0, minDelay: 0, pastedRatio: 0 },
      };
    }

    // Filter out initial start keys to prevent outlier skew
    const intervals = this.records.slice(2).map((r) => r.delay).filter(d => d > 0);
    if (intervals.length === 0) {
      return {
        isCheating: false,
        reason: "",
        metrics: { avgDelay: 0, stdDev: 0, minDelay: 0, pastedRatio: 0 },
      };
    }

    // 1. Average delay
    const totalDelay = intervals.reduce((acc, val) => acc + val, 0);
    const avgDelay = totalDelay / intervals.length;

    // 2. Standard deviation (Key Variance check)
    // Autotypers typing at uniform speeds have near-zero variance
    const variance = intervals.reduce((acc, val) => acc + Math.pow(val - avgDelay, 2), 0) / intervals.length;
    const stdDev = Math.sqrt(variance);

    // 3. Minimum physically possible delay check
    const minDelay = Math.min(...intervals);

    // 4. Pasted input ratio
    // If a user has massive single-input key sequences appearing at identical sub-millisecond timelines
    const zeroDelays = intervals.filter(d => d < 4).length;
    const pastedRatio = zeroDelays / intervals.length;

    let isCheating = false;
    let reason = "";

    // CHEAT CONDITION 1: Extreme speed beyond natural capabilities
    if (wpm > 230) {
      isCheating = true;
      reason = `Absurdly high typing speed of ${wpm.toFixed(1)} WPM exceeds ultimate human threshold (230 WPM).`;
    }

    // CHEAT CONDITION 2: Standard deviation is too perfect
    // Humans naturally stagger keystrokes. Autotypers or scripts trigger keys on highly uniform timer intervals (e.g., 40ms, 40ms... standard deviation < 1.5ms)
    else if (stdDev < 1.8 && wpm > 80 && intervals.length > 20) {
      isCheating = true;
      reason = `Keystroke standard deviation of ${stdDev.toFixed(2)}ms is chemically impossible for human muscle systems (uniform microsecond pacing detected).`;
    }

    // CHEAT CONDITION 3: Pasting bulk content to bypass tests
    else if (pastedRatio > 0.40 && intervals.length > 10) {
      isCheating = true;
      reason = `Excessive concurrent inputs (${(pastedRatio * 100).toFixed(1)}% of letters loaded instantaneously) pointing to copy-paste injection script.`;
    }

    // CHEAT CONDITION 4: Absolute key acceleration botting
    // Human reaction and recovery times can't repeatedly cycle keys at 4ms except during random noise
    else if (minDelay < 5 && wpm > 150) {
      const ultraFastTransitions = intervals.filter(d => d < 5).length;
      if (ultraFastTransitions > 5) {
        isCheating = true;
        reason = "System recorded multiple sequential inputs at sub-5ms pace while running ultra-high WPM sequence.";
      }
    }

    return {
      isCheating,
      reason,
      metrics: {
        avgDelay,
        stdDev,
        minDelay,
        pastedRatio,
      },
    };
  }
}
