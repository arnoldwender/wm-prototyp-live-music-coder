/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Web MIDI hot-plug detector + automatic factory CC profile
   loader (19 controller profiles from src/data/midi-devices.ts).
   ────────────────────────────────────────────────────────── */

import { useEffect, useState } from 'react'

export interface MidiDeviceState {
  midiConnected: boolean
  midiDeviceName: string
}

export function useMidiDeviceProfile(): MidiDeviceState {
  const [midiConnected, setMidiConnected] = useState(false)
  const [midiDeviceName, setMidiDeviceName] = useState('')

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.requestMIDIAccess) return
    let mounted = true
    let attachedMidi: MIDIAccess | null = null
    let stateChangeHandler: (() => void) | null = null

    navigator.requestMIDIAccess({ sysex: false }).then((midi) => {
      if (!mounted) return
      const checkDevices = () => {
        if (!mounted) return
        const inputs = [...midi.inputs.values()]
        setMidiConnected(inputs.length > 0)
        const name = inputs[0]?.name ?? ''
        setMidiDeviceName(name)
        if (!name) return

        void import('../../data/midi-devices')
          .then(({ detectDeviceProfile, generateStrudelMidimap }) => {
            if (!mounted) return
            const profile = detectDeviceProfile(name)
            const midimap = generateStrudelMidimap(profile)
            window.midimaps = { ...window.midimaps, [profile.id]: midimap }
            window.__lmcMidiProfile = profile.id
          })
          .catch(() => { /* profile unavailable — raw MIDI still works */ })
      }

      attachedMidi = midi
      stateChangeHandler = checkDevices
      checkDevices()
      midi.addEventListener('statechange', checkDevices)
    }).catch(() => {})

    return () => {
      mounted = false
      if (attachedMidi && stateChangeHandler) {
        attachedMidi.removeEventListener('statechange', stateChangeHandler)
      }
    }
  }, [])

  return { midiConnected, midiDeviceName }
}
