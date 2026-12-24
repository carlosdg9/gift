import type { MusicStyle } from '../types';

/**
 * Lightweight procedural Web Audio API holiday music-box / celesta synthesizer.
 * Zero external audio assets required; cleanly unlocked on user tap.
 */

interface NoteStep {
  midi: number;
  harmony?: number;
  beats: number;
}

// Gentle holiday celesta arrangement ("We Wish You a Merry Christmas" music-box motif)
const HOLIDAY_MELODY: readonly NoteStep[] = [
  { midi: 67, harmony: 55, beats: 1.0 },
  { midi: 72, harmony: 60, beats: 1.0 },
  { midi: 72, beats: 0.5 },
  { midi: 74, beats: 0.5 },
  { midi: 72, beats: 0.5 },
  { midi: 71, beats: 0.5 },
  { midi: 69, harmony: 53, beats: 1.0 },
  { midi: 69, beats: 1.0 },

  { midi: 69, harmony: 57, beats: 1.0 },
  { midi: 74, harmony: 62, beats: 1.0 },
  { midi: 74, beats: 0.5 },
  { midi: 76, beats: 0.5 },
  { midi: 74, beats: 0.5 },
  { midi: 72, beats: 0.5 },
  { midi: 71, harmony: 55, beats: 1.0 },
  { midi: 67, beats: 1.0 },

  { midi: 67, harmony: 55, beats: 1.0 },
  { midi: 76, harmony: 64, beats: 1.0 },
  { midi: 76, beats: 0.5 },
  { midi: 77, beats: 0.5 },
  { midi: 76, beats: 0.5 },
  { midi: 74, beats: 0.5 },
  { midi: 72, harmony: 57, beats: 1.0 },
  { midi: 69, beats: 1.0 },

  { midi: 67, beats: 0.5 },
  { midi: 67, beats: 0.5 },
  { midi: 69, harmony: 53, beats: 1.0 },
  { midi: 74, harmony: 55, beats: 1.0 },
  { midi: 71, harmony: 59, beats: 1.0 },
  { midi: 72, harmony: 60, beats: 2.5 },
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class HolidayChimeSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private playing = false;
  private stepIndex = 0;
  private nextNoteTime = 0;
  private schedulerId: number | null = null;
  private readonly beatSeconds = 0.44;

  constructor(_style: MusicStyle = 'chime') {}

  public setStyle(_style: MusicStyle): void {}

  public isPlaying(): boolean {
    return this.playing;
  }

  public primeOnGesture(): void {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.2;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Ignore if audio unavailable
    }
  }

  public async toggle(): Promise<boolean> {
    if (this.playing) {
      this.stop();
      return false;
    }
    await this.start();
    return this.playing;
  }

  public async start(): Promise<void> {
    if (this.playing) return;

    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.2;
        this.masterGain.connect(this.ctx.destination);
      }

      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }

      this.playing = true;
      this.nextNoteTime = this.ctx.currentTime + 0.06;
      this.runScheduler();
    } catch {
      this.playing = false;
    }
  }

  public stop(): void {
    this.playing = false;
    if (this.schedulerId !== null) {
      window.clearTimeout(this.schedulerId);
      this.schedulerId = null;
    }
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }

  private runScheduler = (): void => {
    if (!this.playing || !this.ctx || !this.masterGain) return;

    const lookAhead = 0.18;
    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      const step = HOLIDAY_MELODY[this.stepIndex % HOLIDAY_MELODY.length];
      this.triggerChimeVoice(midiToFreq(step.midi), this.nextNoteTime, 0.24, true);

      if (step.harmony !== undefined) {
        this.triggerChimeVoice(
          midiToFreq(step.harmony + 12),
          this.nextNoteTime + 0.015,
          0.11,
          false,
        );
      }

      this.nextNoteTime += step.beats * this.beatSeconds;
      this.stepIndex = (this.stepIndex + 1) % HOLIDAY_MELODY.length;
    }

    this.schedulerId = window.setTimeout(this.runScheduler, 60);
  };

  private triggerChimeVoice(
    freq: number,
    time: number,
    peakGain: number,
    withSparkle: boolean,
  ): void {
    if (!this.ctx || !this.masterGain) return;

    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);

    gain1.gain.setValueAtTime(0.0001, time);
    gain1.gain.linearRampToValueAtTime(peakGain, time + 0.012);
    gain1.gain.exponentialRampToValueAtTime(0.0008, time + 1.45);

    osc1.connect(gain1);
    gain1.connect(this.masterGain);
    osc1.start(time);
    osc1.stop(time + 1.5);

    if (withSparkle) {
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2.996, time);

      gain2.gain.setValueAtTime(0.0001, time);
      gain2.gain.linearRampToValueAtTime(peakGain * 0.22, time + 0.006);
      gain2.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);

      osc2.connect(gain2);
      gain2.connect(this.masterGain);
      osc2.start(time);
      osc2.stop(time + 0.36);
    }
  }
}

/**
 * Subtle Christmas celesta UI sound effects for the Holiday Name Gate.
 */
class HolidayUiSfx {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playSnowbellTone(
    freq: number,
    delaySec: number,
    peakGain: number,
    decaySec: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const t0 = ctx.currentTime + delaySec;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peakGain, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + decaySec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + decaySec + 0.03);

    const overtone = ctx.createOscillator();
    const oGain = ctx.createGain();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2.998, t0);

    oGain.gain.setValueAtTime(0.0001, t0);
    oGain.gain.linearRampToValueAtTime(peakGain * 0.17, t0 + 0.008);
    oGain.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(0.32, decaySec * 0.42));

    overtone.connect(oGain);
    oGain.connect(ctx.destination);
    overtone.start(t0);
    overtone.stop(t0 + 0.36);
  }

  public playConfirmBell(): void {
    this.playSnowbellTone(783.99, 0.0, 0.06, 0.95);
    this.playSnowbellTone(1174.66, 0.12, 0.07, 1.15);
  }

  public playUnwrapSparkle(): void {
    this.playSnowbellTone(659.25, 0.0, 0.065, 1.0);
    this.playSnowbellTone(783.99, 0.1, 0.07, 1.15);
    this.playSnowbellTone(1046.5, 0.21, 0.08, 1.45);
  }

  public playGentleHint(): void {
    this.playSnowbellTone(523.25, 0.0, 0.04, 0.55);
  }
}

export const holidayUiSfx = new HolidayUiSfx();
