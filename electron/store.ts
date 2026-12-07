// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Arnold Wender / Wender Media

import { app } from 'electron'
import { join } from 'node:path'
import { chmodSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'

// --- Recent file entry ---
interface RecentFile {
  path: string
  name: string
  date: string
}

// --- Window bounds ---
interface WindowBounds {
  x: number
  y: number
  width: number
  height: number
}

// --- App preferences schema ---
export interface AppPreferences {
  recentFiles: RecentFile[]
  windowBounds: WindowBounds | null
  minimizeToTray: boolean
  lastSavePath: string | null
  encryptedGistToken: string | null
}

const DEFAULTS: AppPreferences = {
  recentFiles: [],
  windowBounds: null,
  minimizeToTray: false,
  lastSavePath: null,
  encryptedGistToken: null,
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isValidBounds(value: unknown): value is WindowBounds {
  if (!isPlainRecord(value)) return false
  return (
    typeof value.x === 'number' &&
    Number.isFinite(value.x) &&
    typeof value.y === 'number' &&
    Number.isFinite(value.y) &&
    typeof value.width === 'number' &&
    Number.isFinite(value.width) &&
    value.width >= 200 &&
    typeof value.height === 'number' &&
    Number.isFinite(value.height) &&
    value.height >= 200
  )
}

/** Parse and validate preferences JSON strictly, guarding against prototype pollution and corrupt fields. */
export function parsePreferencesJson(raw: string): AppPreferences {
  const parsed: unknown = JSON.parse(raw, (key, value) => {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      throw new Error(`Forbidden key in preferences: ${key}`)
    }
    return value
  })
  if (!isPlainRecord(parsed)) {
    throw new Error('Preferences root must be a JSON object')
  }

  const recentFiles: RecentFile[] = Array.isArray(parsed.recentFiles)
    ? parsed.recentFiles
        .filter(
          (entry): entry is RecentFile =>
            isPlainRecord(entry) &&
            typeof entry.path === 'string' &&
            entry.path.length > 0 &&
            typeof entry.name === 'string' &&
            typeof entry.date === 'string',
        )
        .slice(0, 10)
    : []

  const windowBounds = isValidBounds(parsed.windowBounds) ? parsed.windowBounds : null
  const minimizeToTray =
    typeof parsed.minimizeToTray === 'boolean' ? parsed.minimizeToTray : DEFAULTS.minimizeToTray
  const lastSavePath =
    typeof parsed.lastSavePath === 'string' && parsed.lastSavePath.length > 0
      ? parsed.lastSavePath
      : null
  const encryptedGistToken =
    typeof parsed.encryptedGistToken === 'string' && parsed.encryptedGistToken.length > 0
      ? parsed.encryptedGistToken
      : null

  return {
    recentFiles,
    windowBounds,
    minimizeToTray,
    lastSavePath,
    encryptedGistToken,
  }
}

/** Simple JSON-based preferences store — lazy-initialized after app ready */
class PreferencesStore {
  private data: AppPreferences | null = null
  private filePath: string | null = null

  private init(): void {
    if (this.filePath) return
    const userDataPath = app.getPath('userData')
    mkdirSync(userDataPath, { recursive: true, mode: 0o700 })
    this.filePath = join(userDataPath, 'preferences.json')
    this.data = this.load()
  }

  private load(): AppPreferences {
    try {
      const raw = readFileSync(this.filePath!, 'utf-8')
      return parsePreferencesJson(raw)
    } catch (err) {
      const code = (err as NodeJS.ErrnoException | null)?.code
      if (code !== 'ENOENT') {
        console.warn('[electron/store] Failed to load preferences, falling back to defaults:', err)
      }
      return { ...DEFAULTS }
    }
  }

  private save(): void {
    if (!this.filePath || !this.data) return
    const tmpPath = `${this.filePath}.${process.pid}.tmp`
    try {
      writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), { encoding: 'utf-8', mode: 0o600 })
      renameSync(tmpPath, this.filePath)
      chmodSync(this.filePath, 0o600)
    } catch (err) {
      console.warn('[electron/store] Failed to save preferences:', err)
    }
  }

  get<K extends keyof AppPreferences>(key: K): AppPreferences[K] {
    this.init()
    return this.data![key]
  }

  set<K extends keyof AppPreferences>(key: K, value: AppPreferences[K]): void {
    this.init()
    this.data![key] = value
    this.save()
  }
}

// --- Singleton store instance (lazy — safe to import before app.whenReady) ---
export const appStore = new PreferencesStore()

/** Reset internal singleton path/cache (for unit tests). */
export function resetStoreForTest(): void {
  ;(appStore as unknown as { data: AppPreferences | null; filePath: string | null }).data = null
  ;(appStore as unknown as { data: AppPreferences | null; filePath: string | null }).filePath = null
}

/**
 * Add a file to the recent files list.
 * Deduplicates by path, keeps max 10 entries, most recent first.
 */
export function addRecentFile(filePath: string, name: string): void {
  const recent = appStore.get('recentFiles')
  const filtered = recent.filter((entry: RecentFile) => entry.path !== filePath)
  filtered.unshift({ path: filePath, name, date: new Date().toISOString() })
  appStore.set('recentFiles', filtered.slice(0, 10))
}
