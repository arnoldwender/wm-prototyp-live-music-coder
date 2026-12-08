/* SPDX-License-Identifier: AGPL-3.0-or-later
   Copyright (c) 2026 Arnold Wender / Wender Media
   ────────────────────────────────────────────────────────── */

import { describe, expect, it } from 'vitest'
import { Text } from '@codemirror/state'
import type { StrudelHap } from '../../types/strudel-repl'
import { extractHighlightRangesFromHaps } from './strudel-highlight'

describe('editor/strudel-highlight', () => {
  it('extracts numeric ranges clamped to document bounds', () => {
    const doc = Text.of(['note("c3 e3").s("sawtooth")'])
    const haps = [
      { context: { locations: [{ start: 6, end: 8 }, { start: 9, end: 999 }] } },
    ] as unknown as StrudelHap[]

    const ranges = extractHighlightRangesFromHaps(haps, doc)
    expect(ranges).toEqual([
      { from: 6, to: 8 },
      { from: 9, to: doc.length },
    ])
  })

  it('extracts 1-based line/column ranges safely across lines', () => {
    const doc = Text.of(['note("c3")', '.s("sine")'])
    const haps = [
      {
        context: {
          locations: [{ start: { line: 2, column: 3 }, end: { line: 2, column: 9 } }],
        },
      },
    ] as unknown as StrudelHap[]

    const ranges = extractHighlightRangesFromHaps(haps, doc)
    expect(ranges).toEqual([{ from: 14, to: 20 }])
  })
})
