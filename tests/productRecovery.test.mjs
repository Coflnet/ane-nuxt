import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { compile, computed, createSSRApp, effectScope, h, nextTick, ref, watch } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { shouldLoadAlternatives } from '../utils/productAlternatives.ts'

const source = await readFile(new URL('../pages/product/[id].vue', import.meta.url), 'utf8')
const fallback = source.slice(source.lastIndexOf('    <div\n      v-else'), source.indexOf('  </div>\n</template>'))
const renderFallback = compile(fallback.replace('v-else', 'v-if="!loading && !product"'), { prefixIdentifiers: true })
const core = source.slice(source.indexOf('const { data: coreData'), source.indexOf('watch(() => product.value?.id'))
const mount = source.match(/onMounted\(\(\) => \{\n {2}checkMainImageLoaded\(\)[\s\S]*?\n\}\)/)[0]
const createDetail = new Function('bindings', `with (bindings) {
  ${stripTypeScriptTypes(core)}
  ${mount}
  return { product, loading, productLoadFailed, refreshProduct }
}`)

function detail(initialError, initialProduct = null) {
  const productId = 'camera-used'
  const data = ref(initialProduct ? { product: initialProduct } : null)
  const error = ref(initialError)
  const loading = ref(false)
  const productRequests = []
  let secondaryLoads = 0
  const scope = effectScope()
  const state = scope.run(() => createDetail({
    computed, watch, productId, shouldLoadAlternatives,
    onMounted: callback => callback(),
    checkMainImageLoaded() {},
    loadSimilarStyles() {},
    loadSecondaryProductData() { secondaryLoads++ },
    async getProduct({ path }) {
      productRequests.push(path.id)
      return { id: productId, hasActiveOffers: true }
    },
    useRaceableAsyncData(_key, fetchProduct) {
      async function refresh() {
        loading.value = true
        data.value = await fetchProduct()
        error.value = null
        loading.value = false
      }
      return { data, error, loading, refresh }
    },
  }))
  return { ...state, productRequests, secondaryLoads: () => secondaryLoads, stop: () => scope.stop() }
}

async function render(state, language) {
  const labels = JSON.parse(await readFile(new URL(`../locales/${language}.json`, import.meta.url), 'utf8'))
  let retry
  const app = createSSRApp({
    setup: () => ({ ...state, localePath: () => language === 'de' ? '/de' : '/' }),
    render(...args) {
      const vnode = renderFallback.apply(this, args)
      retry = vnode.children?.[1]?.children.find(child => child.type === 'button')?.props.onClick
      return vnode
    },
  })
  app.config.globalProperties.$t = key => key.split('.').reduce((value, part) => value[part], labels)
  app.component('NuxtLink', ({ to }, { slots }) => h('a', { href: to }, slots.default()))
  return { html: await renderToString(app), retry, labels }
}

for (const [language, error] of [['de', { statusCode: 503 }], ['en', new Error('Connection interrupted')]]) {
  test(`product load failures offer a localized retry which loads the same product (${language})`, async () => {
    const state = detail(error)
    try {
      const { html, retry, labels } = await render(state, language)
      assert.match(html, /role="alert"/)
      assert.ok(html.includes(labels.product.loadError))
      assert.ok(html.includes(labels.retry))
      assert.ok(!html.includes(labels.product.notFound))
      assert.equal(state.secondaryLoads(), 0)
      const recovery = retry()
      assert.equal(state.loading.value, true)
      await recovery
      await nextTick()
      assert.deepEqual(state.productRequests, ['camera-used'])
      assert.equal(state.product.value.id, 'camera-used')
      assert.equal(state.productLoadFailed.value, false)
      assert.equal(state.secondaryLoads(), 1)
    }
    finally { state.stop() }
  })
}

test('a missing product offers a localized home link and skips secondary requests', async () => {
  const state = detail({ statusCode: 404 })
  try {
    const { html, retry, labels } = await render(state, 'de')
    assert.ok(html.includes(labels.product.notFound))
    assert.match(html, /href="\/de"/)
    assert.equal(retry, undefined)
    assert.equal(state.secondaryLoads(), 0)
  }
  finally { state.stop() }
})

test('a product already available at mount loads secondary data immediately', () => {
  const state = detail(null, { id: 'camera-used' })
  try {
    assert.equal(state.secondaryLoads(), 1)
  }
  finally { state.stop() }
})
