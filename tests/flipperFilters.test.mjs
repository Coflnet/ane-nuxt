import assert from 'node:assert/strict'
import { validOverlookedDeal, matchesOverlookedDeal } from '../utils/overlookedDeal.ts'
import { notificationTargetError } from '../utils/notifyDefault.ts'
import { readFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'

const source = await readFile(new URL('../pages/flipper.vue', import.meta.url), 'utf8')
const currencyBody = source.match(/function getFlipCurrency\(item: Flip\): string \{([\s\S]*?)\n\}/)[1]
const getCurrency = new Function('item', 'legacyEuroPlatforms', currencyBody)
const legacy = new Set(['Kleinanzeigen', 'Marktplaats', 'Willhaben'])

test('actual feed currency logic preserves explicit normalized currency and only infers blank legacy EUR', () => {
  for (const platform of [...legacy, 'Ebay']) {
    assert.equal(getCurrency({ listing: { platform, currency: ' pln ' } }, legacy), 'PLN')
    assert.equal(getCurrency({ listing: { platform, currency: 'bad-code' } }, legacy), '')
    assert.equal(getCurrency({ listing: { platform, currency: '  ' } }, legacy), legacy.has(platform) ? 'EUR' : '')
    assert.equal(getCurrency({ listing: { platform, currency: ' eur ' } }, legacy), 'EUR')
  }
})

const saveSource = source.slice(source.indexOf('async function saveFlipFilter()'), source.indexOf('// --- Filters (persisted'))
const createSave = new Function('validOverlookedDeal', 'filterName', 'userStore', 'hasSelectedCurrency', 'filters', 'filterNotifyType', 'filterTargets', 'addFilter', 'showSaveFilterDialog', 'push', 'notificationTargetError', 'connectPushNotifications',
  'const referenceMode = { value: \'sold\' }, savingFlip = { value: false }, t = key => key;\n' + stripTypeScriptTypes(saveSource) + '\nreturn saveFlipFilter')

const save = (...args) => createSave(validOverlookedDeal, ...args)

test('actual save handler persists percentage threshold and selected comparison currency', async () => {
  for (const currency of ['EUR', 'PLN']) {
    let body
    const dialog = { value: true }
    const handler = save({ value: '50 percent' }, { token: 'test', user: { id: 'test' } }, { value: true },
      { platforms: [], currency, search: '', minProfit: 0, minMarginPct: 50, minRefs: 0, category: '' }, { value: 'none' }, {},
      async (request) => { body = request.body }, dialog, {
        success() {},
        error() { assert.fail('save failed') },
      }, notificationTargetError)
    await handler()
    assert.deepEqual(body.filters, [{ name: 'IsFlipNotification', value: 'true' }, { name: 'ReferenceCurrency', value: currency }, { name: 'MinMarginPct', value: '50' }])
    assert.equal(dialog.value, false)
  }
})

test('flip saves wait for push, preserve the draft on failure and submit once on retry', async () => {
  const name = { value: 'Consoles' }
  const dialog = { value: true }
  const requests = []
  const tokens = ['', 'fresh-device']
  const handler = save(name, { token: 'test' }, { value: true }, { platforms: [], currency: 'EUR' },
    { value: 'firebase' }, {}, async ({ body }) => requests.push(body), dialog,
    { success() {}, error() { assert.fail('save failed') } }, notificationTargetError, async () => tokens.shift())
  await handler()
  assert.equal(name.value, 'Consoles')
  assert.equal(dialog.value, true)
  assert.equal(requests.length, 0)
  await Promise.all([handler(), handler()])
  assert.equal(requests.length, 1)
  assert.equal(requests[0].target, 'fresh-device')
  assert.equal(dialog.value, false)
})

const comparableBody = source.match(/function hasComparableFlip\(item: Flip\): boolean \{([\s\S]*?)\n\}/)[1]
const comparable = new Function('item', 'getFlipCurrency', 'currencyKeyMarker', comparableBody)
const marker = String.fromCharCode(31) + 'currency:'
test('actual feed comparability checks the normalized source currency', () => {
  const getFlipCurrency = item => getCurrency(item, legacy)
  const item = { listing: { platform: 'Kleinanzeigen', currency: ' pln ' }, recentSells: [{ key: 'product' + marker + 'PLN' }] }
  assert.equal(comparable(item, getFlipCurrency, marker), true)
  assert.equal(comparable({ ...item, recentSells: [{ key: 'product' }] }, getFlipCurrency, marker), false)
  assert.equal(comparable({ ...item, listing: { ...item.listing, currency: 'bad-code' } }, getFlipCurrency, marker), false)
  assert.equal(comparable({ ...item, listing: { ...item.listing, currency: ' eur ' } }, getFlipCurrency, marker), true)
})

const filteredSource = stripTypeScriptTypes(source.slice(source.indexOf('const filteredItems = computed'), source.indexOf('onMounted(async () =>')))
function feedHarness(platforms = []) {
  const items = { value: [] }
  const filters = { platforms, currency: '*', search: '', minProfit: 0, minMarginPct: 0, minRefs: 0, category: '', maxDistance: 0 }
  const select = new Function('computed', 'items', 'filters', 'getFlipCurrency', 'hasSelectedCurrency', 'sortMode', 'userLocation', 'matchesOverlookedDeal',
    'const referenceMode = { value: \'sold\' };\n' + filteredSource + '\nreturn filteredItems')(
    callback => callback, items, filters, item => getCurrency(item, legacy), { value: false }, { value: 'newest' }, { value: null }, matchesOverlookedDeal)
  return { items, filters, select }
}

test('candidate source selection applies to loaded and new flips without changing references', () => {
  const { items, filters, select } = feedHarness(['Ebay'])
  const references = [{ platform: 'Kleinanzeigen', price: 100 }]
  const ebay = { listing: { platform: 'Ebay', currency: 'EUR' }, recentSells: references }
  const kleinanzeigen = { listing: { platform: 'Kleinanzeigen', currency: 'EUR' } }
  items.value = [ebay, kleinanzeigen, { listing: { platform: 'Unknown', currency: 'EUR' } }, { listing: {} }]
  assert.deepEqual(select(), [ebay])
  assert.strictEqual(select()[0].recentSells, references)
  const arriving = { listing: { platform: 'Ebay', currency: 'GBP' } }
  items.value.push(arriving)
  assert.deepEqual(select(), [ebay, arriving])
  filters.platforms = ['Ebay', 'Kleinanzeigen']
  assert.deepEqual(select(), [ebay, kleinanzeigen, arriving])
  filters.currency = 'EUR'
  assert.deepEqual(select(), [ebay, kleinanzeigen])
  filters.currency = '*'
  filters.platforms = []
  assert.equal(select().length, 5, 'unknown sources require no selected source')
})

test('saved-alert handler emits canonical IncludePlatforms comma-separated values', async () => {
  let body
  const handler = save({ value: 'source alert' }, { token: 'test', user: { id: 'test' } }, { value: true },
    { platforms: ['Ebay', 'Willhaben'], currency: 'EUR', search: '', minProfit: 0, minMarginPct: 0, minRefs: 0, category: '' },
    { value: 'none' }, {}, async (request) => { body = request.body }, { value: true },
    { success() {}, error() { assert.fail('save failed') } }, notificationTargetError)
  await handler()
  assert.deepEqual(body.filters.find(filter => filter.name === 'IncludePlatforms'), { name: 'IncludePlatforms', value: 'Ebay,Willhaben' })
})

test('storage handlers preserve old defaults, restore selected sources and reset selection', () => {
  const defaults = { platforms: [], currency: 'EUR' }
  let stored = JSON.stringify({ search: 'camera' })
  const storage = {
    getItem: () => stored,
    setItem: (_key, value) => {
      stored = value
    },
  }
  const loadSource = source.slice(source.indexOf('function loadFilters()'), source.indexOf('const hasActiveFilters')).replaceAll('import.meta.server', 'false')
  const getHandlers = new Function('defaultFilters', 'localStorage', 'STORAGE_KEY_FILTERS', 'filters',
    loadSource + '\nreturn { loadFilters, saveFilters }')
  const filters = { platforms: ['Ebay'], currency: 'EUR' }
  const { loadFilters, saveFilters } = getHandlers(defaults, storage, 'filters', filters)
  assert.deepEqual(loadFilters().platforms, [])
  saveFilters()
  assert.deepEqual(loadFilters().platforms, ['Ebay'])
  const clearSource = source.match(/function clearFilters\(\) \{([\s\S]*?)\n\}/)[1]
  new Function('filters', 'defaultFilters', clearSource)(filters, defaults)
  assert.deepEqual(filters.platforms, [])
  assert.notStrictEqual(filters.platforms, defaults.platforms)
})

test('overlooked deals require explicit opt-in and a matching price context', () => {
  const { items, filters, select } = feedHarness()
  const flip = (context, price = 100, medianPrice = 200, currency = 'EUR') => ({ listing: { platform: 'Ebay', currency, price, attributes: { flip_price_context: context } }, medianPrice })
  const nearby = flip('nearby'), unusual = flip('unusual'), excluded = flip('excluded'), legacy = flip(undefined)
  const tooCheap = flip('unusual', 74), tooExpensive = flip('nearby', 126), tooLittleGap = flip('unusual', 100, 125), foreign = flip('nearby', 100, 200, 'GBP')
  items.value = [nearby, unusual, excluded, legacy, tooCheap, tooExpensive, tooLittleGap, foreign]
  assert.equal(select().length, 8)
  filters.overlookedDeal = 'auto'
  assert.deepEqual(select(), [nearby, tooExpensive, foreign])
  filters.currency = 'EUR'
  filters.overlookedDeal = '100'
  assert.deepEqual(select(), [nearby, unusual])
  filters.currency = '*'
  assert.deepEqual(select(), [])
  filters.overlookedDeal = ''
  assert.equal(select().length, 8)
})

test('overlooked alert saves auto or positive ordinary price in the selected currency', async () => {
  for (const [overlookedDeal, currency, expected] of [['auto', '*', true], ['100.50', 'EUR', true], ['0', 'EUR', false], ['100', '*', false]]) {
    let body
    const handler = save({ value: 'Collector sweater' }, { token: 'test', user: { id: 'test' } }, { value: currency === 'EUR' },
      { platforms: [], currency, search: '', minProfit: 0, minMarginPct: 0, minRefs: 0, category: '', overlookedDeal }, { value: 'none' }, {},
      async (request) => { body = request.body }, { value: true }, {
        success() {},
        error() { assert.fail('save failed') },
      }, notificationTargetError)
    await handler()
    if (expected) {
      assert.equal(body.filters.find(entry => entry.name === 'OverlookedDeal')?.value, overlookedDeal)
      assert.equal(body.filters.find(entry => entry.name === 'ReferenceCurrency')?.value, currency === 'EUR' ? currency : undefined)
    }
    else assert.equal(body, undefined)
  }
})
