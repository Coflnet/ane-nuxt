import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { computed, nextTick, ref, watch } from 'vue'
import { parse } from 'vue/compiler-sfc'
import { categoryLabelLanguage } from '../utils/categoryLanguage.ts'

const categorySource = await readFile(new URL('../composable/useCategories.ts', import.meta.url), 'utf8')
const search = parse(await readFile(new URL('../components/product/ProductSearch.vue', import.meta.url), 'utf8')).descriptor.scriptSetup.content
const asScript = source => stripTypeScriptTypes(source.replace(/^import .*$/gm, '').replace('export function', 'function'))

// Execute the component and the shared category composable against independently delayed APIs.
function setup(language = 'en') {
  const calls = [], navigations = [], app = {}, locale = ref(language)
  const context = {
    computed, ref, watch, categoryLabelLanguage, useNuxtApp: () => app, useApiBaseUrl: () => '',
    useState: (key, init) => app[key] ??= ref(init()), useI18n: () => ({ locale }), useId: () => 'search', createSearchSubmissionId: () => undefined,
    useLocalePath: () => path => path, navigateTo: path => navigations.push(path), onUnmounted() {},
    document: { activeElement: null, getElementById: () => null },
    defineProps: () => ({ initialQuery: 'camera' }), defineEmits: () => (...args) => navigations.push(args),
    $fetch: (url, options) => new Promise((resolve, reject) => calls.push({ url, options, resolve, reject })),
  }
  const run = new Function(...Object.keys(context), `
    ${asScript(categorySource)}
    ${asScript(search)}
    return { fetchSuggestions, moveHighlight, handleSearch, onEscape, highlightIndex, isDropdownVisible,
      query, suggestions, categorySuggestions, isLoading, showDropdown, ...useCategories() }
  `)
  return { ...run(...Object.values(context)), calls, navigations, locale }
}

const camera = { text: 'Camera A', seoId: 'camera-a' }
const categories = [{ slug: '42', label: 'Cameras' }]

test('a late category cannot move Enter away from the product already chosen by keyboard', async () => {
  const page = setup()
  const pending = page.fetchSuggestions('camera')
  page.calls[0].resolve([camera])
  await nextTick()
  assert.equal(page.isDropdownVisible.value, true)
  page.moveHighlight(1)
  assert.equal(page.highlightIndex.value, 0)
  page.calls[1].resolve(categories)
  await pending
  assert.equal(page.highlightIndex.value, 1)
  page.handleSearch()
  assert.deepEqual(page.navigations, ['/product/camera-a'])
})

test('categories appear before products and Escape dismisses pending suggestions without erasing input', async () => {
  const page = setup()
  const pending = page.fetchSuggestions('camera')
  page.calls[1].resolve(categories)
  await page.fetchTopLevelCategories()
  await nextTick()
  assert.equal(page.categorySuggestions.value[0].label, 'Cameras')
  assert.equal(page.isDropdownVisible.value, true)
  page.onEscape()
  assert.equal(page.calls[0].options.signal.aborted, true)
  page.calls[0].resolve([camera])
  await pending
  assert.equal(page.query.value, 'camera')
  assert.equal(page.isDropdownVisible.value, false)
  assert.deepEqual(page.suggestions.value, [])
})

test('ArrowUp starts on the last option and wraps between categories and products', async () => {
  const page = setup()
  const pending = page.fetchSuggestions('camera')
  page.calls[0].resolve([camera, { text: 'Camera B', seoId: 'camera-b' }])
  page.calls[1].resolve(categories)
  await pending
  page.moveHighlight(-1)
  assert.equal(page.highlightIndex.value, 2)
  page.moveHighlight(1)
  assert.equal(page.highlightIndex.value, 0)
})

test('an unavailable suggestion service leaves the typed query ready for a full search', async () => {
  const page = setup()
  const pending = page.fetchSuggestions('camera')
  page.calls[0].reject(new Error('suggest unavailable'))
  page.calls[1].resolve([])
  await pending
  assert.equal(page.isLoading.value, false)
  assert.equal(page.showDropdown.value, true)
  page.handleSearch()
  assert.deepEqual(page.navigations, [['search', 'camera']])
  assert.equal(page.showDropdown.value, false)
})

test('German labels, browser and autocomplete share one request and ignore a stale UI language', async () => {
  const page = setup('de')
  const pending = Promise.all([page.fetchTopLevelCategories(), page.ensureGermanLabels(), page.fetchSuggestions('camera')])
  assert.equal(page.calls.length, 2)
  page.locale.value = 'en'
  const translated = page.fetchTopLevelCategories()
  page.calls[2].resolve(categories)
  await translated
  page.calls[0].resolve([{ slug: '42', label: 'Kameras' }])
  page.calls[1].reject(new Error('suggest unavailable'))
  await pending
  assert.equal(page.germanLabelBySlug.value[42], 'Kameras')
  assert.equal(page.slugToLabel.value[42], 'Cameras')
  assert.equal(page.isLoading.value, false)
})

test('category failures allow a fresh attempt and leave the product query intact', async () => {
  const page = setup()
  const failed = page.fetchTopLevelCategories()
  page.calls[0].reject(new Error('offline'))
  await failed
  assert.equal(page.categoriesError.value, true)
  const retry = page.fetchTopLevelCategories()
  page.calls[1].resolve(categories)
  await retry
  assert.equal(page.categoriesError.value, false)
  assert.equal(page.toApiSlug('cameras'), '42')
  assert.equal(page.query.value, 'camera')
})
