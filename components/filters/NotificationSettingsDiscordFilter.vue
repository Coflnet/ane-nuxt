<template>
  <FiltersNotificationSettingItem
    v-model="model.notificationTarget"
    label-aria="Discord Webhook URL"
    :filter="model"
    :config="{
      notificationType: 'DiscordWebhook',
      predefinedValue: userStore.notificationSettings.discord.webhookUrl,
      name: 'Discord',
      placeholder: $t('discordWebHookUrl'),
      icon: 'tabler:brand-discord',
      textInput: true,
      testId: 'notify-discord',
    }"
    :messages="{
      error: $t('invalidDiscordWebhook'),
      footer: $t('sendDiscordNotifications'),
    }"
    :validation="{
      error: !!notificationTargetError('DiscordWebhook', model.notificationTarget) && !!model.notificationTarget,
    }"
  />
</template>

<script setup lang='ts'>
import { notificationTargetError } from '~/utils/notifyDefault'
import type { Filter } from '~/types/FilterType'

const userStore = useUserStore()

const model = defineModel<Filter>({ required: true })
</script>
