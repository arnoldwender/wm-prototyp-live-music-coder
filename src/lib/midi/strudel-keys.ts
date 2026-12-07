// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Arnold Wender / Wender Media

/* Custom midikeys implementation that bypasses @strudel/midi's broken
 * getIsStarted() check (caused by Vite's double @strudel/core instance).
 *
 * Uses the raw Web MIDI API (proven to work) and constructs Strudel
 * Pattern/Hap/TimeSpan from @strudel/web (same instance as the REPL).
 * This guarantees the pattern integrates with the REPL's scheduler. */

import { getMasterGain, getSharedContext } from '../audio/context';
import type { StrudelHap, StrudelPattern, StrudelCcRef } from '../../types/strudel-repl';

/** Buffered MIDI haps per device, keyed by device name/index */
const kHaps: Record<string, StrudelHap[]> = {};

/** Per-note trigger timestamps to debounce controller/aftertouch bursts */
const lastNoteTimestamps = new Map<string, number>();

/* ── Shared OscillatorNode trigger ──
 *
 * Both the physical MIDI controller and the on-screen VirtualKeyboard
 * funnel notes through `playOscillatorNote`. It uses the app's single
 * master AudioContext and routes through `getMasterGain()`, so MIDI and
 * Synth notes obey master volume and feed visualizers + recording.
 * Exposed globally as `window.__lmcPlayNote` so the React tree can call
 * it without importing this module directly. */

/** Currently selected oscillator type — settable from the synth UI */
let currentOscillatorType: OscillatorType = 'sine';

/* ── Synth filter state ──
 *
 * The SynthPanel FilterControl feeds into these three module-scoped values
 * via `setLmcFilter`. Each `playOscillatorNote` call reads them and inserts
 * a fresh BiquadFilterNode between the oscillator and the gain node, so
 * knob tweaks take effect on the very next note without needing to rebuild
 * the audio graph. */
let currentFilterType: BiquadFilterType = 'lowpass';
let currentFilterCutoff = 2000;
/* Q ranges roughly 0.1 (neutral) to 20 (screaming) — our UI 0-1 maps here */
let currentFilterResonance = 0.1;

/** Return and resume the single shared AudioContext */
function getActiveAudioCtx(): AudioContext {
  const ctx = getSharedContext();
  if (ctx.state === 'suspended') {
    /* Fire and forget — resume() returns a promise but we don't need to await */
    ctx.resume().catch(() => { /* may fail before user gesture */ });
  }
  return ctx;
}

/** Set the oscillator type used by `playOscillatorNote` (no fallback chain) */
export function setLmcOscillatorType(type: OscillatorType): void {
  currentOscillatorType = type;
}

/**
 * Configure the biquad filter stage used by `playOscillatorNote`.
 *
 * @param type       - Web Audio BiquadFilterType ('lowpass', 'highpass', etc.)
 * @param cutoff     - Cutoff frequency in Hz (20–20000)
 * @param resonance  - UI resonance 0–1; mapped internally to a biquad Q value
 */
export function setLmcFilter(
  type: BiquadFilterType,
  cutoff: number,
  resonance: number
): void {
  currentFilterType = type;
  currentFilterCutoff = Math.max(20, Math.min(20000, cutoff));
  currentFilterResonance = Math.max(0, Math.min(1, resonance));
}

/** Map a MIDI note number (0–127) to its concert frequency in Hz */
function midiToFreq(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

/**
 * Play a short note via OscillatorNode.
 *
 * @param midiNote  - MIDI note number 0–127
 * @param velocity  - 0–1 normalized velocity
 * @param oscType   - Optional waveform override; falls back to the value set
 *                    by `setLmcOscillatorType` (default: 'sine')
 */
export function playOscillatorNote(
  midiNote: number,
  velocity = 0.8, /* normalized 0..1; default forte for one-arg audition calls */
  oscType?: OscillatorType
): void {
  try {
    const ac = getActiveAudioCtx();
    const freq = midiToFreq(midiNote);
    const vol = Math.max(0, Math.min(1, velocity));

    const osc = ac.createOscillator();
    osc.type = oscType ?? currentOscillatorType;
    osc.frequency.value = freq;

    const gainNode = ac.createGain();
    /* Quick attack + 400ms exponential decay — matches the physical
     * MIDI handler in customMidikeys for sonic consistency */
    gainNode.gain.setValueAtTime(vol * 0.5, ac.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.4);

    /* Biquad filter stage — configurable live via `setLmcFilter`.
     * Created per-note so type/cutoff/resonance changes take effect
     * on the next note played, without rebuilding the whole graph.
     * UI resonance (0-1) maps to biquad Q (0.5-20) exponentially so
     * the last bit of knob travel feels most expressive. */
    const filter = ac.createBiquadFilter();
    filter.type = currentFilterType;
    filter.frequency.value = currentFilterCutoff;
    filter.Q.value = 0.5 + currentFilterResonance * 19.5;

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(getMasterGain());
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + 0.45);
  } catch { /* audio failed — silently drop the note */ }
}

/* Expose globally for the on-screen VirtualKeyboard.
 * The React tree imports nothing from this module — it just calls
 * `window.__lmcPlayNote(note, velocity)` after the synth UI fires. */
if (typeof window !== 'undefined') {
  window.__lmcPlayNote = playOscillatorNote;
  window.__lmcSetOscillator = setLmcOscillatorType;
  window.__lmcSetFilter = setLmcFilter;
}

/** Track which devices have listeners attached */
const attachedDevices = new Set<string>();

/** Get the Strudel REPL reference */
function getRepl() {
  return window.__strudelRepl;
}

/**
 * Custom midikeys — replacement for @strudel/midi's midikeys.
 * Uses raw Web MIDI API + @strudel/web's Pattern class (same REPL instance).
 *
 * @param device - Device index (0 = first), name string, or "*" for all
 * @returns async function: (noteLength?) => Pattern
 */
export async function customMidikeys(device: number | string = 0): Promise<(noteLength?: number) => StrudelPattern> {
  /* Request MIDI access */
  if (!navigator.requestMIDIAccess) {
    throw new Error('Your browser does not support WebMIDI.');
  }

  const midi = await navigator.requestMIDIAccess({ sysex: false });
  const inputs = [...midi.inputs.values()];

  if (inputs.length === 0) {
    throw new Error('No MIDI devices found. Connect a MIDI controller and reload.');
  }

  /* Find target device(s) */
  let targets: MIDIInput[];
  if (device === '*') {
    targets = inputs;
  } else if (typeof device === 'number') {
    const d = inputs[device];
    if (!d) throw new Error(`MIDI device ${device} not found. ${inputs.length} devices available.`);
    targets = [d];
  } else {
    const d = inputs.find(i => i.name?.includes(device as string));
    if (!d) throw new Error(`MIDI device "${device}" not found.`);
    targets = [d];
  }

  /* Import Strudel core from @strudel/web — the REPL's instance (instance A).
   * This gives us the REAL getTriggerFunc/getPattern/getCps that have state
   * set by the running REPL, unlike @strudel/midi's instance B imports. */
  const strudelWeb = await import('@strudel/web');
  const { Pattern, Hap, TimeSpan } = strudelWeb;
  const { composeNoteOn, isComposeModeActive } = await import('./compose-mode');
  /* Device key for hap buffer */
  const deviceKey = typeof device === 'string' ? device : `midi_${device}`;
  if (!kHaps[deviceKey]) kHaps[deviceKey] = [];

  /* Attach note listeners to target devices */
  for (const input of targets) {
    const inputId = input.id || input.name || 'unknown';
    if (attachedDevices.has(inputId)) continue;
    attachedDevices.add(inputId);

    input.addEventListener('midimessage', ((e: MIDIMessageEvent) => {
      const data = e.data;
      if (!data || data.length < 3) return;

      const status = data[0];
      const type = status >> 4;
      const note = data[1];
      const velocity = data[2];

      /* CC messages (type === 11) — dispatch to UI for knob → synth mapping */
      const isCc = type === 11;
      if (isCc) {
        window.dispatchEvent(new CustomEvent('lmc-midi-cc', {
          detail: { cc: note, value: velocity / 127 }
        }));
        return;
      }

      /* Only handle Note On/Off */
      const isNoteOn = type === 9 && velocity > 0;
      const isNoteOff = type === 8 || (type === 9 && velocity === 0);
      if (!isNoteOn && !isNoteOff) return;

      /* Note-off → release visual key highlight */
      if (isNoteOff) {
        window.dispatchEvent(new CustomEvent('lmc-midi-note', {
          detail: { note, on: false }
        }));
        return;
      }

      /* Throttle: skip if same note fired within 50ms (joystick/aftertouch spam) */
      const now_ms = Date.now();
      const lastKey = `${deviceKey}_${note}_last`;
      const lastTime = lastNoteTimestamps.get(lastKey) ?? 0;
      if (now_ms - lastTime < 50) return;
      lastNoteTimestamps.set(lastKey, now_ms);

      /* Composition mode: write notes to editor instead of playing sound */
      if (isComposeModeActive()) {
        composeNoteOn(note, velocity);
        return; /* Don't trigger audio — just write to editor */
      }

      const replInst = getRepl();
      if (!replInst?.scheduler) return;

      const midiNote = Math.round(note);

      /* Visual feedback: light up the matching key on the on-screen keyboard */
      window.dispatchEvent(new CustomEvent('lmc-midi-note', {
        detail: { note: midiNote, on: true }
      }));
      const vel = (velocity / 127).toFixed(2);
      const now = replInst.scheduler.now();
      const t = now + 0.01;

      const key = `${deviceKey}_${midiNote}`;
      const hapValue = { midikey: key, note: midiNote, velocity: velocity / 127 };

      /* Buffer hap for cyclist queries */
      const noteLen = 0.5;
      kHaps[deviceKey].push(new Hap(
        new TimeSpan(t, t + noteLen),
        new TimeSpan(t, t + noteLen),
        hapValue, {}
      ));

      /* IMMEDIATE TRIGGER: Always use OscillatorNode for guaranteed sound.
       * The REPL evaluate path has too many failure modes:
       * - "superpiano not found" (double superdough instance)
       * - SyntaxError from effect extraction
       * - Timing conflicts with the cyclist
       *
       * OscillatorNode is instant, reliable, and respects velocity.
       * The user's .s("synth") choice maps to an oscillator type. */
      /* Use shared playOscillatorNote — applies the current oscillator type and
       * filter set via the SynthPanel UI (currentOscillatorType + filter state).
       * This means the hardware knobs and the on-screen controls stay in sync. */
      playOscillatorNote(midiNote, velocity / 127);

      console.log(`[midikeys] PLAYED note=${midiNote} vel=${vel}`);
    }) as EventListener);
  }

  const deviceName = targets.map(t => t.name).join(', ');
  console.log(`[midi] Midi enabled! Using "${deviceName}".`);

  /* Return function that creates a Pattern from the hap buffer */
  const kb = (noteLength: number = 0.5): StrudelPattern => {
    return new Pattern(function queryMidiKeys(state: { span: { begin: number; end: number } }) {
      const begin = state.span.begin;
      const end = state.span.end;

      /* Collect haps that overlap the query window */
      const result: StrudelHap[] = [];
      const remaining: StrudelHap[] = [];

      for (const hap of kHaps[deviceKey]) {
        const hapTime = hap.whole?.begin ?? hap.part?.begin ?? 0;
        const resolvedLength = typeof noteLength === 'number' ? noteLength : 0.5;

        /* Hap is within query range + noteLength window */
        if (hapTime >= begin - resolvedLength && hapTime < end) {
          const hapEnd = hapTime + resolvedLength;
          const whole = new TimeSpan(hapTime, hapEnd);
          const part = new TimeSpan(
            Math.max(hapTime, begin),
            Math.min(hapEnd, end)
          );
          result.push(new Hap(whole, part, hap.value, hap.context || {}));
        }

        /* Keep haps from the last 2 seconds for re-query */
        const now = getRepl()?.scheduler?.now() ?? 0;
        if (hapTime > now - 2) {
          remaining.push(hap);
        }
      }

      /* Garbage collect old haps */
      kHaps[deviceKey] = remaining;

      return result;
    }) as unknown as StrudelPattern;
  };

  return kb;
}

/**
 * Custom midin — CC knob reader.
 * This one works fine from @strudel/midi since CC reading doesn't need
 * getIsStarted(). But we provide a fallback just in case.
 */
export async function customMidin(device?: number | string): Promise<(ccNum?: number) => StrudelCcRef>;
export async function customMidin(cc: number, min: number, max: number): Promise<unknown>;
/**
 * midin — CC knob reader, in two shapes.
 *
 *   await midin(device)            -> (ccNum) => ref        [original]
 *   await midin(cc, min, max)      -> ref already ranged    [added 2026-08-17]
 *
 * The three-argument form is what the shipped in-app documentation has always
 * described ("midin(cc, min, max) reads a MIDI CC value and maps it to a
 * range"), while only the one-argument form existed — so following the docs
 * threw or mis-bound. Rather than correct the sentence, build what it says.
 *
 * Arity disambiguates, so the original call sites are untouched: one argument
 * is still a device, three is a CC plus a range on device 0. Two is rejected
 * loudly rather than guessed at.
 */
export async function customMidin(
  device: number | string = 0,
  min?: number,
  max?: number,
): Promise<((ccNum?: number) => StrudelCcRef) | unknown> {
  if (min !== undefined || max !== undefined) {
    if (typeof device !== 'number' || min === undefined || max === undefined) {
      throw new Error('midin(cc, min, max) needs a numeric CC and both range bounds');
    }
    const cc = await customMidin(0);
    const value = cc(device);
    if (typeof value?.range !== 'function') {
      throw new Error('midin: this Strudel build has no .range() on the CC ref');
    }
    return value.range(min, max);
  }
  return customMidinForDevice(device);
}

async function customMidinForDevice(device: number | string = 0): Promise<(ccNum?: number) => StrudelCcRef> {
  /* Try @strudel/midi's midin first — CC reading doesn't have the isStarted bug */
  try {
    const { midin } = await import('@strudel/midi');
    if (midin) return await midin(device);
  } catch { /* fallback below */ }

  /* Fallback: raw CC reader */
  const midi = await navigator.requestMIDIAccess({ sysex: false });
  const inputs = [...midi.inputs.values()];
  const target = typeof device === 'number' ? inputs[device] : inputs.find(i => i.name?.includes(device as string));

  if (!target) throw new Error(`MIDI device not found`);

  const ccValues: Record<number, number> = {};

  target.addEventListener('midimessage', ((e: MIDIMessageEvent) => {
    const [status, cc, value] = e.data ?? [];
    if ((status >> 4) === 11) { /* CC message */
      ccValues[cc] = value / 127;
    }
  }) as EventListener);

  console.log(`[midi] CC input enabled on "${target.name}".`);

  const { ref } = await import('@strudel/web');

  /* Track active RAF loops per CC number — one loop per CC, never duplicated */
  const pollMap = new Map<number, { rafId: number; r: StrudelCcRef }>();

  return (ccNum: number = 0) => {
    /* Reuse existing ref if already polling this CC number */
    const existing = pollMap.get(ccNum);
    if (existing) { existing.r.value = ccValues[ccNum] ?? 0; return existing.r; }

    const r: StrudelCcRef = ref(ccValues[ccNum] ?? 0);
    const entry: { rafId: number; r: StrudelCcRef } = { rafId: 0, r };
    const poll = () => {
      r.value = ccValues[ccNum] ?? 0;
      entry.rafId = requestAnimationFrame(poll);
    };
    entry.rafId = requestAnimationFrame(poll);
    pollMap.set(ccNum, entry);
    return r;
  };
}
