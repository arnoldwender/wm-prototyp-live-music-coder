/* SPDX-License-Identifier: AGPL-3.0-or-later
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Polyphonic Web Audio synth voice engine for MIDI input,
   VirtualKeyboard, Preset previews, and Piano Roll audition.

   Bridges .s("...") to:
     1. Basic oscillators (sine / sawtooth / square / triangle)
     2. Detuned 3-oscillator supersaw unison stack
     3. First-party MIT FluidR3_GM SoundFonts (125 gm_* presets
        + superpiano / piano aliases) via @strudel/soundfonts
     4. First-party Dirt-Samples (218 banks via /samples/dirt-samples.json
        and /dirt-samples/* proxy) with root-pitch detection
   Routes every voice through:
     Per-voice BiquadFilter -> ADSR Gain -> Shared FX Bus -> MasterGain
   ────────────────────────────────────────────────────────── */

import { getMasterGain, getSharedContext } from './context'
import { getDefaultSampleUrls } from './defaultSamples'
import { FLUID_GM_PRESETS, getDefaultSoundfontBaseUrl } from './fluidSoundfonts'
import {
  clampSynthParams,
  DEFAULT_SYNTH_PARAMS,
  isBasicWaveform,
  type SynthParams,
} from '../synth/params'

export interface PlaySynthNoteOptions {
  oscType?: OscillatorType
  hold?: boolean
}

const MAX_POLYPHONY = 16
const MAX_CACHED_SAMPLES = 64
const STUCK_NOTE_TIMEOUT_MS = 8000
const STALE_ASYNC_LOAD_MS = 350

let currentParams: SynthParams = { ...DEFAULT_SYNTH_PARAMS }

interface ActiveVoice {
  id: number
  midiNote: number
  ac: AudioContext
  envGain: GainNode
  stopSource: (when: number) => void
  cleanupNodes: () => void
  released: boolean
  safetyTimer: ReturnType<typeof setTimeout> | null
}

let nextVoiceId = 1
const activeVoices = new Map<number, ActiveVoice>()
const pendingAsyncNoteOff = new Map<number, number>()

interface EffectsBus {
  input: GainNode
  driveShaper: WaveShaperNode | null
  dryGain: GainNode
  chorusWetGain: GainNode | null
  chorusDepthGain: GainNode | null
  chorusDelay: DelayNode | null
  chorusLfo: OscillatorNode | null
  delayWetGain: GainNode | null
  delayNode: DelayNode | null
  reverbWetGain: GainNode | null
  reverbConvolver: ConvolverNode | null
  masterNode: AudioNode
}

const effectsBusByCtx = new WeakMap<AudioContext, EffectsBus>()

let dirtManifestPromise: Promise<Record<string, string[]>> | null = null
const decodedSampleCache = new Map<string, Promise<AudioBuffer | null>>()

/** Reset module caches cleanly — intended for isolated Vitest specs only. */
export function __resetSynthVoiceEngineForTests(): void {
  stopAllSynthNotes()
  currentParams = { ...DEFAULT_SYNTH_PARAMS }
  pendingAsyncNoteOff.clear()
  dirtManifestPromise = null
  decodedSampleCache.clear()
}

export function getVoiceEngineParams(): SynthParams {
  return { ...currentParams }
}

export function setVoiceEngineParams(patch: Partial<SynthParams>): SynthParams {
  const normalized: Partial<SynthParams> = { ...patch }
  if (patch.oscillator && !patch.sound && isBasicWaveform(currentParams.sound)) {
    normalized.sound = patch.oscillator
  } else if (patch.sound && !patch.oscillator && isBasicWaveform(patch.sound)) {
    normalized.oscillator = patch.sound
  }
  currentParams = clampSynthParams(normalized, currentParams)
  const ac = safeGetExistingCtx()
  if (ac) {
    const bus = effectsBusByCtx.get(ac)
    if (bus) syncEffectsBus(ac, bus, currentParams)
  }
  return getVoiceEngineParams()
}

export function setVoiceOscillator(type: OscillatorType): void {
  if (isBasicWaveform(type)) {
    setVoiceEngineParams({ oscillator: type, sound: type })
  }
}

export function setVoiceFilter(
  type: BiquadFilterType,
  cutoff: number,
  resonance: number,
): void {
  const filterType =
    type === 'highpass' ? 'hpf'
      : type === 'bandpass' ? 'bpf'
      : type === 'notch' ? 'notch'
      : 'lpf'
  setVoiceEngineParams({
    filterType,
    filterCutoff: cutoff,
    filterResonance: resonance,
  })
}

function safeGetExistingCtx(): AudioContext | null {
  try {
    return getSharedContext()
  } catch {
    return null
  }
}

function getActiveAudioCtx(): AudioContext {
  const ctx = getSharedContext()
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => { /* ignored prior to user gesture */ })
  }
  return ctx
}

function toBiquadType(ft: SynthParams['filterType']): BiquadFilterType {
  if (ft === 'hpf') return 'highpass'
  if (ft === 'bpf') return 'bandpass'
  if (ft === 'notch') return 'notch'
  return 'lowpass'
}

export function midiToFreq(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12)
}

function makeDriveCurve(amount: number): Float32Array<ArrayBuffer> {
  const samples = 256
  const buffer = new ArrayBuffer(samples * 4)
  const curve = new Float32Array(buffer)
  const k = 1 + amount * 30
  const norm = Math.tanh(k)
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1
    curve[i] = Math.tanh(k * x) / norm
  }
  return curve
}

function createReverbImpulse(ac: AudioContext, seconds = 1.6, decay = 2.6): AudioBuffer {
  const rate = ac.sampleRate || 44100
  const length = Math.max(1, Math.floor(rate * seconds))
  const impulse = ac.createBuffer(2, length, rate)
  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch)
    let seed = (ch + 1) * 1337
    for (let i = 0; i < length; i++) {
      /* Deterministic LCG pseudo-random noise with smooth exponential tail */
      seed = (seed * 1664525 + 1013904223) >>> 0
      const white = (seed / 0xffffffff) * 2 - 1
      channelData[i] = white * Math.pow(1 - i / length, decay)
    }
  }
  return impulse
}

function getOrCreateEffectsBus(ac: AudioContext): EffectsBus {
  const existing = effectsBusByCtx.get(ac)
  const master = getMasterGain()
  if (existing && existing.masterNode === master) {
    syncEffectsBus(ac, existing, currentParams)
    return existing
  }

  const input = ac.createGain()
  const dryGain = ac.createGain()
  dryGain.gain.value = 1

  let driveShaper: WaveShaperNode | null = null
  if (typeof ac.createWaveShaper === 'function') {
    driveShaper = ac.createWaveShaper()
    driveShaper.oversample = '2x'
    input.connect(driveShaper)
    driveShaper.connect(dryGain)
  } else {
    input.connect(dryGain)
  }
  dryGain.connect(master)

  const bus: EffectsBus = {
    input,
    driveShaper,
    dryGain,
    chorusWetGain: null,
    chorusDepthGain: null,
    chorusDelay: null,
    chorusLfo: null,
    delayWetGain: null,
    delayNode: null,
    reverbWetGain: null,
    reverbConvolver: null,
    masterNode: master,
  }

  effectsBusByCtx.set(ac, bus)
  syncEffectsBus(ac, bus, currentParams)
  return bus
}

function syncEffectsBus(ac: AudioContext, bus: EffectsBus, params: SynthParams): void {
  const sendSource: AudioNode = bus.driveShaper ?? bus.input
  if (bus.driveShaper) {
    bus.driveShaper.curve = params.drive > 0.005 ? makeDriveCurve(params.drive) : null
  }

  /* Chorus — lazily initialize when chorus > 0 */
  if (params.chorus > 0.005 && !bus.chorusWetGain && typeof ac.createDelay === 'function') {
    const cDelay = ac.createDelay(0.1)
    cDelay.delayTime.value = 0.018
    const cDepth = ac.createGain()
    cDepth.gain.value = 0.0035 * params.chorus
    const cWet = ac.createGain()
    cWet.gain.value = 0.55 * params.chorus
    const lfo = ac.createOscillator()
    lfo.type = 'sine'
    lfo.frequency.value = 0.8
    lfo.connect(cDepth)
    cDepth.connect(cDelay.delayTime)
    sendSource.connect(cDelay)
    cDelay.connect(cWet)
    cWet.connect(bus.masterNode)
    lfo.start()
    bus.chorusDelay = cDelay
    bus.chorusDepthGain = cDepth
    bus.chorusWetGain = cWet
    bus.chorusLfo = lfo
  } else if (bus.chorusWetGain && bus.chorusDepthGain) {
    bus.chorusWetGain.gain.value = params.chorus > 0.005 ? 0.55 * params.chorus : 0
    bus.chorusDepthGain.gain.value = params.chorus > 0.005 ? 0.0035 * params.chorus : 0
  }

  /* Delay — lazily initialize when delay > 0 */
  if (params.delay > 0.005 && !bus.delayWetGain && typeof ac.createDelay === 'function') {
    const dNode = ac.createDelay(2.0)
    dNode.delayTime.value = params.delayTime
    const fb = ac.createGain()
    fb.gain.value = 0.38
    const damp = ac.createBiquadFilter()
    damp.type = 'lowpass'
    damp.frequency.value = 3400
    const dWet = ac.createGain()
    dWet.gain.value = 0.65 * params.delay
    sendSource.connect(dNode)
    dNode.connect(damp)
    damp.connect(fb)
    fb.connect(dNode)
    damp.connect(dWet)
    dWet.connect(bus.masterNode)
    bus.delayNode = dNode
    bus.delayWetGain = dWet
  } else if (bus.delayWetGain && bus.delayNode) {
    bus.delayNode.delayTime.value = params.delayTime
    bus.delayWetGain.gain.value = params.delay > 0.005 ? 0.65 * params.delay : 0
  }

  /* Convolution reverb — lazily initialize when room > 0 */
  if (
    params.room > 0.005 &&
    !bus.reverbWetGain &&
    typeof ac.createConvolver === 'function' &&
    typeof ac.createBuffer === 'function'
  ) {
    const conv = ac.createConvolver()
    conv.buffer = createReverbImpulse(ac)
    const rWet = ac.createGain()
    rWet.gain.value = 0.7 * params.room
    sendSource.connect(conv)
    conv.connect(rWet)
    rWet.connect(bus.masterNode)
    bus.reverbConvolver = conv
    bus.reverbWetGain = rWet
  } else if (bus.reverbWetGain) {
    bus.reverbWetGain.gain.value = params.room > 0.005 ? 0.7 * params.room : 0
  }
}

function parseSoundSpec(rawSound: string): { name: string; index: number } {
  const [rawName, rawIdx] = rawSound.trim().split(':')
  const name = rawName === 'superpiano' || rawName === 'piano' ? 'gm_piano' : rawName
  const parsedIdx = rawIdx !== undefined ? Number.parseInt(rawIdx, 10) : 0
  return {
    name: name || 'sine',
    index: Number.isFinite(parsedIdx) && parsedIdx >= 0 ? parsedIdx : 0,
  }
}

const PITCH_NAMES: Record<string, number> = {
  c: 0,
  'c#': 1,
  db: 1,
  d: 2,
  'd#': 3,
  eb: 3,
  e: 4,
  f: 5,
  'f#': 6,
  gb: 6,
  g: 7,
  'g#': 8,
  ab: 8,
  a: 9,
  'a#': 10,
  bb: 10,
  b: 11,
}

/** Parse embedded pitch root from sample filename (e.g. `BS C3 PI.wav` → 48), else null. */
export function extractRootMidiFromFilename(filePath: string): number | null {
  const base = filePath.split('/').pop() ?? filePath
  const noExt = base.replace(/\.[a-z0-9]+$/i, '')
  const match = /(?:^|[\s_-])([a-gA-G])([#b]?)(-?\d)(?:$|[\s_.-])/.exec(noExt)
  if (!match) return null
  const key = `${match[1].toLowerCase()}${match[2] === '#' ? '#' : match[2].toLowerCase()}`
  const pitch = PITCH_NAMES[key]
  const octave = Number.parseInt(match[3], 10)
  if (pitch === undefined || !Number.isFinite(octave)) return null
  return (octave + 1) * 12 + pitch
}

async function getDirtManifest(): Promise<Record<string, string[]>> {
  if (!dirtManifestPromise) {
    dirtManifestPromise = (async () => {
      try {
        const { manifestUrl } = getDefaultSampleUrls()
        const res = await fetch(manifestUrl)
        if (!res.ok) return {}
        const data = (await res.json()) as Record<string, unknown>
        const out: Record<string, string[]> = {}
        for (const [key, val] of Object.entries(data)) {
          if (key === '_base' || !Array.isArray(val)) continue
          const items = val.filter((x): x is string => typeof x === 'string')
          if (items.length > 0) out[key] = items
        }
        return out
      } catch {
        return {}
      }
    })()
  }
  return dirtManifestPromise
}

function loadSampleBuffer(
  ac: AudioContext,
  relativePath: string,
): Promise<AudioBuffer | null> {
  const existing = decodedSampleCache.get(relativePath)
  if (existing) return existing

  if (decodedSampleCache.size >= MAX_CACHED_SAMPLES) {
    const oldestKey = decodedSampleCache.keys().next().value
    if (oldestKey !== undefined) decodedSampleCache.delete(oldestKey)
  }

  const promise = (async (): Promise<AudioBuffer | null> => {
    try {
      const { baseUrl } = getDefaultSampleUrls()
      const cleanBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
      const url = `${cleanBase}${relativePath.replace(/^\/+/, '')}`
      const res = await fetch(url)
      if (!res.ok) return null
      const buf = await res.arrayBuffer()
      return await ac.decodeAudioData(buf)
    } catch {
      return null
    }
  })()

  decodedSampleCache.set(relativePath, promise)
  return promise
}

function selectSampleCandidate(
  files: readonly string[],
  explicitIndex: number | null,
  midiNote: number,
): { path: string; rootMidi: number } {
  if (explicitIndex !== null) {
    const chosen = files[explicitIndex % files.length]
    return {
      path: chosen,
      rootMidi: extractRootMidiFromFilename(chosen) ?? 60,
    }
  }
  let bestPath = files[0]
  let bestRoot = extractRootMidiFromFilename(bestPath)
  if (bestRoot === null) {
    return { path: bestPath, rootMidi: 60 }
  }
  let bestDist = Math.abs(bestRoot - midiNote)
  for (let i = 1; i < files.length; i++) {
    const root = extractRootMidiFromFilename(files[i])
    if (root === null) continue
    const dist = Math.abs(root - midiNote)
    if (dist < bestDist) {
      bestDist = dist
      bestPath = files[i]
      bestRoot = root
    }
  }
  return { path: bestPath, rootMidi: bestRoot }
}

interface BuiltSource {
  connectToFilter: (filter: BiquadFilterNode) => void
  start: (when: number) => void
  stop: (when: number) => void
  cleanup: () => void
  bindEnded: (cb: () => void) => void
}

function createOscillatorSource(
  ac: AudioContext,
  midiNote: number,
  oscType: OscillatorType,
): BuiltSource {
  const osc = ac.createOscillator()
  osc.type = oscType
  osc.frequency.value = midiToFreq(midiNote)
  return {
    connectToFilter: (filter) => osc.connect(filter),
    start: (when) => osc.start(when),
    stop: (when) => { try { osc.stop(when) } catch { /* already stopped */ } },
    cleanup: () => { try { osc.disconnect() } catch { /* ignore */ } },
    bindEnded: (cb) => { osc.addEventListener?.('ended', cb, { once: true }) },
  }
}

function createSupersawSource(ac: AudioContext, midiNote: number): BuiltSource {
  const freq = midiToFreq(midiNote)
  const mix = ac.createGain()
  mix.gain.value = 0.34
  const detunes = [-14, 0, 14]
  const oscs = detunes.map((cents) => {
    const osc = ac.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.value = freq
    if (osc.detune) osc.detune.value = cents
    osc.connect(mix)
    return osc
  })
  return {
    connectToFilter: (filter) => mix.connect(filter),
    start: (when) => oscs.forEach((o) => o.start(when)),
    stop: (when) => oscs.forEach((o) => { try { o.stop(when) } catch { /* already stopped */ } }),
    cleanup: () => {
      oscs.forEach((o) => { try { o.disconnect() } catch { /* ignore */ } })
      try { mix.disconnect() } catch { /* ignore */ }
    },
    bindEnded: (cb) => { oscs[0]?.addEventListener?.('ended', cb, { once: true }) },
  }
}

function createBufferBuiltSource(
  source: AudioBufferSourceNode,
  playbackRate = 1,
): BuiltSource {
  if (source.playbackRate && playbackRate !== 1) {
    source.playbackRate.value = playbackRate
  }
  return {
    connectToFilter: (filter) => source.connect(filter),
    start: (when) => source.start(when),
    stop: (when) => { try { source.stop(when) } catch { /* already stopped */ } },
    cleanup: () => { try { source.disconnect() } catch { /* ignore */ } },
    bindEnded: (cb) => { source.addEventListener?.('ended', cb, { once: true }) },
  }
}

function scheduleVoiceStart(
  ac: AudioContext,
  midiNote: number,
  velocity: number,
  params: SynthParams,
  source: BuiltSource,
  hold: boolean,
): ActiveVoice {
  const bus = getOrCreateEffectsBus(ac)
  const filter = ac.createBiquadFilter()
  filter.type = toBiquadType(params.filterType)
  filter.frequency.value = Math.max(20, Math.min(20000, params.filterCutoff))
  filter.Q.value = 0.5 + Math.max(0, Math.min(1, params.filterResonance)) * 19.5

  const envGain = ac.createGain()
  const peak = Math.max(0.05, Math.min(1, velocity)) * 0.5
  const sustainLevel = Math.max(0.0001, peak * Math.max(0, Math.min(1, params.sustain)))
  const now = ac.currentTime
  const tAttackEnd = now + Math.max(0.001, params.attack)
  const tDecayEnd = tAttackEnd + Math.max(0.01, params.decay)

  envGain.gain.cancelScheduledValues?.(now)
  envGain.gain.setValueAtTime(0.0001, now)
  envGain.gain.linearRampToValueAtTime(peak, tAttackEnd)
  envGain.gain.exponentialRampToValueAtTime(sustainLevel, tDecayEnd)

  source.connectToFilter(filter)
  filter.connect(envGain)
  envGain.connect(bus.input)

  /* Enforce polyphony cap by quickly releasing oldest active voice */
  if (activeVoices.size >= MAX_POLYPHONY) {
    const oldest = activeVoices.values().next().value
    if (oldest) releaseVoice(oldest, 0.03)
  }

  const id = nextVoiceId++
  const cleanupNodes = () => {
    if (voice.safetyTimer) {
      clearTimeout(voice.safetyTimer)
      voice.safetyTimer = null
    }
    activeVoices.delete(id)
    source.cleanup()
    try { filter.disconnect() } catch { /* ignore */ }
    try { envGain.disconnect() } catch { /* ignore */ }
  }

  const voice: ActiveVoice = {
    id,
    midiNote,
    ac,
    envGain,
    stopSource: source.stop,
    cleanupNodes,
    released: false,
    safetyTimer: null,
  }

  source.bindEnded(() => {
    cleanupNodes()
  })

  activeVoices.set(id, voice)
  source.start(now)

  if (!hold) {
    /* Audition one-shot (Piano Roll or Preset preview): transition to release automatically */
    const holdUntil = now + Math.max(params.attack + params.decay, 0.22)
    releaseVoiceAt(voice, params.release, holdUntil)
  } else {
    voice.safetyTimer = setTimeout(() => {
      releaseVoice(voice, params.release)
    }, STUCK_NOTE_TIMEOUT_MS)
  }

  return voice
}

function releaseVoiceAt(voice: ActiveVoice, releaseSeconds: number, startAt: number): void {
  if (voice.released) return
  voice.released = true
  if (voice.safetyTimer) {
    clearTimeout(voice.safetyTimer)
    voice.safetyTimer = null
  }
  const ac = voice.ac
  const rel = Math.max(0.01, releaseSeconds)
  const stopAt = startAt + rel + 0.02

  try {
    const g = voice.envGain.gain
    if (startAt <= ac.currentTime + 0.002) {
      g.cancelScheduledValues?.(startAt)
      g.setValueAtTime(Math.max(0.0001, g.value || 0.2), startAt)
    }
    g.exponentialRampToValueAtTime(0.0001, startAt + rel)
    voice.stopSource(stopAt)
  } catch {
    voice.cleanupNodes()
  }
}

function releaseVoice(voice: ActiveVoice, releaseSeconds: number): void {
  releaseVoiceAt(voice, releaseSeconds, voice.ac.currentTime)
}

async function resolveAndPlayAsyncSound(
  ac: AudioContext,
  midiNote: number,
  velocity: number,
  params: SynthParams,
  spec: { name: string; index: number },
  explicitIndex: number | null,
  hold: boolean,
  requestedAt: number,
): Promise<void> {
  let built: BuiltSource | null = null

  const gmFonts = FLUID_GM_PRESETS[spec.name]
  if (gmFonts && gmFonts.length > 0) {
    try {
      const { getFontBufferSource, setSoundfontUrl } = await import('@strudel/soundfonts')
      setSoundfontUrl(getDefaultSoundfontBaseUrl())
      const presetFile = gmFonts[spec.index % gmFonts.length]
      const bufSource = await getFontBufferSource(presetFile, { note: midiNote }, ac)
      built = createBufferBuiltSource(bufSource, bufSource.playbackRate?.value ?? 1)
    } catch {
      built = null
    }
  } else {
    const manifest = await getDirtManifest()
    const files = manifest[spec.name]
    if (files && files.length > 0) {
      const candidate = selectSampleCandidate(files, explicitIndex, midiNote)
      const audioBuf = await loadSampleBuffer(ac, candidate.path)
      if (audioBuf) {
        const src = ac.createBufferSource()
        src.buffer = audioBuf
        const rate = Math.pow(2, (midiNote - candidate.rootMidi) / 12)
        built = createBufferBuiltSource(src, rate)
      }
    }
  }

  /* Check if user already released the key while an async soundfont/sample finished fetching */
  const noteOffAt = pendingAsyncNoteOff.get(midiNote)
  if (hold && noteOffAt !== undefined && noteOffAt >= requestedAt) {
    pendingAsyncNoteOff.delete(midiNote)
    if (Date.now() - requestedAt > STALE_ASYNC_LOAD_MS) {
      built?.cleanup()
      return
    }
    const source = built ?? createOscillatorSource(ac, midiNote, params.oscillator)
    scheduleVoiceStart(ac, midiNote, velocity, params, source, false)
    return
  }

  const finalSource = built ?? createOscillatorSource(ac, midiNote, params.oscillator)
  scheduleVoiceStart(ac, midiNote, velocity, params, finalSource, hold)
}

/**
 * Play a polyphonic note using the active SynthParams sound source,
 * biquad filter, ADSR envelope, and shared effects bus.
 */
export function playSynthNote(
  midiNote: number,
  velocity = 0.8,
  options?: OscillatorType | PlaySynthNoteOptions,
): void {
  try {
    const ac = getActiveAudioCtx()
    const resolvedOpts: PlaySynthNoteOptions =
      typeof options === 'string' ? { oscType: options } : (options ?? {})
    const hold = resolvedOpts.hold ?? false
    const params = currentParams
    const overrideSound = resolvedOpts.oscType ?? params.sound
    const hasExplicitIndex = overrideSound.includes(':') ? parseSoundSpec(overrideSound).index : null
    const spec = parseSoundSpec(overrideSound)

    /* Clear any prior pending noteOff timestamp on fresh key down */
    if (hold) pendingAsyncNoteOff.delete(midiNote)

    if (isBasicWaveform(spec.name)) {
      const source = createOscillatorSource(ac, midiNote, spec.name)
      scheduleVoiceStart(ac, midiNote, velocity, params, source, hold)
      return
    }

    if (spec.name === 'supersaw') {
      const source = createSupersawSource(ac, midiNote)
      scheduleVoiceStart(ac, midiNote, velocity, params, source, hold)
      return
    }

    const requestedAt = Date.now()
    void resolveAndPlayAsyncSound(ac, midiNote, velocity, params, spec, hasExplicitIndex, hold, requestedAt)
  } catch { /* audio subsystem unavailable — drop note silently */ }
}

/** Transition held voices for `midiNote` into the ADSR Release phase. */
export function stopSynthNote(midiNote: number): void {
  const note = Math.round(midiNote)
  pendingAsyncNoteOff.set(note, Date.now())
  for (const voice of activeVoices.values()) {
    if (voice.midiNote === note && !voice.released) {
      releaseVoice(voice, currentParams.release)
    }
  }
}

/** Release every currently sounding synth voice gracefully. */
export function stopAllSynthNotes(): void {
  for (const voice of [...activeVoices.values()]) {
    releaseVoice(voice, Math.min(0.08, currentParams.release))
  }
}
