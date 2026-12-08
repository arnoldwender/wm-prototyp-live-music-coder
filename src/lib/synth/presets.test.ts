/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Unit tests for factory presets and safe localStorage
   persistence of user presets ('lmc-synth-presets').
   ────────────────────────────────────────────────────────── */

import { beforeEach, describe, expect, it } from 'vitest'
import { clampSynthParams, DEFAULT_SYNTH_PARAMS } from './params'
import {
  FACTORY_PRESETS,
  USER_PRESETS_STORAGE_KEY,
  deleteUserPreset,
  loadUserPresets,
  saveUserPreset,
} from './presets'

describe('synth/presets', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('ships valid factory presets across all synth categories', () => {
    expect(FACTORY_PRESETS.length).toBeGreaterThanOrEqual(14)
    const categories = new Set(FACTORY_PRESETS.map((p) => p.category))
    expect(categories.has('bass')).toBe(true)
    expect(categories.has('keys')).toBe(true)
    expect(categories.has('lead')).toBe(true)
    expect(categories.has('pad')).toBe(true)
    expect(categories.has('pluck')).toBe(true)
    expect(categories.has('fx')).toBe(true)
    for (const preset of FACTORY_PRESETS) {
      expect(preset.builtIn).toBe(true)
      expect(preset.params.filterCutoff).toBeGreaterThanOrEqual(20)
      expect(preset.params.filterCutoff).toBeLessThanOrEqual(20000)
    }
  })

  it('never writes to localStorage on initial read', () => {
    expect(loadUserPresets()).toEqual([])
    expect(localStorage.getItem(USER_PRESETS_STORAGE_KEY)).toBeNull()
  })

  it('rejects malformed or prototype-polluting storage payloads safely', () => {
    localStorage.setItem(
      USER_PRESETS_STORAGE_KEY,
      '[{"id":"bad","name":"ok","__proto__":{"polluted":true}}]',
    )
    expect(loadUserPresets()).toEqual([])

    localStorage.setItem(
      USER_PRESETS_STORAGE_KEY,
      JSON.stringify([
        { id: 'u1', name: 'Valid Lead', params: { filterCutoff: 999999, room: 5 } },
        { id: '', name: 'Missing Id' },
      ]),
    )
    const loaded = loadUserPresets()
    expect(loaded).toHaveLength(1)
    expect(loaded[0].params.filterCutoff).toBe(20000)
    expect(loaded[0].params.room).toBe(1)
  })

  it('saves and deletes user presets only when explicitly invoked', () => {
    const custom = clampSynthParams({ ...DEFAULT_SYNTH_PARAMS, sound: 'supersaw', room: 0.55 })
    const saved = saveUserPreset('  Neon Brass  ', custom)
    expect(saved).toHaveLength(1)
    expect(saved[0].name).toBe('Neon Brass')
    expect(saved[0].category).toBe('user')
    expect(localStorage.getItem(USER_PRESETS_STORAGE_KEY)).not.toBeNull()

    const afterDelete = deleteUserPreset(saved[0].id)
    expect(afterDelete).toEqual([])
    expect(localStorage.getItem(USER_PRESETS_STORAGE_KEY)).toBeNull()
  })
})
