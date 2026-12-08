/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   EnvelopeCurve atom — responsive vector SVG plot of an ADSR
   volume contour. Uses design tokens exclusively.
   ────────────────────────────────────────────────────────── */

export interface EnvelopeCurveProps {
  /** Attack time in seconds (0.001..2) */
  attack: number
  /** Decay time in seconds (0.01..2) */
  decay: number
  /** Sustain level ratio (0..1) */
  sustain: number
  /** Release time in seconds (0.01..5) */
  release: number
}

const VB_WIDTH = 220
const VB_HEIGHT = 64
const PAD_X = 6
const PAD_Y = 6
const DRAW_W = VB_WIDTH - PAD_X * 2
const DRAW_H = VB_HEIGHT - PAD_Y * 2

function EnvelopeCurve({ attack, decay, sustain, release }: EnvelopeCurveProps) {
  const safeSustain = Math.min(1, Math.max(0, Number.isFinite(sustain) ? sustain : 0.6))
  /* Log-like visual compression so fast (5ms) and slow (2s) stages stay readable together */
  const aSeg = Math.max(0.08, Math.pow(Math.max(0.001, attack) / 2, 0.42))
  const dSeg = Math.max(0.1, Math.pow(Math.max(0.01, decay) / 2, 0.42))
  const sSeg = 0.42
  const rSeg = Math.max(0.1, Math.pow(Math.max(0.01, release) / 5, 0.42))
  const total = aSeg + dSeg + sSeg + rSeg

  const x0 = PAD_X
  const xAttack = x0 + (aSeg / total) * DRAW_W
  const xDecay = xAttack + (dSeg / total) * DRAW_W
  const xSustain = xDecay + (sSeg / total) * DRAW_W
  const xRelease = PAD_X + DRAW_W

  const yBottom = PAD_Y + DRAW_H
  const yPeak = PAD_Y
  const ySustain = yBottom - safeSustain * DRAW_H

  const areaPoints = `${x0},${yBottom} ${xAttack},${yPeak} ${xDecay},${ySustain} ${xSustain},${ySustain} ${xRelease},${yBottom}`

  return (
    <svg
      viewBox={`0 0 ${VB_WIDTH} ${VB_HEIGHT}`}
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{
        display: 'block',
        backgroundColor: 'var(--color-bg)',
        border: '1px solid var(--color-border-dim)',
        borderRadius: 'var(--radius-sm)',
      }}
    >
      {/* Subtle reference grid lines */}
      <line
        x1={PAD_X}
        y1={PAD_Y + DRAW_H / 2}
        x2={PAD_X + DRAW_W}
        y2={PAD_Y + DRAW_H / 2}
        stroke="var(--color-border-dim)"
        strokeWidth={1}
        strokeDasharray="3 3"
      />

      {/* Shaded envelope interior */}
      <polygon points={areaPoints} fill="var(--color-primary-wash-subtle)" />

      {/* Attack segment */}
      <line
        x1={x0}
        y1={yBottom}
        x2={xAttack}
        y2={yPeak}
        stroke="var(--color-success)"
        strokeWidth={2}
        strokeLinecap="round"
      />
      {/* Decay segment */}
      <line
        x1={xAttack}
        y1={yPeak}
        x2={xDecay}
        y2={ySustain}
        stroke="var(--color-warning)"
        strokeWidth={2}
        strokeLinecap="round"
      />
      {/* Sustain plateau */}
      <line
        x1={xDecay}
        y1={ySustain}
        x2={xSustain}
        y2={ySustain}
        stroke="var(--color-primary)"
        strokeWidth={2}
        strokeLinecap="round"
      />
      {/* Release segment */}
      <line
        x1={xSustain}
        y1={ySustain}
        x2={xRelease}
        y2={yBottom}
        stroke="var(--color-error)"
        strokeWidth={2}
        strokeLinecap="round"
      />

      {/* Breakpoint vertices */}
      <circle cx={xAttack} cy={yPeak} r={2.5} fill="var(--color-success)" />
      <circle cx={xDecay} cy={ySustain} r={2.5} fill="var(--color-warning)" />
      <circle cx={xSustain} cy={ySustain} r={2.5} fill="var(--color-error)" />
    </svg>
  )
}

export default EnvelopeCurve
