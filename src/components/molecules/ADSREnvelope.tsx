/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   ADSREnvelope molecule — interactive SVG envelope plot +
   four rotary knobs (Attack, Decay, Sustain, Release).
   Attack, Decay, and Release use logarithmic mapping so sub-
   20ms transients feel just as controllable as multi-second tails.
   ────────────────────────────────────────────────────────── */

import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import EnvelopeCurve from '../atoms/EnvelopeCurve'
import Knob from '../atoms/Knob'

export interface ADSREnvelopeProps {
  attack: number   // 0.001 .. 2 (seconds)
  decay: number    // 0.01 .. 2 (seconds)
  sustain: number  // 0 .. 1 (ratio)
  release: number  // 0.01 .. 5 (seconds)
  onAttackChange: (seconds: number) => void
  onDecayChange: (seconds: number) => void
  onSustainChange: (ratio: number) => void
  onReleaseChange: (seconds: number) => void
}

function toLogNorm(value: number, min: number, max: number): number {
  const clamped = Math.min(max, Math.max(min, value))
  return (Math.log(clamped) - Math.log(min)) / (Math.log(max) - Math.log(min))
}

function fromLogNorm(norm: number, min: number, max: number): number {
  const clamped = Math.min(1, Math.max(0, norm))
  const val = Math.exp(Math.log(min) + clamped * (Math.log(max) - Math.log(min)))
  return Math.round(val * 10000) / 10000
}

function formatDuration(seconds: number): { text: string; unitText: string; ariaNow: number } {
  if (seconds < 1) {
    const ms = Math.round(seconds * 1000)
    return { text: String(ms), unitText: 'ms', ariaNow: ms }
  }
  const s = Math.round(seconds * 100) / 100
  return { text: s.toFixed(2), unitText: 's', ariaNow: Math.round(seconds * 1000) }
}

function ADSREnvelope({
  attack,
  decay,
  sustain,
  release,
  onAttackChange,
  onDecayChange,
  onSustainChange,
  onReleaseChange,
}: ADSREnvelopeProps) {
  const { t } = useTranslation()

  const handleAttackNorm = useCallback(
    (norm: number) => onAttackChange(fromLogNorm(norm, 0.001, 2)),
    [onAttackChange],
  )
  const handleDecayNorm = useCallback(
    (norm: number) => onDecayChange(fromLogNorm(norm, 0.01, 2)),
    [onDecayChange],
  )
  const handleSustain = useCallback(
    (norm: number) => onSustainChange(Math.round(norm * 100) / 100),
    [onSustainChange],
  )
  const handleReleaseNorm = useCallback(
    (norm: number) => onReleaseChange(fromLogNorm(norm, 0.01, 5)),
    [onReleaseChange],
  )

  const formatAttack = useCallback((norm: number) => formatDuration(fromLogNorm(norm, 0.001, 2)), [])
  const formatDecay = useCallback((norm: number) => formatDuration(fromLogNorm(norm, 0.01, 2)), [])
  const formatRelease = useCallback((norm: number) => formatDuration(fromLogNorm(norm, 0.01, 5)), [])

  return (
    <div
      role="group"
      aria-label={t('synth.adsr')}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-2)',
        padding: 'var(--space-2)',
        backgroundColor: 'var(--color-bg-alt)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        minWidth: 0,
      }}
    >
      <div style={{ width: '100%', height: 'var(--space-15)', minWidth: 0 }}>
        <EnvelopeCurve attack={attack} decay={decay} sustain={sustain} release={release} />
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 'var(--space-2)',
        }}
      >
        <Knob
          value={toLogNorm(attack, 0.001, 2)}
          min={1}
          max={2000}
          step={0.02}
          defaultValue={toLogNorm(0.005, 0.001, 2)}
          label={t('synth.attack')}
          color="var(--color-success)"
          size="sm"
          formatDisplay={formatAttack}
          onChange={handleAttackNorm}
        />
        <Knob
          value={toLogNorm(decay, 0.01, 2)}
          min={10}
          max={2000}
          step={0.02}
          defaultValue={toLogNorm(0.15, 0.01, 2)}
          label={t('synth.decay')}
          color="var(--color-warning)"
          size="sm"
          formatDisplay={formatDecay}
          onChange={handleDecayNorm}
        />
        <Knob
          value={Math.min(1, Math.max(0, sustain))}
          min={0}
          max={100}
          step={0.02}
          defaultValue={0.6}
          label={t('synth.sustain')}
          unit="%"
          color="var(--color-primary)"
          size="sm"
          onChange={handleSustain}
        />
        <Knob
          value={toLogNorm(release, 0.01, 5)}
          min={10}
          max={5000}
          step={0.02}
          defaultValue={toLogNorm(0.3, 0.01, 5)}
          label={t('synth.release')}
          color="var(--color-error)"
          size="sm"
          formatDisplay={formatRelease}
          onChange={handleReleaseNorm}
        />
      </div>
    </div>
  )
}

export default ADSREnvelope
