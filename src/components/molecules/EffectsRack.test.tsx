/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Unit tests for EffectsRack molecule — renders reverb,
   delay mix/time, chorus, and drive rotary knobs with
   accessible slider semantics and callbacks.
   ────────────────────────────────────────────────────────── */

import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import EffectsRack from './EffectsRack'

describe('EffectsRack', () => {
  it('renders all 5 effects knobs and reports normalized updates', () => {
    const onRoomChange = vi.fn()
    const onDelayChange = vi.fn()
    const onDelayTimeChange = vi.fn()
    const onChorusChange = vi.fn()
    const onDriveChange = vi.fn()

    render(
      <EffectsRack
        room={0.3}
        delay={0.2}
        delayTime={0.25}
        chorus={0.1}
        drive={0}
        onRoomChange={onRoomChange}
        onDelayChange={onDelayChange}
        onDelayTimeChange={onDelayTimeChange}
        onChorusChange={onChorusChange}
        onDriveChange={onDriveChange}
      />,
    )

    const sliders = screen.getAllByRole('slider')
    expect(sliders).toHaveLength(5)

    fireEvent.keyDown(sliders[0], { key: 'ArrowUp' })
    expect(onRoomChange).toHaveBeenCalled()

    fireEvent.keyDown(sliders[1], { key: 'ArrowUp' })
    expect(onDelayChange).toHaveBeenCalled()

    fireEvent.keyDown(sliders[2], { key: 'ArrowUp' })
    expect(onDelayTimeChange).toHaveBeenCalled()

    fireEvent.keyDown(sliders[3], { key: 'ArrowUp' })
    expect(onChorusChange).toHaveBeenCalled()

    fireEvent.keyDown(sliders[4], { key: 'ArrowUp' })
    expect(onDriveChange).toHaveBeenCalled()
  })
})
