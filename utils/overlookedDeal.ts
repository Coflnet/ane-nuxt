import type { Flip } from '../src/api-client/types.gen.ts'

export function validOverlookedDeal(value: string, currency: string): boolean {
  return !value || value === 'auto' || (/^[A-Z]{3}$/.test(currency) && /^\d+(?:\.\d+)?$/.test(value) && Number.isFinite(Number(value)) && Number(value) > 0)
}

export function matchesOverlookedDeal(flip: Flip, value: string, currency: string, listingCurrency: string): boolean {
  const context = flip.listing?.attributes?.flip_price_context
  if (value === 'auto') return context === 'nearby'
  if (!validOverlookedDeal(value, currency) || currency !== listingCurrency || (context !== 'nearby' && context !== 'unusual')) return false
  const usualPrice = Number(value)
  const asking = flip.listing?.price ?? 0
  return asking >= usualPrice * 0.75 && asking <= usualPrice * 1.25 && (flip.medianPrice ?? 0) > usualPrice * 1.25
}
