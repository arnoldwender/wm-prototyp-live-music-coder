/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Editor preferences — shape, defaults and localStorage I/O.

   Kept out of SettingsPanel.tsx so that file exports nothing but
   the component: a module that mixes components with plain
   functions loses React Fast Refresh, and every edit to the
   panel would full-reload the page instead of hot-swapping it.
   ────────────────────────────────────────────────────────── */

import { safeJsonParse } from '../persistence/local';

export interface EditorSettings {
  themeId: string;
  fontSize: number;
  vimMode: boolean;
  zenMode: boolean;
  lineNumbers: boolean;
  wordWrap: boolean;
}

const STORAGE_KEY = 'lmc-editor-settings';

export const DEFAULT_SETTINGS: EditorSettings = {
  themeId: 'purple',
  fontSize: 14,
  vimMode: false,
  zenMode: false,
  lineNumbers: true,
  wordWrap: false,
};

const VALID_THEME_RE = /^[a-z0-9-]{1,32}$/i;

/** Load and validate settings from localStorage */
export function loadSettings(): EditorSettings {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_SETTINGS };
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = safeJsonParse<unknown>(raw, null);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...DEFAULT_SETTINGS };
    }
    const p = parsed as Record<string, unknown>;
    const fontSize =
      typeof p.fontSize === 'number' && Number.isFinite(p.fontSize)
        ? Math.min(24, Math.max(10, Math.round(p.fontSize)))
        : DEFAULT_SETTINGS.fontSize;
    return {
      themeId:
        typeof p.themeId === 'string' && VALID_THEME_RE.test(p.themeId)
          ? p.themeId
          : DEFAULT_SETTINGS.themeId,
      fontSize,
      vimMode: typeof p.vimMode === 'boolean' ? p.vimMode : DEFAULT_SETTINGS.vimMode,
      zenMode: typeof p.zenMode === 'boolean' ? p.zenMode : DEFAULT_SETTINGS.zenMode,
      lineNumbers: typeof p.lineNumbers === 'boolean' ? p.lineNumbers : DEFAULT_SETTINGS.lineNumbers,
      wordWrap: typeof p.wordWrap === 'boolean' ? p.wordWrap : DEFAULT_SETTINGS.wordWrap,
    };
  } catch { /* corrupted storage */ }
  return { ...DEFAULT_SETTINGS };
}

/** Save settings to localStorage */
export function saveSettings(settings: EditorSettings): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch { /* storage unavailable or full */ }
}
