/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ────────────────────────────────────────────────────────── */

import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAppStore } from '../store'
import { FACTORY_PRESETS } from '../synth/presets'
import { useSynthCodeSync } from './useSynthCodeSync'

describe('editor/useSynthCodeSync', () => {
  beforeEach(() => {
    useAppStore.setState(useAppStore.getInitialState())
    localStorage.clear()
  })

  it('tracks lmc-midi-note highlights and maps hardware CC 70..77 knobs', () => {
    const { result } = renderHook(() =>
      useSynthCodeSync({
        activeFileId: 'file_1',
        activeFileCode: 'note("c3 e3").s("sine")',
        midiConnected: true,
        getView: () => null,
      }),
    )

    act(() => {
      window.dispatchEvent(new CustomEvent('lmc-midi-note', { detail: { note: 60, on: true } }))
    })
    expect(result.current.synthActiveNotes).toEqual([60])

    act(() => {
      window.dispatchEvent(new CustomEvent('lmc-midi-cc', { detail: { cc: 74, value: 0.75 } }))
      window.dispatchEvent(new CustomEvent('lmc-midi-cc', { detail: { cc: 72, value: 0.9 } }))
    })
    expect(result.current.synthParams.room).toBeCloseTo(0.75, 2)
    expect(result.current.synthParams.oscillator).toBe('sawtooth')
  })

  it('updates store and dispatches bidirectional code edits when a preset is selected', () => {
    let docText = 'const kb = await midikeys(0)\n$: kb().s("sine")'
    const dispatch = vi.fn((spec: { changes: { insert: string } }) => {
      docText = spec.changes.insert
    })
    const fakeView = {
      state: { doc: { toString: () => docText } },
      dispatch,
    }

    const { result } = renderHook(() =>
      useSynthCodeSync({
        activeFileId: 'file_1',
        activeFileCode: docText,
        midiConnected: false,
        getView: () => fakeView as unknown as never,
      }),
    )

    expect(result.current.synthPanelVisible).toBe(true)

    const padPreset = FACTORY_PRESETS.find((p) => p.id === 'factory-warm-pad')!
    act(() => {
      result.current.handleSelectPreset(padPreset)
    })

    expect(dispatch).toHaveBeenCalledTimes(1)
    expect(docText).toContain('midikeys(0)')
    expect(docText).toContain('.s("gm_pad_warm")')
  })
})
