/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Synth parameters model + bidirectional Strudel code sync.
   Extracts active oscillator/sound, ADSR, filter, and FX
   parameters from Strudel chains and writes clean, targeted
   updates back without corrupting multi-layer $: files or
   dynamic CC expressions like .lpf(cc(70).range(400, 4000)).
   ────────────────────────────────────────────────────────── */

export type SynthWaveform = 'sine' | 'sawtooth' | 'square' | 'triangle'
export type SynthFilterKey = 'lpf' | 'hpf' | 'bpf' | 'notch'

export interface SynthParams {
  sound: string
  oscillator: SynthWaveform
  attack: number          // 0.001 .. 2 (seconds)
  decay: number           // 0.01 .. 2 (seconds)
  sustain: number         // 0 .. 1 (ratio)
  release: number         // 0.01 .. 5 (seconds)
  filterType: SynthFilterKey
  filterCutoff: number    // 20 .. 20000 (Hz)
  filterResonance: number // 0 .. 1
  room: number            // 0 .. 1
  delay: number           // 0 .. 1
  delayTime: number       // 0.05 .. 1 (seconds)
  chorus: number          // 0 .. 1
  drive: number           // 0 .. 1 (Strudel .shape())
}

export const BASIC_WAVEFORMS: readonly SynthWaveform[] = [
  'sine',
  'sawtooth',
  'square',
  'triangle',
]

export const DEFAULT_SYNTH_PARAMS: Readonly<SynthParams> = {
  sound: 'sine',
  oscillator: 'sine',
  attack: 0.005,
  decay: 0.15,
  sustain: 0.6,
  release: 0.3,
  filterType: 'lpf',
  filterCutoff: 2000,
  filterResonance: 0.1,
  room: 0,
  delay: 0,
  delayTime: 0.25,
  chorus: 0,
  drive: 0,
}

const VALID_WAVEFORMS = new Set<string>(BASIC_WAVEFORMS)
const VALID_FILTERS = new Set<string>(['lpf', 'hpf', 'bpf', 'notch'])
const VALID_SOUND_TOKEN_RE = /^[a-zA-Z0-9_-]+(?::\d+)?$/

export function isBasicWaveform(value: string): value is SynthWaveform {
  return VALID_WAVEFORMS.has(value)
}

function clamp(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

/** Clamp all fields of a partial SynthParams object into valid ranges. */
export function clampSynthParams(
  partial: Partial<SynthParams>,
  base: SynthParams = DEFAULT_SYNTH_PARAMS,
): SynthParams {
  const rawSound = typeof partial.sound === 'string' ? partial.sound.trim() : base.sound
  const sound = VALID_SOUND_TOKEN_RE.test(rawSound) ? rawSound : base.sound
  const rawOsc = partial.oscillator ?? (isBasicWaveform(sound) ? sound : base.oscillator)
  const oscillator: SynthWaveform = isBasicWaveform(rawOsc) ? rawOsc : base.oscillator
  const filterType: SynthFilterKey =
    partial.filterType && VALID_FILTERS.has(partial.filterType)
      ? partial.filterType
      : base.filterType

  return {
    sound,
    oscillator,
    attack: roundTo(clamp(partial.attack ?? base.attack, 0.001, 2, base.attack), 4),
    decay: roundTo(clamp(partial.decay ?? base.decay, 0.01, 2, base.decay), 4),
    sustain: roundTo(clamp(partial.sustain ?? base.sustain, 0, 1, base.sustain), 3),
    release: roundTo(clamp(partial.release ?? base.release, 0.01, 5, base.release), 4),
    filterType,
    filterCutoff: Math.round(clamp(partial.filterCutoff ?? base.filterCutoff, 20, 20000, base.filterCutoff)),
    filterResonance: roundTo(clamp(partial.filterResonance ?? base.filterResonance, 0, 1, base.filterResonance), 3),
    room: roundTo(clamp(partial.room ?? base.room, 0, 1, base.room), 3),
    delay: roundTo(clamp(partial.delay ?? base.delay, 0, 1, base.delay), 3),
    delayTime: roundTo(clamp(partial.delayTime ?? base.delayTime, 0.05, 1, base.delayTime), 3),
    chorus: roundTo(clamp(partial.chorus ?? base.chorus, 0, 1, base.chorus), 3),
    drive: roundTo(clamp(partial.drive ?? base.drive, 0, 1, base.drive), 3),
  }
}

/** Strip JS single-line and block comments while preserving string literals. */
export function stripComments(code: string): string {
  let out = ''
  let i = 0
  while (i < code.length) {
    const ch = code[i]
    const next = code[i + 1]
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch
      out += ch
      i++
      while (i < code.length) {
        const c = code[i]
        out += c
        if (c === '\\' && i + 1 < code.length) {
          out += code[i + 1]
          i += 2
          continue
        }
        i++
        if (c === quote) break
      }
      continue
    }
    if (ch === '/' && next === '/') {
      while (i < code.length && code[i] !== '\n') i++
      continue
    }
    if (ch === '/' && next === '*') {
      i += 2
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) {
        if (code[i] === '\n') out += '\n'
        i++
      }
      i += 2
      continue
    }
    out += ch
    i++
  }
  return out
}

/** Return true if code binds or reads live MIDI input helpers (midikeys/midin). */
export function codeHasMidiSynth(code: string): boolean {
  const stripped = stripComments(code)
  return /\b(?:midikeys|midin)\s*\(/.test(stripped)
}

interface ChainSpan {
  start: number
  end: number
  isMidiChain: boolean
}

/** Find line/statement blocks matching the active MIDI chain (or primary melodic chain). */
function findTargetChainSpan(code: string): ChainSpan | null {
  /* Split into statement blocks separated by blank lines or $: / _$: / const / let labels */
  const lines = code.split('\n')
  const blocks: { startLine: number; endLine: number; text: string }[] = []
  let curStart = 0

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    const startsVoice = /^(?:_\$|\$[a-zA-Z0-9_]*|\$):/.test(trimmed)
    const isBlank = trimmed === ''
    if (isBlank && i > curStart) {
      blocks.push({
        startLine: curStart,
        endLine: i - 1,
        text: lines.slice(curStart, i).join('\n'),
      })
      curStart = i + 1
    } else if (startsVoice && i > curStart && lines.slice(curStart, i).some((l) => l.trim() !== '')) {
      blocks.push({
        startLine: curStart,
        endLine: i - 1,
        text: lines.slice(curStart, i).join('\n'),
      })
      curStart = i
    }
  }
  if (curStart < lines.length && lines.slice(curStart).some((l) => l.trim() !== '')) {
    blocks.push({
      startLine: curStart,
      endLine: lines.length - 1,
      text: lines.slice(curStart).join('\n'),
    })
  }

  const lineOffset = (lineIdx: number): number => {
    let offset = 0
    for (let i = 0; i < lineIdx; i++) offset += lines[i].length + 1
    return offset
  }

  const midiVoiceBlock = blocks.find((b) => {
    const clean = stripComments(b.text).trim()
    if (/^_\$:/.test(clean)) return false
    return /\bkb\s*\(/.test(clean) || /\bmidikeys\s*\([^)]*\)\s*\./.test(clean)
  })
  const chosen =
    midiVoiceBlock ??
    blocks.find((b) => {
      const clean = stripComments(b.text).trim()
      if (/^_\$:/.test(clean)) return false
      return /\b(?:note|n|freq)\s*\(/.test(clean)
    })

  if (!chosen) return null
  const start = lineOffset(chosen.startLine)
  const end = lineOffset(chosen.endLine) + lines[chosen.endLine].length
  return {
    start,
    end,
    isMidiChain: Boolean(midiVoiceBlock),
  }
}

interface MethodMatch {
  method: string
  arg: string
  callStart: number
  callEnd: number
  dotPrefix: string
}

/** Find a top-level `.method(arg)` call in a chain slice (matching balanced parens). */
function findMethodCalls(chain: string, methodNames: readonly string[]): MethodMatch[] {
  const results: MethodMatch[] = []
  const targetSet = new Set(methodNames)
  let i = 0

  while (i < chain.length) {
    const ch = chain[i]
    if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch
      i++
      while (i < chain.length) {
        if (chain[i] === '\\') { i += 2; continue }
        if (chain[i] === q) { i++; break }
        i++
      }
      continue
    }
    if (ch === '/' && chain[i + 1] === '/') {
      while (i < chain.length && chain[i] !== '\n') i++
      continue
    }
    if (ch === '.') {
      const dotStart = i
      const rest = chain.slice(i + 1)
      const nameMatch = /^([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/.exec(rest)
      if (nameMatch && targetSet.has(nameMatch[1])) {
        const openIdx = i + 1 + nameMatch[0].length - 1
        let depth = 1
        let j = openIdx + 1
        while (j < chain.length && depth > 0) {
          const c = chain[j]
          if (c === "'" || c === '"' || c === '`') {
            const q = c
            j++
            while (j < chain.length) {
              if (chain[j] === '\\') { j += 2; continue }
              if (chain[j] === q) { j++; break }
              j++
            }
            continue
          }
          if (c === '(') depth++
          else if (c === ')') depth--
          j++
        }
        if (depth === 0) {
          const arg = chain.slice(openIdx + 1, j - 1).trim()
          results.push({
            method: nameMatch[1],
            arg,
            callStart: dotStart,
            callEnd: j,
            dotPrefix: '.',
          })
          i = j
          continue
        }
      }
    }
    i++
  }
  return results
}

function parseNumericLiteral(arg: string): number | null {
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(arg.trim())) return null
  const num = Number(arg.trim())
  return Number.isFinite(num) ? num : null
}

function parseSingleSoundLiteral(arg: string): string | null {
  const m = /^(['"])([^'"]+)\1$/.exec(arg.trim())
  if (!m) return null
  const val = m[2].trim()
  return VALID_SOUND_TOKEN_RE.test(val) ? val : null
}

/**
 * Extract active synth parameters from Strudel editor code.
 * Leaves `base` values intact for omitted or dynamic (`cc(...)`) arguments.
 */
export function extractSynthParams(code: string, base: SynthParams = DEFAULT_SYNTH_PARAMS): SynthParams {
  const span = findTargetChainSpan(code)
  const scope = stripComments(span ? code.slice(span.start, span.end) : code)
  const result: Partial<SynthParams> = {}

  const soundCalls = findMethodCalls(scope, ['s', 'sound'])
  for (let idx = soundCalls.length - 1; idx >= 0; idx--) {
    const parsed = parseSingleSoundLiteral(soundCalls[idx].arg)
    if (parsed) {
      result.sound = parsed
      if (isBasicWaveform(parsed)) result.oscillator = parsed
      break
    }
  }

  const numericMap: Array<[readonly string[], (n: number) => void]> = [
    [['attack'], (n) => { result.attack = n }],
    [['decay', 'dec'], (n) => { result.decay = n }],
    [['sustain', 'sus'], (n) => { result.sustain = n }],
    [['release', 'rel'], (n) => { result.release = n }],
    [['room'], (n) => { result.room = n }],
    [['delay'], (n) => { result.delay = n }],
    [['delaytime'], (n) => { result.delayTime = n }],
    [['chorus'], (n) => { result.chorus = n }],
    [['shape', 'distort'], (n) => { result.drive = n }],
  ]

  for (const [names, setter] of numericMap) {
    const calls = findMethodCalls(scope, names)
    for (let idx = calls.length - 1; idx >= 0; idx--) {
      const n = parseNumericLiteral(calls[idx].arg)
      if (n !== null) {
        setter(n)
        break
      }
    }
  }

  const filterCalls = findMethodCalls(scope, ['lpf', 'hpf', 'bpf'])
  for (let idx = filterCalls.length - 1; idx >= 0; idx--) {
    const n = parseNumericLiteral(filterCalls[idx].arg)
    if (n !== null) {
      result.filterType = filterCalls[idx].method as 'lpf' | 'hpf' | 'bpf'
      result.filterCutoff = n
      break
    }
  }

  const resCalls = findMethodCalls(scope, ['lpq', 'hpq', 'bpq'])
  for (let idx = resCalls.length - 1; idx >= 0; idx--) {
    const q = parseNumericLiteral(resCalls[idx].arg)
    if (q !== null) {
      result.filterResonance = (q - 0.5) / 19.5
      break
    }
  }

  return clampSynthParams(result, base)
}

function upsertChainCall(
  chain: string,
  methodAliases: readonly string[],
  targetMethod: string | null,
  formattedArg: string | null,
  isSafeExistingArg: (arg: string) => boolean,
): string {
  const matches = findMethodCalls(chain, methodAliases)
  const literalMatch = [...matches].reverse().find((m) => isSafeExistingArg(m.arg))

  if (targetMethod === null || formattedArg === null) {
    if (!literalMatch) return chain
    /* Remove the literal call along with preceding whitespace if it stood on its own indented line */
    const before = chain.slice(0, literalMatch.callStart)
    const after = chain.slice(literalMatch.callEnd)
    const newlineIndentMatch = /\n[ \t]*$/.exec(before)
    if (newlineIndentMatch && (/^[ \t]*(?:\n|$)/.test(after))) {
      return before.slice(0, newlineIndentMatch.index) + after
    }
    return before + after
  }

  /* Skip rewriting when a dynamic expression (e.g. cc(70).range(...)) owns this method */
  if (matches.length > 0 && !literalMatch) {
    return chain
  }

  if (literalMatch) {
    return (
      chain.slice(0, literalMatch.callStart) +
      `.${targetMethod}(${formattedArg})` +
      chain.slice(literalMatch.callEnd)
    )
  }

  /* Append cleanly to the end of the chain, respecting single-line vs multi-line indent */
  const lines = chain.split('\n')
  const lastLine = lines[lines.length - 1] ?? ''
  const indentMatch = /^([ \t]+)\./.exec(lastLine)
  if (indentMatch) {
    return `${chain}\n${indentMatch[1]}.${targetMethod}(${formattedArg})`
  }
  return `${chain}.${targetMethod}(${formattedArg})`
}

function formatNum(value: number, decimals = 3): string {
  const factor = 10 ** decimals
  return String(Math.round(value * factor) / factor)
}

/**
 * Update a single parameter in the active Strudel synth chain without
 * touching other layers ($: drums) or dynamic CC expressions.
 */
export function applySynthParamToCode(
  code: string,
  changedKey: keyof SynthParams,
  params: SynthParams,
): string {
  const span = findTargetChainSpan(code)
  if (!span) return code

  let chain = code.slice(span.start, span.end)
  const isLiteralNum = (arg: string) => parseNumericLiteral(arg) !== null
  const isLiteralSound = (arg: string) => parseSingleSoundLiteral(arg) !== null

  switch (changedKey) {
    case 'sound':
    case 'oscillator': {
      const targetSound = changedKey === 'oscillator' && VALID_WAVEFORMS.has(params.oscillator)
        ? (isBasicWaveform(params.sound) ? params.oscillator : params.sound)
        : params.sound
      chain = upsertChainCall(chain, ['s', 'sound'], 's', `"${targetSound}"`, isLiteralSound)
      break
    }
    case 'attack':
      chain = upsertChainCall(chain, ['attack'], 'attack', formatNum(params.attack, 3), isLiteralNum)
      break
    case 'decay':
      chain = upsertChainCall(chain, ['decay', 'dec'], 'decay', formatNum(params.decay, 3), isLiteralNum)
      break
    case 'sustain':
      chain = upsertChainCall(chain, ['sustain', 'sus'], 'sustain', formatNum(params.sustain, 2), isLiteralNum)
      break
    case 'release':
      chain = upsertChainCall(chain, ['release', 'rel'], 'release', formatNum(params.release, 3), isLiteralNum)
      break
    case 'filterType':
    case 'filterCutoff': {
      if (params.filterType === 'notch') {
        chain = upsertChainCall(chain, ['lpf', 'hpf', 'bpf'], null, null, isLiteralNum)
        chain = upsertChainCall(chain, ['lpq', 'hpq', 'bpq'], null, null, isLiteralNum)
      } else {
        chain = upsertChainCall(
          chain,
          ['lpf', 'hpf', 'bpf'],
          params.filterType,
          String(Math.round(params.filterCutoff)),
          isLiteralNum,
        )
        const existingRes = findMethodCalls(chain, ['lpq', 'hpq', 'bpq'])
        if (existingRes.length > 0 && isLiteralNum(existingRes[existingRes.length - 1].arg)) {
          const qMethod = params.filterType === 'hpf' ? 'hpq' : params.filterType === 'bpf' ? 'bpq' : 'lpq'
          const q = 0.5 + params.filterResonance * 19.5
          chain = upsertChainCall(chain, ['lpq', 'hpq', 'bpq'], qMethod, formatNum(q, 2), isLiteralNum)
        }
      }
      break
    }
    case 'filterResonance': {
      if (params.filterType === 'notch') {
        chain = upsertChainCall(chain, ['lpq', 'hpq', 'bpq'], null, null, isLiteralNum)
      } else {
        const qMethod = params.filterType === 'hpf' ? 'hpq' : params.filterType === 'bpf' ? 'bpq' : 'lpf'
        const resolvedQMethod = qMethod === 'lpf' ? 'lpq' : qMethod
        const q = 0.5 + params.filterResonance * 19.5
        chain = upsertChainCall(
          chain,
          ['lpq', 'hpq', 'bpq'],
          params.filterResonance <= 0.05 ? null : resolvedQMethod,
          params.filterResonance <= 0.05 ? null : formatNum(q, 2),
          isLiteralNum,
        )
      }
      break
    }
    case 'room':
      chain = upsertChainCall(
        chain,
        ['room'],
        params.room > 0.005 ? 'room' : null,
        params.room > 0.005 ? formatNum(params.room, 2) : null,
        isLiteralNum,
      )
      break
    case 'delay':
      chain = upsertChainCall(
        chain,
        ['delay'],
        params.delay > 0.005 ? 'delay' : null,
        params.delay > 0.005 ? formatNum(params.delay, 2) : null,
        isLiteralNum,
      )
      if (params.delay <= 0.005) {
        chain = upsertChainCall(chain, ['delaytime'], null, null, isLiteralNum)
      }
      break
    case 'delayTime':
      if (params.delay > 0.005 || findMethodCalls(chain, ['delaytime']).length > 0) {
        chain = upsertChainCall(chain, ['delaytime'], 'delaytime', formatNum(params.delayTime, 2), isLiteralNum)
      }
      break
    case 'chorus':
      chain = upsertChainCall(
        chain,
        ['chorus'],
        params.chorus > 0.005 ? 'chorus' : null,
        params.chorus > 0.005 ? formatNum(params.chorus, 2) : null,
        isLiteralNum,
      )
      break
    case 'drive':
      chain = upsertChainCall(
        chain,
        ['shape', 'distort'],
        params.drive > 0.005 ? 'shape' : null,
        params.drive > 0.005 ? formatNum(params.drive, 2) : null,
        isLiteralNum,
      )
      break
  }

  return code.slice(0, span.start) + chain + code.slice(span.end)
}

/** Generate clean Strudel code representing a SynthPreset for MIDI or pattern preview. */
export function buildPresetCode(
  preset: { name?: string; params: SynthParams; demoNotes: string },
  useMidiKeys: boolean,
): string {
  const p = clampSynthParams(preset.params)
  const parts: string[] = [`.s("${p.sound}")`]

  if (p.filterType !== 'notch') {
    parts.push(`.${p.filterType}(${Math.round(p.filterCutoff)})`)
    if (p.filterResonance > 0.12) {
      const qMethod = p.filterType === 'hpf' ? 'hpq' : p.filterType === 'bpf' ? 'bpq' : 'lpq'
      parts.push(`.${qMethod}(${formatNum(0.5 + p.filterResonance * 19.5, 1)})`)
    }
  }
  parts.push(
    `.attack(${formatNum(p.attack, 3)})`,
    `.decay(${formatNum(p.decay, 3)})`,
    `.sustain(${formatNum(p.sustain, 2)})`,
    `.release(${formatNum(p.release, 3)})`,
  )
  if (p.drive > 0.005) parts.push(`.shape(${formatNum(p.drive, 2)})`)
  if (p.chorus > 0.005) parts.push(`.chorus(${formatNum(p.chorus, 2)})`)
  if (p.delay > 0.005) {
    parts.push(`.delay(${formatNum(p.delay, 2)})`)
    parts.push(`.delaytime(${formatNum(p.delayTime, 2)})`)
  }
  if (p.room > 0.005) parts.push(`.room(${formatNum(p.room, 2)})`)

  if (useMidiKeys) {
    return `const kb = await midikeys(0)\n$: kb()${parts.join('')}`
  }
  return `note("${preset.demoNotes}")${parts.join('')}`
}
