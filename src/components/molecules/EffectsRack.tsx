/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   EffectsRack molecule — rotary controls for Reverb (.room),
   Delay mix/time (.delay / .delaytime), Chorus (.chorus), and
   Drive (.shape).
   ────────────────────────────────────────────────────────── */

import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import Knob from '../atoms/Knob'

export interface EffectsRackProps {
  room: number      // 0 .. 1
  delay: number     // 0 .. 1
  delayTime: number // 0.05 .. 1 (seconds)
  chorus: number    // 0 .. 1
  drive: number     // 0 .. 1
  onRoomChange: (value: number) => void
  onDelayChange: (value: number) => void
  onDelayTimeChange: (seconds: number) => void
  onChorusChange: (value: number) => void
  onDriveChange: (value: number) => void
}

const MIN_DELAY_SEC = 0.05
const MAX_DELAY_SEC = 1

function delaySecToNorm(seconds: number): number {
  const clamped = Math.min(MAX_DELAY_SEC, Math.max(MIN_DELAY_SEC, seconds))
  return (clamped - MIN_DELAY_SEC) / (MAX_DELAY_SEC - MIN_DELAY_SEC)
}

function normToDelaySec(norm: number): number {
  const clamped = Math.min(1, Math.max(0, norm))
  return Math.round((MIN_DELAY_SEC + clamped * (MAX_DELAY_SEC - MIN_DELAY_SEC)) * 100) / 100
}

function EffectsRack({
  room,
  delay,
  delayTime,
  chorus,
  drive,
  onRoomChange,
  onDelayChange,
  onDelayTimeChange,
  onChorusChange,
  onDriveChange,
}: EffectsRackProps) {
  const { t } = useTranslation()

  const handleRoom = useCallback((v: number) => onRoomChange(Math.round(v * 100) / 100), [onRoomChange])
  const handleDelay = useCallback((v: number) => onDelayChange(Math.round(v * 100) / 100), [onDelayChange])
  const handleDelayTime = useCallback(
    (norm: number) => onDelayTimeChange(normToDelaySec(norm)),
    [onDelayTimeChange],
  )
  const handleChorus = useCallback((v: number) => onChorusChange(Math.round(v * 100) / 100), [onChorusChange])
  const handleDrive = useCallback((v: number) => onDriveChange(Math.round(v * 100) / 100), [onDriveChange])

  const formatDelayTime = useCallback((norm: number) => {
    const ms = Math.round(normToDelaySec(norm) * 1000)
    return { text: String(ms), unitText: 'ms', ariaNow: ms }
  }, [])

  return (
    <div
      role="group"
      aria-label={t('synth.effects')}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 'var(--space-2)',
        padding: 'var(--space-2)',
        backgroundColor: 'var(--color-bg-alt)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        minWidth: 0,
      }}
    >
      <Knob
        value={room}
        min={0}
        max={100}
        step={0.02}
        defaultValue={0}
        label={t('synth.reverb')}
        unit="%"
        color="var(--color-tonejs)"
        size="sm"
        onChange={handleRoom}
      />
      <Knob
        value={delay}
        min={0}
        max={100}
        step={0.02}
        defaultValue={0}
        label={t('synth.delay')}
        unit="%"
        color="var(--color-webaudio)"
        size="sm"
        onChange={handleDelay}
      />
      <Knob
        value={delaySecToNorm(delayTime)}
        min={50}
        max={1000}
        step={0.02}
        defaultValue={delaySecToNorm(0.25)}
        label={t('synth.delayTime')}
        color="var(--color-webaudio)"
        size="sm"
        formatDisplay={formatDelayTime}
        onChange={handleDelayTime}
      />
      <Knob
        value={chorus}
        min={0}
        max={100}
        step={0.02}
        defaultValue={0}
        label={t('synth.chorus')}
        unit="%"
        color="var(--color-midi)"
        size="sm"
        onChange={handleChorus}
      />
      <Knob
        value={drive}
        min={0}
        max={100}
        step={0.02}
        defaultValue={0}
        label={t('synth.drive')}
        unit="%"
        color="var(--color-error)"
        size="sm"
        onChange={handleDrive}
      />
    </div>
  )
}

export default EffectsRack
