import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { ref } from 'vue'

const page = await readFile(new URL('../pages/auctions.vue', import.meta.url), 'utf8')
const setup = page.split('<script setup lang="ts">')[1].split('useSeoMeta(')[0].replace(/^import .*$/gm, '')

function openPage(fetchMatches) {
  const user = { checkAuth: async () => {
    user.token = 'signed-in'
  } }
  const events = {}
  const globals = {
    events, ref, defaultWindow: {}, useI18n: () => ({}), useFirebaseAuth: () => ({}), useUserStore: () => user,
    useListingStore: () => ({ fetchMatches }),
    useFilterStore: () => ({ getUserFilters: [], loadFilters: async () => { events.filterToken = user.token } }),
    onMounted: (load) => { events.mount = load },
    useInfiniteScroll: (_, load, options) => { events.canScroll = options.canLoadMore },
  }
  return new Function(...Object.keys(globals), `${stripTypeScriptTypes(setup)}
    return { events, loadMore, loading, failed, finished, loadedAuctions }`)(...Object.values(globals))
}

const rows = (start, count) => Array.from({ length: count }, (_, i) => ({
  matchedAt: new Date(Date.UTC(2026, 11, 12, 12, 0, -start - i)).toISOString(),
}))

test('a failed append keeps cards, pauses automatic loading and retries the same cursor once', async () => {
  const calls = []
  const retry = Promise.withResolvers()
  const state = openPage(async (limit, before) => {
    calls.push([limit, before])
    if (calls.length === 1) return rows(0, 6)
    if (calls.length === 2) throw new Error('offline')
    return retry.promise
  })
  await state.events.mount()
  assert.equal(state.events.filterToken, 'signed-in')
  assert.equal(state.events.canScroll(), true)
  await state.loadMore()
  assert.equal(state.failed.value, true)
  assert.equal(state.loading.value, false)
  assert.equal(state.events.canScroll(), false)
  assert.equal(state.loadedAuctions.value.length, 6)
  const pending = state.loadMore()
  await state.loadMore()
  retry.resolve(rows(5, 3))
  await pending
  const cursor = rows(5, 1)[0].matchedAt
  assert.deepEqual(calls, [[6, undefined], [21, cursor], [21, cursor]])
  assert.deepEqual(state.loadedAuctions.value, rows(0, 8))
  assert.equal(state.finished.value, true)
  assert.equal(state.failed.value, false)
})

test('a short first page stops scrolling and a repeated full page never loops', async () => {
  for (const size of [0, 3, 6]) {
    const state = openPage(async (_, before) => before ? Array(21).fill({ matchedAt: before }) : rows(0, size))
    await state.events.mount()
    if (size === 6) await state.loadMore()
    assert.equal(state.events.canScroll(), false)
    assert.equal(state.finished.value, true)
    assert.equal(state.loadedAuctions.value.length, size)
  }
})

test('the dashboard retries only the request that failed', async () => {
  const source = await readFile(new URL('../pages/overview.vue', import.meta.url), 'utf8')
  const load = source.match(/async function loadDashboard\(\) \{[\s\S]*?\n\}/)[0]
  for (const failed of ['filters', 'matches']) {
    const calls = []
    const globals = {
      user: { checkAuth: async () => {} }, auth: {}, loading: ref(true),
      filtersFailed: ref(false), matchesFailed: ref(false), loadStats: () => {},
      filterStore: { loadFilters: async () => calls.push('filters') > 2 || failed !== 'filters' },
      listingStore: { loadMatches: async () => {
        if (calls.push('matches') <= 2 && failed === 'matches') throw new Error('offline')
      } },
    }
    const run = new Function(...Object.keys(globals), `${stripTypeScriptTypes(load)}; return loadDashboard`)(...Object.values(globals))
    await run()
    assert.equal(globals[failed + 'Failed'].value, true)
    await run()
    assert.deepEqual(calls, ['filters', 'matches', failed])
    assert.equal(globals[failed + 'Failed'].value, false)
    assert.equal(globals.loading.value, false)
  }
})
