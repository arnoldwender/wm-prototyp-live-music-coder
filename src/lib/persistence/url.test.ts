/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ────────────────────────────────────────────────────────── */
import { describe, it, expect } from 'vitest';
import { compressToEncodedURIComponent } from 'lz-string';
import { encodeToUrl, decodeFromUrl, type UrlShareData } from './url';

describe('URL sharing', () => {
  it('encodes and decodes share data', () => {
    const data: UrlShareData = {
      code: 'note("c3 e3 g3").s("sawtooth")',
      bpm: 140,
      engine: 'strudel',
    };
    const hash = encodeToUrl(data);
    expect(hash).toBeTruthy();
    expect(typeof hash).toBe('string');

    const decoded = decodeFromUrl(hash);
    expect(decoded).not.toBeNull();
    expect(decoded!.code).toBe(data.code);
    expect(decoded!.bpm).toBe(140);
    expect(decoded!.engine).toBe('strudel');
  });

  it('handles empty code', () => {
    const data: UrlShareData = { code: '', bpm: 120, engine: 'strudel' };
    const hash = encodeToUrl(data);
    const decoded = decodeFromUrl(hash);
    expect(decoded!.code).toBe('');
  });

  it('returns null for invalid hash', () => {
    expect(decodeFromUrl('invalid-data!!!')).toBeNull();
  });

  it('compresses data significantly', () => {
    const longCode = 'note("c3 e3 g3").s("sawtooth").lpf(800).delay(0.5)'.repeat(10);
    const data: UrlShareData = { code: longCode, bpm: 120, engine: 'strudel' };
    const hash = encodeToUrl(data);
    expect(hash.length).toBeLessThan(longCode.length);
  });

  it('rejects prototype-polluted or malformed URL payloads and clamps finite bpm', () => {
    const protoPayload = compressToEncodedURIComponent('{"__proto__":{"polluted":true},"code":"s(\\"bd\\")","bpm":120}');
    expect(decodeFromUrl(protoPayload)).toBeNull();

    const wrongCodePayload = compressToEncodedURIComponent('{"code":123,"bpm":120,"engine":"strudel"}');
    expect(decodeFromUrl(wrongCodePayload)).toBeNull();

    const nanBpmPayload = compressToEncodedURIComponent('{"code":"s(\\"bd\\")","bpm":"fast","engine":"invalid"}');
    const decoded = decodeFromUrl(nanBpmPayload);
    expect(decoded).toEqual({ code: 's("bd")', bpm: 120, engine: 'strudel' });

    const outOfRangeBpm = compressToEncodedURIComponent('{"code":"s(\\"bd\\")","bpm":99999,"engine":"tonejs"}');
    expect(decodeFromUrl(outOfRangeBpm)?.bpm).toBe(300);
  });
});
