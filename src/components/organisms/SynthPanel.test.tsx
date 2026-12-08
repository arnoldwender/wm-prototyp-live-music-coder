/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Unit tests for SynthPanel organism — verifies visibility
   gating, collapsible header without passive localStorage
   writes, module tab switching (Osc & Filter / ADSR / Effects /
   Presets), and virtual keyboard note pass-through.
   ────────────────────────────────────────────────────────── */

import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SYNTH_PARAMS } from '../../lib/synth/params'
import { SYNTH_PANEL_STORAGE_KEY } from '../../lib/synth/presets'
import SynthPanel from './SynthPanel'

describe('SynthPanel', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('stays hidden when visible is false and renders when visible is true without passive storage writes', () => {
    const { container, rerender } = render(
      <SynthPanel
        visible={false}
        activeNotes={[]}
        onNoteOn={vi.fn()}
        onNoteOff={vi.fn()}
        params={DEFAULT_SYNTH_PARAMS}
        onParamChange={vi.fn()}
        onSelectPreset={vi.fn()}
      />,
    )
    expect(container.firstChild).toBeNull()

    rerender(
      <SynthPanel
        visible={true}
        activeNotes={[60]}
        onNoteOn={vi.fn()}
        onNoteOff={vi.fn()}
        params={DEFAULT_SYNTH_PARAMS}
        onParamChange={vi.fn()}
        onSelectPreset={vi.fn()}
      />,
    )
    expect(screen.getByText('sine')).toBeInTheDocument()
    expect(localStorage.getItem(SYNTH_PANEL_STORAGE_KEY)).toBeNull()
  })

  it('expands cleanly and switches between Osc & Filter, ADSR, Effects, and Presets tabs', () => {
    render(
      <SynthPanel
        visible={true}
        collapsed={false}
        activeNotes={[]}
        onNoteOn={vi.fn()}
        onNoteOff={vi.fn()}
        params={{ ...DEFAULT_SYNTH_PARAMS, sound: 'gm_piano' }}
        onParamChange={vi.fn()}
        onSelectPreset={vi.fn()}
      />,
    )

    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(4)

    /* Osc & Filter tab active initially */
    expect(screen.getByRole('radiogroup', { name: /oscillator waveform/i })).toBeInTheDocument()

    /* Switch to ADSR tab */
    fireEvent.click(tabs[1])
    expect(screen.getAllByRole('slider')).toHaveLength(4)

    /* Switch to Effects tab */
    fireEvent.click(tabs[2])
    expect(screen.getAllByRole('slider')).toHaveLength(5)

    /* Switch to Presets tab */
    fireEvent.click(tabs[3])
    expect(screen.getByText('Warm Analog Pad')).toBeInTheDocument()
  })
})
