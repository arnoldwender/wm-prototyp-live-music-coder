// @vitest-environment node
/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ────────────────────────────────────────────────────────── */

import { describe, expect, it } from 'vitest'
import { isSaveDataEnabled } from './save-data'

describe('network/save-data', () => {
  it('returns false when navigator or connection API is absent', () => {
    expect(isSaveDataEnabled(undefined)).toBe(false)
    expect(isSaveDataEnabled({})).toBe(false)
    expect(isSaveDataEnabled({ connection: { saveData: false, effectiveType: '4g' } })).toBe(false)
  })

  it('returns true when saveData flag is enabled', () => {
    expect(isSaveDataEnabled({ connection: { saveData: true, effectiveType: '4g' } })).toBe(true)
  })

  it('returns true on slow-2g or 2g connections even when saveData is unset', () => {
    expect(isSaveDataEnabled({ connection: { effectiveType: 'slow-2g' } })).toBe(true)
    expect(isSaveDataEnabled({ connection: { effectiveType: '2g' } })).toBe(true)
    expect(isSaveDataEnabled({ connection: { effectiveType: '3g' } })).toBe(false)
  })
})
