/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   URL sharing — encode/decode project snippets into
   URL-safe compressed hashes via lz-string.
   ────────────────────────────────────────────────────────── */

import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import type { EngineType } from '../../types/engine';
import { safeJsonParse } from './local';
import { DEFAULT_BPM, MAX_BPM, MIN_BPM } from '../constants';

/** Valid engine identifiers — used to validate URL-decoded data */
const VALID_ENGINES: readonly EngineType[] = ['strudel', 'tonejs', 'webaudio', 'midi'] as const;

/** Data structure for URL-shared code snippets */
export interface UrlShareData {
  code: string;
  bpm: number;
  engine: EngineType;
}

/** Encode share data to a URL-safe compressed string */
export function encodeToUrl(data: UrlShareData): string {
  const json = JSON.stringify(data);
  return compressToEncodedURIComponent(json);
}

/** Decode a compressed string back to share data. Returns null on failure. */
export function decodeFromUrl(hash: string): UrlShareData | null {
  try {
    const json = decompressFromEncodedURIComponent(hash);
    if (!json) return null;
    if (json.length > 65536) return null; // 64KB cap — prevents memory DoS via crafted compressed payload
    const parsed = safeJsonParse<unknown>(json, null);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const p = parsed as Record<string, unknown>;
    if (typeof p.code !== 'string') return null;
    /* Validate engine is a known EngineType — fall back to strudel for unknown values */
    const engine: EngineType =
      typeof p.engine === 'string' && VALID_ENGINES.includes(p.engine as EngineType)
        ? (p.engine as EngineType)
        : 'strudel';
    const bpm =
      typeof p.bpm === 'number' && Number.isFinite(p.bpm)
        ? Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(p.bpm)))
        : DEFAULT_BPM;
    return {
      code: p.code,
      bpm,
      engine,
    };
  } catch {
    return null;
  }
}

/** Generate a full shareable URL with #code= hash */
export function generateShareUrl(data: UrlShareData): string {
  const hash = encodeToUrl(data);
  return `${window.location.origin}${window.location.pathname}#code=${hash}`;
}

/** Read share data from the current URL hash.
 *
 *  Works under both routers:
 *  - BrowserRouter (web): `window.location.hash` is whatever we set,
 *    so `#code=xxx` is read directly.
 *  - HashRouter (Electron): `window.location.hash` starts with `#/route`
 *    followed by an optional `?code=xxx` query segment that HashRouter
 *    leaves in place. We search the raw hash string for `code=` and
 *    extract everything after it up to the next `&` or `#` boundary.
 *
 *  Returns null when no share payload is present or decoding fails.
 *
 *  NOTE: prefer passing share data via router `location.state` where
 *  possible (see `encodeShareToState` in Examples / SessionPiece) —
 *  state survives HashRouter correctly and does not leak the code into
 *  the URL. This reader stays as a fallback for external share links
 *  that legitimately arrive via the URL.
 */
export function readShareFromUrl(): UrlShareData | null {
  const hash = window.location.hash;
  if (!hash) return null;
  const match = /[#&?]code=([^&#]+)/.exec(hash);
  if (!match) return null;
  return decodeFromUrl(match[1]);
}
