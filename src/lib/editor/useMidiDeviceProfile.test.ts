/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ────────────────────────────────────────────────────────── */

import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useMidiDeviceProfile } from './useMidiDeviceProfile'

describe('editor/useMidiDeviceProfile', () => {
  const origRequestMidi = navigator.requestMIDIAccess

  afterEach(() => {
    Object.defineProperty(navigator, 'requestMIDIAccess', {
      value: origRequestMidi,
      configurable: true,
    })
  })

  it('returns disconnected state when Web MIDI API is unavailable', () => {
    Object.defineProperty(navigator, 'requestMIDIAccess', {
      value: undefined,
      configurable: true,
    })
    const { result } = renderHook(() => useMidiDeviceProfile())
    expect(result.current).toEqual({ midiConnected: false, midiDeviceName: '' })
  })

  it('detects connected MIDI device and populates factory midimap profile', async () => {
    const addListener = vi.fn()
    const removeListener = vi.fn()
    Object.defineProperty(navigator, 'requestMIDIAccess', {
      value: vi.fn().mockResolvedValue({
        inputs: new Map([['in1', { id: 'in1', name: 'MPK mini 3' }]]),
        addEventListener: addListener,
        removeEventListener: removeListener,
      }),
      configurable: true,
    })

    const { result, unmount } = renderHook(() => useMidiDeviceProfile())

    await waitFor(() => {
      expect(result.current.midiConnected).toBe(true)
      expect(result.current.midiDeviceName).toBe('MPK mini 3')
    })

    unmount()
    expect(removeListener).toHaveBeenCalled()
  })
})
