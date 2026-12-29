import assert from 'node:assert/strict'
import test from 'node:test'
import { buildFilters, decodePriceRange, defaultFilterState, encodePriceRange, parseFilters } from '../utils/filterWire.ts'

const ctx = { freeMarketplaces: ['Ebay', 'Kleinanzeigen'], location: ['48.1', '11.5'], attributesSupported: true, scamProtectionSupported: true }
const names = filters => filters.map(f => f.name)
const value = (filters, name) => filters.find(f => f.name === name)?.value

test('a new filter uses Balanced scam protection and omits unselected search criteria', () => {
  const state = defaultFilterState()
  state.condition = 'all'
  state.deliveryMethod = 'all'
  const wire = buildFilters(state, ctx)
  assert.deepEqual(names(wire), ['IncludePlatforms', 'SearchTerm', 'ReferenceCurrency', 'ScamProtection'])
  assert.equal(value(wire, 'IncludePlatforms'), 'Ebay,Kleinanzeigen')
  assert.equal(value(wire, 'ScamProtection'), '2')
  // '' (the multi select not mounted yet) is "any" too
  assert.deepEqual(buildFilters(defaultFilterState(), ctx), wire)
})

test('new alerts omit scam protection when the backend has yet to advertise it', () => {
  const wire = buildFilters(defaultFilterState(), { ...ctx, scamProtectionSupported: false })
  assert.equal(value(wire, 'ScamProtection'), undefined)
})

test('saved scam protection levels round trip and Off stays omitted', () => {
  const legacy = parseFilters([{ name: 'SearchTerm', value: 'camera' }])
  assert.equal(legacy.scamProtection, '0')
  assert.equal(value(buildFilters(legacy, ctx), 'ScamProtection'), undefined)

  for (const level of ['0', '1', '2', '3']) {
    const saved = parseFilters([{ name: 'ScamProtection', value: level }])
    assert.equal(saved.scamProtection, level)
    assert.equal(value(buildFilters(saved, ctx), 'ScamProtection'), level === '0' ? undefined : level)
  }

  const edited = parseFilters([{ name: 'ScamProtection', value: '3' }])
  edited.scamProtection = '0'
  assert.equal(value(buildFilters(edited, ctx), 'ScamProtection'), undefined)
})

test('price ranges: min only, max only, both, integers only', () => {
  assert.equal(encodePriceRange('', ''), undefined)
  assert.equal(encodePriceRange(0, ''), undefined)
  assert.equal(encodePriceRange(5, ''), '5-1000000')
  assert.equal(encodePriceRange('', 500), '0-500')
  assert.equal(encodePriceRange(5.7, 499.2), '5-500')
  assert.deepEqual(decodePriceRange('5-1000000'), { minPrice: 5, maxPrice: '' })
  assert.deepEqual(decodePriceRange('0-500'), { minPrice: '', maxPrice: 500 })
  assert.deepEqual(decodePriceRange('0-100'), { minPrice: '', maxPrice: 100 })
})

test('E2E order: Country, PriceRange, Condition, DeliveryMethod, IncludePlatforms, Radius, SearchTerm', () => {
  const state = { ...defaultFilterState(), country: 'EU', minPrice: 5, maxPrice: 500, condition: 'broken', deliveryMethod: 'pickup', marketplace: 'Kleinanzeigen', zipcode: '94556', searchValue: 'vw' }
  const wire = buildFilters(state, ctx)
  assert.ok(JSON.stringify(wire).startsWith('[{"name":"Country","value":"EU"},{"name":"PriceRange","value":"5-500"},{"name":"Condition","value":"broken"},{"name":"DeliveryMethod","value":"pickup"},{"name":"IncludePlatforms","value":"Kleinanzeigen"},{"name":"Radius","value"'))
  assert.equal(value(wire, 'Radius'), '48.1;11.5;100;94556')
  assert.equal(value(wire, 'SearchTerm'), 'vw')
})

test('round trip keeps every modelled value', () => {
  const saved = [
    { name: 'Fuzzyness', value: '2' }, { name: 'Country', value: 'DE' }, { name: 'Frequency', value: '0 * * * *' },
    { name: 'PriceRange', value: '10-200' }, { name: 'Condition', value: 'new,used' }, { name: 'DeliveryMethod', value: 'pickup' },
    { name: 'IncludePlatforms', value: 'Kleinanzeigen' }, { name: 'Radius', value: '48.1;11.5;40;80331' }, { name: 'RadiusScope', value: 'all' }, { name: 'SearchTerm', value: 'iphone 15' },
    { name: 'Attributes', value: 'storage=256 gb;color=blau|blue' }, { name: 'ContainsKeyWord', value: 'pro,max|mini' },
    { name: 'NotContainsKeyWord', value: 'defekt,hülle' }, { name: 'VisualSimilarityFilter', value: '{"threshold":0.7}' },
    { name: 'ReferenceUrl', value: 'https://example.com/a' }, { name: 'ReferenceTitle', value: 'A' }, { name: 'ReferenceMarketplace', value: 'Vinted' },
    { name: 'ReferencePrice', value: '105.5' }, { name: 'ReferenceCurrency', value: 'EUR' }, { name: 'ReferenceSelector', value: '//p' },
    { name: 'ReferenceAdditionalSelectors', value: '//a\n//b' }, { name: 'ReferenceLastRefreshedAt', value: '2026-01-01T00:00:00.000Z' },
    { name: 'KleinanzeigenKategorie', value: 'Handy' },
  ]
  assert.deepEqual(buildFilters(parseFilters(saved), ctx), saved)
})

test('unmodelled saved filters are passed through unchanged, CommercialSeller/TotalCost keep their slot', () => {
  const saved = [
    { name: 'IsFlipNotification', value: 'true' }, { name: 'MinProfit', value: '20' }, { name: 'CommercialSeller', value: 'false' },
    { name: 'TotalCost', value: '5-9' }, { name: 'SearchTerm', value: 'x' }, { name: 'Locale', value: 'de' }, { name: 'IsBlacklist', value: true },
  ]
  const wire = buildFilters(parseFilters(saved), ctx)
  assert.deepEqual(names(wire), ['CommercialSeller', 'SearchTerm', 'TotalCost', 'IsFlipNotification', 'MinProfit', 'Locale', 'IsBlacklist'])
  assert.equal(value(wire, 'CommercialSeller'), 'false')
  assert.equal(value(wire, 'TotalCost'), '5-9')
  assert.equal(value(wire, 'IsBlacklist'), true)
})

test('never emits a filter name twice', () => {
  const state = parseFilters([{ name: 'MinProfit', value: '1' }, { name: 'MinProfit', value: '2' }, { name: 'SearchTerm', value: 'a' }])
  state.passthrough.push({ name: 'SearchTerm', value: 'duplicate' }, { name: 'MinProfit', value: '3' })
  const wire = buildFilters(state, ctx)
  assert.equal(new Set(names(wire)).size, wire.length)
  assert.equal(value(wire, 'SearchTerm'), 'a')
  assert.equal(value(wire, 'MinProfit'), '1')
})

test('Attributes encode after SearchTerm, strip chip words, and are only sent when supported', () => {
  const state = { ...defaultFilterState(), searchValue: 'iPhone 15 Pro 256GB', attributes: { storage: ['256GB'], color: ['Blau'] } }
  const wire = buildFilters(state, ctx)
  assert.deepEqual(names(wire).slice(1, 3), ['SearchTerm', 'Attributes'])
  assert.equal(value(wire, 'SearchTerm'), 'iPhone 15 Pro')
  assert.equal(value(wire, 'Attributes'), 'storage=256 gb;color=blau|blue')
  const unsupported = buildFilters(state, { ...ctx, attributesSupported: false })
  assert.equal(value(unsupported, 'Attributes'), undefined)
  assert.equal(value(unsupported, 'SearchTerm'), 'iPhone 15 Pro 256GB')
  assert.deepEqual(parseFilters(wire).attributes, { storage: ['256 gb'], color: ['blau'] })
})

test('condition and delivery "all" are omitted, explicit choices kept', () => {
  for (const any of ['', 'all']) {
    const wire = buildFilters({ ...defaultFilterState(), condition: any, deliveryMethod: any }, ctx)
    assert.equal(value(wire, 'Condition'), undefined)
    assert.equal(value(wire, 'DeliveryMethod'), undefined)
  }
  const wire = buildFilters({ ...defaultFilterState(), condition: 'used', deliveryMethod: 'pickup' }, ctx)
  assert.equal(value(wire, 'Condition'), 'used')
  assert.equal(value(wire, 'DeliveryMethod'), 'pickup')
})

test('KleinanzeigenKategorie is only sent for a Kleinanzeigen-only filter', () => {
  const state = { ...defaultFilterState(), kleinanzeigenCategory: 'Handy' }
  assert.equal(value(buildFilters({ ...state, marketplace: 'Kleinanzeigen' }, ctx), 'KleinanzeigenKategorie'), 'Handy')
  for (const marketplace of ['all', 'Ebay', 'Ebay,Kleinanzeigen'])
    assert.equal(value(buildFilters({ ...state, marketplace }, ctx), 'KleinanzeigenKategorie'), undefined)
})

test('Radius needs a resolved location', () => {
  const state = { ...defaultFilterState(), zipcode: '80331' }
  assert.equal(value(buildFilters(state, { ...ctx, location: null }), 'Radius'), undefined)
})

test('legacy edits: open max decodes to an empty input, old 0-100 default keeps its max', () => {
  assert.equal(parseFilters([{ name: 'PriceRange', value: '5-1000000' }]).maxPrice, '')
  assert.equal(value(buildFilters(parseFilters([{ name: 'PriceRange', value: '0-100' }]), ctx), 'PriceRange'), '0-100')
})

test('free items: max 0 encodes "0-0" and round-trips; empty fields mean any price', () => {
  assert.equal(encodePriceRange('', 0), '0-0')
  assert.equal(encodePriceRange(0, 0), '0-0')
  assert.deepEqual(decodePriceRange('0-0'), { minPrice: '', maxPrice: 0 })
  assert.equal(value(buildFilters(parseFilters([{ name: 'PriceRange', value: '0-0' }]), ctx), 'PriceRange'), '0-0')
  assert.equal(encodePriceRange('', ''), undefined)
  assert.equal(encodePriceRange('', null), undefined)
  assert.deepEqual(decodePriceRange('5-1000000'), { minPrice: 5, maxPrice: '' })
})

test('min above max does not crash', () => {
  assert.equal(encodePriceRange(5, 0), '5-0')
  assert.deepEqual(decodePriceRange('5-0'), { minPrice: 5, maxPrice: 0 })
})

test('overlooked flip edit preserves switch, usual price, currency and category without a blank search', () => {
  for (const setting of ['auto', '100.50']) {
    const state = parseFilters([{ name: 'IsFlipNotification', value: 'true' }, { name: 'ReferenceCurrency', value: 'GBP' }, { name: 'ContainsKeyWord', value: '["sweaters"]' }, { name: 'OverlookedDeal', value: setting }])
    const wire = buildFilters(state, ctx)
    assert.equal(state.overlookedDeal, setting)
    assert.equal(value(wire, 'OverlookedDeal'), setting)
    assert.equal(value(wire, 'ReferenceCurrency'), 'GBP')
    assert.equal(value(wire, 'ContainsKeyWord'), '["sweaters"]')
    assert.equal(value(wire, 'SearchTerm'), undefined)
    state.overlookedDeal = ''
    assert.equal(value(buildFilters(state, ctx), 'OverlookedDeal'), undefined)
  }
  assert.equal(value(buildFilters({ ...defaultFilterState(), overlookedDeal: 'auto' }, ctx), 'OverlookedDeal'), undefined)
  const mixed = parseFilters([{ name: 'IsFlipNotification', value: 'true' }, { name: 'OverlookedDeal', value: 'auto' }])
  assert.equal(value(buildFilters(mixed, ctx), 'ReferenceCurrency'), undefined)
  assert.equal(value(buildFilters(mixed, ctx), 'IncludePlatforms'), undefined)
  mixed.marketplace = 'Ebay,Willhaben'
  assert.equal(value(buildFilters(mixed, ctx), 'IncludePlatforms'), 'Ebay,Willhaben')
})
