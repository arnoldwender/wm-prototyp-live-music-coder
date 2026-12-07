// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Arnold Wender / Wender Media

/** Shared TypeScript interfaces for runtime Strudel REPL & Pattern objects */

export interface StrudelTimeSpan {
  begin: number
  end: number
}

export interface StrudelHapLocation {
  start?: number | { line?: number; column?: number }
  end?: number | { line?: number; column?: number }
}

export interface StrudelHap {
  whole?: { begin?: number; end?: number }
  part?: { begin?: number; end?: number }
  value: Record<string, unknown>
  context?: {
    locations?: StrudelHapLocation[]
    [key: string]: unknown
  }
}

export interface StrudelPattern {
  queryArc(begin: number, end: number): StrudelHap[]
  [key: string]: unknown
}

export interface StrudelCcRef {
  value: number
  range?: (min: number, max: number) => unknown
}

export interface StrudelReplInstance {
  scheduler: {
    start(): void
    stop(): void
    setPattern(p: unknown): void
    now(): number
  }
  evaluate: (code: string, autostart?: boolean) => Promise<unknown>
  start: () => void
  stop: () => void
  setCpm?: (cpm: number) => unknown
  setCps?: (cps: number) => unknown
  state: {
    miniLocations: unknown[]
    widgets?: unknown[]
    pattern: StrudelPattern | null
    activeCode: string
    [key: string]: unknown
  }
  [key: string]: unknown
}
