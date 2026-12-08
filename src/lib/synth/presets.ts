/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Curated Synth Mode factory presets (16 presets across 6
   categories) + validated user preset persistence in
   localStorage ('lmc-synth-presets').
   Never writes to localStorage on read.
   ────────────────────────────────────────────────────────── */

import { safeJsonParse } from '../persistence/local'
import { clampSynthParams, DEFAULT_SYNTH_PARAMS, type SynthParams } from './params'

export type PresetCategory = 'bass' | 'lead' | 'pad' | 'keys' | 'pluck' | 'fx' | 'user'

export interface SynthPreset {
  id: string
  name: string
  category: PresetCategory
  description: string
  demoNotes: string
  params: SynthParams
  builtIn?: boolean
}

export const USER_PRESETS_STORAGE_KEY = 'lmc-synth-presets'
export const SYNTH_PANEL_STORAGE_KEY = 'lmc-synth-panel-collapsed'
const MAX_USER_PRESETS = 50

/** Read persisted collapsed state of SynthPanel without writing to localStorage. */
export function loadSynthPanelCollapsed(): boolean {
  try {
    if (typeof localStorage === 'undefined') return true
    const stored = localStorage.getItem(SYNTH_PANEL_STORAGE_KEY)
    return stored === null ? true : stored === 'true'
  } catch {
    return true
  }
}

/** Persist collapsed state of SynthPanel on explicit user action only. */
export function saveSynthPanelCollapsed(value: boolean): void {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(SYNTH_PANEL_STORAGE_KEY, String(value))
  } catch { /* private mode / quota — ignore */ }
}
const VALID_CATEGORIES = new Set<string>(['bass', 'lead', 'pad', 'keys', 'pluck', 'fx', 'user'])

function makePreset(
  id: string,
  name: string,
  category: Exclude<PresetCategory, 'user'>,
  description: string,
  demoNotes: string,
  patch: Partial<SynthParams>,
): SynthPreset {
  return {
    id,
    name,
    category,
    description,
    demoNotes,
    builtIn: true,
    params: clampSynthParams(patch, DEFAULT_SYNTH_PARAMS),
  }
}

export const FACTORY_PRESETS: readonly SynthPreset[] = [
  /* ── Bass ── */
  makePreset(
    'factory-sub-sine',
    'Sub Weight',
    'bass',
    'Clean sine sub with gentle warmth and tight release',
    'c2 c2 g1 f1',
    { sound: 'sine', oscillator: 'sine', attack: 0.004, decay: 0.2, sustain: 0.75, release: 0.14, filterType: 'lpf', filterCutoff: 650, filterResonance: 0.12, drive: 0.1 },
  ),
  makePreset(
    'factory-acid-saw',
    'Resonant Saw Bass',
    'bass',
    'Snappy low-pass sawtooth bass with squelchy resonance',
    'c2 c3 eb2 g2',
    { sound: 'sawtooth', oscillator: 'sawtooth', attack: 0.003, decay: 0.18, sustain: 0.35, release: 0.12, filterType: 'lpf', filterCutoff: 950, filterResonance: 0.62, drive: 0.25 },
  ),
  makePreset(
    'factory-moog-bass',
    'Analog Bass',
    'bass',
    'Classic sampled analog synth bass layer',
    'c2 g2 bb1 c2',
    { sound: 'moog', oscillator: 'sawtooth', attack: 0.005, decay: 0.25, sustain: 0.6, release: 0.2, filterType: 'lpf', filterCutoff: 1400, filterResonance: 0.28, chorus: 0.15 },
  ),

  /* ── Keys ── */
  makePreset(
    'factory-grand-piano',
    'Concert Grand',
    'keys',
    'FluidR3 General MIDI acoustic grand piano in subtle room',
    'c4 e4 g4 b4',
    { sound: 'gm_piano', oscillator: 'triangle', attack: 0.002, decay: 0.6, sustain: 0.45, release: 0.45, filterType: 'lpf', filterCutoff: 12000, filterResonance: 0.05, room: 0.3 },
  ),
  makePreset(
    'factory-rhodes-ep',
    'Stage Electric Piano',
    'keys',
    'Warm Rhodes-style electric piano with stereo chorus & room',
    'd3 f3 a3 c4',
    { sound: 'gm_epiano1', oscillator: 'sine', attack: 0.004, decay: 0.5, sustain: 0.5, release: 0.5, filterType: 'lpf', filterCutoff: 7500, filterResonance: 0.08, chorus: 0.35, room: 0.35 },
  ),
  makePreset(
    'factory-organ-rock',
    'Drawbar Organ',
    'keys',
    'Sustained rock organ with grit and spring-like ambience',
    'g3 b3 d4 g4',
    { sound: 'gm_rock_organ', oscillator: 'square', attack: 0.01, decay: 0.12, sustain: 0.9, release: 0.15, filterType: 'lpf', filterCutoff: 5200, filterResonance: 0.15, drive: 0.2, room: 0.25 },
  ),

  /* ── Lead ── */
  makePreset(
    'factory-supersaw',
    'Detuned Supersaw',
    'lead',
    'Three-oscillator detuned saw stack with chorus and delay',
    'c4 eb4 g4 bb4',
    { sound: 'supersaw', oscillator: 'sawtooth', attack: 0.015, decay: 0.22, sustain: 0.72, release: 0.35, filterType: 'lpf', filterCutoff: 4800, filterResonance: 0.2, chorus: 0.4, delay: 0.28, delayTime: 0.25, room: 0.3 },
  ),
  makePreset(
    'factory-retro-square',
    'Retro Square Lead',
    'lead',
    'Crisp 8-bit square lead with slap delay',
    'e4 g4 b4 d5',
    { sound: 'square', oscillator: 'square', attack: 0.005, decay: 0.18, sustain: 0.65, release: 0.2, filterType: 'lpf', filterCutoff: 3400, filterResonance: 0.22, delay: 0.3, delayTime: 0.18 },
  ),
  makePreset(
    'factory-gm-fifths',
    'Fifths Synth Lead',
    'lead',
    'Harmonic synth lead tuned in fifths with wide reverb',
    'a3 c4 e4 g4',
    { sound: 'gm_lead_7_fifths', oscillator: 'sawtooth', attack: 0.012, decay: 0.24, sustain: 0.78, release: 0.38, filterType: 'lpf', filterCutoff: 6000, filterResonance: 0.18, delay: 0.22, delayTime: 0.375, room: 0.4 },
  ),

  /* ── Pad ── */
  makePreset(
    'factory-warm-pad',
    'Warm Analog Pad',
    'pad',
    'Slow-swelling FluidR3 warm pad in lush hall reverb',
    'c3 g3 b3 e4',
    { sound: 'gm_pad_warm', oscillator: 'triangle', attack: 0.45, decay: 0.7, sustain: 0.85, release: 1.8, filterType: 'lpf', filterCutoff: 2400, filterResonance: 0.12, chorus: 0.45, room: 0.7 },
  ),
  makePreset(
    'factory-juno-pad',
    'Tape Chorus Pad',
    'pad',
    'Sampled vintage synth chord pad with slow attack',
    'f3 a3 c4 e4',
    { sound: 'juno', oscillator: 'sawtooth', attack: 0.3, decay: 0.5, sustain: 0.82, release: 1.4, filterType: 'lpf', filterCutoff: 2900, filterResonance: 0.1, chorus: 0.55, delay: 0.2, delayTime: 0.375, room: 0.6 },
  ),
  makePreset(
    'factory-halo-pad',
    'Glass Halo Choir',
    'pad',
    'Shimmering GM pad with airy high-cut sparkle',
    'd3 a3 e4 f#4',
    { sound: 'gm_pad_halo', oscillator: 'sine', attack: 0.6, decay: 0.8, sustain: 0.88, release: 2.2, filterType: 'lpf', filterCutoff: 4200, filterResonance: 0.15, delay: 0.35, delayTime: 0.5, room: 0.75 },
  ),

  /* ── Pluck ── */
  makePreset(
    'factory-kalimba',
    'Velvet Kalimba',
    'pluck',
    'Organic thumb-piano pluck with dotted echo',
    'c4 e4 g4 d4',
    { sound: 'gm_kalimba', oscillator: 'sine', attack: 0.002, decay: 0.35, sustain: 0.12, release: 0.32, filterType: 'lpf', filterCutoff: 6500, filterResonance: 0.08, delay: 0.32, delayTime: 0.375, room: 0.38 },
  ),
  makePreset(
    'factory-string-pluck',
    'Crisp Triangle Pluck',
    'pluck',
    'Percussive muted string pluck for tight arpeggios',
    'e3 b3 e4 g4',
    { sound: 'pluck', oscillator: 'triangle', attack: 0.001, decay: 0.22, sustain: 0.05, release: 0.2, filterType: 'lpf', filterCutoff: 3200, filterResonance: 0.24, delay: 0.25, delayTime: 0.25, room: 0.28 },
  ),

  /* ── FX ── */
  makePreset(
    'factory-crystal-fx',
    'Crystal Atmosphere',
    'fx',
    'Metallic bell texture filtered through high resonance & space',
    'c5 g4 d5 a4',
    { sound: 'gm_fx_crystal', oscillator: 'sine', attack: 0.08, decay: 0.9, sustain: 0.4, release: 2.4, filterType: 'bpf', filterCutoff: 2800, filterResonance: 0.48, chorus: 0.5, delay: 0.45, delayTime: 0.33, room: 0.8 },
  ),
  makePreset(
    'factory-scifi-sweep',
    'Sci-Fi Telemetry',
    'fx',
    'Saturated sci-fi GM texture with modulated chorus & echo',
    'f3 c4 gb4 ab4',
    { sound: 'gm_fx_sci_fi', oscillator: 'sawtooth', attack: 0.15, decay: 0.55, sustain: 0.55, release: 1.5, filterType: 'bpf', filterCutoff: 1900, filterResonance: 0.52, drive: 0.3, chorus: 0.4, delay: 0.5, delayTime: 0.4, room: 0.65 },
  ),
]

function sanitizeStoredPreset(raw: unknown): SynthPreset | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || !r.id.trim() || r.id.length > 64) return null
  if (typeof r.name !== 'string' || !r.name.trim()) return null
  const name = r.name.trim().slice(0, 48)
  const category: PresetCategory =
    typeof r.category === 'string' && VALID_CATEGORIES.has(r.category)
      ? (r.category as PresetCategory)
      : 'user'
  const description = typeof r.description === 'string' ? r.description.slice(0, 120) : ''
  const demoNotes =
    typeof r.demoNotes === 'string' && /^[a-gA-G0-9#b\s~[\]<>]+$/.test(r.demoNotes)
      ? r.demoNotes.slice(0, 64)
      : 'c3 e3 g3 b3'
  const paramsRaw =
    r.params && typeof r.params === 'object' && !Array.isArray(r.params)
      ? (r.params as Partial<SynthParams>)
      : {}

  return {
    id: r.id.trim(),
    name,
    category: 'user',
    description: category === 'user' ? description : `${category}: ${description}`.slice(0, 120),
    demoNotes,
    builtIn: false,
    params: clampSynthParams(paramsRaw, DEFAULT_SYNTH_PARAMS),
  }
}

/** Load validated user presets from localStorage (never writes on read). */
export function loadUserPresets(): SynthPreset[] {
  try {
    if (typeof localStorage === 'undefined') return []
    const raw = localStorage.getItem(USER_PRESETS_STORAGE_KEY)
    if (!raw) return []
    const parsed = safeJsonParse<unknown>(raw, null)
    if (!Array.isArray(parsed)) return []
    const clean: SynthPreset[] = []
    for (const item of parsed) {
      const sanitized = sanitizeStoredPreset(item)
      if (sanitized) clean.push(sanitized)
      if (clean.length >= MAX_USER_PRESETS) break
    }
    return clean
  } catch {
    return []
  }
}

function writeUserPresets(presets: SynthPreset[]): void {
  try {
    if (typeof localStorage === 'undefined') return
    if (presets.length === 0) {
      localStorage.removeItem(USER_PRESETS_STORAGE_KEY)
    } else {
      localStorage.setItem(USER_PRESETS_STORAGE_KEY, JSON.stringify(presets))
    }
  } catch { /* private mode / quota — ignore */ }
}

/** Save a user preset explicitly triggered by user click. */
export function saveUserPreset(
  name: string,
  params: SynthParams,
  demoNotes = 'c3 e3 g3 b3',
): SynthPreset[] {
  const cleanName = name.trim().slice(0, 48)
  if (!cleanName) return loadUserPresets()
  const existing = loadUserPresets()
  const nextPreset: SynthPreset = {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    category: 'user',
    description: params.sound,
    demoNotes,
    builtIn: false,
    params: clampSynthParams(params, DEFAULT_SYNTH_PARAMS),
  }
  const updated = [nextPreset, ...existing].slice(0, MAX_USER_PRESETS)
  writeUserPresets(updated)
  return updated
}

/** Delete a saved user preset by id on explicit user action. */
export function deleteUserPreset(id: string): SynthPreset[] {
  const updated = loadUserPresets().filter((p) => p.id !== id)
  writeUserPresets(updated)
  return updated
}
