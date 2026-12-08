/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Synchronizes Zustand synth parameters with:
     - the global voice engine (window.__lmcSetSynthParams)
     - the active CodeMirror document (bidirectional code sync)
     - hardware MIDI CC knobs (CC 1 & 70–77)
     - held note visual highlights (lmc-midi-note events)
   ────────────────────────────────────────────────────────── */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { EditorView } from '@codemirror/view'
import { useShallow } from 'zustand/react/shallow'
import { useAppStore } from '../store'
import {
  applySynthParamToCode,
  buildPresetCode,
  codeHasMidiSynth,
  extractSynthParams,
  type SynthParams,
} from '../synth/params'
import {
  loadSynthPanelCollapsed,
  saveSynthPanelCollapsed,
  type SynthPreset,
} from '../synth/presets'

export interface UseSynthCodeSyncOptions {
  activeFileId: string | undefined
  activeFileCode: string | undefined
  midiConnected: boolean
  getView: () => EditorView | null
}

const LOG2_MIN = Math.log2(20)
const LOG2_RANGE = Math.log2(20000) - LOG2_MIN

export function useSynthCodeSync({
  activeFileId,
  activeFileCode,
  midiConnected,
  getView,
}: UseSynthCodeSyncOptions) {
  const {
    synthPanelOpen,
    setSynthPanelOpen,
    synthSound,
    synthOscillator,
    synthAttack,
    synthDecay,
    synthSustain,
    synthRelease,
    synthFilterType,
    synthFilterCutoff,
    synthFilterResonance,
    synthRoom,
    synthDelay,
    synthDelayTime,
    synthChorus,
    synthDrive,
    synthActivePresetId,
    setSynthActivePresetId,
    setSynthOscillator,
    setSynthFilterCutoff,
    setSynthFilterResonance,
    updateSynthParams,
    updateFileCode,
  } = useAppStore(
    useShallow((s) => ({
      synthPanelOpen: s.synthPanelOpen,
      setSynthPanelOpen: s.setSynthPanelOpen,
      synthSound: s.synthSound,
      synthOscillator: s.synthOscillator,
      synthAttack: s.synthAttack,
      synthDecay: s.synthDecay,
      synthSustain: s.synthSustain,
      synthRelease: s.synthRelease,
      synthFilterType: s.synthFilterType,
      synthFilterCutoff: s.synthFilterCutoff,
      synthFilterResonance: s.synthFilterResonance,
      synthRoom: s.synthRoom,
      synthDelay: s.synthDelay,
      synthDelayTime: s.synthDelayTime,
      synthChorus: s.synthChorus,
      synthDrive: s.synthDrive,
      synthActivePresetId: s.synthActivePresetId,
      setSynthActivePresetId: s.setSynthActivePresetId,
      setSynthOscillator: s.setSynthOscillator,
      setSynthFilterCutoff: s.setSynthFilterCutoff,
      setSynthFilterResonance: s.setSynthFilterResonance,
      updateSynthParams: s.updateSynthParams,
      updateFileCode: s.updateFileCode,
    })),
  )

  const synthParams: SynthParams = useMemo(() => ({
    sound: synthSound,
    oscillator: synthOscillator,
    attack: synthAttack,
    decay: synthDecay,
    sustain: synthSustain,
    release: synthRelease,
    filterType: synthFilterType,
    filterCutoff: synthFilterCutoff,
    filterResonance: synthFilterResonance,
    room: synthRoom,
    delay: synthDelay,
    delayTime: synthDelayTime,
    chorus: synthChorus,
    drive: synthDrive,
  }), [
    synthSound,
    synthOscillator,
    synthAttack,
    synthDecay,
    synthSustain,
    synthRelease,
    synthFilterType,
    synthFilterCutoff,
    synthFilterResonance,
    synthRoom,
    synthDelay,
    synthDelayTime,
    synthChorus,
    synthDrive,
  ])

  const [synthCollapsed, setSynthCollapsed] = useState<boolean>(() => loadSynthPanelCollapsed())
  const [synthActiveNotes, setSynthActiveNotes] = useState<number[]>([])

  /* Extract synth params when switching active file tabs */
  const lastExtractedFileRef = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (activeFileId === undefined || activeFileCode === undefined) return
    if (lastExtractedFileRef.current === activeFileId) return
    lastExtractedFileRef.current = activeFileId
    updateSynthParams(extractSynthParams(activeFileCode))
  }, [activeFileId, activeFileCode, updateSynthParams])

  /* Push parameter updates to the shared Web Audio voice engine */
  useEffect(() => {
    window.__lmcSetSynthParams?.(synthParams as unknown as Record<string, unknown>)
  }, [synthParams])

  /* Mirror physical MIDI note-on / note-off events onto VirtualKeyboard */
  useEffect(() => {
    const timers = new Map<number, ReturnType<typeof setTimeout>>()
    const handleNote = (e: Event) => {
      const { note, on } = (e as CustomEvent<{ note: number; on: boolean }>).detail
      const existingTimer = timers.get(note)
      if (existingTimer) {
        clearTimeout(existingTimer)
        timers.delete(note)
      }
      setSynthActiveNotes((prev) =>
        on ? [...prev.filter((n) => n !== note), note] : prev.filter((n) => n !== note),
      )
      if (on) {
        timers.set(
          note,
          setTimeout(() => {
            timers.delete(note)
            setSynthActiveNotes((prev) => prev.filter((n) => n !== note))
          }, 8000),
        )
      }
    }
    window.addEventListener('lmc-midi-note', handleNote)
    return () => {
      window.removeEventListener('lmc-midi-note', handleNote)
      for (const timer of timers.values()) clearTimeout(timer)
      timers.clear()
    }
  }, [])

  /* Map hardware CC knobs (Akai MPK mini 3 K1-K8 + mod wheel) to Synth Mode */
  useEffect(() => {
    const handleCc = (e: Event) => {
      const { cc, value } = (e as CustomEvent<{ cc: number; value: number }>).detail
      if (cc === 70 || cc === 1) {
        setSynthFilterCutoff(Math.pow(2, LOG2_MIN + value * LOG2_RANGE))
      } else if (cc === 71) {
        setSynthFilterResonance(value)
      } else if (cc === 72) {
        const types = ['sine', 'triangle', 'square', 'sawtooth'] as const
        setSynthOscillator(types[Math.min(3, Math.floor(value * 4))])
      } else if (cc === 73) {
        updateSynthParams({ attack: 0.001 + value * 0.5 })
      } else if (cc === 74) {
        updateSynthParams({ room: value })
      } else if (cc === 75) {
        updateSynthParams({ release: 0.02 + value * 2.5 })
      } else if (cc === 76) {
        updateSynthParams({ delay: value })
      } else if (cc === 77) {
        updateSynthParams({ drive: value })
      }
    }
    window.addEventListener('lmc-midi-cc', handleCc)
    return () => window.removeEventListener('lmc-midi-cc', handleCc)
  }, [setSynthFilterCutoff, setSynthFilterResonance, setSynthOscillator, updateSynthParams])

  const hasMidiCode = useMemo(() => codeHasMidiSynth(activeFileCode ?? ''), [activeFileCode])
  const synthPanelVisible = midiConnected || synthPanelOpen || hasMidiCode

  const handleToggleSynthToolbar = useCallback(() => {
    if (!synthPanelVisible || synthCollapsed) {
      setSynthPanelOpen(true)
      setSynthCollapsed(false)
    } else {
      setSynthPanelOpen(false)
    }
  }, [synthPanelVisible, synthCollapsed, setSynthPanelOpen])

  const handleToggleSynthCollapsed = useCallback(() => {
    setSynthCollapsed((prev) => {
      const next = !prev
      saveSynthPanelCollapsed(next)
      return next
    })
  }, [])

  const handleSynthParamChange = useCallback(<K extends keyof SynthParams>(
    key: K,
    value: SynthParams[K],
  ) => {
    const patch = { [key]: value } as Partial<SynthParams>
    updateSynthParams(patch)
    setSynthActivePresetId(null)

    const view = getView()
    if (!view || activeFileId === undefined) return
    const nextParams = { ...synthParams, ...patch }
    if (key === 'oscillator') nextParams.sound = String(value)
    const currentCode = view.state.doc.toString()
    const updatedCode = applySynthParamToCode(currentCode, key, nextParams)
    if (updatedCode !== currentCode) {
      view.dispatch({ changes: { from: 0, to: currentCode.length, insert: updatedCode } })
      updateFileCode(activeFileId, updatedCode)
    }
  }, [activeFileId, getView, synthParams, updateFileCode, updateSynthParams, setSynthActivePresetId])

  const handleSelectPreset = useCallback((preset: SynthPreset) => {
    updateSynthParams(preset.params)
    setSynthActivePresetId(preset.id)
    const view = getView()
    if (!view || activeFileId === undefined) return
    const currentCode = view.state.doc.toString()
    const useMidiKeys = midiConnected || codeHasMidiSynth(currentCode)
    const nextCode = buildPresetCode(preset, useMidiKeys)
    view.dispatch({ changes: { from: 0, to: currentCode.length, insert: nextCode } })
    updateFileCode(activeFileId, nextCode)
  }, [activeFileId, getView, midiConnected, updateFileCode, updateSynthParams, setSynthActivePresetId])

  const handlePreviewPreset = useCallback((preset: SynthPreset) => {
    updateSynthParams(preset.params)
    setSynthActivePresetId(preset.id)
    window.__lmcPlayNote?.(60, 0.75)
  }, [updateSynthParams, setSynthActivePresetId])

  const handleSynthNoteOn = useCallback((note: number, velocity: number) => {
    window.__lmcSetSynthParams?.(synthParams as unknown as Record<string, unknown>)
    window.__lmcPlayNote?.(note, velocity, { hold: true })
  }, [synthParams])

  const handleSynthNoteOff = useCallback((note: number) => {
    window.__lmcStopNote?.(note)
  }, [])

  const syncFromEvaluatedCode = useCallback((code: string) => {
    updateSynthParams(extractSynthParams(code))
  }, [updateSynthParams])

  return {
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
  }
}
