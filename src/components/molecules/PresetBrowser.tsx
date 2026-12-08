/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   PresetBrowser molecule — curated factory presets + user
   preset save/delete in localStorage ('lmc-synth-presets').
   Zero passive storage writes; strictly 100% design tokens.
   ────────────────────────────────────────────────────────── */

import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BookmarkPlus, Play, Trash2 } from 'lucide-react'
import type { SynthParams } from '../../lib/synth/params'
import {
  FACTORY_PRESETS,
  deleteUserPreset,
  loadUserPresets,
  saveUserPreset,
  type PresetCategory,
  type SynthPreset,
} from '../../lib/synth/presets'

export interface PresetBrowserProps {
  activePresetId?: string | null
  currentParams: SynthParams
  onSelectPreset: (preset: SynthPreset) => void
  onPreviewPreset?: (preset: SynthPreset) => void
}

type FilterTab = 'all' | PresetCategory

const CATEGORIES: readonly FilterTab[] = ['all', 'bass', 'keys', 'lead', 'pad', 'pluck', 'fx', 'user']

function PresetBrowser({
  activePresetId,
  currentParams,
  onSelectPreset,
  onPreviewPreset,
}: PresetBrowserProps) {
  const { t } = useTranslation()
  const [category, setCategory] = useState<FilterTab>('all')
  const [search, setSearch] = useState('')
  const [userPresets, setUserPresets] = useState<SynthPreset[]>(() => loadUserPresets())
  const [savingOpen, setSavingOpen] = useState(false)
  const [draftName, setDraftName] = useState('')

  const allPresets = useMemo(
    () => [...userPresets, ...FACTORY_PRESETS],
    [userPresets],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return allPresets.filter((p) => {
      if (category !== 'all' && p.category !== category) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        p.params.sound.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      )
    })
  }, [allPresets, category, search])

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!draftName.trim()) return
    const updated = saveUserPreset(draftName, currentParams)
    setUserPresets(updated)
    setDraftName('')
    setSavingOpen(false)
    setCategory('user')
  }

  const handleDeleteUserPreset = (id: string) => {
    const updated = deleteUserPreset(id)
    setUserPresets(updated)
  }

  return (
    <div
      role="group"
      aria-label={t('synth.presets')}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-2)',
        padding: 'var(--space-2)',
        backgroundColor: 'var(--color-bg-alt)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        minWidth: 0,
      }}
    >
      {/* Top toolbar: search + save current */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('synth.searchPresets')}
          aria-label={t('synth.searchPresets')}
          style={{
            flex: '1 1 auto',
            minWidth: 0,
            padding: 'var(--space-1) var(--space-2)',
            backgroundColor: 'var(--color-bg)',
            color: 'var(--color-text)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-sm)',
            fontSize: 'var(--font-size-xs)',
            fontFamily: 'var(--font-family-sans)',
          }}
        />
        <button
          type="button"
          onClick={() => setSavingOpen((open) => !open)}
          aria-expanded={savingOpen ? 'true' : 'false'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 'var(--space-1)',
            padding: 'var(--space-1) var(--space-2)',
            backgroundColor: savingOpen ? 'var(--color-primary)' : 'var(--color-bg-elevated)',
            color: savingOpen ? 'var(--color-on-accent)' : 'var(--color-text)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-sm)',
            fontSize: 'var(--font-size-xs)',
            fontFamily: 'var(--font-family-sans)',
            cursor: 'pointer',
            transition: 'var(--transition-fast)',
          }}
        >
          <BookmarkPlus size={12} aria-hidden="true" />
          {t('synth.savePreset')}
        </button>
      </div>

      {/* Inline save user preset form */}
      {savingOpen && (
        <form
          onSubmit={handleSaveSubmit}
          style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}
        >
          <input
            type="text"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            placeholder={t('synth.presetNamePlaceholder')}
            aria-label={t('synth.presetNamePlaceholder')}
            maxLength={48}
            style={{
              flex: '1 1 auto',
              minWidth: 0,
              padding: 'var(--space-1) var(--space-2)',
              backgroundColor: 'var(--color-bg)',
              color: 'var(--color-text)',
              border: '1px solid var(--color-primary)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-xs)',
              fontFamily: 'var(--font-family-sans)',
            }}
          />
          <button
            type="submit"
            disabled={!draftName.trim()}
            style={{
              padding: 'var(--space-1) var(--space-3)',
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-on-accent)',
              border: '1px solid var(--color-primary)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-xs)',
              fontWeight: 'var(--font-weight-semibold)',
              cursor: draftName.trim() ? 'pointer' : 'not-allowed',
            }}
          >
            {t('synth.confirmSave')}
          </button>
        </form>
      )}

      {/* Category filter pills */}
      <div
        role="group"
        aria-label={t('synth.presetCategories')}
        style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-1)' }}
      >
        {CATEGORIES.map((cat) => {
          const active = category === cat
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={active ? 'true' : 'false'}
              onClick={() => setCategory(cat)}
              style={{
                padding: 'var(--space-1) var(--space-2)',
                backgroundColor: active ? 'var(--color-primary)' : 'transparent',
                color: active ? 'var(--color-on-accent)' : 'var(--color-text-secondary)',
                border: '1px solid',
                borderColor: active ? 'var(--color-primary)' : 'var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                fontSize: 'var(--font-size-ui)',
                fontFamily: 'var(--font-family-mono)',
                textTransform: 'uppercase',
                cursor: 'pointer',
                transition: 'var(--transition-fast)',
              }}
            >
              {t(`synth.cat_${cat}`)}
            </button>
          )
        })}
      </div>

      {/* Live region announcing filtered count */}
      <output aria-live="polite" className="sr-only">
        {t('synth.presetCount', { count: filtered.length })}
      </output>

      {/* Preset list */}
      {filtered.length === 0 ? (
        <div
          style={{
            padding: 'var(--space-3)',
            color: 'var(--color-text-muted)',
            fontSize: 'var(--font-size-xs)',
            textAlign: 'center',
          }}
        >
          {t('synth.noPresets')}
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(11rem, 1fr))',
            gap: 'var(--space-2)',
            maxHeight: 'calc(var(--space-16) * 2)',
            overflowY: 'auto',
            minWidth: 0,
          }}
        >
          {filtered.map((preset) => {
            const isSelected = activePresetId === preset.id
            return (
              <div
                key={preset.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-1)',
                  padding: 'var(--space-1) var(--space-2)',
                  backgroundColor: isSelected ? 'var(--color-primary-wash)' : 'var(--color-bg)',
                  border: '1px solid',
                  borderColor: isSelected ? 'var(--color-primary)' : 'var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  minWidth: 0,
                }}
              >
                <button
                  type="button"
                  aria-pressed={isSelected ? 'true' : 'false'}
                  onClick={() => onSelectPreset(preset)}
                  title={preset.description}
                  style={{
                    flex: '1 1 auto',
                    minWidth: 0,
                    textAlign: 'left',
                    backgroundColor: 'transparent',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--space-0)',
                  }}
                >
                  <span
                    style={{
                      fontSize: 'var(--font-size-xs)',
                      fontWeight: 'var(--font-weight-semibold)',
                      color: isSelected ? 'var(--color-primary-ink)' : 'var(--color-text)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {preset.name}
                  </span>
                  <span
                    style={{
                      fontSize: 'var(--font-size-2xs)',
                      fontFamily: 'var(--font-family-mono)',
                      color: 'var(--color-text-muted)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {preset.params.sound}
                  </span>
                </button>

                {onPreviewPreset && (
                  <button
                    type="button"
                    aria-label={t('synth.previewPreset', { name: preset.name })}
                    onClick={() => onPreviewPreset(preset)}
                    style={{
                      padding: 'var(--space-1)',
                      backgroundColor: 'transparent',
                      color: 'var(--color-text-secondary)',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <Play size={11} aria-hidden="true" />
                  </button>
                )}

                {preset.category === 'user' && (
                  <button
                    type="button"
                    aria-label={t('synth.deletePreset', { name: preset.name })}
                    onClick={() => handleDeleteUserPreset(preset.id)}
                    style={{
                      padding: 'var(--space-1)',
                      backgroundColor: 'transparent',
                      color: 'var(--color-error)',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <Trash2 size={11} aria-hidden="true" />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default PresetBrowser
