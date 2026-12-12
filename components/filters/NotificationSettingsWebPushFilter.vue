<template>
  <FiltersNotificationSettingItem
    :filter="model!"
    label-aria="Web Push Notifications"
    :config="{
      notificationType: 'FireBase',
      predefinedValue: '',
      name: userStore.isWebView ? $t('pushNotification') : $t('webPush'),
      icon: 'tabler:bell',
      textInput: false,
      testId: 'notify-push',
    }"
    :messages="{
      footer: userStore.isWebView ? $t('sendPushNotifications') : $t('browserNotifications'),
    }"
  />
</template>

<script setup lang='ts'>
import type { Filter } from '~/types/FilterType'

const model = defineModel<Filter>()
const userStore = useUserStore()
</script>
