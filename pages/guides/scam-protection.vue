<script setup lang="ts">
const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const levels = ['0', '1', '2', '3']

definePageMeta({ layout: 'landing' })
useSeoMeta({
  title: () => `${t('scamProtectionGuide.title')} | Ane Deals`,
  description: () => t('scamProtectionGuide.description'),
  ogTitle: () => t('scamProtectionGuide.title'),
  ogDescription: () => t('scamProtectionGuide.description'),
})
useJsonLd(() => buildBreadcrumbJsonLd([
  { name: t('nav.home'), url: localePath('/') },
  { name: t('alertGuide.hub'), url: localePath('/marketplaces') },
  { name: t('scamProtectionGuide.title'), url: route.path },
]))
</script>

<template>
  <main class="mx-auto max-w-4xl space-y-8 px-4 py-8 text-slate-200">
    <header class="space-y-3">
      <h1 class="text-3xl font-bold text-white">
        {{ $t('scamProtectionGuide.title') }}
      </h1>
      <p>{{ $t('scamProtectionGuide.intro') }}</p>
    </header>

    <section class="space-y-3">
      <h2 class="text-2xl font-semibold text-white">
        {{ $t('scamProtectionGuide.coverageTitle') }}
      </h2>
      <p>{{ $t('scamProtectionGuide.coverage') }}</p>
      <p>{{ $t('scamProtectionGuide.limits') }}</p>
    </section>

    <section class="space-y-3">
      <h2 class="text-2xl font-semibold text-white">
        {{ $t('scamProtectionGuide.levelsTitle') }}
      </h2>
      <p>{{ $t('scamProtectionGuide.defaults') }}</p>
      <dl class="grid gap-3 sm:grid-cols-2">
        <div
          v-for="level in levels"
          :key="level"
          class="rounded-lg border border-slate-700 bg-slate-900 p-4"
        >
          <dt class="font-semibold text-white">
            {{ $t(`filterTree.scamProtection.${level}.label`) }}
          </dt>
          <dd class="mt-1">
            {{ $t(`filterTree.scamProtection.${level}.hint`) }}
          </dd>
        </div>
      </dl>
    </section>

    <section class="space-y-3">
      <h2 class="text-2xl font-semibold text-white">
        {{ $t('scamProtectionGuide.setupTitle') }}
      </h2>
      <ol class="list-decimal space-y-2 pl-6">
        <li>{{ $t('scamProtectionGuide.openAlert') }}</li>
        <li>{{ $t('scamProtectionGuide.chooseLevel') }}</li>
        <li>{{ $t('scamProtectionGuide.preview') }}</li>
        <li>{{ $t('scamProtectionGuide.save') }}</li>
      </ol>
      <NuxtLink
        :to="localePath('/filters/create')"
        class="inline-flex rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-500"
      >
        {{ $t('scamProtectionGuide.createAlert') }}
      </NuxtLink>
    </section>
  </main>
</template>
