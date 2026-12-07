/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   HeroSection — landing page hero with animated waveform
   background, gradient headline, app badge, and pulsing CTA.
   Navigates to /editor on button click.
   ---------------------------------------------------------- */

import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Play } from 'lucide-react'
import { motion } from 'framer-motion'
import Button from '../atoms/Button'
import Icon from '../atoms/Icon'
import { WaveformBackground } from '../atoms/WaveformBackground'
import { useIsClient } from '../../lib/useIsClient'

/** Inline keyframes for the CTA pulse glow */
const pulseGlowCSS = `
@keyframes pulse-glow {
  0%, 100% { box-shadow: 0 0 8px var(--color-primary), 0 0 20px transparent; }
  50%      { box-shadow: 0 0 12px var(--color-primary), 0 0 32px var(--color-strudel-dim); }
}
`

/** Staggered fade-in for child elements.
 *  `animateIn` is false in the prerender and the hydration pass: framer-motion
 *  writes the `initial` style into the server HTML, so a fade-in would ship the
 *  hero at opacity 0 until the JavaScript arrives. With `initial={false}` it
 *  ships visible; client-side navigations to / still fade in. */
const fadeUp = (delay: number, animateIn: boolean) => ({
  initial: animateIn ? { opacity: 0, y: 24 } : (false as const),
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay, ease: 'easeOut' as const },
})

/** Landing page hero with animated waveform and gradient text */
export function HeroSection() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const animateIn = useIsClient()

  return (
    <section
      className="relative flex flex-col items-center text-center px-4 py-24 overflow-hidden"
      style={{ minHeight: '70vh', justifyContent: 'center' }}
    >
      {/* Animated waveform bars behind the content */}
      <WaveformBackground />

      {/* Gradient glow orb behind headline */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '20%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '600px',
          height: '300px',
          background: 'radial-gradient(ellipse, var(--color-strudel) 0%, var(--color-tonejs) 50%, transparent 70%)',
          opacity: 0.08,
          filter: 'blur(60px)',
          pointerEvents: 'none',
        }}
      />

      {/* Inject CTA pulse animation */}
      <style>{pulseGlowCSS}</style>

      {/* App name badge */}
      <motion.div {...fadeUp(0, animateIn)} style={{ position: 'relative', zIndex: 1 }}>
        <span
          style={{
            display: 'inline-block',
            padding: 'var(--space-2) var(--space-8)',
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--color-border)',
            backgroundColor: 'var(--color-bg-elevated)',
            color: 'var(--color-text-secondary)',
            fontSize: 'var(--font-size-xs)',
            fontWeight: 'var(--font-weight-semibold)',
            fontFamily: 'var(--font-family-mono)',
            letterSpacing: 'var(--letter-spacing-legend-wide)',
            textTransform: 'uppercase',
            marginBottom: 'var(--space-10)',
          }}
        >
          Live Music Coder
        </span>
      </motion.div>

      {/* Headline — solid ink, not a two-hue gradient.
          The clipped-gradient headline was the single most generic
          element on the page: a purple-to-blue wash on near-black is
          the default landing-page treatment, and it is what made the
          site read as generated rather than designed.

          It was also functionally weak here. Gradient text drops
          contrast unpredictably along its own length (the midpoint of
          amber -> cornflower desaturates to a muddy tan), which is the
          wrong trade for a product whose headline gets read off a
          projector at the back of a dark room.

          Solid --color-text measures 17.61:1 on --color-bg — the
          highest-contrast element on the page, which is what a
          headline should be. The signal colour is spent where it
          carries meaning instead: the CTA, the badge and the waveform
          behind this text. */}
      <motion.h1
        {...fadeUp(0.15, animateIn)}
        style={{
          position: 'relative',
          zIndex: 1,
          fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
          fontWeight: 'var(--font-weight-bold)',
          lineHeight: 'var(--line-height-tight)',
          letterSpacing: 'var(--letter-spacing-tight)',
          marginBottom: 'var(--space-8)',
          color: 'var(--color-text)',
        }}
      >
        {t('landing.hero')}
      </motion.h1>

      {/* Subtitle */}
      <motion.p
        {...fadeUp(0.3, animateIn)}
        className="max-w-2xl"
        style={{
          position: 'relative',
          zIndex: 1,
          fontSize: 'var(--font-size-xl)',
          lineHeight: 'var(--line-height-loose)',
          color: 'var(--color-text-secondary)',
          marginBottom: 'var(--space-14)',
        }}
      >
        {t('landing.subtitle')}
      </motion.p>

      {/* Pulsing CTA button */}
      <motion.div {...fadeUp(0.45, animateIn)} style={{ position: 'relative', zIndex: 1 }}>
        <Button
          variant="primary"
          onClick={() => navigate('/editor')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 'var(--space-4)',
            padding: 'var(--space-8) var(--space-14)',
            fontSize: 'var(--font-size-lg)',
            fontWeight: 'var(--font-weight-semibold)',
            borderRadius: 'var(--radius-lg)',
            animation: 'pulse-glow 3s ease-in-out infinite',
          }}
        >
          <Icon icon={Play} size={20} />
          {t('landing.cta')}
        </Button>
      </motion.div>
    </section>
  )
}
