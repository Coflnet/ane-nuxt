import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { createPinia, defineStore } from 'pinia'
import { ref } from 'vue'
import { getPlatformUrl } from '../utils/flipMarketplaceUrl.ts'

const source = await readFile(new URL('../stores/listing.ts', import.meta.url), 'utf8')
const code = stripTypeScriptTypes(source).replace(/^import .*$/gm, '').replace('export const useListingStore', 'const useListingStore')

function createStore() {
  const useStore = new Function('defineStore', 'ref', 'useUserStore', 'getMatches', 'getPlatformUrl', `${code}; return useListingStore`)(
    defineStore, ref, () => ({ token: null }), async () => [], getPlatformUrl,
  )
  return useStore(createPinia())
}

test('Shpock links always use the de-de path, whatever the UI language is', () => {
  const store = createStore()
  for (const lang of ['en', 'de', 'fr-FR', 'es-ES']) {
    const url = store.constructListingUrl({ platform: 'Shpock', id: 'abc123' }, lang)
    assert.equal(url, 'https://www.shpock.com/de-de/i/abc123')
    assert.equal(url, getPlatformUrl('Shpock', 'abc123'))
  }
})

test('matches open the marketplace listing or have no link instead of linking back to the same list', () => {
  const store = createStore()
  const link = (platform, id, url) => store.constructListingUrl({ platform, id, attributes: { url } }, 'de')
  assert.equal(link('Ebay', '123'), 'https://ebay.de/itm/123')
  assert.equal(link('Facebook', '123'), 'https://www.facebook.com/marketplace/item/123')
  const wallapop = 'https://es.wallapop.com/item/phone-123'
  assert.equal(link('Wallapop', '123', wallapop), wallapop)
  assert.equal(link('Wallapop', '123', 'https://example.com/'), null)
  assert.equal(link('Unknown', '123'), null)
  assert.equal(link('AutoScout24', 'van-123'), 'https://www.autoscout24.de/angebote/van-123')
  assert.equal(link('Craigslist', 'seattle.craigslist.org/abc/123.html'), 'https://seattle.craigslist.org/abc/123.html')
})
