import { useEffect, useState } from 'react'

export type LogoVariant = 'check-loop' | 'infinity' | 'heatmap' | 'target-arc' | 'streak-bolt'

export const LOGO_OPTIONS: { id: LogoVariant; name: string; tagline: string }[] = [
  { id: 'check-loop', name: '1. Check Loop', tagline: 'Broken cycle ring + checkmark' },
  { id: 'infinity', name: '2. Infinity Loop', tagline: 'Continuous daily momentum' },
  { id: 'heatmap', name: '3. Green Grid', tagline: 'GitHub-style consistency squares' },
  { id: 'target-arc', name: '4. Target Gauge', tagline: '80%+ goal completion arc' },
  { id: 'streak-bolt', name: '5. Streak Spark', tagline: 'Ring + energy bolt' },
]

const STORAGE_KEY = 'dayloop-logo-variant'
const EVENT_NAME = 'dayloop-logo-change'

export function getSavedLogoVariant(): LogoVariant {
  if (typeof window === 'undefined') return 'check-loop'
  const val = localStorage.getItem(STORAGE_KEY) as LogoVariant | null
  return LOGO_OPTIONS.some((o) => o.id === val) ? (val as LogoVariant) : 'check-loop'
}

export function saveLogoVariant(variant: LogoVariant) {
  localStorage.setItem(STORAGE_KEY, variant)
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: variant }))
}

export function useLogoVariant(): [LogoVariant, (v: LogoVariant) => void] {
  const [variant, setVariant] = useState<LogoVariant>(getSavedLogoVariant)

  useEffect(() => {
    const handler = (e: Event) => {
      setVariant((e as CustomEvent<LogoVariant>).detail)
    }
    window.addEventListener(EVENT_NAME, handler)
    return () => window.removeEventListener(EVENT_NAME, handler)
  }, [])

  return [
    variant,
    (v: LogoVariant) => {
      setVariant(v)
      saveLogoVariant(v)
    },
  ]
}
