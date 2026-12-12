import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import path from 'node:path'
import test from 'node:test'
import * as vue from 'vue'
import { compileScript, parse } from 'vue/compiler-sfc'

const root = path.resolve(import.meta.dirname, '..')

/** Compiles a single-file component and evaluates it with `modules` standing in for its imports and `globals` for Nuxt auto-imports */
async function loadComponent(file, modules, globals) {
  const { descriptor } = parse(await readFile(file, 'utf8'), { filename: file })
  const compiled = stripTypeScriptTypes(compileScript(descriptor, { id: path.basename(file), inlineTemplate: true }).content)
  const code = compiled
    .replace(/import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g, (_, names, source) => `const {${names.replace(/\bas\b/g, ':')}} = __modules[${JSON.stringify(source)}]`)
    .replace('export default', 'return')
  return new Function('__modules', ...Object.keys(globals), code)(modules, ...Object.values(globals))
}

/** Minimal in-memory host for Vue's custom renderer, enough to read text and fire click handlers */
const nodeOps = {
  createElement: tag => ({ tag, props: {}, children: [] }),
  createText: text => ({ text, children: [] }),
  createComment: () => ({ comment: true, children: [] }),
  setText: (node, text) => node.text = text,
  setElementText: (node, text) => node.children = [{ text, children: [], parent: node }],
  insert: (child, parent, anchor) => {
    nodeOps.remove(child)
    const at = anchor ? parent.children.indexOf(anchor) : -1
    parent.children.splice(at < 0 ? parent.children.length : at, 0, child)
    child.parent = parent
  },
  remove: (child) => {
    if (child.parent)
      child.parent.children.splice(child.parent.children.indexOf(child), 1)
    child.parent = null
  },
  parentNode: node => node.parent ?? null,
  nextSibling: node => node.parent?.children[node.parent.children.indexOf(node) + 1] ?? null,
  patchProp: (node, key, _, next) => node.props[key] = next,
}

const textOf = node => node.text ?? node.children.map(textOf).join(' ')
const findAll = (node, tag) => [...(node.tag === tag ? [node] : []), ...node.children.flatMap(c => findAll(c, tag))]
const settle = () => new Promise(resolve => setTimeout(resolve, 0))

const slot = (tag, props = () => ({})) => ({
  props: ['label', 'proccessing'],
  emits: ['onClick'],
  setup: (p, { slots, emit }) => () => vue.h(tag, { ...props(p, emit) }, [p.label, slots.default?.()]),
})

/** Mounts /filters with the stored filters `listeners`, as AneApi returns them */
async function openFiltersPage(listeners, tokens = [], loadFilters = async () => true) {
  const saved = []
  const filterStore = {
    getUserFilters: listeners,
    getSimplifiedFilters: Object.fromEntries(listeners.map(l => [l.id, [l.name, l.id]])),
    loadFilters,
    reactivateFilter: async (id, target) => saved.push({ id, target }),
  }
  const globals = {
    ...Object.fromEntries(Object.entries(vue).filter(([name]) => /^[\w$]+$/.test(name))),
    useI18n: () => ({ locale: vue.ref('en'), t: (key, values = {}) => [key, ...Object.values(values)].join(' ') }),
    useLocalePath: () => to => to,
    useFilterStore: () => filterStore,
    usePushNotifications: () => async () => tokens.shift(),
    useUserStore: () => ({ checkAuth: async () => {} }),
    useFirebaseAuth: () => ({}),
    useSeoMeta: () => {},
    push: { success: () => {}, error: () => {} },
  }
  // optional, so that the page as it was before reaches the assertions instead of failing to load
  const filterState = await import('../utils/filterState.ts').catch(() => ({}))
  const modules = {
    'vue': vue,
    '~/utils/filterState': filterState,
    '~/utils/filterWire': await import('../utils/filterWire.ts'),
    '~/utils/filterSummary': await import('../utils/filterSummary.ts'),
    'lucide-vue-next': { TagIcon: slot('i'), MapPinIcon: slot('i') },
  }

  const item = await loadComponent(path.join(root, 'components/filters/filterView/FilterItem.vue'), modules, globals)
  const app = vue.createRenderer(nodeOps).createApp(await loadComponent(path.join(root, 'pages/filters/index.vue'), modules, globals))
  app.config.globalProperties.$t = key => key
  app.component('FiltersFilterViewFilterItem', item)
  for (const name of ['NuxtLink', 'FiltersSuggestFilterDialog', 'UiHeaderLabel', 'UiFooterLabel', 'UiCreateFilterButton', 'UiDefaultContainer', 'UiGrid', 'Icon', 'UiTextButton', 'UiIcon', 'FiltersFilterCardDelete'])
    app.component(name, slot('div'))
  for (const name of ['ItemHeader', 'ItemSettings'])
    app.component('FiltersFilterView' + name, await loadComponent(path.join(root, 'components/filters/filterView', name + '.vue'), modules, globals))
  app.component('UiButton', slot('button', (p, emit) => ({ onClick: () => emit('onClick'), disabled: p.proccessing })))

  const container = { tag: 'root', props: {}, children: [] }
  app.mount(container)
  await settle()
  return { container, saved }
}

test('saved cards show keyword alternatives, budget, radius scope and flip category', async () => {
  const { container } = await openFiltersPage([
    { id: 1, filters: [
      { name: 'SearchTerm', value: 'iPhone' },
      { name: 'ContainsKeyWord', value: 'pro,max|mini' },
      { name: 'PriceRange', value: '50-1000000' },
      { name: 'ReferenceCurrency', value: 'GBP' },
      { name: 'Radius', value: '48;10;20;86150' },
    ] },
    { id: 2, filters: [
      { name: 'IsFlipNotification', value: 'true' },
      { name: 'ContainsKeyWord', value: '["Kamera"]' },
      { name: 'PriceRange', value: '0-0' },
    ] },
  ])
  const text = textOf(container)
  assert.match(text, /iPhone.*pro and max or mini/)
  assert.match(text, /price.from £50/)
  assert.match(text, /pickupNearShippingAnywhere 20 86150/)
  assert.match(text, /Kamera.*freeOnly/)
  assert.doesNotMatch(text, /1000000|Kleinanzeigen|\["Kamera"\]/)
})

test('only a successful load can show an empty list, and a failed load can be retried', async () => {
  const first = Promise.withResolvers()
  let attempts = 0
  const { container } = await openFiltersPage([], [], () => ++attempts === 1 ? first.promise : true)
  assert.match(textOf(container), /loading/)
  assert.doesNotMatch(textOf(container), /noFilters/)
  first.reject(new Error('offline'))
  await settle()
  assert.match(textOf(container), /filterLoadFailed/)
  assert.doesNotMatch(textOf(container), /noFilters/)
  findAll(container, 'button')[0].props.onClick()
  await settle()
  assert.match(textOf(container), /noFilters/)
  assert.doesNotMatch(textOf(container), /filterLoadFailed/)
})

// The page hard-coded every filter as active, a filter AneNotifier paused after 30 days without
// website activity looked like it still notified and could not be switched back on.
test('a filter paused for inactivity is marked paused and reactivates on click', async () => {
  const { container, saved } = await openFiltersPage([
    { id: 7, name: 'Switch', state: 'DisabledInactive' },
    { id: 8, name: 'Lego', state: 'None' },
  ])

  assert.equal(textOf(container).match(/filterPausedInactive/g)?.length, 1)
  const buttons = findAll(container, 'button')
  assert.equal(buttons.length, 1)

  buttons[0].props.onClick()
  await settle()
  assert.deepEqual(saved, [{ id: 7, target: undefined }])
})

test('an error-disabled filter is marked as failing, without the inactivity notice', async () => {
  const { container } = await openFiltersPage([{ id: 9, name: 'Bike', state: 'DisabledError' }])

  assert.match(textOf(container), /filterDisabledError/)
  assert.doesNotMatch(textOf(container), /filterPausedInactive/)
  assert.equal(findAll(container, 'button').length, 0)
})

test('only missing push destinations prompt for setup and a failed setup can be retried', async () => {
  const { container, saved } = await openFiltersPage([
    { id: 1, targetType: 'FireBase', target: '-', state: 'None' },
    { id: 2, targetType: 'FireBase', target: '', state: 'DisabledInactive' },
    { id: 3, targetType: 'FireBase', target: 'other-device', state: 'None' },
    { id: 4, targetType: 'Unknown', target: '', state: 'None' },
    { id: 5, targetType: 'FireBase', target: '', state: 'DisabledError' },
  ], ['', 'current', 'current'])
  assert.equal(textOf(container).match(/pushDeviceMissing/g)?.length, 2)
  const buttons = findAll(container, 'button')
  assert.equal(buttons.length, 2)
  buttons[0].props.onClick()
  await settle()
  assert.deepEqual(saved, [])
  buttons[0].props.onClick()
  await settle()
  buttons[1].props.onClick()
  await settle()
  assert.deepEqual(saved, [{ id: 1, target: 'current' }, { id: 2, target: 'current' }])
})
