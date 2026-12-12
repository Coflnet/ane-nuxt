import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { until } from '@vueuse/core'
import { reactive } from 'vue'

const source = await readFile(new URL('../composables/usePushNotifications.ts', import.meta.url), 'utf8')
const setup = new Function('useUserStore', 'useFirebaseApp', 'useI18n', 'push', 'window', 'Notification', 'until',
  stripTypeScriptTypes(source.slice(source.indexOf('export function')).replace('export function', 'function')) + '\nreturn usePushNotifications()')

test('a WebView save waits for the current device and can retry a rejected token', async () => {
  const user = reactive({ isWebView: true, notificationToken: 'stale' })
  const errors = []
  const actions = []
  const getToken = setup(() => user, () => ({}), () => ({ t: key => key }), { error: message => errors.push(message) },
    { sendToFlutter: ({ action }) => actions.push(action) }, undefined, until)
  const first = getToken()
  assert.equal(user.notificationToken, '')
  user.notificationToken = '-'
  assert.equal(await first, '')
  assert.deepEqual(errors, ['pushSetupFailed'])
  const retry = getToken()
  user.notificationToken = 'current-device'
  assert.equal(await retry, 'current-device')
  assert.deepEqual(actions, ['requestNotifications', 'generateNotificationToken', 'requestNotifications', 'generateNotificationToken'])
})

test('unsupported and denied browser push offer recovery without saving', async () => {
  const errors = []
  for (const notification of [undefined, { permission: 'denied' }, { permission: 'default', requestPermission: async () => 'denied' }]) {
    const getToken = setup(() => ({}), () => ({}), () => ({ t: key => key }), { error: message => errors.push(message) }, {}, notification, until)
    assert.equal(await getToken(), '')
  }
  assert.deepEqual(errors, Array(3).fill('pushSetupFailed'))
})
