import { until } from '@vueuse/core'
import { useFirebaseApp } from 'vuefire'

export function usePushNotifications() {
  const app = useFirebaseApp()
  const user = useUserStore()
  const { t } = useI18n()

  return async function connectPushNotifications(): Promise<string> {
    try {
      if (user.isWebView) {
        // A saved filter may belong to another device. Wait for this app's reply.
        user.notificationToken = ''
        window.sendToFlutter({ action: 'requestNotifications' })
        window.sendToFlutter({ action: 'generateNotificationToken' })
        const token = await until(() => user.notificationToken).toBeTruthy({ timeout: 8000 })
        if (token && token !== '-') return token
      }
      else if (typeof Notification !== 'undefined' && (Notification.permission === 'granted'
        || (Notification.permission === 'default' && (await Notification.requestPermission()) === 'granted'))) {
        const { getMessaging, getToken } = await import('firebase/messaging')
        const token = await getToken(getMessaging(app), { vapidKey: 'BC2o4A75_oGlbklpFN4iVXjdZE3lg6Qci7EZg0NrsRAKyKmySam77NrlUAodBAzKhTECJGj-rgfdbQ0qzWUh9nU' })
        if (token) return token
      }
    }
    catch {
      // Permission and registration failures share the same recovery path.
    }
    push.error(t('pushSetupFailed'))
    return ''
  }
}
