import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { effectScope, ref, watch } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

const handoffSource = await readFile(new URL('../composables/useSearchSubmission.ts', import.meta.url), 'utf8')
const productSource = await readFile(new URL('../components/product/ProductSearch.vue', import.meta.url), 'utf8')
const idPattern = /^\d{4}-\d{2}-\d{2}\.[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

test('automated browser searches have no demand marker', () => {
  const source = handoffSource.split('export function useSearchSubmission()')[0]
  const createId = new Function('globalThis', stripTypeScriptTypes(source).replace(/^export /gm, '') + '\nreturn createSearchSubmissionId()')
  assert.equal(createId({ navigator: { webdriver: true }, crypto: globalThis.crypto }), undefined)
  assert.match(createId({ navigator: { webdriver: false }, crypto: globalThis.crypto }), idPattern)
})

test('a submitted route hands off one dated ID without placing it in navigation or history', async () => {
  const component = {}
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component }, { path: '/search', component }] })
  const pending = ref(null)
  const setup = new Function('useRouter', 'useState', 'watch', stripTypeScriptTypes(handoffSource)
    .replaceAll(/^export /gm, '') + '\nreturn useSearchSubmission()')
  const scope = effectScope()
  try {
    await router.push('/')
    const landing = scope.run(() => setup(() => router, () => pending, watch))
    const results = scope.run(() => setup(() => router, () => pending, watch))
    const target = { path: '/search', query: { q: 'camera' } }
    await landing.submitSearch(target, ' camera ')
    assert.equal(router.currentRoute.value.fullPath, '/search?q=camera')
    assert.deepEqual(router.currentRoute.value.query, { q: 'camera' })
    assert.equal(router.options.history.state.submissionId, undefined)
    const first = results.takeSearchSubmission(router.currentRoute.value.fullPath)
    assert.match(first, idPattern)
    assert.equal(results.takeSearchSubmission('/search?q=camera'), undefined)

    let repeat
    await results.submitSearch(target, 'camera', async (id) => {
      repeat = id
    })
    assert.match(repeat, idPattern)
    assert.notEqual(repeat, first)
    assert.equal(results.takeSearchSubmission('/search?q=camera'), undefined)

    await results.submitSearch('/search', ' ')
    assert.equal(results.takeSearchSubmission('/search'), undefined)

    let clicks = 0
    const event = {
      button: 0,
      currentTarget: { getAttribute: name => name === 'href' ? '/search?q=saw&include_parts=true' : null },
      preventDefault: () => { clicks++ },
    }
    results.submitSearchLink({ ...event, ctrlKey: true }, 'saw')
    results.submitSearchLink({ ...event, metaKey: true }, 'saw')
    results.submitSearchLink({ ...event, button: 1 }, 'saw')
    assert.equal(clicks, 0)
    assert.equal(router.currentRoute.value.fullPath, '/search')
    const arrival = new Promise((resolve) => {
      const unregister = router.afterEach(() => {
        unregister()
        resolve()
      })
    })
    results.submitSearchLink(event, 'saw')
    await arrival
    assert.equal(clicks, 1)
    assert.equal(router.currentRoute.value.fullPath, '/search?q=saw&include_parts=true')
    assert.match(results.takeSearchSubmission(router.currentRoute.value.fullPath), idPattern)

    const unregister = router.beforeEach(() => false)
    await results.submitSearch(target, 'camera')
    unregister()
    await router.push(target)
    assert.equal(results.takeSearchSubmission('/search?q=camera'), undefined)
  }
  finally { scope.stop() }
})

function extracted(source, names) {
  return stripTypeScriptTypes(names.map(name => source.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n}`))[0]).join('\n'))
}

test('direct product and category picks send original typed text without delaying navigation or duplicating text suggestions', () => {
  const calls = []
  const state = {
    query: ref('  pixel 9  '), showDropdown: ref(true),
    cancelPendingSuggestions() {},
    createSearchSubmissionId: () => '2026-12-02.72fbb2f1-bbea-41cb-be37-c7bfee59912d',
    apiBase: 'https://fixture.invalid', localePath: path => path,
    $fetch: (url, options) => {
      calls.push([url, options])
      return Promise.reject(new Error('analytics unavailable'))
    },
    emit: (...args) => { calls.push(args) },
    navigateTo: (path) => { calls.push([path]) },
  }
  const code = extracted(productSource, ['recordDirectSelection', 'selectSuggestion', 'selectCategory'])
  const { selectSuggestion, selectCategory } = new Function('state', `with (state) { ${code}; return { selectSuggestion, selectCategory } }`)(state)

  selectSuggestion({ text: 'Google Pixel 9', seoId: 'google-pixel-9' })
  selectSuggestion({ text: 'Pixel cases' })
  state.query.value = 'phone'
  selectCategory({ slug: 'smartphones' })
  state.query.value = ' '
  selectCategory({ slug: 'electronics' })
  const apiCalls = calls.filter(([target]) => target.endsWith('/selection'))
  assert.deepEqual(apiCalls.map(([, options]) => options.body.query), ['pixel 9', 'phone'])
  assert(apiCalls.every(([, options]) => options.method === 'POST' && options.retry === 1 && options.keepalive))
  assert.deepEqual(calls.map(([target]) => target.replace(state.apiBase, '')), [
    '/api/Product/search/selection', '/product/google-pixel-9', 'search', '/api/Product/search/selection', 'selectCategory', 'selectCategory',
  ])
})
