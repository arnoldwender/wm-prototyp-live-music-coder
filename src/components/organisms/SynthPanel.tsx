/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   SynthPanel organism — collapsible interactive synth rack.
   Composes OscillatorSelector, FilterControl, ADSREnvelope,
   EffectsRack, PresetBrowser, and VirtualKeyboard behind an
   accessible tablist. Visible when a MIDI device connects,
   code uses midikeys()/midin(), or the user toggles Synth Mode.
   ────────────────────────────────────────────────────────── */

import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, ChevronUp, Piano } from 'lucide-react'
import VirtualKeyboard from '../atoms/VirtualKeyboard'
import OscillatorSelector from '../molecules/OscillatorSelector'
import FilterControl, { type FilterType } from '../molecules/FilterControl'
import ADSREnvelope from '../molecules/ADSREnvelope'
import EffectsRack from '../molecules/EffectsRack'
import PresetBrowser from '../molecules/PresetBrowser'
import type { SynthParams } from '../../lib/synth/params'
import {
  loadSynthPanelCollapsed,
  saveSynthPanelCollapsed,
  type SynthPreset,
} from '../../lib/synth/presets'

type SynthTabId = 'osc-filter' | 'adsr' | 'effects' | 'presets'

export interface SynthPanelProps {
  /** Whether the panel is visible (MIDI connected, midikeys code, or toolbar toggle) */
  visible?: boolean
  /** Legacy prop alias kept for callers/tests passing midiConnected directly */
  midiConnected?: boolean
  /** MIDI notes currently held — for visual key highlighting */
  activeNotes: number[]
  /** Note-on callback (forwarded to VirtualKeyboard) */
  onNoteOn: (note: number, velocity: number) => void
  /** Note-off callback (forwarded to VirtualKeyboard) */
  onNoteOff: (note: number) => void
  /** Complete unified synth parameters */
  params: SynthParams
  /** Unified parameter update handler */
  onParamChange: <K extends keyof SynthParams>(key: K, value: SynthParams[K]) => void
  /** Currently active preset id (if any) */
  activePresetId?: string | null
  /** Handler when user picks a factory or custom preset */
  onSelectPreset: (preset: SynthPreset) => void
  /** Optional handler to preview a preset sound without overwriting code */
  onPreviewPreset?: (preset: SynthPreset) => void
  /** Optional MIDI device name to display in the header */
  midiDeviceName?: string
  /** Externally controlled collapse state (falls back to internal localStorage-backed state) */
  collapsed?: boolean
  /** Optional collapse handler paired with controlled `collapsed` */
  onToggleCollapsed?: () => void
}

const SYNTH_TABS: readonly { id: SynthTabId; labelKey: string }[] = [
  { id: 'osc-filter', labelKey: 'synth.tabOscFilter' },
  { id: 'adsr', labelKey: 'synth.tabAdsr' },
  { id: 'effects', labelKey: 'synth.tabEffects' },
  { id: 'presets', labelKey: 'synth.tabPresets' },
]

function SynthPanel({
  visible,
  midiConnected,
  activeNotes,
  onNoteOn,
  onNoteOff,
  params,
  onParamChange,
  activePresetId,
  onSelectPreset,
  onPreviewPreset,
  midiDeviceName,
  collapsed: controlledCollapsed,
  onToggleCollapsed,
}: SynthPanelProps) {
  const { t } = useTranslation()
  const [internalCollapsed, setInternalCollapsed] = useState<boolean>(() => loadSynthPanelCollapsed())
  const [activeTab, setActiveTab] = useState<SynthTabId>('osc-filter')

  const isCollapsed = controlledCollapsed ?? internalCollapsed

  const toggleCollapsed = useCallback(() => {
    if (onToggleCollapsed) {
      onToggleCollapsed()
      return
    }
    setInternalCollapsed((c) => {
      const next = !c
      saveSynthPanelCollapsed(next)
      return next
    })
  }, [onToggleCollapsed])

  const shouldRender = visible ?? midiConnected ?? false
  if (!shouldRender) return null

  return (
    <section
      aria-label={t('editor.synthMode')}
      className="shrink-0"
      style={{
        backgroundColor: 'var(--color-bg-alt)',
        borderTop: '1px solid var(--color-border)',
        borderBottom: '1px solid var(--color-border)',
        minWidth: 0,
      }}
    >
      {/* ── Header — entire bar is the collapse toggle ── */}
      <header
        role="button"
        tabIndex={0}
        aria-expanded={isCollapsed ? 'false' : 'true'}
        aria-label={isCollapsed ? t('editor.expand') : t('editor.collapse')}
        onClick={toggleCollapsed}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            toggleCollapsed()
          }
        }}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 'var(--space-2)',
          padding: 'var(--space-2) var(--space-3)',
          cursor: 'pointer',
          userSelect: 'none',
          minWidth: 0,
        }}
      >
        <Piano size={13} style={{ color: 'var(--color-success)', flexShrink: 0 }} aria-hidden="true" />

        <span
          style={{
            fontSize: 'var(--font-size-xs)',
            fontWeight: 'var(--font-weight-medium)',
            color: 'var(--color-text-secondary)',
            fontFamily: 'var(--font-family-mono)',
            letterSpacing: 'var(--letter-spacing-legend)',
            textTransform: 'uppercase',
          }}
        >
          {t('editor.synthMode')}
        </span>

        {/* Active sound voice badge */}
        <span
          style={{
            fontSize: 'var(--font-size-2xs)',
            fontFamily: 'var(--font-family-mono)',
            color: 'var(--color-primary-ink)',
            backgroundColor: 'var(--color-primary-wash)',
            border: '1px solid var(--color-primary-dim)',
            borderRadius: 'var(--radius-sm)',
            padding: '0 var(--space-2)',
            maxWidth: 'calc(var(--space-16) * 2)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {params.sound}
        </span>

        {midiDeviceName && (
          <span
            style={{
              fontSize: 'var(--font-size-xs)',
              color: 'var(--color-text-muted)',
              fontFamily: 'var(--font-family-mono)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              maxWidth: 'calc(var(--space-16) * 2)',
            }}
          >
            — {midiDeviceName}
          </span>
        )}

        <span style={{ marginLeft: 'auto', color: 'var(--color-text-muted)', display: 'flex' }}>
          {isCollapsed ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronUp size={14} aria-hidden="true" />}
        </span>
      </header>

      {/* ── Body — only rendered when expanded ── */}
      {!isCollapsed && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)',
            padding: 'var(--space-2) var(--space-3) var(--space-3)',
            borderTop: '1px solid var(--color-border)',
            minWidth: 0,
          }}
        >
          {/* Module tabs */}
          <div
            role="tablist"
            aria-label={t('editor.synthMode')}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--space-1)',
              borderBottom: '1px solid var(--color-border-dim)',
              paddingBottom: 'var(--space-2)',
            }}
          >
            {SYNTH_TABS.map((tab) => {
              const selected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected ? 'true' : 'false'}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    padding: 'var(--space-1) var(--space-3)',
                    backgroundColor: selected ? 'var(--color-primary)' : 'transparent',
                    color: selected ? 'var(--color-on-accent)' : 'var(--color-text-secondary)',
                    border: '1px solid',
                    borderColor: selected ? 'var(--color-primary)' : 'var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-size-xs)',
                    fontFamily: 'var(--font-family-mono)',
                    fontWeight: selected ? 'var(--font-weight-semibold)' : 'var(--font-weight-normal)',
                    cursor: 'pointer',
                    transition: 'var(--transition-fast)',
                  }}
                >
                  {t(tab.labelKey)}
                </button>
              )
            })}
          </div>

          {/* Active module surface */}
          {activeTab === 'osc-filter' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', minWidth: 0 }}>
              <div>
                <div
                  style={{
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--color-text-muted)',
                    marginBottom: 'var(--space-1)',
                    fontFamily: 'var(--font-family-sans)',
                  }}
                >
                  {t('editor.oscillator')}
                </div>
                <OscillatorSelector
                  value={params.oscillator}
                  onChange={(osc) => onParamChange('oscillator', osc)}
                />
              </div>

              <div>
                <div
                  style={{
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--color-text-muted)',
                    marginBottom: 'var(--space-1)',
                    fontFamily: 'var(--font-family-sans)',
                  }}
                >
                  {t('synth.filter')}
                </div>
                <FilterControl
                  type={params.filterType as FilterType}
                  cutoff={params.filterCutoff}
                  resonance={params.filterResonance}
                  onTypeChange={(ft) => onParamChange('filterType', ft)}
                  onCutoffChange={(hz) => onParamChange('filterCutoff', hz)}
                  onResonanceChange={(res) => onParamChange('filterResonance', res)}
                />
              </div>
            </div>
          )}

          {activeTab === 'adsr' && (
            <ADSREnvelope
              attack={params.attack}
              decay={params.decay}
              sustain={params.sustain}
              release={params.release}
              onAttackChange={(v) => onParamChange('attack', v)}
              onDecayChange={(v) => onParamChange('decay', v)}
              onSustainChange={(v) => onParamChange('sustain', v)}
              onReleaseChange={(v) => onParamChange('release', v)}
            />
          )}

          {activeTab === 'effects' && (
            <EffectsRack
              room={params.room}
              delay={params.delay}
              delayTime={params.delayTime}
              chorus={params.chorus}
              drive={params.drive}
              onRoomChange={(v) => onParamChange('room', v)}
              onDelayChange={(v) => onParamChange('delay', v)}
              onDelayTimeChange={(v) => onParamChange('delayTime', v)}
              onChorusChange={(v) => onParamChange('chorus', v)}
              onDriveChange={(v) => onParamChange('drive', v)}
            />
          )}

          {activeTab === 'presets' && (
            <PresetBrowser
              activePresetId={activePresetId}
              currentParams={params}
              onSelectPreset={onSelectPreset}
              onPreviewPreset={onPreviewPreset}
            />
          )}

          {/* Virtual keyboard — always available beneath the active rack tab */}
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 'var(--font-size-xs)',
                color: 'var(--color-text-muted)',
                marginBottom: 'var(--space-1)',
                fontFamily: 'var(--font-family-sans)',
              }}
            >
              {t('editor.virtualKeyboard')}
            </div>
            <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
              <VirtualKeyboard
                activeNotes={activeNotes}
                onNoteOn={onNoteOn}
                onNoteOff={onNoteOff}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default SynthPanel
