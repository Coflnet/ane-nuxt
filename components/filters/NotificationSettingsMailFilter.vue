<template>
  <FiltersNotificationSettingItem
    v-model="model.notificationTarget"
    label-aria="Email Address"
    :filter="model"
    :config="{
      notificationType: 'Email',
      predefinedValue: userStore.notificationSettings.email.address,
      name: $t('email'),
      placeholder: $t('enterEmailAddress'),
      icon: 'tabler:mail',
      textInput: true,
      testId: 'notify-email',
    }"
    :messages="{
      error: $t('invalidEmail'),
      footer: $t('sendNotificationsToEmail'),
    }"
    :validation="{
      error: !!notificationTargetError('Email', model.notificationTarget) && !!model.notificationTarget,
    }"
  />
</template>

<script setup lang='ts'>
import { notificationTargetError } from '~/utils/notifyDefault'
import type { Filter } from '~/types/FilterType'

const userStore = useUserStore()

const model = defineModel<Filter>({ required: true })
</script>
