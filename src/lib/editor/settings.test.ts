/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ────────────────────────────────────────────────────────── */
import { describe, it, expect, beforeEach } from 'vitest';
import { DEFAULT_SETTINGS, loadSettings } from './settings';

function ensureLocalStorage(): void {
  if (typeof globalThis.localStorage === 'undefined' || typeof globalThis.localStorage.setItem !== 'function') {
    const store: Record<string, string> = {};
    globalThis.localStorage = {
      getItem: (key: string) => store[key] ?? null,
      setItem: (key: string, value: string) => { store[key] = value; },
      removeItem: (key: string) => { delete store[key]; },
      clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
      get length() { return Object.keys(store).length; },
      key: (index: number) => Object.keys(store)[index] ?? null,
    };
  }
}

describe('Editor settings validation', () => {
  beforeEach(() => {
    ensureLocalStorage();
    localStorage.clear();
  });

  it('returns defaults when localStorage is empty or malformed JSON', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    localStorage.setItem('lmc-editor-settings', '{not-json');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('rejects prototype pollution payloads cleanly', () => {
    localStorage.setItem('lmc-editor-settings', '{"__proto__":{"polluted":true},"fontSize":18}');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('clamps fontSize and validates field types', () => {
    localStorage.setItem('lmc-editor-settings', JSON.stringify({
      themeId: '<script>',
      fontSize: 999,
      vimMode: 'yes',
      zenMode: true,
      lineNumbers: false,
      wordWrap: 1,
    }));
    expect(loadSettings()).toEqual({
      themeId: 'purple',
      fontSize: 24,
      vimMode: false,
      zenMode: true,
      lineNumbers: false,
      wordWrap: false,
    });
  });
});
