/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private soundVolume: number = 0.5;
  private soundType: 'mechanical' | 'bubble' | 'click' | 'none' = 'mechanical';

  setVolume(vol: number) {
    this.soundVolume = vol;
  }

  setSoundType(type: 'mechanical' | 'bubble' | 'click' | 'none') {
    this.soundType = type;
  }

  private initContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  playKeySound(isSpace: boolean = false, isError: boolean = false) {
    if (this.soundType === 'none' || this.soundVolume === 0) return;
    this.initContext();
    if (!this.ctx) return;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.connect(gainNode);
      gainNode.connect(this.ctx.destination);

      if (isError) {
        // Harsh short buzzer sound for typing error
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.1);
        gainNode.gain.setValueAtTime(this.soundVolume * 0.4, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.15);
        return;
      }

      if (this.soundType === 'mechanical') {
        // High-frequency Cherry MX Switch click
        osc.type = 'sine';
        const pitch = isSpace ? 600 : 880 + Math.random() * 120;
        osc.frequency.setValueAtTime(pitch, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.05);

        gainNode.gain.setValueAtTime(this.soundVolume * 0.8, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.04);

        osc.start(now);
        osc.stop(now + 0.05);
      } else if (this.soundType === 'bubble') {
        // Soft popping water bubble feedback
        osc.type = 'sine';
        const pitch = isSpace ? 300 : 400 + Math.random() * 200;
        osc.frequency.setValueAtTime(pitch, now);
        osc.frequency.exponentialRampToValueAtTime(pitch * 2, now + 0.08);

        gainNode.gain.setValueAtTime(this.soundVolume * 0.6, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

        osc.start(now);
        osc.stop(now + 0.09);
      } else if (this.soundType === 'click') {
        // Standard snappy mouse clicks
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isSpace ? 1500 : 2500, now);
        gainNode.gain.setValueAtTime(this.soundVolume * 0.3, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

        osc.start(now);
        osc.stop(now + 0.02);
      }
    } catch (e) {
      console.warn("Sound generation failed", e);
    }
  }

  playSuccessChime() {
    if (this.soundType === 'none' || this.soundVolume === 0) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 arpeggio
      notes.forEach((pitch, i) => {
        const osc = this.ctx!.createOscillator();
        const gainNode = this.ctx!.createGain();

        osc.connect(gainNode);
        gainNode.connect(this.ctx!.destination);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(pitch, now + i * 0.08);
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(this.soundVolume * 0.3, now + i * 0.08 + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.25);

        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.3);
      });
    } catch (e) {
      // safe bypass
    }
  }
}

export const audioEngine = new SoundEngine();
