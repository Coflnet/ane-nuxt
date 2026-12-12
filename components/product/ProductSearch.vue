<template>
  <div class="w-full max-w-2xl mx-auto">
    <form
      class="relative group"
      role="search"
      @submit.prevent="handleSearch"
    >
      <div class="absolute -inset-1 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200" />
      <div class="relative flex items-center bg-slate-800 rounded-lg shadow-xl ring-1 ring-slate-700/50">
        <div class="pl-4 text-slate-400">
          <Icon
            name="tabler:search"
            class="w-6 h-6"
          />
        </div>
        <input
          ref="inputRef"
          v-model="query"
          type="text"
          enterkeyhint="search"
          :placeholder="$t('searchProductsPlaceholder', 'Search for products (e.g. iPhone 15, MacBook)...')"
          :aria-label="$t('searchProductsPlaceholder', 'Search for products (e.g. iPhone 15, MacBook)...')"
          class="w-full min-w-0 p-4 bg-transparent border-none text-slate-100 placeholder-slate-500 focus:ring-0 text-lg"
          data-testid="search-input"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          role="combobox"
          aria-autocomplete="list"
          :aria-expanded="isDropdownVisible"
          :aria-busy="isLoading"
          :aria-controls="isDropdownVisible ? listboxId : undefined"
          :aria-activedescendant="isDropdownVisible && highlightIndex >= 0 ? optionId(highlightIndex) : undefined"
          @input="onInput"
          @focus="onFocus"
          @blur="closeDropdown"
          @keydown.down.prevent="moveHighlight(1)"
          @keydown.up.prevent="moveHighlight(-1)"
          @keydown.escape.prevent="onEscape"
        >
        <button
          v-if="query"
          type="button"
          class="grid size-11 shrink-0 place-items-center text-slate-400 hover:text-white transition-colors"
          :aria-label="$t('clearSearch', 'Clear search')"
          @click="clearQuery"
        >
          <Icon
            name="tabler:x"
            class="w-5 h-5"
          />
        </button>
        <!-- Fixed-width slot so the spinner does not shift the submit button -->
        <div class="w-7 flex justify-center shrink-0">
          <Icon
            v-if="isLoading"
            name="tabler:loader-2"
            class="w-5 h-5 text-slate-400 animate-spin"
          />
        </div>
        <div class="pr-2">
          <button
            type="submit"
            class="grid size-11 place-items-center text-slate-300 hover:text-white transition-colors"
            :aria-label="$t('search', 'Search')"
          >
            <Icon
              name="tabler:arrow-right"
              class="w-6 h-6"
            />
          </button>
        </div>
      </div>

      <!-- Suggestions dropdown -->
      <div
        v-if="isDropdownVisible"
        :id="listboxId"
        role="listbox"
        :aria-label="$t('search')"
        class="absolute z-50 mt-2 w-full max-h-[50dvh] overflow-y-auto overscroll-contain bg-slate-800 rounded-lg shadow-2xl ring-1 ring-slate-700/50 text-left"
      >
        <!-- Category suggestions -->
        <div
          v-if="categorySuggestions.length > 0"
          role="group"
        >
          <div class="px-3 py-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            {{ $t('categories', 'Categories') }}
          </div>
          <button
            v-for="(cat, i) in categorySuggestions"
            :id="optionId(i)"
            :key="'cat-' + cat.slug"
            tabindex="-1"
            type="button"
            role="option"
            :aria-selected="highlightIndex === i"
            class="w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors"
            :class="highlightIndex === i ? 'bg-slate-700 text-white' : 'text-slate-300 hover:bg-slate-700/50'"
            @mousemove="hoverOption(i)"
            @mousedown.prevent
            @click="selectCategory(cat)"
          >
            <Icon
              name="tabler:category"
              class="w-4 h-4 text-blue-400 shrink-0"
            />
            <span class="truncate">{{ cat.label }}</span>
            <span class="hidden sm:block ml-auto text-xs text-slate-500 truncate max-w-[45%]">{{ cat.path }}</span>
          </button>
        </div>

        <!-- Product suggestions -->
        <div
          v-if="suggestions.length > 0"
          role="group"
        >
          <div
            class="px-3 py-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider"
            :class="{ 'border-t border-slate-700': categorySuggestions.length > 0 }"
          >
            {{ $t('products', 'Products') }}
          </div>
          <button
            v-for="(s, i) in suggestions"
            :id="optionId(i + categorySuggestions.length)"
            :key="'prod-' + (s.seoId ?? s.text)"
            tabindex="-1"
            type="button"
            role="option"
            :aria-selected="highlightIndex === i + categorySuggestions.length"
            class="w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors"
            :class="highlightIndex === (i + categorySuggestions.length) ? 'bg-slate-700 text-white' : 'text-slate-300 hover:bg-slate-700/50'"
            @mousemove="hoverOption(i + categorySuggestions.length)"
            @mousedown.prevent
            @click="selectSuggestion(s)"
          >
            <img
              v-if="s.imageUrl"
              :src="s.imageUrl"
              alt=""
              class="w-8 h-8 rounded object-cover shrink-0"
              loading="lazy"
              onerror="this.style.display='none'"
            >
            <Icon
              v-else
              name="tabler:package"
              class="w-5 h-5 text-slate-500 shrink-0"
            />
            <div class="min-w-0 flex-1">
              <div class="truncate font-medium">
                {{ s.text }}
              </div>
              <div
                v-if="s.category && categoryLabel(s.category)"
                class="text-xs text-slate-500 truncate"
              >
                {{ categoryLabel(s.category) }}
              </div>
            </div>
            <span
              v-if="s.minPrice"
              class="text-sm text-emerald-400 shrink-0"
            >
              {{ $t('startingFrom', 'from') }} {{ formatPrice(s.minPrice) }}
            </span>
          </button>
        </div>
      </div>
      <button
        v-else-if="showDropdown && !isLoading"
        type="submit"
        tabindex="-1"
        class="absolute z-50 mt-2 block w-full truncate rounded-lg bg-slate-800 px-4 py-3 text-left text-blue-300 shadow-xl ring-1 ring-slate-700 hover:bg-slate-700"
        @mousedown.prevent
      >
        {{ $t('searchAllProductsFor', { query: query.trim() }) }}
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { createSearchSubmissionId } from '~/composables/useSearchSubmission'
import { useI18n } from 'vue-i18n'
import { useCategories } from '~/composable/useCategories'

const props = defineProps<{
  initialQuery?: string
}>()

interface UnifiedCategory {
  slug: string
  label: string
  subCategories?: UnifiedCategory[] | null
}

interface CategorySuggestion {
  label: string
  slug: string
  path: string
}

interface ProductSuggestion {
  text: string
  type?: string
  imageUrl?: string
  category?: string
  minPrice?: number
  seoId?: string
}

const emit = defineEmits<{
  (e: 'search' | 'selectCategory', value: string): void
}>()

const SUGGEST_DEBOUNCE_MS = 250

const { locale } = useI18n()
const localePath = useLocalePath()
const apiBase = useApiBaseUrl()
const query = ref(props.initialQuery || '')
const suggestions = ref<ProductSuggestion[]>([])
const categorySuggestions = ref<CategorySuggestion[]>([])
const showDropdown = ref(false)
const highlightIndex = ref(-1)
const isLoading = ref(false)
const inputRef = ref<HTMLInputElement | null>(null)
const { fetchTopLevelCategories, slugToLabel } = useCategories()
const listboxId = useId()

let debounceTimer: ReturnType<typeof setTimeout> | null = null
let suggestAbort: AbortController | null = null
// Enter only picks a suggestion the user moved to with the arrow keys. A row that
// is merely hovered (e.g. the list opened under a resting mouse pointer) must not
// hijack Enter and navigate away from what was typed.
let highlightFromKeyboard = false

const totalOptions = computed(() => categorySuggestions.value.length + suggestions.value.length)
const isDropdownVisible = computed(() => showDropdown.value && totalOptions.value > 0)

function optionId(index: number) {
  return `${listboxId}-option-${index}`
}

// Keep the input in sync with the URL (back/forward, shared links) without
// clobbering what the user is typing when the value is effectively the same.
watch(() => props.initialQuery, (newQuery) => {
  if ((newQuery || '') !== query.value.trim()) {
    query.value = newQuery || ''
    // Suggestions belonged to the previous text
    cancelPendingSuggestions()
    suggestions.value = []
    categorySuggestions.value = []
    closeDropdown()
  }
})

function cancelPendingSuggestions() {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
  suggestAbort?.abort()
  suggestAbort = null
  isLoading.value = false
}

function onInput() {
  const q = query.value.trim()
  cancelPendingSuggestions()
  closeDropdown()
  suggestions.value = []
  categorySuggestions.value = []
  if (q.length < 2) return

  debounceTimer = setTimeout(() => fetchSuggestions(q), SUGGEST_DEBOUNCE_MS)
}

function onFocus() {
  showDropdown.value = query.value.trim().length >= 2 && (totalOptions.value > 0 || isLoading.value)
}

function closeDropdown() {
  showDropdown.value = false
  highlightIndex.value = -1
  highlightFromKeyboard = false
}

function onEscape() {
  if (showDropdown.value || isLoading.value || debounceTimer) {
    cancelPendingSuggestions()
    closeDropdown()
  }
  else if (query.value) {
    clearQuery()
  }
}

function clearQuery() {
  cancelPendingSuggestions()
  query.value = ''
  suggestions.value = []
  categorySuggestions.value = []
  closeDropdown()
  inputRef.value?.focus()
}

async function fetchSuggestions(q: string) {
  debounceTimer = null
  const controller = new AbortController()
  suggestAbort = controller
  isLoading.value = true
  showDropdown.value = document.activeElement === inputRef.value

  // Either source can be slow or unavailable. Show each as soon as it arrives.
  await Promise.allSettled([
    $fetch<ProductSuggestion[]>(`${apiBase}/api/Product/suggest`, {
      params: { q, limit: 6 },
      signal: controller.signal,
      retry: 0,
    }).then((products) => {
      if (!controller.signal.aborted) suggestions.value = products || []
    }),
    fetchTopLevelCategories().then((categories) => {
      if (controller.signal.aborted) return
      categorySuggestions.value = collectCategorySuggestions(categories, q)
      // Categories are inserted above products. Keep Enter on the same product.
      if (highlightIndex.value >= 0) highlightIndex.value += categorySuggestions.value.length
    }),
  ])
  if (suggestAbort === controller) {
    suggestAbort = null
    isLoading.value = false
  }
}

watch(highlightIndex, (index) => {
  if (index >= 0 && highlightFromKeyboard) {
    document.getElementById(optionId(index))?.scrollIntoView({ block: 'nearest' })
  }
}, { flush: 'post' })

function moveHighlight(dir: number) {
  if (totalOptions.value === 0) return
  if (!showDropdown.value) {
    // First arrow press re-opens the list the user closed with Escape
    showDropdown.value = true
    return
  }
  const current = highlightIndex.value < 0 && dir < 0 ? 0 : highlightIndex.value
  highlightIndex.value = (current + dir + totalOptions.value) % totalOptions.value
  highlightFromKeyboard = true
}

function hoverOption(index: number) {
  highlightIndex.value = index
  highlightFromKeyboard = false
}

function handleSearch() {
  // Only a visible option chosen with the arrow keys may take over Enter
  const highlighted = isDropdownVisible.value && highlightFromKeyboard ? highlightIndex.value : -1
  cancelPendingSuggestions()
  closeDropdown()

  if (highlighted >= 0) {
    const catLen = categorySuggestions.value.length
    if (highlighted < catLen) {
      const selectedCategory = categorySuggestions.value[highlighted]
      if (selectedCategory) selectCategory(selectedCategory)
    }
    else {
      const selectedSuggestion = suggestions.value[highlighted - catLen]
      if (selectedSuggestion) selectSuggestion(selectedSuggestion)
    }
    return
  }
  // An empty submit is still emitted: callers send the user to the category browser
  emit('search', query.value.trim())
}

function recordDirectSelection(raw: string) {
  const text = raw.trim()
  const submissionId = text ? createSearchSubmissionId() : undefined
  if (!submissionId) return
  void $fetch(`${apiBase}/api/Product/search/selection`, {
    method: 'POST',
    body: { submissionId, query: text },
    retry: 1,
    keepalive: true,
  }).catch(() => undefined)
}

function selectSuggestion(s: ProductSuggestion) {
  cancelPendingSuggestions()
  showDropdown.value = false
  const typed = query.value
  query.value = s.text
  if (s.seoId) {
    recordDirectSelection(typed)
    navigateTo(localePath(`/product/${s.seoId}`))
  }
  else {
    emit('search', s.text)
  }
}

function selectCategory(cat: CategorySuggestion) {
  recordDirectSelection(query.value)
  cancelPendingSuggestions()
  showDropdown.value = false
  query.value = ''
  emit('selectCategory', cat.slug)
}

function categoryLabel(category: string): string | null {
  const label = slugToLabel.value[category]
  if (label) return label
  // Bare taxonomy ids ("267") mean nothing to users
  return /^\d+(?:,\s*\d+)*$/.test(category) ? null : category
}

function collectCategorySuggestions(categories: UnifiedCategory[], searchTerm: string): CategorySuggestion[] {
  const normalizedSearch = normalizeSearchText(searchTerm)
  if (!normalizedSearch) return []

  const matches: CategorySuggestion[] = []

  function visit(nodes: UnifiedCategory[], parentLabels: string[]) {
    for (const category of nodes) {
      if (matches.length === 4) return
      const label = category.label || ''
      const path = [...parentLabels, label]
      if (normalizeSearchText(path.join(' ')).includes(normalizedSearch)) {
        matches.push({ label, slug: category.slug, path: parentLabels.join(' / ') })
      }
      if (category.subCategories) visit(category.subCategories, path)
    }
  }

  visit(categories, [])
  return matches
}

function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function formatPrice(price: number) {
  return priceFormatter.value.format(price)
}

const priceFormatter = computed(() => new Intl.NumberFormat(locale.value === 'de' ? 'de-DE' : 'en-US', { style: 'currency', currency: 'EUR' }))
onUnmounted(cancelPendingSuggestions)
</script>
