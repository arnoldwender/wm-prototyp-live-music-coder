/* SPDX-License-Identifier: AGPL-3.0-or-later
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Unit tests for the polyphonic Web Audio synth voice engine:
   ADSR hold & release, polyphony voice-stealing, supersaw
   unison, first-party FluidR3_GM soundfonts, Dirt-Samples
   pitch-detection bridge, offline oscillator fallback, and FX.
   ────────────────────────────────────────────────────────── */

import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockState = vi.hoisted(() => {
  const createdOscs: Array<{
    type: OscillatorType
    frequency: { value: number }
    detune: { value: number }
    connect: ReturnType<typeof vi.fn>
    disconnect: ReturnType<typeof vi.fn>
    start: ReturnType<typeof vi.fn>
    stop: ReturnType<typeof vi.fn>
    addEventListener: ReturnType<typeof vi.fn>
  }> = []
  const createdGains: Array<{
    gain: {
      value: number
      cancelScheduledValues: ReturnType<typeof vi.fn>
      setValueAtTime: ReturnType<typeof vi.fn>
      linearRampToValueAtTime: ReturnType<typeof vi.fn>
      exponentialRampToValueAtTime: ReturnType<typeof vi.fn>
    }
    connect: ReturnType<typeof vi.fn>
    disconnect: ReturnType<typeof vi.fn>
  }> = []
  const createdFilters: Array<{
    type: BiquadFilterType
    frequency: { value: number }
    Q: { value: number }
    connect: ReturnType<typeof vi.fn>
    disconnect: ReturnType<typeof vi.fn>
  }> = []
  const createdBufferSources: Array<{
    buffer: unknown
    playbackRate: { value: number }
    connect: ReturnType<typeof vi.fn>
    disconnect: ReturnType<typeof vi.fn>
    start: ReturnType<typeof vi.fn>
    stop: ReturnType<typeof vi.fn>
    addEventListener: ReturnType<typeof vi.fn>
  }> = []
  const createdDelays: Array<{ delayTime: { value: number }; connect: ReturnType<typeof vi.fn> }> = []
  const createdConvolvers: Array<{ buffer: unknown; connect: ReturnType<typeof vi.fn> }> = []

  const masterGain = { connect: vi.fn(), gain: { value: 1 } }
  const mockCtx = {
    state: 'running',
    currentTime: 10,
    sampleRate: 44100,
    resume: vi.fn().mockResolvedValue(undefined),
    createOscillator: vi.fn(() => {
      const o = {
        type: 'sine' as OscillatorType,
        frequency: { value: 440 },
        detune: { value: 0 },
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        addEventListener: vi.fn(),
      }
      createdOscs.push(o)
      return o
    }),
    createGain: vi.fn(() => {
      const g = {
        gain: {
          value: 0.25,
          cancelScheduledValues: vi.fn(),
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        disconnect: vi.fn(),
      }
      createdGains.push(g)
      return g
    }),
    createBiquadFilter: vi.fn(() => {
      const f = {
        type: 'lowpass' as BiquadFilterType,
        frequency: { value: 2000 },
        Q: { value: 1 },
        connect: vi.fn(),
        disconnect: vi.fn(),
      }
      createdFilters.push(f)
      return f
    }),
    createDelay: vi.fn(() => {
      const d = { delayTime: { value: 0.25 }, connect: vi.fn() }
      createdDelays.push(d)
      return d
    }),
    createWaveShaper: vi.fn(() => ({
      curve: null as Float32Array | null,
      oversample: '2x',
      connect: vi.fn(),
    })),
    createConvolver: vi.fn(() => {
      const c = { buffer: null as unknown, connect: vi.fn() }
      createdConvolvers.push(c)
      return c
    }),
    createBuffer: vi.fn((channels: number, length: number) => ({
      getChannelData: vi.fn(() => new Float32Array(length)),
      numberOfChannels: channels,
      length,
    })),
    createBufferSource: vi.fn(() => {
      const b = {
        buffer: null as unknown,
        playbackRate: { value: 1 },
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        addEventListener: vi.fn(),
      }
      createdBufferSources.push(b)
      return b
    }),
    decodeAudioData: vi.fn().mockResolvedValue({ duration: 1.2 }),
  }

  return {
    createdOscs,
    createdGains,
    createdFilters,
    createdBufferSources,
    createdDelays,
    createdConvolvers,
    masterGain,
    mockCtx,
    reset() {
      createdOscs.length = 0
      createdGains.length = 0
      createdFilters.length = 0
      createdBufferSources.length = 0
      createdDelays.length = 0
      createdConvolvers.length = 0
      vi.clearAllMocks()
    },
  }
})

const getFontBufferSourceMock = vi.fn(async () => {
  return mockState.mockCtx.createBufferSource()
})
const setSoundfontUrlMock = vi.fn()

vi.mock('./context', () => ({
  getSharedContext: () => mockState.mockCtx,
  getMasterGain: () => mockState.masterGain,
}))

vi.mock('@strudel/soundfonts', () => ({
  getFontBufferSource: getFontBufferSourceMock,
  setSoundfontUrl: setSoundfontUrlMock,
}))

import {
  __resetSynthVoiceEngineForTests,
  extractRootMidiFromFilename,
  playSynthNote,
  setVoiceEngineParams,
  stopSynthNote,
} from './synth-voice-engine'

describe('audio/synth-voice-engine', () => {
  beforeEach(() => {
    __resetSynthVoiceEngineForTests()
    mockState.reset()
  })

  it('extracts MIDI root pitches from Dirt-Samples filenames', () => {
    expect(extractRootMidiFromFilename('pluck/BS C3 PI.wav')).toBe(48)
    expect(extractRootMidiFromFilename('pluck/BS F#3 PI.wav')).toBe(54)
    expect(extractRootMidiFromFilename('moog/Mighty Moog G2.wav')).toBe(43)
    expect(extractRootMidiFromFilename('bd/BT0A0A7.wav')).toBeNull()
  })

  it('holds ADSR sustain when hold=true until stopSynthNote schedules release', () => {
    setVoiceEngineParams({
      sound: 'sawtooth',
      attack: 0.05,
      decay: 0.2,
      sustain: 0.5,
      release: 0.4,
      filterType: 'hpf',
      filterCutoff: 500,
      filterResonance: 0.4,
    })

    playSynthNote(69, 1, { hold: true })
    expect(mockState.createdOscs).toHaveLength(1)
    expect(mockState.createdOscs[0].type).toBe('sawtooth')
    expect(mockState.createdOscs[0].frequency.value).toBeCloseTo(440, 2)
    expect(mockState.createdOscs[0].stop).not.toHaveBeenCalled()

    const filter = mockState.createdFilters[mockState.createdFilters.length - 1]
    expect(filter.type).toBe('highpass')
    expect(filter.frequency.value).toBe(500)

    stopSynthNote(69)
    expect(mockState.createdOscs[0].stop).toHaveBeenCalledTimes(1)
    const stoppedAt = mockState.createdOscs[0].stop.mock.calls[0][0] as number
    expect(stoppedAt).toBeCloseTo(10 + 0.4 + 0.02, 2)
  })

  it('auto-releases one-shot audition notes when hold is false', () => {
    playSynthNote(60)
    expect(mockState.createdOscs).toHaveLength(1)
    expect(mockState.createdOscs[0].stop).toHaveBeenCalledTimes(1)
  })

  it('plays 3 detuned sawtooth oscillators for supersaw', () => {
    setVoiceEngineParams({ sound: 'supersaw' })
    playSynthNote(60, 0.8, { hold: true })
    expect(mockState.createdOscs).toHaveLength(3)
    expect(mockState.createdOscs.map((o) => o.detune.value)).toEqual([-14, 0, 14])
  })

  it('routes gm_piano and superpiano aliases through first-party FluidR3_GM soundfonts', async () => {
    setVoiceEngineParams({ sound: 'superpiano' })
    playSynthNote(64, 0.9, { hold: false })

    await vi.waitFor(() => {
      expect(setSoundfontUrlMock).toHaveBeenCalledWith('/soundfonts')
      expect(getFontBufferSourceMock).toHaveBeenCalledWith(
        '0000_FluidR3_GM_sf2_file',
        { note: 64 },
        mockState.mockCtx,
      )
      expect(mockState.createdBufferSources).toHaveLength(1)
      expect(mockState.createdBufferSources[0].start).toHaveBeenCalled()
    })
  })

  it('routes Dirt-Samples banks through first-party manifest and sets pitch-aware playbackRate', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith('/samples/dirt-samples.json')) {
        return {
          ok: true,
          json: async () => ({
            _base: '/dirt-samples/',
            pluck: ['pluck/BS C3 PI.wav', 'pluck/BS C4 PI.wav'],
          }),
        }
      }
      return {
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(16),
      }
    })
    vi.stubGlobal('fetch', fetchMock)

    try {
      setVoiceEngineParams({ sound: 'pluck' })
      playSynthNote(67, 0.85, { hold: false }) // G4 = 7 semitones above BS C4 (MIDI 60)

      await vi.waitFor(() => {
        expect(mockState.createdBufferSources).toHaveLength(1)
      })
      expect(fetchMock).toHaveBeenCalledWith('/dirt-samples/pluck/BS C4 PI.wav')
      expect(mockState.createdBufferSources[0].playbackRate.value).toBeCloseTo(Math.pow(2, 7 / 12), 4)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('activates shared delay, chorus, and reverb buses when FX mix is non-zero', () => {
    setVoiceEngineParams({ room: 0.6, delay: 0.4, delayTime: 0.35, chorus: 0.5, drive: 0.3 })
    playSynthNote(60, 0.8)
    expect(mockState.createdConvolvers).toHaveLength(1)
    expect(mockState.createdDelays.length).toBeGreaterThanOrEqual(2)
  })
})
