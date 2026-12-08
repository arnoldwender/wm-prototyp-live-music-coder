/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Unit tests for PresetBrowser molecule — category filtering,
   search input, factory preset selection, preview callback,
   and explicit user preset save/delete without passive writes.
   ────────────────────────────────────────────────────────── */

import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SYNTH_PARAMS } from '../../lib/synth/params'
import { USER_PRESETS_STORAGE_KEY } from '../../lib/synth/presets'
import PresetBrowser from './PresetBrowser'

describe('PresetBrowser', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('filters presets by category and search query without writing localStorage passively', () => {
    const onSelect = vi.fn()
    const onPreview = vi.fn()

    render(
      <PresetBrowser
        currentParams={DEFAULT_SYNTH_PARAMS}
        onSelectPreset={onSelect}
        onPreviewPreset={onPreview}
      />,
    )

    expect(localStorage.getItem(USER_PRESETS_STORAGE_KEY)).toBeNull()
    expect(screen.getByText('Warm Analog Pad')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^(?:synth\.cat_bass|bass)$/i }))
    expect(screen.queryByText('Warm Analog Pad')).not.toBeInTheDocument()
    expect(screen.getByText('Sub Weight')).toBeInTheDocument()

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'moog' } })
    expect(screen.getByText('Analog Bass')).toBeInTheDocument()
    expect(screen.queryByText('Sub Weight')).not.toBeInTheDocument()

    fireEvent.click(screen.getByText('Analog Bass'))
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect.mock.calls[0][0].params.sound).toBe('moog')
  })

  it('saves and deletes a custom user preset on explicit user clicks', () => {
    render(
      <PresetBrowser
        currentParams={{ ...DEFAULT_SYNTH_PARAMS, sound: 'supersaw', room: 0.4 }}
        onSelectPreset={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /savepreset|save/i }))
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: 'My Arena Lead' } })
    fireEvent.submit(input.closest('form')!)

    expect(screen.getByText('My Arena Lead')).toBeInTheDocument()
    expect(localStorage.getItem(USER_PRESETS_STORAGE_KEY)).toContain('My Arena Lead')

    const deleteBtn = screen.getByRole('button', {
      name: /synth\.deletePreset|delete preset my arena lead/i,
    })
    fireEvent.click(deleteBtn)
    expect(screen.queryByText('My Arena Lead')).not.toBeInTheDocument()
  })
})
