import type { Filter } from '../types/FilterType.ts'
import { useFormat } from '../composable/useFormat.ts'
import { radiusSummary, type RadiusSummary } from './radiusScope.ts'

type Translate = (key: string, values?: Record<string, number | string>) => string

export function priceAnswer(f: Filter, t: Translate, locale: string): string {
  if (f.minPrice === '' && f.maxPrice === '') return ''
  if (f.maxPrice === 0) return t('filterTree.price.freeOnly')
  const currency = /^[A-Z]{3}$/i.test(f.referenceCurrency) ? f.referenceCurrency : 'EUR'
  const { formatCurrency } = useFormat()
  const price = (value: number) => formatCurrency(value, currency, locale)
  if (f.minPrice === '') return t('filterTree.price.upTo', { max: price(Number(f.maxPrice)) })
  if (f.maxPrice === '') return t('filterTree.price.from', { min: price(f.minPrice) })
  return `${price(f.minPrice)} – ${price(f.maxPrice)}`
}

const NEAR_KEYS: Partial<Record<RadiusSummary, string>> = {
  everything: 'filterTree.summary.near',
  pickupOnly: 'filterTree.summary.pickupNear',
  pickupShippingAnywhere: 'filterTree.summary.pickupNearShippingAnywhere',
}

export function nearPart(f: Filter, t: Translate): string {
  if (!Number.isFinite(f.searchRadius)) return ''
  const key = NEAR_KEYS[radiusSummary(f.deliveryMethod, f.zipcode, f.radiusScope)]
  return key ? t(key, { radius: f.searchRadius ?? 0, zip: f.zipcode }) : ''
}
