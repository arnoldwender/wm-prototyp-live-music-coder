/* SPDX-License-Identifier: AGPL-3.0-or-later
   Copyright (c) 2026 Arnold Wender / Wender Media
   ────────────────────────────────────────────────────────── */

import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useRef } from 'react'
import type { EditorView } from '@codemirror/view'
import { useStrudelRepl } from './useStrudelRepl'

describe('editor/useStrudelRepl', () => {
  it('sets Not ready error when handleEvaluate runs before REPL init', async () => {
    const { result } = renderHook(() => {
      const viewRef = useRef<EditorView | null>(null)
      return useStrudelRepl({
        viewRef,
        isPlaying: false,
        togglePlay: vi.fn(),
        onEvaluatedCode: vi.fn(),
      })
    })

    await act(async () => {
      await result.current.handleEvaluate()
    })

    expect(result.current.evalError).toBe('Not ready')
    expect(result.current.ready).toBe(false)
  })
})
