// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Arnold Wender / Wender Media

/* Strudel editor — integrates @strudel/codemirror for slider widgets,
 * pattern highlighting, and full REPL features alongside custom CM6. */

import { useEffect, useRef, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EditorView, keymap } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { useAppStore } from '../../lib/store';
import { getBaseExtensions } from '../../lib/editor/setup';
import { getEngineExtensions } from '../../lib/editor/extensions';
import { toggleLayerMute, toggleLayerSolo } from '../../lib/audio/layer-mute';
import { highlightField, useStrudelHighlightLoop } from '../../lib/editor/strudel-highlight';
import { useMidiDeviceProfile } from '../../lib/editor/useMidiDeviceProfile';
import { useSynthCodeSync } from '../../lib/editor/useSynthCodeSync';
import { useStrudelRepl } from '../../lib/editor/useStrudelRepl';
import { Button, Tooltip } from '../atoms';
import { ErrorBar } from '../molecules/ErrorBar';
import { MidiComposeBanner, MidiToolbarMenu } from '../molecules/MidiToolbarMenu';
import SynthPanel from './SynthPanel';
/* Side-effect import — registers window.__lmcPlayNote / __lmcStopNote / __lmcSetSynthParams */
import '../../lib/midi/strudel-keys';
import { Play, Square, Loader2, RotateCcw, Download, Sliders } from 'lucide-react';

export function StrudelEditor() {
  const { t } = useTranslation();
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  const [liveMode, setLiveMode] = useState(true);
  const [composeMode, setComposeMode] = useState(false);
  const [clearArmed, setClearArmed] = useState(false);

  const liveModeRef = useRef(true);
  const isPlayingRef = useRef(false);
  const composeModeRef = useRef(false);
  const handleStopRef = useRef<(() => void) | null>(null);
  const handleEvaluateRef = useRef<(() => Promise<void>) | null>(null);
  const evalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isPlaying = useAppStore((s) => s.isPlaying);
  const togglePlay = useAppStore((s) => s.togglePlay);
  const files = useAppStore((s) => s.files);
  const updateFileCode = useAppStore((s) => s.updateFileCode);
  const editorTheme = useAppStore((s) => s.editorTheme);
  const vimMode = useAppStore((s) => s.vimMode);
  const editorFontSize = useAppStore((s) => s.editorSettings.fontSize);
  const editorLineNumbers = useAppStore((s) => s.editorSettings.lineNumbers);
  const editorWordWrap = useAppStore((s) => s.editorSettings.wordWrap);

  const activeFile = files.find((f) => f.active);
  const activeFileId = activeFile?.id;
  const activeFileCode = activeFile?.code;
  const activeFileEngine = activeFile?.engine;

  useEffect(() => { liveModeRef.current = liveMode; }, [liveMode]);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { composeModeRef.current = composeMode; }, [composeMode]);
  useEffect(() => () => { if (clearTimerRef.current) clearTimeout(clearTimerRef.current); }, []);

  const getView = useCallback(() => viewRef.current, []);
  const { midiConnected, midiDeviceName } = useMidiDeviceProfile();

  const {
    synthParams,
    synthActivePresetId,
    synthPanelVisible,
    synthCollapsed,
    synthActiveNotes,
    handleToggleSynthToolbar,
    handleToggleSynthCollapsed,
    handleSynthParamChange,
    handleSelectPreset,
    handlePreviewPreset,
    handleSynthNoteOn,
    handleSynthNoteOff,
    syncFromEvaluatedCode,
  } = useSynthCodeSync({
    activeFileId,
    activeFileCode,
    midiConnected,
    getView,
  });

  const {
    replRef,
    strudelExtRef,
    ready,
    evaluating,
    evalError,
    setEvalError,
    handleEvaluate,
    handleStop,
    evaluateLiveCode,
  } = useStrudelRepl({
    viewRef,
    isPlaying,
    togglePlay,
    onEvaluatedCode: syncFromEvaluatedCode,
  });

  useEffect(() => { handleEvaluateRef.current = handleEvaluate; }, [handleEvaluate]);
  useEffect(() => { handleStopRef.current = handleStop; }, [handleStop]);

  const evaluateLiveRef = useRef(evaluateLiveCode);
  useEffect(() => { evaluateLiveRef.current = evaluateLiveCode; }, [evaluateLiveCode]);

  const loadMidiCode = useCallback((code: string) => {
    const view = viewRef.current;
    if (!view || activeFileId === undefined) return;
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } });
    updateFileCode(activeFileId, code);
    setTimeout(() => { if (viewRef.current) void handleEvaluateRef.current?.(); }, 100);
  }, [activeFileId, updateFileCode]);

  /* Instantiate CodeMirror 6 with live-eval listener and Strudel extensions */
  const editorKey = `${activeFileId ?? ''}:${activeFileEngine ?? ''}`;
  const prevEditorKeyRef = useRef(editorKey);

  useEffect(() => {
    if (!editorRef.current || activeFileId === undefined || activeFileEngine === undefined) return;
    const sameFile = prevEditorKeyRef.current === editorKey;
    prevEditorKeyRef.current = editorKey;
    const storeDoc = useAppStore.getState().files.find((f) => f.id === activeFileId)?.code ?? '';
    const initialDoc = sameFile && viewRef.current ? viewRef.current.state.doc.toString() : storeDoc;
    viewRef.current?.destroy();
    viewRef.current = null;
    let mounted = true;

    (async () => {
      const updateListener = EditorView.updateListener.of((update) => {
        if (!update.docChanged) return;
        const code = update.state.doc.toString();
        useAppStore.getState().updateFileCode(activeFileId, code);
        const shouldEval =
          !useAppStore.getState().untrustedCodePending &&
          liveModeRef.current &&
          (isPlayingRef.current || composeModeRef.current);
        if (!shouldEval) return;
        if (evalTimerRef.current) clearTimeout(evalTimerRef.current);
        const delay = composeModeRef.current ? 300 : 150;
        evalTimerRef.current = setTimeout(() => {
          void evaluateLiveRef.current(code);
        }, delay);
      });

      const evalKeymapExt = keymap.of([
        { key: 'Ctrl-Enter', mac: 'Cmd-Enter', run: () => { void handleEvaluateRef.current?.(); return true; } },
        { key: 'Ctrl-.', mac: 'Cmd-.', run: () => { handleStopRef.current?.(); return true; } },
        {
          key: 'Escape',
          run: () => {
            if (!composeModeRef.current) return false;
            setComposeMode(false);
            return true;
          },
        },
        ...Array.from({ length: 9 }, (_, i) => ({
          key: `Ctrl-${i + 1}`,
          run: (view: EditorView) => {
            const code = view.state.doc.toString();
            const next = toggleLayerMute(code, i);
            if (next === code) return true;
            view.dispatch({ changes: { from: 0, to: code.length, insert: next } });
            void handleEvaluateRef.current?.();
            return true;
          },
        })),
        ...Array.from({ length: 9 }, (_, i) => ({
          key: `Shift-Ctrl-${i + 1}`,
          run: (view: EditorView) => {
            const code = view.state.doc.toString();
            const next = toggleLayerSolo(code, i);
            if (next === code) return true;
            view.dispatch({ changes: { from: 0, to: code.length, insert: next } });
            void handleEvaluateRef.current?.();
            return true;
          },
        })),
      ]);

      const extensions = [
        ...getBaseExtensions(editorTheme, { lineNumbers: editorLineNumbers }),
        ...getEngineExtensions(activeFileEngine ?? 'strudel'),
        highlightField,
        updateListener,
        evalKeymapExt,
      ];

      if (vimMode) {
        try {
          const vimModule = await import('@replit/codemirror-vim');
          if (vimModule.vim) extensions.push(vimModule.vim());
        } catch { /* @replit/codemirror-vim not available */ }
      }
      if (editorFontSize !== 14) {
        extensions.push(EditorView.theme({ '.cm-content': { fontSize: `${editorFontSize}px` } }));
      }
      if (editorWordWrap) {
        extensions.push(EditorView.lineWrapping);
      }

      const strudelCM = strudelExtRef.current;
      if (strudelCM) {
        try {
          if (strudelCM.sliderPlugin) extensions.push(strudelCM.sliderPlugin);
          if (strudelCM.widgetPlugin) extensions.push(strudelCM.widgetPlugin);
          if (strudelCM.highlightExtension) extensions.push(strudelCM.highlightExtension);
          if (strudelCM.flashField) extensions.push(strudelCM.flashField);
        } catch (err) {
          console.warn('[StrudelEditor] Failed to add Strudel CM extensions:', err);
        }
      }

      if (!mounted || !editorRef.current) return;
      const state = EditorState.create({ doc: initialDoc, extensions });
      viewRef.current = new EditorView({ state, parent: editorRef.current });
    })();

    return () => {
      mounted = false;
      viewRef.current?.destroy();
      viewRef.current = null;
      if (evalTimerRef.current) clearTimeout(evalTimerRef.current);
    };
  }, [activeFileId, activeFileEngine, editorKey, ready, editorTheme, vimMode, editorFontSize, editorLineNumbers, editorWordWrap, strudelExtRef]);

  /* Sync external store code changes into CM6 */
  useEffect(() => {
    const view = viewRef.current;
    if (!view || activeFileCode === undefined) return;
    const currentDoc = view.state.doc.toString();
    if (currentDoc !== activeFileCode) {
      view.dispatch({ changes: { from: 0, to: currentDoc.length, insert: activeFileCode } });
    }
  }, [activeFileCode]);

  useStrudelHighlightLoop(isPlaying, viewRef, replRef);

  const handleClear = useCallback(() => {
    const view = viewRef.current;
    if (!view || !view.state.doc.toString().trim()) return;
    if (!clearArmed) {
      setClearArmed(true);
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      clearTimerRef.current = setTimeout(() => setClearArmed(false), 2000);
      return;
    }
    setClearArmed(false);
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: '' } });
    if (activeFile) updateFileCode(activeFile.id, '');
  }, [activeFile, clearArmed, updateFileCode]);

  const handleDownload = useCallback(() => {
    const view = viewRef.current;
    if (!view) return;
    const code = view.state.doc.toString();
    if (!code.trim()) return;
    const blob = new Blob([code], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeFile?.name || 'pattern'}.js`;
    a.click();
    URL.revokeObjectURL(url);
  }, [activeFile]);

  return (
    <div className="flex flex-col h-full" style={{ backgroundColor: 'var(--color-bg)', minWidth: 0 }}>
      <div className="flex flex-wrap items-center gap-2 shrink-0" style={{ padding: 'var(--space-1) var(--space-3)', backgroundColor: 'var(--color-bg-alt)', borderBottom: '1px solid var(--color-border)' }}>
        <Tooltip content={t('editor.evaluateTooltip')}>
          <Button variant="ghost" onClick={handleEvaluate} disabled={!ready || evaluating} className="!py-0.5 !px-2 text-xs">
            {evaluating ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
            {evaluating ? t('editor.evaluating') : t('editor.run')}
          </Button>
        </Tooltip>
        <Tooltip content={t('editor.stopTooltip')}>
          <Button variant="ghost" onClick={handleStop} className="!py-0.5 !px-2 text-xs">
            <Square size={12} /> {t('editor.stop')}
          </Button>
        </Tooltip>
        <Tooltip content={t('editor.downloadTooltip')}>
          <Button variant="ghost" onClick={handleDownload} aria-label={t('editor.downloadTooltip')} className="!py-0.5 !px-2 text-xs">
            <Download size={12} />
          </Button>
        </Tooltip>
        <Tooltip content={clearArmed ? t('editor.clearArmedTooltip') : t('editor.clearTooltip')}>
          <Button variant="ghost" onClick={handleClear} aria-label={clearArmed ? t('editor.clearArmedTooltip') : t('editor.clearTooltip')} className="!py-0.5 !px-2 text-xs">
            <RotateCcw size={12} style={clearArmed ? { color: 'var(--color-error)' } : undefined} />
          </Button>
        </Tooltip>

        <label
          className="flex items-center gap-1.5 cursor-pointer select-none"
          style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}
        >
          <input
            type="checkbox"
            checked={liveMode}
            onChange={(e) => setLiveMode(e.target.checked)}
            className="cursor-pointer"
          />
          {t('editor.liveMode')}
        </label>

        {isPlaying && (
          <span className="flex items-center gap-1" style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-success)', fontFamily: 'var(--font-family-mono)' }}>
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: 'var(--color-success)' }} />
            {t('editor.playing')}
          </span>
        )}

        <MidiToolbarMenu
          midiConnected={midiConnected}
          midiDeviceName={midiDeviceName}
          composeMode={composeMode}
          onComposeModeChange={setComposeMode}
          onLoadCode={loadMidiCode}
          getEditorView={getView}
        />

        <Tooltip content={t('synth.toggleTooltip')}>
          <Button
            variant="ghost"
            onClick={handleToggleSynthToolbar}
            aria-pressed={synthPanelVisible && !synthCollapsed}
            className="!py-0.5 !px-2 text-xs"
            style={synthPanelVisible && !synthCollapsed ? { color: 'var(--color-primary-ink)' } : undefined}
          >
            <Sliders size={12} /> {t('editor.synthMode')}
          </Button>
        </Tooltip>

        <span className="ml-auto flex items-center gap-1" style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', fontFamily: 'var(--font-family-mono)' }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: ready ? 'var(--color-success)' : 'var(--color-warning)' }} />
          {ready ? t('editor.ready') : t('editor.loading')}
        </span>
      </div>

      {isPlaying && (
        <div className="shrink-0" style={{ height: 'var(--space-1)', background: 'linear-gradient(90deg, var(--color-success), var(--color-primary), var(--color-success))', backgroundSize: '200% 100%', animation: 'playing-indicator 1.5s ease-in-out infinite' }} role="status" aria-label={t('editor.playing')} />
      )}

      <SynthPanel
        visible={synthPanelVisible}
        collapsed={synthCollapsed}
        onToggleCollapsed={handleToggleSynthCollapsed}
        midiDeviceName={midiDeviceName}
        activeNotes={synthActiveNotes}
        onNoteOn={handleSynthNoteOn}
        onNoteOff={handleSynthNoteOff}
        params={synthParams}
        onParamChange={handleSynthParamChange}
        activePresetId={synthActivePresetId}
        onSelectPreset={handleSelectPreset}
        onPreviewPreset={handlePreviewPreset}
      />

      <MidiComposeBanner
        visible={composeMode}
        onExit={() => {
          void import('../../lib/midi/compose-mode').then(({ disableComposeMode }) => {
            disableComposeMode();
            setComposeMode(false);
          });
        }}
      />

      <div ref={editorRef} className="flex-1 min-h-0 overflow-hidden" />

      {evalError && <ErrorBar error={evalError} onDismiss={() => setEvalError(null)} />}
    </div>
  );
}
