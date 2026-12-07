/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   LanguageSwitcher molecule — DE/EN/ES toggle buttons
   with Globe icon. Active language is highlighted.
   ────────────────────────────────────────────────────────── */

import { useTranslation } from 'react-i18next'
import { Globe } from 'lucide-react'
import { switchLanguage, type SupportedLocale } from '../../i18n'
import Button from '../atoms/Button'
import Icon from '../atoms/Icon'

/** Supported locale codes */
const LANGUAGES: readonly SupportedLocale[] = ['de', 'en', 'es']

/** Native language labels for assistive technology */
const LANGUAGE_LABELS: Record<SupportedLocale, string> = {
  de: 'Deutsch',
  en: 'English',
  es: 'Español',
}

/** Language switcher with globe icon and locale buttons */
function LanguageSwitcher() {
  const { i18n } = useTranslation()

  return (
    <div className="flex items-center gap-1">
      {/* Globe indicator icon */}
      <Icon icon={Globe} size={16} className="opacity-60" />

      {/* Language buttons */}
      {LANGUAGES.map((lang) => (
        <Button
          key={lang}
          variant="ghost"
          lang={lang}
          active={i18n.language === lang}
          aria-pressed={i18n.language === lang}
          onClick={() => { switchLanguage(lang).catch(() => { /* locale chunk unavailable: keep the current language */ }) }}
          aria-label={LANGUAGE_LABELS[lang]}
          style={{
            padding: 'var(--space-2) var(--space-3)',
            fontSize: 'var(--font-size-xs)',
            fontWeight: 'var(--font-weight-semibold)',
            textTransform: 'uppercase',
            letterSpacing: 'var(--letter-spacing-legend)',
          }}
        >
          {lang}
        </Button>
      ))}
    </div>
  )
}

export default LanguageSwitcher
