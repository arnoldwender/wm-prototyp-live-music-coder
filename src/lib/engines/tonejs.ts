// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Arnold Wender / Wender Media
/* ──────────────────────────────────────────────────────────
   Tone.js engine adapter — high-level synths and effects.
   Uses shared AudioContext + connects Tone's Destination to
   masterAnalyser for visualization. setContext() called in
   init() BEFORE any Tone nodes are created.
   ────────────────────────────────────────────────────────── */

import { BaseEngine } from './base'
import type { EngineType, EngineBlock, AudioNodeWrapper } from '../../types/engine'
import { getSharedContext, getMasterGain, getMasterAnalyser } from '../audio/context'
import { resetStrudelTap } from '../audio/strudel-tap'

interface ToneSynthWithOutput {
  output: AudioNode
}
/** Tone.js engine adapter. */
export class ToneJsEngine extends BaseEngine {
  name: EngineType = 'tonejs'
  private Tone: typeof import('tone') | null = null

  async init(): Promise<void> {
    this.Tone = await import('tone')

    /* Force Tone onto the shared AudioContext — MUST happen before any nodes.
     * This makes .toDestination() route through sharedCtx.destination. */
    try {
      const sharedCtx = getSharedContext()
      this.Tone.setContext(sharedCtx)
    } catch (e) {
      console.warn('[Tone.js] setContext failed, using Tone default context:', e)
    }

    /* Tap Tone's master output for visualizers — connect Destination to masterAnalyser.
     * Wrapped in try/catch because Destination may not be ready until first note. */
    try {
      const analyser = getMasterAnalyser()
      this.Tone.getDestination().connect(analyser)
    } catch (e) {
      console.warn('[Tone.js] Destination tap failed, will retry after evaluate:', e)
    }
  }

  /** Reconnect Tone's destination to masterAnalyser (called after evaluate) */
  private connectDestinationTap(): void {
    if (!this.Tone) return
    try {
      const analyser = getMasterAnalyser()
      this.Tone.getDestination().connect(analyser)
    } catch {
      /* destination not ready yet */
    }
  }

  async createNode(block: EngineBlock): Promise<AudioNodeWrapper> {
    if (!this.Tone) throw new Error('Tone.js not initialized')

    const synthType = block.params.synthType?.value ?? 0
    const synth = this.createSynth(synthType)

    const rawOutput = (synth as unknown as ToneSynthWithOutput).output
    rawOutput.connect(getMasterGain())

    const wrapper: AudioNodeWrapper = {
      id: `tonejs_${block.id}`,
      blockId: block.id,
      node: rawOutput,
    }
    this.nodes.set(block.id, wrapper)
    return wrapper
  }

  /** Evaluate Tone.js code with Tone in scope.
   * SECURITY NOTE: Uses Function() constructor intentionally — this is a live
   * coding IDE where executing user-written code is the core feature. */
  async evaluate(code: string): Promise<void> {
    if (!this.Tone) throw new Error('Tone.js not initialized')

    /* Resume AudioContext — browsers suspend until user gesture */
    try {
      const ctx = this.Tone.getContext().rawContext
      if (ctx && (ctx as AudioContext).state === 'suspended') {
        await (ctx as AudioContext).resume()
      }
    } catch { /* context resume failed */ }

    /* Stop previous transport to start fresh */
    try {
      this.Tone.getTransport().stop()
      this.Tone.getTransport().cancel()
    } catch { /* transport not started */ }

    try {
      const Tone = this.Tone
      await Function('Tone', `"use strict"; return (async () => { ${code} })()`)(Tone)
      /* Tone.js evaluate success */
      /* Reconnect visualizer tap after evaluate — Tone's destination is now active */
      this.connectDestinationTap()
      resetStrudelTap()
      setTimeout(() => { this.connectDestinationTap(); resetStrudelTap(); }, 300)
    } catch (err) {
      console.error('[Tone.js] Evaluation error:', err)
      throw err
    }
  }

  start(): void {
    this.Tone?.getTransport().start()
  }

  stop(): void {
    this.Tone?.getTransport().stop()
    this.Tone?.getTransport().cancel()
  }

  setBpm(bpm: number): void {
    if (this.Tone) {
      this.Tone.getTransport().bpm.value = bpm
    }
  }

  dispose(): void {
    this.stop()
    super.dispose()
    this.Tone = null
  }

  private createSynth(type: number): ToneSynthWithOutput {
    if (!this.Tone) throw new Error('Tone.js not initialized')
    const Tone = this.Tone
    const synthMap: Record<number, () => ToneSynthWithOutput> = {
      0: () => new Tone.Synth() as unknown as ToneSynthWithOutput,
      1: () => new Tone.FMSynth() as unknown as ToneSynthWithOutput,
      2: () => new Tone.AMSynth() as unknown as ToneSynthWithOutput,
      3: () => new Tone.MonoSynth() as unknown as ToneSynthWithOutput,
      4: () => new Tone.MembraneSynth() as unknown as ToneSynthWithOutput,
      5: () => new Tone.MetalSynth() as unknown as ToneSynthWithOutput,
      6: () => new Tone.PluckSynth() as unknown as ToneSynthWithOutput,
    }
    return (synthMap[type] ?? synthMap[0])()
  }
}
