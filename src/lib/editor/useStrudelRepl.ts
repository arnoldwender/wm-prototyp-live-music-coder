// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Arnold Wender / Wender Media

/* Hook managing the Strudel REPL lifecycle, heavy audio asset
 * loading (respecting NetworkInformation saveData), CM6 keymaps,
 * and evaluation / stop handlers. */

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { EditorView } from '@codemirror/view';
import { useAppStore } from '../store';
import { isSaveDataEnabled } from '../network/save-data';
import { resetStrudelTap } from '../audio/strudel-tap';
import { setStrudelCM, syncWidgetsAfterEval } from './inline-widgets';
import type { StrudelReplInstance } from '../../types/strudel-repl';

export interface UseStrudelReplOptions {
  viewRef: RefObject<EditorView | null>;
  isPlaying: boolean;
  togglePlay: () => void;
  onEvaluatedCode: (rawCode: string) => void;
}

export function useStrudelRepl({
  viewRef,
  isPlaying,
  togglePlay,
  onEvaluatedCode,
}: UseStrudelReplOptions) {
  const replRef = useRef<StrudelReplInstance | null>(null);
  const strudelExtRef = useRef<typeof import('@strudel/codemirror') | null>(null);
  const heavyAssetsPromiseRef = useRef<Promise<void> | null>(null);
  const onEvaluatedCodeRef = useRef(onEvaluatedCode);

  const [ready, setReady] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  useEffect(() => {
    onEvaluatedCodeRef.current = onEvaluatedCode;
  }, [onEvaluatedCode]);

  const ensureHeavyAudioAssets = useCallback((repl: StrudelReplInstance) => {
    if (!heavyAssetsPromiseRef.current) {
      heavyAssetsPromiseRef.current = (async () => {
        try {
          const { loadDefaultDirtSamples } = await import('../audio/defaultSamples');
          await loadDefaultDirtSamples(repl);
        } catch (err) {
          console.error('[StrudelEditor] Sample loading failed:', err);
        }
        try {
          const { loadAllExtensions } = await import('../strudel-extensions');
          await loadAllExtensions();
        } catch (err) {
          console.warn('[StrudelEditor] Extensions load failed:', err);
        }
      })();
    }
    return heavyAssetsPromiseRef.current;
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { initStrudel } = await import('@strudel/web');
        await (await import('../audio/context')).adoptSharedContextForStrudel();
        const repl = await initStrudel({
          afterEval: ({ meta }: { meta?: { widgets?: unknown[]; miniLocations?: unknown[] } }) => {
            const view = viewRef.current;
            if (view && meta) {
              import('./inline-widgets').then(({ syncWidgetsAfterEval }) => {
                if (!mounted) return;
                if (replRef.current?.state) {
                  replRef.current.state.widgets = meta.widgets ?? [];
                  replRef.current.state.miniLocations = meta.miniLocations ?? [];
                }
                if (replRef.current) {
                  syncWidgetsAfterEval(view, replRef.current);
                }
              });
            }
          },
        });
        if (!mounted) return;
        replRef.current = repl;
        window.__strudelRepl = repl;

        try {
          const webaudio = await import('@strudel/webaudio');
          if (typeof webaudio.initAudioOnFirstClick === 'function') webaudio.initAudioOnFirstClick();
        } catch { /* not available */ }

        try {
          const { evalScope } = await import('@strudel/web');
          await evalScope(import('@strudel/midi'));
        } catch (e) {
          console.warn('[StrudelEditor] @strudel/midi load failed:', e);
        }

        try {
          const { customMidikeys, customMidin } = await import('../midi/strudel-keys');
          window.midikeys = customMidikeys;
          window.midin = customMidin;
        } catch (e) {
          console.warn('[StrudelEditor] Custom MIDI registration failed:', e);
        }

        try {
          const strudelCM = await import('@strudel/codemirror');
          strudelExtRef.current = strudelCM;
          setStrudelCM(strudelCM);
          if (strudelCM.sliderWithID) window.sliderWithID = strudelCM.sliderWithID as Window['sliderWithID'];
          if (strudelCM.slider) window.slider = strudelCM.slider as Window['slider'];
        } catch (err) {
          console.warn('[StrudelEditor] @strudel/codemirror extensions not available:', err);
        }

        /* Metered / Save-Data connections defer Dirt-Samples & optional extensions until first eval */
        if (!isSaveDataEnabled()) {
          await ensureHeavyAudioAssets(repl);
        }

        try {
          const { startGamepadPolling } = await import('../input/gamepad');
          startGamepadPolling();
        } catch { /* gamepad not available */ }

        if (mounted) setReady(true);
      } catch (err) {
        console.error('[StrudelEditor] Init failed:', err);
        if (mounted) setEvalError(`Init failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    })();

    return () => {
      mounted = false;
      replRef.current?.stop();
      import('../input/gamepad').then(({ stopGamepadPolling }) => stopGamepadPolling()).catch(() => {});
      import('../strudel-extensions').then(({ stopKeyListener, stopClockSync }) => {
        stopKeyListener();
        stopClockSync();
      }).catch(() => {});
    };
  }, [ensureHeavyAudioAssets, viewRef]);

  const handleEvaluate = useCallback(async () => {
    if (useAppStore.getState().untrustedCodePending) return;
    if (!replRef.current) { setEvalError('Not ready'); return; }
    const view = viewRef.current;
    if (!view) return;

    setEvaluating(true);
    setEvalError(null);
    try {
      await ensureHeavyAudioAssets(replRef.current);
      try {
        const { getAudioContext } = await import('@strudel/webaudio');
        const ctx = getAudioContext();
        if (ctx?.state === 'suspended') await ctx.resume();
      } catch { /* AudioContext resume handled by Strudel */ }

      const rawCode = view.state.doc.toString();
      let code = rawCode;
      let formatEvalError = (err: unknown) => (err instanceof Error ? err.message : String(err));
      try {
        const { prepareStrudelCode, clearKeyBindings, formatStrudelEvalError } =
          await import('../strudel-extensions');
        formatEvalError = formatStrudelEvalError;
        code = prepareStrudelCode(code);
        clearKeyBindings();
      } catch { /* extensions not loaded */ }
      if (!code.trim()) { setEvaluating(false); return; }

      try {
        await replRef.current.evaluate(code, true);
      } catch (err) {
        setEvalError(formatEvalError(err));
        setEvaluating(false);
        return;
      }

      onEvaluatedCodeRef.current(rawCode);
      syncWidgetsAfterEval(view, replRef.current);

      resetStrudelTap();
      [100, 300, 600, 1000, 2000].forEach((ms) => setTimeout(() => resetStrudelTap(), ms));

      try {
        const { broadcastTransport } = await import('../strudel-extensions');
        broadcastTransport(true);
      } catch { /* extensions not loaded */ }

      const evalStore = useAppStore.getState();
      evalStore.incrementEval();
      evalStore.trackEngine('strudel');
      if (!isPlaying) togglePlay();
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : String(err));
    } finally {
      setEvaluating(false);
    }
  }, [ensureHeavyAudioAssets, isPlaying, togglePlay, viewRef]);

  const handleStop = useCallback(() => {
    try { replRef.current?.stop(); } catch { /* ignored if not started */ }
    window.__lmcStopAllNotes?.();
    void import('../strudel-extensions').then(({ broadcastTransport }) => broadcastTransport(false)).catch(() => {});
    if (isPlaying) togglePlay();
  }, [isPlaying, togglePlay]);

  const evaluateLiveCode = useCallback(async (rawCode: string) => {
    if (!replRef.current || useAppStore.getState().untrustedCodePending) return;
    await ensureHeavyAudioAssets(replRef.current);
    const { prepareStrudelCode, clearKeyBindings, formatStrudelEvalError } =
      await import('../strudel-extensions');
    try {
      const prepared = prepareStrudelCode(rawCode);
      clearKeyBindings();
      if (!prepared.trim()) return;
      await replRef.current.evaluate(prepared, true);
      onEvaluatedCodeRef.current(rawCode);
      resetStrudelTap();
      setEvalError(null);
      const v = viewRef.current;
      if (v) syncWidgetsAfterEval(v, replRef.current);
    } catch (err) {
      setEvalError(formatStrudelEvalError(err));
    }
  }, [ensureHeavyAudioAssets, viewRef]);

  return {
    replRef,
    strudelExtRef,
    ready,
    evaluating,
    evalError,
    setEvalError,
    handleEvaluate,
    handleStop,
    evaluateLiveCode,
  };
}
