<template>
  <div class="max-w-6xl mx-auto">
    <h1 class="text-2xl font-bold text-white mb-1">
      {{ $t('labelingTitle') }}
    </h1>
    <p class="text-slate-400 mb-6">
      {{ $t('labelingIntro') }}
    </p>

    <p
      v-if="access === 'checking'"
      class="text-slate-400"
      role="status"
    >
      {{ $t('labelingChecking') }}
    </p>

    <section
      v-else-if="access === 'error'"
      class="bg-slate-800 rounded-xl p-6 max-w-xl"
      role="alert"
      data-testid="labeling-account-error"
    >
      <p class="text-slate-300 mb-4">
        {{ $t('labelingAccountCheckFailed') }}
      </p>
      <button
        type="button"
        class="min-h-11 bg-indigo-600 text-white px-4 py-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-300"
        data-testid="labeling-account-retry"
        @click="checkAccount"
      >
        {{ $t('retry') }}
      </button>
    </section>

    <section
      v-else-if="access === 'signedOut'"
      class="bg-slate-800 rounded-xl p-6 max-w-xl"
      data-testid="labeling-signed-out"
    >
      <h2 class="text-lg font-semibold text-white mb-2">
        {{ $t('labelingSignedOutTitle') }}
      </h2>
      <p class="text-slate-300 mb-4">
        {{ $t('labelingSignedOutText') }}
      </p>
      <NuxtLink
        :to="localePath({ path: '/login', query: { redirectTo: '/labeling' } })"
        class="inline-flex bg-indigo-600 text-white hover:bg-indigo-700 px-4 py-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
      >
        {{ $t('signIn') }}
      </NuxtLink>
    </section>

    <section
      v-else-if="access === 'notEnabled'"
      class="bg-slate-800 rounded-xl p-6 max-w-xl"
      data-testid="labeling-not-enabled"
    >
      <h2 class="text-lg font-semibold text-white mb-2">
        {{ $t('labelingNotEnabledTitle') }}
      </h2>
      <p class="text-slate-300 mb-4">
        {{ $t('labelingNotEnabledText') }}
      </p>
      <p class="text-xs text-slate-400 mb-1">
        {{ $t('labelingUserId') }}
      </p>
      <div class="flex items-center gap-3">
        <code
          class="flex-1 min-w-0 bg-slate-900 text-slate-100 rounded-lg px-3 py-2 text-sm break-all select-all"
          data-testid="labeling-user-id"
        >{{ userId }}</code>
        <button
          type="button"
          class="shrink-0 bg-indigo-600 text-white hover:bg-indigo-700 px-4 py-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
          data-testid="labeling-copy"
          @click="copyUserId"
        >
          {{ copied ? $t('copied') : $t('copy') }}
        </button>
      </div>
    </section>

    <div
      v-else
      class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <div class="min-w-0 space-y-4">
        <p
          class="text-sm text-slate-300 bg-slate-800 rounded-lg px-3 py-2"
          data-testid="labeling-rule"
        >
          {{ $t('labelingRule') }}
        </p>

        <details class="rounded-lg bg-slate-800 p-3 text-sm text-slate-200">
          <summary>{{ $t('labelingCohortSetup') }}</summary>
          <form
            class="mt-3 grid gap-2"
            @submit.prevent="startCohort"
          >
            <label>{{ $t('labelingCohortMode') }}
              <select
                v-model="cohortModeInput"
                class="block w-full bg-slate-900 p-2"
              >
                <option value="enforce">{{ $t('labelingCohortEnforce') }}</option>
                <option value="shadow_admitted">{{ $t('labelingCohortShadow') }}</option>
              </select>
            </label>
            <label>{{ $t('labelingCohortFrom') }}
              <input
                v-model="cohortFromInput"
                required
                type="text"
                class="block w-full bg-slate-900 p-2"
                placeholder="2026-11-13T00:00:00Z"
              >
            </label>
            <label>{{ $t('labelingCohortUntil') }}
              <input
                v-model="cohortUntilInput"
                required
                type="text"
                class="block w-full bg-slate-900 p-2"
                placeholder="2026-11-14T00:00:00Z"
              >
            </label>
            <p>{{ $t('labelingCohortWindowHelp') }}</p>
            <button
              type="submit"
              :disabled="unfinishedSaves || loading"
              class="min-h-11 text-indigo-300 underline"
              data-testid="labeling-cohort-start"
            >
              {{ $t('labelingCohortStart') }}
            </button>
            <button
              v-if="cohort"
              type="button"
              :disabled="unfinishedSaves || loading"
              class="min-h-11 text-indigo-300 underline"
              @click="normalQueue"
            >
              {{ $t('labelingCohortNormalQueue') }}
            </button>
          </form>
        </details>

        <section
          v-if="cohort"
          class="rounded-lg bg-slate-800 p-3 text-sm text-slate-200"
          data-testid="labeling-cohort"
        >
          <p>{{ $t('labelingCohortIntro') }}</p>
          <p
            v-if="cohortManifest?.pairs.length === 0"
            role="status"
          >
            {{ $t('labelingCohortEmpty') }}
          </p>
          <button
            type="button"
            :disabled="!cohortManifest"
            class="min-h-11 text-indigo-300 underline"
            data-testid="labeling-cohort-save"
            @click="saveCohort"
          >
            {{ $t('labelingCohortSave') }}
          </button>
          <p role="status">
            {{ $t(cohortSaved ? 'labelingCohortSaved' : 'labelingCohortSaveFirst') }}
          </p>
        </section>
        <p
          v-if="cohortError"
          role="alert"
          class="text-amber-300"
          data-testid="labeling-cohort-error"
        >
          {{ cohortError }}
        </p>

        <button
          type="button"
          class="min-h-11 text-sm text-indigo-300 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
          data-testid="labeling-diagnostics-toggle"
          :aria-expanded="showDiagnostics"
          :disabled="diagnosticsLoading || !!cohort"
          @click="toggleDiagnostics"
        >
          {{ $t(showDiagnostics ? 'labelingHideDiagnostics' : 'labelingShowDiagnostics') }}
        </button>
        <p
          v-if="current"
          role="status"
          class="text-sm text-slate-300"
          data-testid="labeling-review-mode"
        >
          {{ $t(currentReview.diagnostic ? 'labelingDiagnosticReview' : 'labelingBlindReview') }}
        </p>

        <form
          v-if="showDiagnostics || activeFilter"
          class="flex flex-wrap items-end gap-2"
          @submit.prevent="applyFilter"
        >
          <div class="flex-1 min-w-[12rem]">
            <label
              for="labeling-group-filter"
              class="block text-xs text-slate-400 mb-1"
            >{{ $t('labelingFilterLabel') }}</label>
            <input
              id="labeling-group-filter"
              v-model="filterInput"
              type="text"
              autocomplete="off"
              :placeholder="$t('labelingFilterPlaceholder')"
              class="w-full bg-slate-900 text-slate-100 border border-slate-700 rounded-lg px-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
          </div>
          <button
            type="submit"
            :disabled="unfinishedSaves"
            class="bg-slate-700 text-slate-100 hover:bg-slate-600 px-3 py-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
          >
            {{ $t('labelingFilterApply') }}
          </button>
          <button
            v-if="activeFilter"
            type="button"
            class="bg-slate-700 text-slate-100 hover:bg-slate-600 px-3 py-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
            :disabled="unfinishedSaves"
            @click="clearFilter"
          >
            {{ $t('labelingFilterClear') }}
          </button>
          <button
            v-if="showDiagnostics && suggestedGroup"
            type="button"
            class="text-sm text-indigo-300 hover:text-indigo-200 underline px-1 py-2 max-w-full break-words text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
            data-testid="labeling-suggest-group"
            :disabled="unfinishedSaves"
            @click="useSuggestedGroup"
          >
            {{ $t('labelingFilterUseCurrent') }}: {{ suggestedGroup }}
          </button>
        </form>

        <p
          v-if="pendingSaves || (savedCount && !saveFailed)"
          class="text-sm text-slate-300"
          role="status"
          data-testid="labeling-save-status"
        >
          {{ $t(pendingSaves ? 'labelingSaving' : 'labelingAllSaved') }}
        </p>
        <p
          v-if="saveFailed"
          class="text-sm text-red-200 bg-red-950 border border-red-800 rounded-lg px-3 py-2"
          role="alert"
          data-testid="labeling-save-error"
        >
          {{ $t('labelingSaveFailed') }}
        </p>
        <p
          v-if="loadFailed"
          class="text-sm text-red-200 bg-red-950 border border-red-800 rounded-lg px-3 py-2"
          role="alert"
          data-testid="labeling-load-error"
        >
          {{ $t('labelingLoadFailed') }}
        </p>

        <div
          v-if="!current"
          class="bg-slate-800 rounded-xl p-8 text-center"
          data-testid="labeling-empty"
        >
          <template v-if="loading">
            <p
              class="text-slate-400"
              role="status"
            >
              {{ $t('labelingLoadingPairs') }}
            </p>
          </template>
          <template v-else>
            <h2
              v-if="!loadFailed"
              class="text-lg font-semibold text-white mb-1"
            >
              {{ $t('labelingEmptyTitle') }}
            </h2>
            <p
              v-if="!loadFailed"
              class="text-slate-400 mb-4"
            >
              {{ $t('labelingEmptyText') }}
            </p>
            <div class="flex justify-center gap-2">
              <button
                v-if="!cohortManifest"
                type="button"
                class="bg-indigo-600 text-white hover:bg-indigo-700 px-4 py-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
                :disabled="unfinishedSaves"
                data-testid="labeling-reload"
                @click="reload"
              >
                {{ $t(loadFailed ? 'retry' : 'labelingReload') }}
              </button>
              <button
                v-if="canUndo"
                type="button"
                class="min-h-11 bg-slate-700 text-slate-100 hover:bg-slate-600 px-4 py-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
                @click="undoLast"
              >
                {{ $t('labelingUndo') }} (Z)
              </button>
            </div>
            <p
              class="text-sm text-slate-400 mt-4"
              data-testid="labeling-session"
            >
              {{ $t('labelingSession') }}: <span class="text-white tabular-nums">{{ savedCount }}</span>
            </p>
          </template>
        </div>

        <template v-else>
          <div
            :key="current.pairId"
            class="grid gap-3 sm:grid-cols-2"
            data-testid="labeling-pair"
          >
            <figure
              v-for="side in sides"
              :key="side.key"
              class="min-w-0 bg-slate-800 rounded-xl p-3"
            >
              <div class="aspect-[4/3] bg-slate-900 rounded-lg overflow-hidden flex items-center justify-center">
                <img
                  v-if="photoSrc[side.key]"
                  :src="photoSrc[side.key]"
                  :alt="$t(side.title)"
                  referrerpolicy="no-referrer"
                  class="w-full h-full object-contain"
                  :data-testid="`labeling-photo-${side.key}`"
                  @load="onPhotoLoad(side.key, $event)"
                  @error="onPhotoError(side.key)"
                >
                <div
                  v-else-if="photoLoading[side.key]"
                  class="size-full animate-pulse bg-slate-800"
                  :data-testid="`labeling-photo-loading-${side.key}`"
                />
                <div
                  v-else
                  class="text-sm text-slate-400 text-center px-4"
                  :data-testid="`labeling-placeholder-${side.key}`"
                >
                  <Icon
                    name="tabler:photo-off"
                    class="size-10 mb-2"
                  />
                  <p>{{ $t('labelingPhotoFailed') }}</p>
                  <button
                    v-if="side.data.archivedImageUrl"
                    type="button"
                    class="min-h-11 text-indigo-300 hover:text-indigo-200 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
                    :data-testid="`labeling-photo-retry-${side.key}`"
                    @click="resolvePhoto(side.key, current.pairId)"
                  >
                    {{ $t('labelingPhotoRetry') }}
                  </button>
                </div>
              </div>
              <figcaption class="flex items-center justify-between gap-3 mt-2 text-sm">
                <span class="text-slate-200 min-w-0 truncate">
                  {{ $t(side.title) }}<template v-if="showDiagnostics">: {{ side.data.platform }}</template>
                </span>
                <a
                  v-if="showDiagnostics"
                  :href="side.data.listingUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="shrink-0 text-indigo-300 hover:text-indigo-200 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
                >{{ $t('labelingOpenOffer') }}</a>
              </figcaption>
            </figure>
          </div>

          <div
            v-if="showDiagnostics"
            class="text-sm text-slate-300 bg-slate-800 rounded-lg px-3 py-2"
          >
            <p
              v-if="diagnosticsFailed"
              role="alert"
              data-testid="labeling-diagnostics-error"
            >
              {{ $t('labelingLoadFailed') }}
              <button
                type="button"
                data-testid="labeling-diagnostics-retry"
                :disabled="diagnosticsLoading"
                class="text-indigo-300 underline"
                @click="loadDiagnostics"
              >
                {{ $t('labelingReload') }}
              </button>
            </p>
            <p
              v-if="current.groupKey"
              data-testid="labeling-group"
              class="break-words"
            >
              {{ $t('labelingGroup') }}: {{ current.groupKey }}
            </p>
            <p data-testid="labeling-score">
              {{ $t('labelingSimilarity') }}: {{ formatScore(current.similarity) }}
              <template v-if="current.secondBest != null">
                | {{ $t('labelingSecondBest') }}: {{ formatScore(current.secondBest) }}
              </template>
              <template v-if="current.decision">
                | {{ $t('labelingDecision') }}: {{ current.decision }}
              </template>
            </p>
          </div>
          <p
            v-if="currentReview.label"
            class="text-sm text-slate-300"
            data-testid="labeling-previous-answer"
          >
            {{ $t('labelingPreviousAnswer') }}: {{ $t(answerOptions.find(option => option.label === currentReview.label)!.text) }}
          </p>
          <button
            v-if="currentReview.failed && currentReview.label"
            type="button"
            class="min-h-11 bg-indigo-600 text-white px-4 py-2 rounded-lg"
            data-testid="labeling-retry"
            @click="submit(currentReview.label, true)"
          >
            {{ $t('labelingRetry') }}
          </button>

          <div
            role="group"
            :aria-label="$t('labelingAnswers')"
            class="grid gap-2 sm:grid-cols-2"
          >
            <button
              v-for="option in answerOptions"
              :key="option.label"
              type="button"
              class="flex items-center gap-3 text-left bg-slate-700 text-slate-100 hover:bg-slate-600 px-4 py-3 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
              :disabled="!photosReady || (!!cohort && !cohortSaved)"
              :data-testid="`labeling-answer-${option.key}`"
              @click="submit(option.label)"
            >
              <kbd class="shrink-0 size-7 rounded bg-slate-900 text-slate-200 border border-slate-500 flex items-center justify-center text-sm">{{ option.key }}</kbd>
              <span class="min-w-0">
                <span class="block font-medium">{{ $t(option.text) }}</span>
                <span
                  v-if="option.hint"
                  class="block text-xs text-slate-400"
                >{{ $t(option.hint) }}</span>
              </span>
            </button>
          </div>

          <div class="flex items-center justify-between gap-3 text-sm">
            <button
              type="button"
              class="min-h-11 bg-slate-800 text-slate-200 hover:bg-slate-700 px-3 py-2 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
              :disabled="!canUndo"
              data-testid="labeling-undo"
              @click="undoLast"
            >
              {{ $t('labelingUndo') }} (Z)
            </button>
            <button
              type="button"
              class="min-h-11 bg-slate-800 text-slate-200 hover:bg-slate-700 px-3 py-2 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
              :disabled="remainingCount < 2"
              data-testid="labeling-skip"
              @click="skipCurrent"
            >
              {{ $t('labelingSkip') }} (S)
            </button>
            <p
              class="text-slate-400"
              data-testid="labeling-session"
            >
              {{ $t('labelingSession') }}: <span class="text-white tabular-nums">{{ savedCount }}</span>
            </p>
          </div>
        </template>
      </div>

      <aside class="min-w-0">
        <details
          data-testid="labeling-stats-toggle"
          @toggle="toggleStats"
        >
          <summary class="cursor-pointer rounded-lg bg-slate-800 p-4 text-slate-200">
            {{ $t('labelingStatsTitle') }}
          </summary>
          <p
            v-if="statsOpen && statsLoading"
            role="status"
            class="p-4 text-slate-400"
          >
            {{ $t('loading') }}
          </p>
          <LabelingStatsPanel
            v-if="statsOpen"
            :stats="stats"
            :failed="statsFailed"
          />
          <button
            v-if="statsOpen && statsFailed"
            type="button"
            class="min-h-11 text-indigo-300 underline"
            data-testid="labeling-stats-retry"
            :disabled="statsLoading"
            @click="loadStats"
          >
            {{ $t('retry') }}
          </button>
        </details>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useHead, useLocalePath, useSeoMeta } from '#imports'
import LabelingStatsPanel from '~/components/labeling/StatsPanel.vue'
import { labelingErrorStatus, useLabelingApi } from '~/composables/useLabelingApi'
import type { LabelingStats } from '~/composables/useLabelingApi'
import { useUserStore } from '~/stores/user'
import { answer, BATCH_SIZE, createQueueState, enqueue, needsRefill, remaining, rollback, skip, undo, upcoming } from '~/utils/labelingQueue'
import type { LabelAnswer, LabelingQueueState } from '~/utils/labelingQueue'
import { createLabelSender } from '~/utils/labelingSender'
import { freezeCohort, parseCohortQuery } from '~/utils/labelingCohort'
import type { LabelingCohort } from '~/utils/labelingCohort'
import { shortcutFor } from '~/utils/labelingShortcuts'

// Never indexed. Everything that depends on the visitor is resolved in onMounted,
// because the server renders the same shell for everybody.
useSeoMeta({ title: 'Photo pair labeling', robots: 'noindex, nofollow' })
useHead({ meta: [{ name: 'robots', content: 'noindex, nofollow' }] })

const { t } = useI18n()
const localePath = useLocalePath()
const userStore = useUserStore()
const api = useLabelingApi()

const STATS_EVERY = 5
const cohort = ref<LabelingCohort | null>(null)
const cohortManifest = ref<ReturnType<typeof freezeCohort> | null>(null)
const cohortSaved = ref(false)
const cohortError = ref('')
const cohortModeInput = ref<LabelingCohort['cohortMode']>('shadow_admitted')
const cohortFromInput = ref('')
const cohortUntilInput = ref('')

async function startCohort() {
  if (unfinishedSaves.value || loading.value) return
  try {
    const query = new URLSearchParams({ cohortMode: cohortModeInput.value, from: cohortFromInput.value, until: cohortUntilInput.value })
    const selected = parseCohortQuery(query.toString())
    cohortManifest.value = null
    cohortSaved.value = false
    cohortError.value = ''
    cohort.value = selected
    activeFilter.value = ''
    showDiagnostics.value = false
    await reload()
  }
  catch { cohortError.value = t('labelingCohortInvalid') }
}

async function normalQueue() {
  if (unfinishedSaves.value || loading.value) return
  cohort.value = null
  cohortManifest.value = null
  cohortSaved.value = false
  cohortError.value = ''
  await reload()
}

function saveCohort() {
  if (!cohortManifest.value) return
  const url = URL.createObjectURL(new Blob([JSON.stringify(cohortManifest.value, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'labeling-fixed-batch.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  cohortSaved.value = true
}

const access = ref<'checking' | 'signedOut' | 'notEnabled' | 'ready' | 'error'>('checking')
const userId = ref('')
const copied = ref(false)

const state = ref<LabelingQueueState>(createQueueState())
const loading = ref(false)
const loadFailed = ref(false)
const exhausted = ref(false)
let generation = 0

const stats = ref<LabelingStats | null>(null)
const statsFailed = ref(false)
const statsOpen = ref(false)
const statsLoading = ref(false)
const pendingSaves = ref(0)
// Review only the immutable archived copy, fetched with the reviewer's existing bearer.
const photoSrc = reactive<Record<'a' | 'b', string>>({ a: '', b: '' })
// Loading includes browser decode, not just fetching an archived blob.
const photoLoading = reactive<Record<string, boolean>>({ a: false, b: false })
const photosReady = computed(() => !!photoSrc.a && !!photoSrc.b && !photoLoading.a && !photoLoading.b)
const archivedBlobs = new Map<string, Promise<string>>()

const showDiagnostics = ref(false)
const diagnosticsLoading = ref(false)
const diagnosticsFailed = ref(false)
// Exposure belongs to this pair review, including undo/retry; it is never a global preference.
const reviews = reactive(new Map<string, { diagnostic: boolean, label?: LabelAnswer, failed?: boolean, saved?: boolean, attempt: number }>())
const currentReview = computed(() => reviewFor(current.value?.pairId))
const savedCount = computed(() => [...reviews.values()].filter(review => review.saved).length)
const saveFailed = computed(() => [...reviews.values()].some(review => review.failed))
const unfinishedSaves = computed(() => pendingSaves.value > 0 || saveFailed.value)
const confirmNavigation = () => !unfinishedSaves.value || window.confirm(t('labelingLeaveUnsaved'))
onBeforeRouteLeave(confirmNavigation)
function beforeUnload(event: BeforeUnloadEvent) {
  if (unfinishedSaves.value) {
    event.preventDefault()
    event.returnValue = ''
  }
}

function reviewFor(pairId?: string) {
  if (!pairId) return { diagnostic: false, attempt: 0 }
  if (!reviews.has(pairId)) reviews.set(pairId, { diagnostic: false, attempt: 0 })
  return reviews.get(pairId)!
}

function toggleDiagnostics() {
  if (cohort.value) return
  showDiagnostics.value = !showDiagnostics.value
  if (showDiagnostics.value && current.value) {
    currentReview.value.diagnostic = true
    loadDiagnostics()
  }
}

async function loadDiagnostics() {
  const pair = current.value
  if (!pair || cohort.value || diagnosticsLoading.value || pair.similarity != null) return
  const mine = generation
  diagnosticsLoading.value = true
  diagnosticsFailed.value = false
  try {
    const details = await api.diagnostics(pair.pairId)
    if (mine === generation && current.value === pair && !cohort.value) Object.assign(pair, details)
  }
  catch {
    if (mine === generation && current.value === pair && !cohort.value) diagnosticsFailed.value = true
  }
  finally {
    if (mine === generation && current.value === pair) diagnosticsLoading.value = false
  }
}
const filterInput = ref('')
const activeFilter = ref('')

const current = computed(() => state.value.current)
const canUndo = computed(() => state.value.history.length > 0)
const suggestedGroup = computed(() => {
  const group = current.value?.groupKey ?? ''
  return group && group !== activeFilter.value ? group : ''
})

const sides = computed(() => current.value
  ? [
      { key: 'a' as const, title: 'labelingPhotoA', data: current.value.a },
      { key: 'b' as const, title: 'labelingPhotoB', data: current.value.b },
    ]
  : [])

const answerOptions: { key: string, label: LabelAnswer, text: string, hint?: string }[] = [
  { key: '1', label: 'same_item', text: 'labelingSameItem', hint: 'labelingSameItemHint' },
  { key: '2', label: 'same_model_other_variant', text: 'labelingSameModel' },
  { key: '3', label: 'different', text: 'labelingDifferent' },
  { key: '4', label: 'unsure', text: 'labelingUnsure' },
]

const sender = createLabelSender((pairId, label, reviewMode) => cohortManifest.value
  ? api.label(pairId, label, reviewMode, cohortManifest.value.pairs.find(pair => pair.pairId === pairId)?.captureCommitment)
  : api.label(pairId, label, reviewMode))

function formatScore(value?: number | null) {
  return typeof value === 'number' ? value.toFixed(3) : '-'
}

function toggleStats(event: Event) {
  statsOpen.value = (event.target as HTMLDetailsElement).open
  if (statsOpen.value && !stats.value) void loadStats()
}

async function loadStats() {
  if (statsLoading.value) return
  statsLoading.value = true
  statsFailed.value = false
  try {
    stats.value = await api.stats()
    statsFailed.value = false
  }
  catch {
    statsFailed.value = true
  }
  finally {
    statsLoading.value = false
  }
}

async function loadBatch() {
  if (loading.value || exhausted.value || access.value !== 'ready' || (cohort.value && cohortManifest.value)) return
  loading.value = true
  const mine = generation
  try {
    const batch = cohort.value ? await api.next(50, '', cohort.value) : await api.next(BATCH_SIZE, activeFilter.value)
    if (mine !== generation) return
    if (cohort.value) {
      cohortManifest.value = freezeCohort(cohort.value, batch)
      cohortSaved.value = false
      exhausted.value = true
    }
    const before = state.value
    state.value = enqueue(before, batch)
    const added = state.value.queue.length + (state.value.current ? 1 : 0)
      - before.queue.length - (before.current ? 1 : 0)
    if (added === 0) exhausted.value = true
    loadFailed.value = false
  }
  catch (error) {
    if (mine !== generation) return
    if (cohort.value) cohortError.value = t((error as { data?: { error?: string } }).data?.error === 'cohort_multiple_policies' ? 'labelingCohortMultiplePolicies' : 'labelingCohortLoadFailed')
    if (labelingErrorStatus(error) === 403) access.value = 'notEnabled'
    else loadFailed.value = true
    exhausted.value = true
  }
  finally {
    if (mine === generation) loading.value = false
  }
}

async function reload() {
  if (unfinishedSaves.value || (cohort.value && cohortManifest.value)) return
  generation++
  diagnosticsLoading.value = false
  diagnosticsFailed.value = false
  loading.value = false
  exhausted.value = false
  loadFailed.value = false
  state.value = createQueueState()
  await loadBatch()
}

function submit(label: LabelAnswer, retry = false) {
  if (!current.value || (cohort.value && !cohortSaved.value) || (!retry && !photosReady.value)) return
  const review = currentReview.value
  review.label = label
  review.failed = false
  review.saved = false
  const attempt = ++review.attempt
  const reviewMode = review.diagnostic ? 'diagnostic' : 'blind'
  const result = answer(state.value, label)
  if (!result.answered) return
  state.value = result.state
  pendingSaves.value++
  const pairId = result.answered.pair.pairId
  sender(pairId, label, reviewMode).then(() => {
    if (review.attempt !== attempt) return
    review.saved = true
    if (statsOpen.value && savedCount.value % STATS_EVERY === 0) loadStats()
  }).catch(() => {
    if (review.attempt !== attempt) return
    review.failed = true
    const rolled = rollback(state.value, pairId)
    // A slow failure can outlive the bounded undo history; keep it retryable.
    state.value = enqueue(rolled.state, [result.answered!.pair])
  }).finally(() => { pendingSaves.value-- })
  if (needsRefill(state.value)) loadBatch()
}

const remainingCount = computed(() => remaining(state.value))

// Defers the pair without a label (not the same as "unsure", which is saved as an answer).
function skipCurrent() {
  state.value = skip(state.value)
  if (needsRefill(state.value)) loadBatch()
}

function undoLast() {
  const result = undo(state.value)
  if (!result.restored) return
  state.value = result.state
}

function applyFilter() {
  if (unfinishedSaves.value) return
  activeFilter.value = filterInput.value.trim()
  reload()
}

function clearFilter() {
  filterInput.value = ''
  applyFilter()
}

function useSuggestedGroup() {
  filterInput.value = suggestedGroup.value
  applyFilter()
}

async function copyUserId() {
  try {
    await navigator.clipboard.writeText(userId.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  }
  catch {
    // the id stays selectable as text
  }
}

function onKeydown(event: KeyboardEvent) {
  if (access.value !== 'ready') return
  const action = shortcutFor(event)
  if (!action) return
  event.preventDefault()
  if (action.type === 'undo') undoLast()
  else if (action.type === 'skip') skipCurrent()
  else submit(action.label)
}

// Preload the photos of the next pair so the following answer shows it at once.
watch(() => upcoming(state.value)?.pairId, () => {
  const next = upcoming(state.value)
  if (!next || import.meta.server) return
  for (const side of [next.a, next.b]) {
    if (side.archivedImageUrl) archivedObjectUrl(side.archivedImageUrl).catch(() => {})
  }
})

function archivedObjectUrl(archivedUrl: string): Promise<string> {
  let cached = archivedBlobs.get(archivedUrl)
  if (!cached) {
    cached = api.photo(archivedUrl).then(blob => URL.createObjectURL(blob))
    cached.catch(() => archivedBlobs.delete(archivedUrl))
    archivedBlobs.set(archivedUrl, cached)
  }
  return cached
}

function pruneArchived() {
  const keep = new Set<string>()
  for (const pair of [state.value.current, upcoming(state.value)]) {
    for (const side of [pair?.a, pair?.b]) if (side?.archivedImageUrl) keep.add(side.archivedImageUrl)
  }
  for (const [url, promise] of archivedBlobs) {
    if (keep.has(url)) continue
    archivedBlobs.delete(url)
    promise.then(objectUrl => URL.revokeObjectURL(objectUrl)).catch(() => {})
  }
}

async function resolvePhoto(key: 'a' | 'b', pairId: string) {
  const side = current.value?.[key]
  photoSrc[key] = ''
  photoLoading[key] = false
  if (!side?.archivedImageUrl) return
  photoLoading[key] = true
  try {
    const objectUrl = await archivedObjectUrl(side.archivedImageUrl)
    if (current.value?.pairId === pairId) photoSrc[key] = objectUrl
  }
  catch {
    // Keep the pair available for skip or retry without requesting a live image.
    if (current.value?.pairId === pairId) photoLoading[key] = false
  }
}

function onPhotoLoad(key: 'a' | 'b', event: Event) {
  if ((event.target as HTMLImageElement).currentSrc === photoSrc[key]) photoLoading[key] = false
}

function onPhotoError(key: 'a' | 'b') {
  const archivedUrl = current.value?.[key].archivedImageUrl
  if (archivedUrl) archivedBlobs.delete(archivedUrl)
  URL.revokeObjectURL(photoSrc[key])
  photoSrc[key] = ''
  photoLoading[key] = false
}

watch(() => current.value?.pairId, (pairId) => {
  showDiagnostics.value = false
  diagnosticsLoading.value = false
  diagnosticsFailed.value = false
  if (!pairId) return
  if (activeFilter.value) reviewFor(pairId).diagnostic = true
  if (import.meta.server) return
  resolvePhoto('a', pairId)
  resolvePhoto('b', pairId)
  pruneArchived()
})

async function checkAccount() {
  access.value = 'checking'
  if (!userStore.isLoggedIn || !userStore.token) {
    access.value = 'signedOut'
    return
  }
  try {
    const me = await api.me()
    userId.value = me.userId
    access.value = me.canLabel ? 'ready' : 'notEnabled'
  }
  catch (error) {
    access.value = labelingErrorStatus(error) === 401 ? 'signedOut' : 'error'
    return
  }
  if (access.value === 'ready') {
    try {
      cohort.value = parseCohortQuery(window.location?.search ?? '')
    }
    catch {
      cohortError.value = t('labelingCohortInvalid')
      exhausted.value = true
      return
    }
    const until = new Date()
    until.setUTCHours(0, 0, 0, 0)
    cohortUntilInput.value = cohort.value?.until ?? until.toISOString()
    cohortFromInput.value = cohort.value?.from ?? new Date(until.getTime() - 86400000).toISOString()
    cohortModeInput.value = cohort.value?.cohortMode ?? 'shadow_admitted'
    await reload()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('beforeunload', beforeUnload)
  void checkAccount()
})

onBeforeUnmount(() => {
  if (import.meta.client) {
    window.removeEventListener('keydown', onKeydown)
    window.removeEventListener('beforeunload', beforeUnload)
  }
  for (const promise of archivedBlobs.values()) promise.then(objectUrl => URL.revokeObjectURL(objectUrl)).catch(() => {})
  archivedBlobs.clear()
})
</script>
