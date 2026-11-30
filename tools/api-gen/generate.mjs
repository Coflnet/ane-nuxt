// Regenerates ../../src/api-client from the deployed OpenAPI spec (override with ANE_OPENAPI_INPUT).
import { createClient } from '@hey-api/openapi-ts'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const output = new URL('../../src/api-client/', import.meta.url)
await createClient({
  input: process.env.ANE_OPENAPI_INPUT ?? 'https://ane.coflnet.com/api/openapi/v1/openapi.json',
  output: { path: fileURLToPath(output), format: false, lint: false },
  plugins: [{ name: '@hey-api/client-nuxt', baseUrl: 'https://ane.coflnet.com' }, '@hey-api/typescript', '@hey-api/sdk'],
})

// Nuxt fetch options allow getters. The pinned generator forwards them to the native SSE Request.
const client = new URL('client/client.gen.ts', output)
const generated = await readFile(client, 'utf8')
const vueImports = 'reactive, ref, watch'
const nativeOptions = '      signal: unwrapRefs(opts.signal) as AbortSignal,'
if (!generated.includes(vueImports) || !generated.includes(nativeOptions)) throw new Error('Review the generated Nuxt SSE request options')
const resolvedOptions = [
  'cache: toValue(opts.cache) || undefined,',
  'credentials: toValue(opts.credentials),',
  'integrity: toValue(opts.integrity),',
  'keepalive: toValue(opts.keepalive),',
  'mode: toValue(opts.mode),',
  'priority: toValue(opts.priority),',
  'redirect: toValue(opts.redirect),',
  'referrer: toValue(opts.referrer),',
  'referrerPolicy: toValue(opts.referrerPolicy),',
  'signal: toValue(opts.signal) as AbortSignal,',
  'window: toValue(opts.window),',
].map(option => '      ' + option).join('\n')
await writeFile(client, generated
  .replace(vueImports, 'reactive, ref, toValue, watch')
  .replace(nativeOptions, resolvedOptions))
