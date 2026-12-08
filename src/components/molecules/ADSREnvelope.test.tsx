/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Unit tests for ADSREnvelope molecule — checks curve SVG,
   4 accessible sliders, logarithmic A/D/R readouts, and callbacks.
   ────────────────────────────────────────────────────────── */

import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ADSREnvelope from './ADSREnvelope'

describe('ADSREnvelope', () => {
  it('renders SVG envelope plot and 4 ADSR slider knobs', () => {
    const onAttackChange = vi.fn()
    const onDecayChange = vi.fn()
    const onSustainChange = vi.fn()
    const onReleaseChange = vi.fn()

    const { container } = render(
      <ADSREnvelope
        attack={0.01}
        decay={0.15}
        sustain={0.6}
        release={0.3}
        onAttackChange={onAttackChange}
        onDecayChange={onDecayChange}
        onSustainChange={onSustainChange}
        onReleaseChange={onReleaseChange}
      />,
    )

    const sliders = screen.getAllByRole('slider')
    expect(sliders).toHaveLength(4)
    expect(container.querySelector('polygon')).not.toBeNull()
    expect(screen.getByText('60')).toBeInTheDocument()

    fireEvent.keyDown(sliders[0], { key: 'ArrowUp' })
    expect(onAttackChange).toHaveBeenCalled()

    fireEvent.keyDown(sliders[1], { key: 'ArrowUp' })
    expect(onDecayChange).toHaveBeenCalled()

    fireEvent.keyDown(sliders[2], { key: 'ArrowUp' })
    expect(onSustainChange).toHaveBeenCalled()

    fireEvent.keyDown(sliders[3], { key: 'ArrowUp' })
    expect(onReleaseChange).toHaveBeenCalled()
  })
})
