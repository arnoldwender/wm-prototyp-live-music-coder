/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ────────────────────────────────────────────────────────── */

import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MidiComposeBanner, MidiToolbarMenu } from './MidiToolbarMenu'

describe('MidiToolbarMenu & MidiComposeBanner', () => {
  it('renders nothing when no MIDI device is connected', () => {
    const { container } = render(
      <MidiToolbarMenu
        midiConnected={false}
        midiDeviceName=""
        composeMode={false}
        onComposeModeChange={vi.fn()}
        onLoadCode={vi.fn()}
        getEditorView={() => null}
      />,
    )
    expect(container.firstChild).toBeNull()
  })

  it('opens menu and loads a Sound Browser voice snippet on click', () => {
    const onLoadCode = vi.fn()
    render(
      <MidiToolbarMenu
        midiConnected={true}
        midiDeviceName="MPK mini 3"
        composeMode={false}
        onComposeModeChange={vi.fn()}
        onLoadCode={onLoadCode}
        getEditorView={() => null}
      />,
    )

    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByText('MPK mini 3')).toBeInTheDocument()

    fireEvent.click(screen.getByText('gm_piano'))
    expect(onLoadCode).toHaveBeenCalledTimes(1)
    expect(onLoadCode.mock.calls[0][0]).toContain('.s("gm_piano")')
  })

  it('renders and exits MidiComposeBanner cleanly', () => {
    const onExit = vi.fn()
    render(<MidiComposeBanner visible={true} onExit={onExit} />)
    fireEvent.click(screen.getByRole('button'))
    expect(onExit).toHaveBeenCalledTimes(1)
  })
})
