import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import * as vue from 'vue'
import { compileScript, parse } from 'vue/compiler-sfc'
import { renderToString } from 'vue/server-renderer'

async function loadComponent(file, globals) {
  const { descriptor } = parse(await readFile(new URL(`../components/${file}`, import.meta.url), 'utf8'), { filename: file })
  const code = stripTypeScriptTypes(compileScript(descriptor, { id: file, inlineTemplate: true }).content)
    .replace(/import\s*\{([^}]*)\}\s*from\s*['"]vue['"]/g, (_, names) => `const {${names.replace(/\bas\b/g, ':')}} = __vue`)
    .replace('export default', 'return')
  return new Function('__vue', ...Object.keys(globals), code)(vue, ...Object.values(globals))
}

/** Renders the overview box after the stats have loaded */
async function renderBox(stats) {
  const app = vue.createSSRApp(await loadComponent('overview/PremiumSearchesRemaining.vue', {
    ref: vue.ref,
    useUserStore: () => ({ loadRemainingSearches: async () => stats }),
    onMounted: load => vue.onServerPrefetch(async () => {
      load()
      await new Promise(resolve => setTimeout(resolve, 0))
    }),
  }))
  app.config.globalProperties.$t = (key, values) => values?.amount === undefined ? key : `${key} ${values.amount}`
  for (const name of ['UiDefaultContainer', 'UiHeaderLabel', 'UiLinkLabel', 'UiFooterLabel'])
    app.component(name, (_, { slots }) => slots.default?.())
  app.component('UiTooltipHover', await loadComponent('ui/TooltipHover.vue', {}))
  app.component('UiProgressBar', await loadComponent('ui/ProgressBar.vue', {}))
  return renderToString(app)
}

test('the premium search box always shows how many searches were used', async () => {
  for (const [used, total, percent] of [[0, 100, 0], [5, 100, 5], [50, 100, 50], [0, 0, 0]]) {
    const html = await renderBox({ used, total, refreshData: 0 })
    assert.ok(html.includes(`${used} (${percent}%)`), `${used} of ${total} in ${html}`)
    assert.ok(html.includes(`width:${percent}%`), `${used} of ${total} in ${html}`)
    assert.ok(html.includes(`totalSearches ${total}`))
    assert.ok(html.includes('totalSearchesInfo'))
  }
})
