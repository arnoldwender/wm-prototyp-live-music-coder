/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Global Window augmentations — eliminates (window as any) casts
   throughout the codebase.
   ────────────────────────────────────────────────────────── */

declare global {
  interface Window {
    /** Strudel REPL instance — set by StrudelEditor after init.
     *  Only the members we actually consume are typed; the REPL carries more. */
    __strudelRepl?: {
      evaluate: (code: string, autoplay?: boolean) => Promise<unknown>;
      stop?: () => unknown;
      /** Cycles per second. NOTE: the Cyclist defines cps, NOT bpm — code that
       *  read scheduler.bpm always got undefined and silently fell back. */
      setCps?: (cps: number) => unknown;
      /** Cycles per minute. setcpm(140/4) is 140 bpm in 4/4. */
      setCpm?: (cpm: number) => unknown;
      /** `now()` is the Cyclist clock the visualizers sample every frame. */
      scheduler?: {
        now(): number;
        cps?: number;
        lastEnd?: number;
        num_ticks_since_cps_change?: number;
        [key: string]: unknown;
      };
      /** Live REPL state. `pattern` is null until the first successful
       *  evaluation, which is why every draw loop guards on it. */
      state?: {
        pattern?: { queryArc(begin: number, end: number): unknown[] } | null;
        [key: string]: unknown;
      };
      [key: string]: unknown;
    };
    /** Prevents double-patching console.log in ConsolePanel */
    __lmcConsolePatched?: boolean;
    /** Play/stop single synth notes — wired by PianorollVisualizer, VirtualKeyboard, and midikeys(). */
    __lmcPlayNote?: (
      midiNote: number,
      velocity?: number,
      options?: OscillatorType | { oscType?: OscillatorType; hold?: boolean },
    ) => void;
    __lmcStopNote?: (midiNote: number) => void;
    __lmcStopAllNotes?: () => void;
    __lmcSetSynthParams?: (patch: Record<string, unknown>) => void;
    __lmcSetOscillator?: (type: OscillatorType) => void;
    __lmcSetFilter?: (type: BiquadFilterType, cutoff: number, resonance: number) => void;
    __lmcMidiProfile?: string;
    midimaps?: Record<string, unknown>;

    /** Strudel global helpers registered via evalScope in strudel-extensions.ts.
     *  Our custom midikeys/midin (strudel-keys.ts) take an optional device id. */
    midikeys?: (device?: string | number) => Promise<unknown>;
    midin?: {
      (device?: string | number): Promise<(ccNum?: number) => unknown>;
      (cc: number, min: number, max: number): Promise<unknown>;
    };
    sliderWithID?: (id: string, value?: number, min?: number, max?: number, step?: number) => unknown;
    slider?: (value?: number, min?: number, max?: number, step?: number) => unknown;
  }
}

export {};
