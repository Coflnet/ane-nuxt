import { existsSync } from 'node:fs'
import { getPublishedArticles } from './utils/articles'

const hostName = 'https://ane.deals'

// nuxt-vuefire wires its Firebase Admin/SSR-auth server plugins into the
// build whenever GOOGLE_APPLICATION_CREDENTIALS is merely *set* (see its
// `hasServiceAccount` check) — the Dockerfile always sets it so those
// plugins ship in the runtime bundle for production, where the service
// account is mounted at that path. But the image build itself never has the
// file, and Nitro's prerender crawl actually executes those plugins against
// the marketing routes, so gate prerendering on the file really existing
// rather than just the env var being set. This only affects which routes get
// statically prerendered at build time; it does not change nuxt-vuefire's
// own env-var-driven decision to include the admin/auth plugins, so runtime
// SSR auth against the real mounted credentials is unaffected.
const googleCredentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS ?? '/config/google/credentials.json'
const hasGoogleCredentials = existsSync(googleCredentialsPath)
const prerenderMarketingRoutes
  = process.env.ANE_PRERENDER_MARKETING !== 'false'
    && hasGoogleCredentials

// Finite set of pages that can be fully prebuilt at build time.
// i18n strategy is `prefix_except_default` (en = no prefix, de = `/de`).
const marketplaceIds = ['craigslist', 'kleinanzeigen', 'autoscout24']
const localePrefixes = ['', '/de']
const withLocales = (path: string) => localePrefixes.map(p => `${p}${path}` || '/')

const prerenderRoutes = prerenderMarketingRoutes
  ? [
      ...withLocales(''),
      ...withLocales('/blog'),
      ...getPublishedArticles().flatMap(a => withLocales(`/blog/${a.slug}`)),
      ...marketplaceIds.flatMap(id => withLocales(`/marketplaces/${id}`)),
    ]
  : []

export default defineNuxtConfig({
  modules: [
    '@nuxtjs/tailwindcss',
    '@pinia/nuxt',
    'nuxt-vuefire',
    '@nuxt/icon',
    '@nuxtjs/i18n',
    '@hey-api/nuxt',
    'notivue/nuxt',
    '@nuxt/eslint',
    '@nuxtjs/leaflet',
    '@nuxt/image',
    '@nuxtjs/sitemap',
    '@nuxtjs/robots',
  ],

  ssr: true,
  devtools: { enabled: false },

  css: [
    'notivue/notification.css',
    'notivue/animations.css',
  ],

  site: {
    url: hostName,
    name: 'Ane Deals',
  },

  runtimeConfig: {
    // Server-only (SSR). Points at the in-cluster backend Service so server-side
    // rendering calls the API directly and never leaves the cluster — no round
    // trip out through the public load balancer / Cloudflare (that external loop
    // was hanging SSR and taking the site down). Override: NUXT_API_INTERNAL_BASE_URL.
    apiInternalBaseUrl: 'http://aneapi:8000',
    public: {
      retailReferenceFlipsEnabled: false,
      // Browser-facing API base — the public load balancer on ane.coflnet.com.
      // Override: NUXT_PUBLIC_API_BASE_URL.
      apiBaseUrl: 'https://ane.coflnet.com',
      // Max time (ms) the server waits for the backend before rendering a
      // skeleton and letting the client re-fetch. Override with
      // NUXT_PUBLIC_SSR_FETCH_TIMEOUT_MS.
      ssrFetchTimeoutMs: 2500,
    },
  },

  // inline: its `nuxt/app` imports must resolve through Nuxt's build aliases, not Node
  build: { transpile: ['@hey-api/client-nuxt'] },

  // Discover the lazy scanner dependency at dev startup so the first upload stays in the current page.
  vite: { optimizeDeps: { include: ['zxing-wasm/reader'] } },

  routeRules: {
    '/': { prerender: prerenderMarketingRoutes },
    '/blog/**': { prerender: prerenderMarketingRoutes },
    '/marketplaces/**': { prerender: prerenderMarketingRoutes },
    // SSR'd on demand, then cached + revalidated in the background (big repeat-load win).
    '/product/**': { swr: 600 },
    // Store coverage expires with its quote; inline fresh search data instead of caching a second payload render.
    '/search': { swr: false, cache: false },
    '/de/search': { swr: false, cache: false },
    '/_ipx/**': { prerender: false },
    // Internal tool: depends on the visitor, so never prerendered or cached, and never indexed.
    '/labeling': { prerender: false, swr: false, cache: false, robots: false },
    '/de/labeling': { prerender: false, swr: false, cache: false, robots: false },
    '/unidentified-games': { prerender: false, swr: false, cache: false, robots: false },
    '/de/unidentified-games': { prerender: false, swr: false, cache: false, robots: false },
  },

  future: {
    compatibilityVersion: 4,
  },
  compatibilityDate: '2024-11-01',

  nitro: {
    prerender: {
      // Explicit route list only — avoid crawling into dynamic pages
      // (/search, /product/**), which must stay SSR/SWR, not static skeletons.
      crawlLinks: false,
      routes: prerenderRoutes,
    },
  },

  eslint: {
    checker: true,
    config: {
      stylistic: true,
    },
  },

  heyApi: {
    config: {
      input: 'https://ane.coflnet.com/api/openapi/v1/openapi.json',
    },

  },

  i18n: ({
    baseUrl: hostName,
    locales: [
      {
        code: 'en',
        name: 'English',
        // ISO language tag: without it useLocaleHead() has no `currentLanguage` to set
        // <html lang> (or hreflang alternates) from, so both were silently omitted.
        language: 'en-US',
        file: 'en.json',
      },
      {
        code: 'de',
        name: 'Deutsch',
        language: 'de-DE',
        file: 'de.json',
      },
    ],
    defaultLocale: 'en',
    langDir: '../locales/',
    strategy: 'prefix_except_default',
    lazy: true,
    detectBrowserLanguage: {
      useCookie: true,
      // Only auto-redirect on the very first visit to `/`; an explicit locale prefix
      // (e.g. /de/search) must be respected, not bounced back by browser-language detection.
      // The `i18n_redirected` cookie remembers the choice either way.
      alwaysRedirect: false,
      cookieKey: 'i18n_redirected',
      redirectOn: 'root',
    },
    bundle: {
      optimizeTranslationDirective: false,
    },
  }),

  icon: {
    // Bundle the used collections into the server build (from the installed
    // @iconify-json/* packages) so SSR never fetches icons from the internet.
    serverBundle: {
      collections: ['tabler', 'mdi', 'lucide', 'svg-spinners'],
    },
    fallbackToApi: false,
  },

  notivue: {
    position: 'top-right',
  },

  robots: {
    sitemap: [
      '/sitemap_index.xml',
      '/product-sitemap.xml',
      '/product-sitemap-de.xml',
    ],
  },

  sitemap: {
    exclude: ['/labeling', '/de/labeling', '/unidentified-games', '/de/unidentified-games'],
    sources: [
      '/api/__sitemap__/urls',
    ],
  },

  tailwindcss: { exposeConfig: true },

  vuefire: {
    config: {
      apiKey: 'AIzaSyB8B7BaoOT_PhPJaa2peh2a_Q8VKDOb0yU',
      authDomain: 'anenotifier.firebaseapp.com',
      projectId: 'anenotifier',
      storageBucket: 'anenotifier.firebasestorage.app',
      messagingSenderId: '625983368920',
      appId: '1:625983368920:web:04af5415ef9a54d14331ad',
    },
    messaging: {
      enabled: true,
    },
    auth: {
      enabled: true,
    },
    // Only active for local E2E/demo builds (AneE2E/local): nuxt-vuefire enables the auth emulator when
    // VUEFIRE_EMULATORS is set and an emulator hub answers on :4400. Production builds never do. The SDK's
    // full-width "emulator mode" banner would cover the bottom of the page, so it is hidden.
    emulators: {
      auth: { options: { disableWarnings: true } },
    },

  },
})
