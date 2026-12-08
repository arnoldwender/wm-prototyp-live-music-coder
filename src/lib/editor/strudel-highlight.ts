// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Arnold Wender / Wender Media

/* CodeMirror 6 active-hap highlight extension + React RAF loop hook. */

import { useEffect, useRef, type RefObject } from 'react'
import { EditorView, Decoration, type DecorationSet } from '@codemirror/view'
import { StateField, StateEffect, type Text } from '@codemirror/state'
import type { StrudelReplInstance, StrudelHap } from '../../types/strudel-repl'

export interface HighlightRange {
  from: number
  to: number
}

export const setHighlights = StateEffect.define<HighlightRange[]>()

export const highlightField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none
  },
  update(decorations, tr) {
    let next = decorations.map(tr.changes)
    for (const effect of tr.effects) {
      if (effect.is(setHighlights)) {
        const marks = effect.value
          .filter(({ from, to }) => from >= 0 && to <= tr.newDoc.length && from < to)
          .map(({ from, to }) =>
            Decoration.mark({
              attributes: {
                style:
                  'background-color: var(--color-strudel-highlight-bg); outline: 1px solid var(--color-strudel-highlight-border); border-radius: var(--radius-sm);',
              },
            }).range(from, to),
          )
        next = Decoration.set(marks, true)
      }
    }
    return next
  },
  provide: (f) => EditorView.decorations.from(f),
})

/** Extract valid document ranges from active Strudel haps. */
export function extractHighlightRangesFromHaps(
  haps: readonly StrudelHap[],
  doc: Pick<Text, 'lines' | 'line' | 'length'>,
): HighlightRange[] {
  const ranges: HighlightRange[] = []
  for (const hap of haps) {
    const locations = hap.context?.locations
    if (!locations) continue
    for (const loc of locations) {
      if (typeof loc.start === 'number' && typeof loc.end === 'number') {
        const from = Math.max(0, loc.start)
        const to = Math.min(doc.length, loc.end)
        if (from < to) ranges.push({ from, to })
      } else if (
        typeof loc.start === 'object' &&
        loc.start !== null &&
        loc.start.line !== undefined
      ) {
        const endLoc =
          typeof loc.end === 'object' && loc.end !== null ? loc.end : undefined
        const startLine = Math.max(1, Math.min(loc.start.line, doc.lines))
        const endLine = Math.max(startLine, Math.min(endLoc?.line ?? startLine, doc.lines))
        const from = doc.line(startLine).from + (loc.start.column ?? 0)
        const to = doc.line(endLine).from + (endLoc?.column ?? doc.line(endLine).length)
        if (from >= 0 && to <= doc.length && from < to) {
          ranges.push({ from, to })
        }
      }
    }
  }
  return ranges
}

/** Drive active-note code decorations while Strudel playback is active. */
export function useStrudelHighlightLoop(
  isPlaying: boolean,
  viewRef: RefObject<EditorView | null>,
  replRef: RefObject<StrudelReplInstance | null>,
): void {
  const animFrameRef = useRef<number | null>(null)

  useEffect(() => {
    if (!isPlaying) {
      if (viewRef.current) {
        viewRef.current.dispatch({ effects: setHighlights.of([]) })
      }
      return
    }

    let running = true
    const tick = () => {
      if (!running) return
      const view = viewRef.current
      const repl = replRef.current

      if (view && repl?.scheduler) {
        try {
          const now = repl.scheduler.now()
          const pattern = repl.state?.pattern
          if (pattern?.queryArc) {
            const haps = pattern.queryArc(now, now + 0.125)
            const ranges = extractHighlightRangesFromHaps(haps, view.state.doc)
            view.dispatch({ effects: setHighlights.of(ranges) })
          }
        } catch {
          /* ignore transient errors during live pattern swap */
        }
      }

      animFrameRef.current = requestAnimationFrame(tick)
    }

    animFrameRef.current = requestAnimationFrame(tick)
    return () => {
      running = false
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current)
        animFrameRef.current = null
      }
    }
  }, [isPlaying, viewRef, replRef])
}
