/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   MidiToolbarMenu & MidiComposeBanner molecules — extracted
   from StrudelEditor.tsx with 100% i18n coverage, strict
   design-token styling, and inline MIDI Learn parameter selection
   (no window.prompt dependency, compatible with packaged Electron).
   ────────────────────────────────────────────────────────── */

import { useEffect, useRef, useState } from 'react'
import type { EditorView } from '@codemirror/view'
import { useTranslation } from 'react-i18next'
import { ChevronDown, PenLine, Piano, Volume2 } from 'lucide-react'
import { Button, Tooltip } from '../atoms'

const SOUND_BROWSER_VOICES = [
  'sine',
  'sawtooth',
  'square',
  'triangle',
  'superpiano',
  'supersaw',
  'metal',
  'pluck',
  'gm_piano',
  'gm_epiano1',
  'gm_acoustic_bass',
  'gm_pad_warm',
] as const

export interface MidiToolbarMenuProps {
  midiConnected: boolean
  midiDeviceName: string
  composeMode: boolean
  onComposeModeChange: (enabled: boolean) => void
  onLoadCode: (code: string) => void
  getEditorView: () => EditorView | null
}

export function MidiToolbarMenu({
  midiConnected,
  midiDeviceName,
  composeMode,
  onComposeModeChange,
  onLoadCode,
  getEditorView,
}: MidiToolbarMenuProps) {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [midiLearning, setMidiLearning] = useState(false)
  const [learnPickerOpen, setLearnPickerOpen] = useState(false)
  const [learnTargets, setLearnTargets] = useState<string[]>([])
  const [learnTargetInput, setLearnTargetInput] = useState('lpf')
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
        setLearnPickerOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [menuOpen])

  if (!midiConnected) return null

  const handleLoadAndClose = (code: string) => {
    onLoadCode(code)
    setMenuOpen(false)
  }

  const handleToggleCompose = () => {
    void import('../../lib/midi/compose-mode').then(({ toggleComposeMode }) => {
      const enabled = toggleComposeMode(getEditorView)
      onComposeModeChange(enabled)
      setMenuOpen(false)
    })
  }

  const handleLearnTrigger = () => {
    if (midiLearning) {
      void import('../../lib/midi/midi-learn').then(({ stopMidiLearn }) => {
        stopMidiLearn()
        setMidiLearning(false)
      })
      return
    }
    void import('../../lib/strudel-extensions').then(({ listParamNames }) => {
      const names = listParamNames()
      setLearnTargets(names)
      setLearnTargetInput(names[0] || 'lpf')
      setLearnPickerOpen((prev) => !prev)
    })
  }

  const handleConfirmLearn = (targetName: string) => {
    const cleanTarget = targetName.trim() || 'lpf'
    void import('../../lib/midi/midi-learn').then(({ startMidiLearn, onMidiLearnChange }) => {
      const unsub = onMidiLearnChange((s) => {
        if (!s.learning) {
          setMidiLearning(false)
          unsub()
        }
      })
      startMidiLearn(cleanTarget)
      setMidiLearning(true)
      setLearnPickerOpen(false)
    })
  }

  return (
    <div className="relative" ref={menuRef}>
      <Tooltip content={t('midiMenu.tooltip', { device: midiDeviceName || t('midiMenu.connected') })}>
        <Button
          variant="ghost"
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen ? 'true' : 'false'}
          aria-label={t('midiMenu.tooltip', { device: midiDeviceName || t('midiMenu.connected') })}
          className="!py-0.5 !px-2 text-xs"
          style={{ color: 'var(--color-success)' }}
        >
          <Piano size={12} aria-hidden="true" />
          <ChevronDown size={8} aria-hidden="true" />
        </Button>
      </Tooltip>

      {menuOpen && (
        <div
          className="absolute top-full left-0 z-50 mt-1 shadow-lg"
          style={{
            minWidth: 'calc(var(--space-16) * 3)',
            maxWidth: 'calc(var(--space-16) * 4)',
            backgroundColor: 'var(--color-bg-alt)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            padding: 'var(--space-1)',
          }}
        >
          {/* Device header */}
          <div
            style={{
              padding: 'var(--space-1) var(--space-3)',
              fontSize: 'var(--font-size-2xs)',
              color: 'var(--color-text-muted)',
              borderBottom: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
            }}
          >
            <Piano size={10} style={{ color: 'var(--color-success)', flexShrink: 0 }} aria-hidden="true" />
            <span className="truncate">{midiDeviceName || t('midiMenu.connected')}</span>
          </div>

          <button
            type="button"
            className="w-full text-left px-3 py-1.5 text-xs rounded hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--color-text)', backgroundColor: 'transparent' }}
            onClick={() => handleLoadAndClose('// MIDI Keyboard — Sine\nconst kb = await midikeys(0)\n$: kb().s("sine").room(0.3)')}
          >
            {t('midiMenu.testSine')}
          </button>
          <button
            type="button"
            className="w-full text-left px-3 py-1.5 text-xs rounded hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--color-text)', backgroundColor: 'transparent' }}
            onClick={() => handleLoadAndClose('// MIDI Keyboard — Sawtooth with filter\nconst kb = await midikeys(0)\n$: kb().s("sawtooth").lpf(2000).gain(0.4).room(0.3)')}
          >
            {t('midiMenu.testSawtooth')}
          </button>
          <button
            type="button"
            className="w-full text-left px-3 py-1.5 text-xs rounded hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--color-text)', backgroundColor: 'transparent' }}
            onClick={() => handleLoadAndClose('// Full MIDI Setup — Keys + Knobs + Drums\nconst kb = await midikeys(0)\nconst cc = await midin(0)\n\n$: kb().s("sawtooth")\n  .lpf(cc(70).range(400, 4000))\n  .room(cc(74).range(0, 0.8))\n  .gain(0.4)\n\n$: s("bd ~ hh sd bd hh [sd hh] hh")\n  .gain(0.5)')}
          >
            {t('midiMenu.fullSetup')}
          </button>
          <button
            type="button"
            className="w-full text-left px-3 py-1.5 text-xs rounded hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--color-text)', backgroundColor: 'transparent' }}
            onClick={() => handleLoadAndClose('// MIDI CC Knobs — Control filter and reverb\nconst cc = await midin(0)\n\nnote("c3 e3 g3 c4")\n  .s("sawtooth")\n  .lpf(cc(70).range(200, 5000))\n  .room(cc(74).range(0, 0.9))\n  .gain(0.4)')}
          >
            {t('midiMenu.ccKnobs')}
          </button>

          <div style={{ borderTop: '1px solid var(--color-border)', margin: 'var(--space-1) 0' }} />

          <button
            type="button"
            className="w-full text-left px-3 py-1.5 text-xs rounded hover:opacity-80 cursor-pointer flex items-center gap-2"
            style={{
              color: composeMode ? 'var(--color-success)' : 'var(--color-text)',
              backgroundColor: composeMode ? 'var(--color-primary-wash-subtle)' : 'transparent',
            }}
            onClick={handleToggleCompose}
          >
            <PenLine size={11} aria-hidden="true" />
            {composeMode ? t('midiMenu.composeActive') : t('midiMenu.composeStart')}
          </button>

          <div style={{ borderTop: '1px solid var(--color-border)', margin: 'var(--space-1) 0' }} />

          <div
            style={{
              padding: 'var(--space-1) var(--space-3)',
              fontSize: 'var(--font-size-2xs)',
              color: 'var(--color-text-muted)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
            }}
          >
            <Volume2 size={10} aria-hidden="true" />
            {t('midiMenu.soundBrowser')}
          </div>
          <div className="grid grid-cols-2 gap-0.5 px-1 pb-1">
            {SOUND_BROWSER_VOICES.map((sound) => (
              <button
                type="button"
                key={sound}
                className="text-left px-2 py-1 text-xs rounded hover:opacity-80 cursor-pointer truncate"
                style={{ color: 'var(--color-text)', backgroundColor: 'transparent' }}
                onClick={() => handleLoadAndClose(`const kb = await midikeys(0)\n$: kb().s("${sound}").room(0.3)`)}
              >
                {sound}
              </button>
            ))}
          </div>

          <div style={{ borderTop: '1px solid var(--color-border)', margin: 'var(--space-1) 0' }} />

          <button
            type="button"
            className="w-full text-left px-3 py-1.5 text-xs rounded hover:opacity-80 cursor-pointer flex items-center gap-2"
            style={{
              color: midiLearning ? 'var(--color-warning)' : 'var(--color-text)',
              backgroundColor: 'transparent',
            }}
            onClick={handleLearnTrigger}
          >
            {midiLearning ? t('midiMenu.learnListening') : t('midiMenu.learnStart')}
          </button>

          {learnPickerOpen && !midiLearning && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-1)',
                padding: 'var(--space-2)',
                borderTop: '1px solid var(--color-border-dim)',
              }}
            >
              <div style={{ fontSize: 'var(--font-size-2xs)', color: 'var(--color-text-muted)' }}>
                {t('midiMenu.learnPickTarget')}
              </div>
              {learnTargets.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-1)' }}>
                  {learnTargets.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => handleConfirmLearn(name)}
                      style={{
                        padding: '0 var(--space-2)',
                        backgroundColor: 'var(--color-bg)',
                        color: 'var(--color-primary-ink)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: 'var(--font-size-2xs)',
                        cursor: 'pointer',
                      }}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', gap: 'var(--space-1)' }}>
                <input
                  type="text"
                  value={learnTargetInput}
                  onChange={(e) => setLearnTargetInput(e.target.value)}
                  aria-label={t('midiMenu.learnPickTarget')}
                  style={{
                    flex: '1 1 auto',
                    minWidth: 0,
                    padding: 'var(--space-0) var(--space-2)',
                    backgroundColor: 'var(--color-bg)',
                    color: 'var(--color-text)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-size-xs)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => handleConfirmLearn(learnTargetInput)}
                  style={{
                    padding: 'var(--space-0) var(--space-2)',
                    backgroundColor: 'var(--color-primary)',
                    color: 'var(--color-on-accent)',
                    border: '1px solid var(--color-primary)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-size-xs)',
                    cursor: 'pointer',
                  }}
                >
                  {t('midiMenu.learnBind')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export interface MidiComposeBannerProps {
  visible: boolean
  onExit: () => void
}

export function MidiComposeBanner({ visible, onExit }: MidiComposeBannerProps) {
  const { t } = useTranslation()
  if (!visible) return null

  return (
    <div
      className="shrink-0 flex flex-wrap items-center gap-2"
      style={{
        padding: 'var(--space-1) var(--space-3)',
        backgroundColor: 'var(--color-primary-wash-subtle)',
        borderBottom: '1px solid var(--color-success)',
        fontSize: 'var(--font-size-xs)',
        color: 'var(--color-success)',
        fontFamily: 'var(--font-family-mono)',
      }}
    >
      <PenLine size={10} aria-hidden="true" />
      <span>{t('midiMenu.composeBanner')}</span>
      <button
        type="button"
        onClick={onExit}
        className="ml-auto cursor-pointer"
        style={{
          background: 'none',
          border: 'none',
          color: 'var(--color-text-muted)',
          fontSize: 'var(--font-size-xs)',
        }}
      >
        {t('midiMenu.composeExit')}
      </button>
    </div>
  )
}
