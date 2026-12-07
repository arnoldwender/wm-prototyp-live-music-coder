// @vitest-environment node
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Arnold Wender / Wender Media

import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let tempUserData = ''

vi.mock('electron', () => ({
  app: {
    getPath: () => tempUserData,
  },
}))

describe('electron/store hardening', () => {
  beforeEach(() => {
    tempUserData = mkdtempSync(path.join(tmpdir(), 'lmc-store-test-'))
  })

  afterEach(async () => {
    const { resetStoreForTest } = await import('./store')
    resetStoreForTest()
    if (tempUserData) {
      rmSync(tempUserData, { recursive: true, force: true })
    }
  })

  it('rejects prototype pollution and validates fields in parsePreferencesJson', async () => {
    const { parsePreferencesJson } = await import('./store')
    expect(() => parsePreferencesJson('{"__proto__":{"polluted":true}}')).toThrow()
    expect(() => parsePreferencesJson('[]')).toThrow()

    const sanitized = parsePreferencesJson(
      JSON.stringify({
        recentFiles: [
          { path: '/tmp/a.lmc', name: 'a.lmc', date: '2026-12-07' },
          { path: '', name: 'bad', date: '2026-12-07' },
          42,
        ],
        windowBounds: { x: 10, y: 20, width: 50, height: 50 },
        minimizeToTray: 'yes',
        lastSavePath: '/tmp/a.lmc',
        encryptedGistToken: 123,
      }),
    )

    expect(sanitized.recentFiles).toHaveLength(1)
    expect(sanitized.windowBounds).toBeNull()
    expect(sanitized.minimizeToTray).toBe(false)
    expect(sanitized.lastSavePath).toBe('/tmp/a.lmc')
    expect(sanitized.encryptedGistToken).toBeNull()
  })

  it('writes preferences atomically with 0o600 permissions and handles corrupt files cleanly', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const prefPath = path.join(tempUserData, 'preferences.json')
      writeFileSync(prefPath, '{corrupt json', 'utf-8')

      const { appStore, resetStoreForTest } = await import('./store')
      resetStoreForTest()
      expect(appStore.get('recentFiles')).toEqual([])
      expect(warnSpy).toHaveBeenCalled()

      appStore.set('lastSavePath', '/tmp/test.lmc')
      const mode = statSync(prefPath).mode & 0o777
      expect(mode).toBe(0o600)
    } finally {
      warnSpy.mockRestore()
    }
  })
})
