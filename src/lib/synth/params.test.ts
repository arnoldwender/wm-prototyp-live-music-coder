// @vitest-environment node
/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Unit tests for SynthParams extraction, Strudel code sync,
   dynamic-expression preservation, and preset code generation.
   ────────────────────────────────────────────────────────── */

import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SYNTH_PARAMS,
  applySynthParamToCode,
  buildPresetCode,
  clampSynthParams,
  codeHasMidiSynth,
  extractSynthParams,
} from './params'

describe('synth/params', () => {
  it('detects midikeys() / midin() calls while ignoring comments', () => {
    expect(codeHasMidiSynth('note("c3 e3").s("sawtooth")')).toBe(false)
    expect(codeHasMidiSynth('// const kb = await midikeys(0)\nnote("c3").s("sine")')).toBe(false)
    expect(codeHasMidiSynth('const kb = await midikeys(0)\n$: kb().s("gm_piano")')).toBe(true)
    expect(codeHasMidiSynth('const cc = await midin(0)\nnote("c3").lpf(cc(70).range(200, 4000))')).toBe(true)
  })

  it('extracts oscillator, filter, ADSR, and effects from a midikeys chain even alongside drums', () => {
    const code = [
      'const kb = await midikeys(0)',
      '$: kb().s("gm_epiano1").lpf(1450).lpq(5).attack(0.02).decay(0.4).sustain(0.75).release(0.9).room(0.45).delay(0.2).delaytime(0.35).chorus(0.3).shape(0.15)',
      '',
      '$: s("bd ~ hh sd").gain(0.5)',
    ].join('\n')

    const parsed = extractSynthParams(code)
    expect(parsed.sound).toBe('gm_epiano1')
    expect(parsed.oscillator).toBe('sine')
    expect(parsed.filterType).toBe('lpf')
    expect(parsed.filterCutoff).toBe(1450)
    expect(parsed.filterResonance).toBeCloseTo((5 - 0.5) / 19.5, 2)
    expect(parsed.attack).toBeCloseTo(0.02, 3)
    expect(parsed.decay).toBeCloseTo(0.4, 3)
    expect(parsed.sustain).toBeCloseTo(0.75, 2)
    expect(parsed.release).toBeCloseTo(0.9, 3)
    expect(parsed.room).toBeCloseTo(0.45, 2)
    expect(parsed.delay).toBeCloseTo(0.2, 2)
    expect(parsed.delayTime).toBeCloseTo(0.35, 2)
    expect(parsed.chorus).toBeCloseTo(0.3, 2)
    expect(parsed.drive).toBeCloseTo(0.15, 2)
  })

  it('preserves dynamic cc() arguments without overwriting or returning NaN', () => {
    const code = 'const kb = await midikeys(0)\n$: kb().s("sawtooth").lpf(cc(70).range(400, 4000)).room(0.3)'
    const extracted = extractSynthParams(code)
    expect(extracted.sound).toBe('sawtooth')
    expect(extracted.oscillator).toBe('sawtooth')
    expect(extracted.filterCutoff).toBe(DEFAULT_SYNTH_PARAMS.filterCutoff)
    expect(extracted.room).toBeCloseTo(0.3, 2)

    const next = clampSynthParams({ ...extracted, filterCutoff: 900, attack: 0.08 })
    const updatedFilter = applySynthParamToCode(code, 'filterCutoff', next)
    expect(updatedFilter).toContain('.lpf(cc(70).range(400, 4000))')

    const updatedAttack = applySynthParamToCode(code, 'attack', next)
    expect(updatedAttack).toContain('.attack(0.08)')
    expect(updatedAttack).toContain('.lpf(cc(70).range(400, 4000))')
  })

  it('updates literal calls cleanly, removes zeroed effects, and omits unsupported .notch()', () => {
    const baseCode = 'const kb = await midikeys(0)\n$: kb().s("sine").lpf(800).room(0.5)'
    const p1 = clampSynthParams({ ...DEFAULT_SYNTH_PARAMS, sound: 'triangle', oscillator: 'triangle', room: 0 })
    const c1 = applySynthParamToCode(baseCode, 'sound', p1)
    expect(c1).toContain('.s("triangle")')

    const c2 = applySynthParamToCode(c1, 'room', p1)
    expect(c2).not.toContain('.room(')

    const pNotch = clampSynthParams({ ...p1, filterType: 'notch', filterCutoff: 1200 })
    const c3 = applySynthParamToCode(c2, 'filterType', pNotch)
    expect(c3).not.toContain('.notch(')
    expect(c3).not.toContain('.lpf(')
  })

  it('leaves pure drum patterns untouched when applying melodic synth params', () => {
    const drumsOnly = '$: s("bd ~ hh sd").gain(0.7)'
    const next = clampSynthParams({ ...DEFAULT_SYNTH_PARAMS, attack: 0.1 })
    expect(applySynthParamToCode(drumsOnly, 'attack', next)).toBe(drumsOnly)
  })

  it('builds complete preset code for both midikeys and preview note modes', () => {
    const midiCode = buildPresetCode(
      {
        demoNotes: 'c3 e3 g3 b3',
        params: clampSynthParams({
          sound: 'gm_pad_warm',
          attack: 0.25,
          release: 1.2,
          filterCutoff: 1600,
          room: 0.6,
          delay: 0.3,
          delayTime: 0.375,
        }),
      },
      true,
    )
    expect(midiCode).toContain('const kb = await midikeys(0)')
    expect(midiCode).toContain('.s("gm_pad_warm")')
    expect(midiCode).toContain('.lpf(1600)')
    expect(midiCode).toContain('.attack(0.25)')
    expect(midiCode).toContain('.room(0.6)')
    expect(midiCode).toContain('.delaytime(0.38)')

    const noteCode = buildPresetCode(
      {
        demoNotes: 'c3 e3 g3 b3',
        params: clampSynthParams({ sound: 'supersaw', filterCutoff: 2400 }),
      },
      false,
    )
    expect(noteCode.startsWith('note("c3 e3 g3 b3")')).toBe(true)
    expect(noteCode).toContain('.s("supersaw")')
  })
})
