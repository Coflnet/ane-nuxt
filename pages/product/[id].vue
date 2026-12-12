<template>
  <div class="container mx-auto px-0 py-2 sm:px-4 sm:py-8">
    <div
      v-if="loading"
      class="flex items-center justify-center min-h-[50vh]"
      role="status"
      :aria-label="$t('loading')"
    >
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
    </div>

    <div
      v-else-if="product"
      class="max-w-7xl mx-auto"
    >
      <!-- Breadcrumb -->
      <nav class="flex flex-wrap text-sm text-slate-400 mb-6">
        <NuxtLink
          :to="localePath('/')"
          class="hover:text-blue-400"
        >
          {{ $t('nav.home') }}
        </NuxtLink>
        <span class="mx-2">/</span>
        <NuxtLink
          to="/search"
          class="hover:text-blue-400"
        >
          {{ $t('nav.search') }}
        </NuxtLink>
        <span
          v-if="product.categories && product.categories.length > 0 && product.categories[0] !== 'general' && !/^[\d,\s]+$/.test(product.categories[0] ?? '')"
          class="mx-2"
        >/</span>
        <NuxtLink
          v-if="product.categories && product.categories.length > 0 && product.categories[0] !== 'general' && !/^[\d,\s]+$/.test(product.categories[0] ?? '')"
          :to="localePath(`/search?category=${encodeURIComponent(product.categories[0] ?? '')}`)"
          class="hover:text-blue-400"
        >{{ localizeCategory(product.categories[0] ?? '') }}</NuxtLink>
        <span class="mx-2">/</span>
        <span class="text-slate-200 truncate">{{ product.name }}</span>
      </nav>

      <!-- Empty game case: not the game itself -->
      <div
        v-if="isCasePage"
        class="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-wrap items-center gap-x-4 gap-y-2"
        role="note"
        data-testid="case-page-marker"
      >
        <Icon
          name="tabler:alert-triangle"
          class="w-6 h-6 text-amber-400 shrink-0"
        />
        <p class="text-amber-200 font-semibold text-lg">
          {{ $t('product.relations.emptyCaseNotice') }}
        </p>
        <NuxtLink
          v-if="gamePageId"
          :to="localePath(`/product/${gamePageId}`)"
          class="ml-auto text-sm font-medium text-blue-300 hover:text-blue-200 underline"
          data-testid="case-page-game-link"
        >
          {{ $t('product.relations.goToGame') }}<template v-if="relations?.caseOf?.name">
            : {{ relations.caseOf.name }}
          </template>
        </NuxtLink>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        <!-- Main Image -->
        <div class="lg:col-span-1">
          <div class="aspect-square bg-slate-800 rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/5 p-4">
            <NuxtImg
              v-if="productImageUrl"
              ref="mainImage"
              :src="productImageUrl"
              referrerpolicy="no-referrer"
              class="w-full h-full object-contain"
              @error="onProductImageError"
            />
            <div
              v-else
              class="w-full h-full flex items-center justify-center text-slate-600"
            >
              <Icon
                name="tabler:photo"
                class="w-20 h-20"
              />
            </div>
          </div>
        </div>

        <!-- Details -->
        <div class="lg:col-span-2">
          <div class="flex flex-wrap gap-2 mb-4">
            <span
              v-if="product.brand"
              class="px-3 py-1 rounded-full bg-slate-800 text-xs font-medium text-blue-400 border border-slate-700"
            >
              {{ product.brand }}
            </span>
            <span
              v-if="product.model && product.model !== 'unknown' && product.model.toLowerCase() !== 'nicht angegeben' && product.model.toLowerCase() !== 'nichtangegeben'"
              class="px-3 py-1 rounded-full bg-slate-800 text-xs font-medium text-slate-400 border border-slate-700"
            >
              {{ product.model }}
            </span>
            <span
              v-if="product.condition && product.condition !== 'unknown'"
              class="px-3 py-1 rounded-full text-xs font-medium"
              :class="conditionClass(product.condition)"
            >
              {{ formatCondition(product.condition) }}
            </span>
            <span
              v-for="cat in (product.categories || []).filter(c => c !== 'general' && !/^[\d,\s]+$/.test(c))"
              :key="cat"
              class="px-3 py-1 rounded-full bg-slate-800 text-xs font-medium text-cyan-400 border border-slate-700"
            >
              {{ localizeCategory(cat) }}
            </span>
          </div>

          <h1 class="text-4xl font-bold text-white mb-4 leading-tight">
            {{ isCasePage ? caseTitle(product.name ?? '', relations?.localizedNames, locale) : product.name }}
          </h1>
          <p
            v-if="nameSubtitle"
            class="text-slate-400 text-lg -mt-2 mb-4"
            data-testid="localized-subtitle"
          >
            {{ nameSubtitle }}
          </p>

          <!-- Related pages: not merged variants, always labelled -->
          <div
            v-if="relations && (relations.casePages.length > 0 || relations.editions.length > 0)"
            class="mb-6 space-y-3"
          >
            <p
              v-if="relations.casePages.length > 0"
              class="text-sm text-slate-300"
              data-testid="game-case-links"
            >
              <span class="text-amber-300 font-medium">{{ $t('product.relations.emptyCaseForGame') }}:</span>
              <NuxtLink
                v-for="(page, index) in relations.casePages"
                :key="page.id"
                :to="localePath(`/product/${page.id}`)"
                class="ml-2 text-blue-400 hover:text-blue-300 underline"
              >{{ caseTitle(page.name, null, locale) }}<span v-if="index < relations.casePages.length - 1">,</span></NuxtLink>
            </p>
            <div
              v-if="relations.editions.length > 0"
              data-testid="language-editions"
            >
              <h2 class="text-sm font-semibold text-slate-300 mb-2">
                {{ $t('product.relations.otherEditions') }}
              </h2>
              <ul class="flex flex-wrap gap-2">
                <li
                  v-for="edition in relations.editions"
                  :key="edition.id"
                >
                  <NuxtLink
                    :to="localePath(`/product/${edition.id}`)"
                    class="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-800 border border-slate-700 text-sm text-slate-200 hover:border-blue-500"
                  >
                    <span
                      v-if="editionLanguageLabel(edition.language)"
                      class="text-xs font-semibold text-blue-400"
                    >{{ editionLanguageLabel(edition.language) }}</span>
                    <span>{{ edition.name }}</span>
                  </NuxtLink>
                </li>
              </ul>
            </div>
          </div>

          <p
            v-if="product.description && product.description !== product.name"
            class="text-slate-400 text-lg mb-6 leading-relaxed max-w-3xl"
          >
            {{ product.description }}
          </p>

          <p
            v-if="isUnidentifiedMediaPage"
            class="mb-6 text-sm text-amber-300"
            data-testid="unidentified-media-notice"
          >
            {{ $t('product.unidentifiedMediaNotice') }}
          </p>
          <p
            v-if="isBroadProductGroup && !isUnidentifiedMediaPage"
            class="mb-6 text-sm text-amber-300"
            data-testid="broad-product-price-hint"
          >
            {{ $t('unspecificGroupPriceHint') }}
          </p>

          <!-- Price Stats -->
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div
              v-if="!isBroadProductGroup"
              class="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50"
            >
              <div class="text-slate-500 text-xs uppercase font-bold mb-1">
                {{ $t('product.averagePrice') }}
              </div>
              <div class="text-xl font-bold text-white">
                ~{{ formatPrice(product.avgPrice) }}
              </div>
            </div>
            <div
              v-if="!isBroadProductGroup"
              class="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50"
            >
              <div class="text-slate-500 text-xs uppercase font-bold mb-1">
                {{ $t('product.priceRange') }}
              </div>
              <div class="text-sm font-bold text-white">
                {{ formatPrice(product.minPrice) }} - {{ formatPrice(product.maxPrice) }}
              </div>
            </div>
            <div class="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
              <div class="text-slate-500 text-xs uppercase font-bold mb-1">
                {{ $t('product.available') }}
              </div>
              <div
                class="text-xl font-bold"
                :class="product.hasActiveOffers === false ? 'text-slate-400' : 'text-green-400'"
              >
                <template v-if="product.hasActiveOffers === false">
                  {{ $t('product.noOffers.shortLabel') }}
                </template>
                <template v-else>
                  {{ $t('product.offersCount', { count: availableOfferCount }) }}
                </template>
              </div>
            </div>
            <div
              v-if="recordedCurrency && priceStats && (priceStats.daysOfData ?? 0) > 1"
              class="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50"
            >
              <div class="text-slate-500 text-xs uppercase font-bold mb-1">
                {{ $t('product.trend') }} ({{ priceStats.daysOfData }}d)
              </div>
              <div
                class="text-xl font-bold"
                :class="(priceStats.trendPercent || 0) >= 0 ? 'text-red-400' : 'text-green-400'"
              >
                {{ (priceStats.trendPercent || 0) >= 0 ? '+' : '' }}{{ priceStats.trendPercent?.toFixed(1) }}%
              </div>
            </div>
          </div>

          <!-- Attributes Section -->
          <div class="mb-6">
            <h3 class="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Icon
                name="tabler:info-circle"
                class="w-5 h-5 text-blue-400"
              />
              {{ $t('product.attributes.title') }}
            </h3>

            <!-- When attributes exist and have non-empty values -->
            <div
              v-if="hasAttributes"
              class="grid grid-cols-1 md:grid-cols-2 gap-3"
            >
              <div
                v-for="(value, key) in filteredAttributes"
                :key="key"
                class="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-lg border border-slate-700/50 p-4 transition-all duration-200 block"
              >
                <div class="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                  {{ localizeAttrKey(String(key)) }}
                </div>
                <div class="text-sm text-white font-medium flex items-center gap-2">
                  <Icon
                    name="tabler:point-filled"
                    class="w-3 h-3 text-blue-400 flex-shrink-0"
                  />
                  <select
                    v-if="attributeOptions[key] && attributeOptions[key].length > 1"
                    class="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent w-full"
                    @change="handleAttributeChange"
                  >
                    <option
                      v-for="opt in attributeOptions[key]"
                      :key="opt.productId"
                      :value="opt.productId"
                      :selected="opt.value === String(value)"
                    >
                      {{ localizeAttrValue(String(key), opt.value) }}
                    </option>
                  </select>
                  <span
                    v-else
                    class="min-w-0 [overflow-wrap:anywhere]"
                  >{{ localizeAttrValue(String(key), String(value)) }}</span>
                </div>
              </div>
            </div>

            <!-- Fallback when attributes missing or empty -->
            <div
              v-else
              class="bg-slate-800/50 rounded-lg border border-slate-700/50 p-4 text-slate-400"
            >
              <div class="flex items-center gap-3">
                <Icon
                  name="tabler:help-circle"
                  class="w-5 h-5 text-slate-400"
                />
                <div>
                  <div class="text-sm font-medium text-white">
                    {{ $t('product.attributes.unknown_title') }}
                  </div>
                  <div class="text-xs text-slate-400">
                    {{ $t('product.attributes.unknown_description') }}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Report Product Button -->
          <button
            class="flex items-center gap-2 text-slate-400 hover:text-red-400 transition-colors text-sm"
            @click="showProductReportDialog = true"
          >
            <Icon
              name="tabler:flag"
              class="w-4 h-4"
            />
            {{ $t('product.reportIssue') }}
          </button>
        </div>
      </div>

      <!-- Price History Chart -->
      <div
        id="price-history"
        class="scroll-mt-24 bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-xl mb-8"
      >
        <div class="p-6 border-b border-slate-800">
          <h2 class="text-2xl font-bold text-white">
            {{ $t(isUnidentifiedMediaPage ? 'product.mediaHistoryTitle' : isBroadProductGroup ? 'product.broadHistoryTitle' : 'product.priceHistoryTitle') }}
          </h2>
          <p
            v-if="isBroadProductGroup"
            class="mt-3 text-sm text-amber-300"
            data-testid="broad-product-history-hint"
          >
            {{ $t(isUnidentifiedMediaPage ? 'product.mediaHistoryHint' : 'product.broadHistoryHint') }}
          </p>
          <label class="block text-sm text-slate-300 mt-3">
            {{ $t('product.historyWindow') }}
            <select
              :value="historyDays"
              class="ml-2 bg-slate-800 border border-slate-600 rounded-lg px-3 py-2"
              data-testid="history-window"
              @change="setHistoryDays(($event.target as HTMLSelectElement).value)"
            >
              <option
                v-for="days in HISTORY_WINDOWS"
                :key="days"
                :value="days"
                :selected="days === historyDays"
              >
                {{ $t('product.historyWindowDays', { days }) }}
              </option>
            </select>
          </label>
          <label class="block text-sm text-slate-300 mt-3">
            {{ $t('product.historyCurrency') }}
            <select
              :value="selectedHistoryCurrency"
              :disabled="!historyCurrencyOptions.length"
              class="ml-2 bg-slate-800 border border-slate-600 rounded-lg px-3 py-2"
              data-testid="history-currency"
              @change="setHistoryCurrency(($event.target as HTMLSelectElement).value)"
            >
              <option
                v-if="!historyCurrencyOptions.length"
                value=""
              >{{ $t('unknownCurrency') }}</option>
              <option
                v-for="currency in historyCurrencyOptions"
                :key="currency"
                :value="currency"
                :selected="currency === selectedHistoryCurrency"
              >{{ currency }}</option>
            </select>
          </label>
          <p
            v-if="historyLoading"
            class="text-sm text-slate-400 mt-3"
            role="status"
          >
            {{ $t('product.historyLoading') }}
          </p>
          <div
            v-else-if="historyError"
            class="text-sm text-red-400 mt-3"
            role="alert"
          >
            {{ $t('product.historyError') }}
            <button
              type="button"
              class="underline ml-2"
              @click="refreshHistory()"
            >
              {{ $t('retry') }}
            </button>
          </div>
          <p
            v-else-if="!rawPriceHistory.length"
            class="text-sm text-slate-400 mt-3"
          >
            {{ $t('product.historyEmpty') }}
          </p>
          <p
            v-else-if="!priceHistory.length"
            class="text-sm text-slate-400 mt-3"
          >
            {{ $t('product.historyNoComparableCurrency') }}
          </p>
          <p
            v-if="!isBroadProductGroup && priceHistory.length"
            class="text-sm text-slate-400 mt-1"
          >
            {{ $t('product.priceHistoryDays', { days: priceHistory.length }) }}
          </p>
          <p
            v-if="priceHistory.length"
            class="text-sm text-slate-400 mt-2"
          >
            {{ formatDate(priceHistory[0]?.date) }} – {{ formatDate(priceHistory.at(-1)?.date) }}
          </p>
          <p
            v-if="priceHistory.length && priceStats?.medianPrice != null && priceStats.dataPoints"
            class="text-white mt-3"
          >
            {{ $t('product.historicalMedian') }}: ~{{ formatRecordedPrice(priceStats.medianPrice || 0) }}
            <span class="text-sm text-slate-400"> · {{ $t('product.historySamples', { count: priceStats.dataPoints }) }}</span>
          </p>
          <p
            v-if="!isUnidentifiedMediaPage"
            class="text-sm text-slate-400 mt-2"
          >
            {{ $t('product.historyAskingContext') }}
          </p>
          <p
            v-if="excludedHistoryRows"
            class="text-sm text-slate-400 mt-2"
          >
            {{ $t('product.historyExcludedCurrencies', { count: excludedHistoryRows }) }}
          </p>
        </div>
        <details
          v-if="priceHistory.length"
          class="p-6"
          data-testid="history-daily-details"
        >
          <summary class="cursor-pointer text-blue-300">
            {{ $t(isUnidentifiedMediaPage ? 'product.mediaHistoryRecords' : isBroadProductGroup ? 'product.broadHistoryRecords' : 'product.historyDailySnapshots') }}
          </summary>
          <div class="overflow-x-auto mt-4">
            <table
              class="w-full text-sm text-left whitespace-nowrap"
              data-testid="history-daily-table"
            >
              <caption class="sr-only">
                {{ $t(isUnidentifiedMediaPage ? 'product.mediaHistoryRecords' : isBroadProductGroup ? 'product.broadHistoryRecords' : 'product.historyDailySnapshots') }} ({{ recordedCurrency }})
              </caption>
              <thead class="text-slate-300">
                <tr>
                  <th
                    v-for="key in ['historyDate', 'historyDailyMedian', 'historyMinimum', 'historyMaximum', 'historySampleCount']"
                    :key="key"
                    scope="col"
                    class="px-3 py-2"
                  >
                    {{ $t(`product.${key}`) }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="point in priceHistory"
                  :key="point.date"
                  class="border-t border-slate-700 text-slate-200"
                >
                  <th
                    scope="row"
                    class="px-3 py-2 font-normal"
                  >
                    <time :datetime="point.date">{{ formatDate(point.date) }}</time>
                  </th>
                  <td class="px-3 py-2">
                    {{ formatRecordedPrice(point.medianPrice) }}
                  </td>
                  <td class="px-3 py-2">
                    {{ formatRecordedPrice(point.minPrice) }}
                  </td>
                  <td class="px-3 py-2">
                    {{ formatRecordedPrice(point.maxPrice) }}
                  </td>
                  <td class="px-3 py-2">
                    {{ point.sampleCount }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </details>
        <div
          v-if="!isBroadProductGroup && priceHistory.length > 1"
          class="p-6"
        >
          <div class="relative h-64">
            <svg
              class="w-full h-full"
              :viewBox="`0 0 ${chartWidth} ${chartHeight}`"
              preserveAspectRatio="none"
            >
              <!-- Grid lines -->
              <line
                v-for="i in 4"
                :key="`grid-${i}`"
                :x1="chartPadding"
                :y1="chartPadding + (i - 1) * (chartInnerHeight / 3)"
                :x2="chartWidth - chartPadding"
                :y2="chartPadding + (i - 1) * (chartInnerHeight / 3)"
                stroke="#334155"
                stroke-width="1"
                stroke-dasharray="4,4"
              />
              <!-- Price area fill -->
              <path
                :d="areaPath"
                fill="url(#priceGradient)"
                opacity="0.3"
              />
              <!-- Median price line -->
              <path
                :d="medianLinePath"
                fill="none"
                stroke="#3b82f6"
                stroke-width="2"
                stroke-linejoin="round"
              />
              <!-- Min-Max range area -->
              <path
                :d="rangePath"
                fill="#3b82f6"
                opacity="0.1"
              />
              <defs>
                <linearGradient
                  id="priceGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stop-color="#3b82f6"
                    stop-opacity="0.4"
                  />
                  <stop
                    offset="100%"
                    stop-color="#3b82f6"
                    stop-opacity="0"
                  />
                </linearGradient>
              </defs>
            </svg>
            <!-- Y-axis labels -->
            <div class="absolute top-0 left-0 h-full flex flex-col justify-between py-2 text-xs text-slate-500 pointer-events-none">
              <span>{{ formatRecordedPrice(chartMaxPrice) }}</span>
              <span>{{ formatRecordedPrice((chartMaxPrice + chartMinPrice) / 2) }}</span>
              <span>{{ formatRecordedPrice(chartMinPrice) }}</span>
            </div>
            <!-- X-axis labels -->
            <div class="absolute bottom-0 left-12 right-4 flex justify-between text-xs text-slate-500 pointer-events-none">
              <span>{{ formatDate(priceHistory[0]?.date) }}</span>
              <span>{{ formatDate(priceHistory[priceHistory.length - 1]?.date) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- No Offers: alternatives + notify, so the page is never a dead end -->
      <div
        v-if="showAlternatives"
        class="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-xl"
      >
        <div class="p-6 border-b border-slate-800 flex flex-wrap gap-3 justify-between items-center">
          <div>
            <h2 class="text-2xl font-bold text-white">
              {{ $t('product.noOffers.title') }}
            </h2>
            <p
              v-if="alternatives.length > 0"
              class="text-sm text-slate-400 mt-1"
            >
              {{ $t('product.noOffers.similarProducts') }}
            </p>
          </div>
          <NuxtLink
            v-if="notifyFilterHref"
            :to="notifyFilterHref"
            class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-400 hover:text-blue-300 border border-blue-500/30 hover:border-blue-500/50 rounded-lg transition-colors"
          >
            <Icon
              name="tabler:bell-plus"
              class="w-4 h-4"
            />
            {{ $t('product.notifyMe') }}
          </NuxtLink>
        </div>

        <div
          v-if="alternatives.length > 0"
          class="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <NuxtLink
            v-for="alt in alternatives"
            :key="alt.id ?? undefined"
            :to="localePath(`/product/${alt.id}`)"
            class="bg-slate-800/50 rounded-xl border border-slate-700/50 p-4 hover:border-blue-500/50 transition-colors group"
          >
            <div class="aspect-square bg-slate-900 rounded-lg overflow-hidden mb-3 relative">
              <ProductImage
                :src="alt.imageUrl"
                :alt="alt.name ?? ''"
                image-class="w-full h-full object-contain"
                icon-class="w-10 h-10"
              />
              <span class="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-slate-900/80 text-[11px] font-medium text-cyan-400 border border-slate-700">
                {{ $t(alternativeReasonLabelKey(alt.reason)) }}
              </span>
            </div>
            <h3 class="text-sm font-medium text-white truncate group-hover:text-blue-400 transition-colors">
              {{ alt.name }}
            </h3>
            <p
              v-if="(alt.minPrice ?? alt.avgPrice) && (!alt.isCatchAll || isIndividualOffer(alt))"
              class="text-sm text-emerald-400 mt-1"
            >
              {{ $t('product.noOffers.priceFrom', { price: formatPrice(alt.minPrice ?? alt.avgPrice) }) }}
            </p>
            <p class="text-xs text-slate-500 mt-1">
              {{ $t('product.offersCount', { count: alt.listingCount ?? 0 }) }}
            </p>
          </NuxtLink>
        </div>

        <div
          v-else
          class="p-6"
        >
          <p class="text-sm text-slate-400 mb-3">
            {{ $t('product.noOffers.noAlternatives') }}
          </p>
          <NuxtLink
            v-if="categoryFallbackHref && categoryFallbackLabel"
            :to="categoryFallbackHref"
            class="text-blue-400 hover:text-blue-300 hover:underline text-sm font-medium"
          >
            {{ $t('product.noOffers.browseCategory', { category: categoryFallbackLabel }) }}
          </NuxtLink>
        </div>
      </div>

      <!-- Listings Section -->
      <div
        v-else
        class="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-xl"
      >
        <div class="p-6 border-b border-slate-800 flex flex-wrap gap-3 justify-between items-center">
          <div>
            <h2 class="text-2xl font-bold text-white">
              {{ $t('product.availableOffers') }}
            </h2>
            <p
              v-if="product.isCatchAll"
              class="text-sm text-slate-400 mt-1"
              data-testid="catch-all-hint"
            >
              {{ $t('product.catchAllHint') }}
            </p>
          </div>
          <NuxtLink
            v-if="notifyFilterHref"
            :to="notifyFilterHref"
            class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-400 hover:text-blue-300 border border-blue-500/30 hover:border-blue-500/50 rounded-lg transition-colors"
          >
            <Icon
              name="tabler:bell-plus"
              class="w-4 h-4"
            />
            {{ $t('product.notifyMe') }}
          </NuxtLink>
        </div>

        <ProductOfferFilters
          :state="offerFilter"
          :country="myCountry"
          :facets="offerFacets"
          :loading="matchesLoading"
          :zip-error="zipError"
          @change="onOfferFilterChange"
          @country="setMyCountry"
        />

        <div
          :class="{ 'opacity-60 transition-opacity': matchesLoading }"
          :aria-busy="matchesLoading"
        >
          <ProductListingTable
            :listings="matches"
            :product-id="productId"
            :notify-url="notifyFilterHref"
            :has-active-filter="offerFilterActive"
            :show-distance="offerFilterNearby"
            @listing-unavailable="handleListingUnavailable"
            @refresh-listings="loadMatches(false, true)"
          />
        </div>

        <div
          v-if="offerFilterActive && matches.length === 0 && !matchesLoading && matchesLoaded && !matchesError && !zipError"
          class="p-8 text-center"
          data-testid="offer-filter-empty"
        >
          <p class="text-lg font-semibold text-slate-200 mb-1">
            {{ $t('product.filters.empty.title') }}
          </p>
          <p class="text-sm text-slate-400 mb-4">
            {{ offerFilterNearby ? $t('product.filters.empty.nearby', { km: offerFilter.maxDistance }) : $t('product.filters.empty.other') }}
          </p>
          <div class="flex flex-wrap justify-center gap-3">
            <NuxtLink
              :to="similarSearchHref"
              class="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <Icon
                name="tabler:search"
                class="w-4 h-4"
              />
              {{ offerFilterNearby ? $t('product.filters.empty.similarNearby') : $t('product.filters.empty.similar') }}
            </NuxtLink>
            <button
              type="button"
              class="px-5 py-2.5 text-sm font-medium text-blue-400 hover:text-blue-300 border border-blue-500/30 hover:border-blue-500/50 rounded-lg transition-colors"
              @click="onOfferFilterChange(emptyOfferFilter())"
            >
              {{ $t('product.filters.empty.showAll') }}
            </button>
          </div>
        </div>

        <div
          v-if="matchesHasMore || matchesError || matchesLoading"
          class="p-4 bg-slate-800/30 text-center"
        >
          <p
            v-if="matchesError"
            role="alert"
            class="text-sm text-red-300 mb-2"
          >
            {{ $t('searchFailed') }}
          </p>
          <button
            class="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 text-blue-400 hover:text-blue-300 text-sm font-medium disabled:opacity-50"
            data-testid="load-more-offers"
            :disabled="matchesLoading"
            @click="loadMatches(matchesError !== 'initial')"
          >
            {{ matchesLoading ? $t('loading') : matchesError ? $t('retry') : $t('product.loadMore') }}
          </button>
        </div>
      </div>

      <ProductShopReference
        v-if="!isUnidentifiedMediaPage"
        :key="productId"
        :product-id="productId"
        :offers="matches"
      />

      <!-- Related Products -->
      <div
        v-if="!isUnidentifiedMediaPage && relatedProducts.length > 0"
        class="mt-8"
      >
        <h2 class="text-2xl font-bold text-white mb-4">
          {{ $t('product.relatedProducts', 'Related Products') }}
        </h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          <NuxtLink
            v-for="rp in relatedProducts.slice(0, 5)"
            :key="rp.id ?? undefined"
            :to="localePath(`/product/${rp.id}`)"
            class="bg-slate-900 rounded-xl border border-slate-800 p-4 hover:border-blue-500/50 transition-colors group"
          >
            <div class="aspect-square bg-slate-800 rounded-lg overflow-hidden mb-3">
              <ProductImage
                :src="rp.imageUrl"
                image-class="w-full h-full object-contain"
                icon-class="w-10 h-10"
              />
            </div>
            <h3 class="text-sm font-medium text-white truncate group-hover:text-blue-400 transition-colors">
              {{ rp.name }}
            </h3>
            <p
              v-if="rp.avgPrice && (!rp.isCatchAll || isIndividualOffer(rp))"
              class="text-sm text-emerald-400 mt-1"
            >
              {{ formatPrice(rp.avgPrice) }}
            </p>
            <p class="text-xs text-slate-500 mt-1">
              {{ rp.listingCount }} {{ $t('product.listings', 'listings') }}
            </p>
          </NuxtLink>
        </div>
      </div>

      <section
        v-if="stylesEligible && (stylesLoading || similarStyles.length || stylesError)"
        class="mt-8"
      >
        <h2 class="text-2xl font-bold text-white mb-4">
          {{ $t('product.similarStyles') }}
        </h2>
        <p
          v-if="stylesLoading"
          role="status"
          class="text-slate-400"
        >
          {{ $t('loading') }}
        </p>
        <div
          v-else-if="similarStyles.length"
          class="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <NuxtLink
            v-for="style in similarStyles"
            :key="style.id ?? undefined"
            :to="{ path: localePath(`/product/${style.id}`), query: buildOfferFilterQuery(offerFilter) }"
            class="bg-slate-900 rounded-xl border border-slate-800 p-4"
          >
            <ProductImage
              :src="style.imageUrl"
              :alt="style.name ?? ''"
              image-class="w-full h-40 object-contain"
            />
            <p class="text-white mt-2">{{ style.name }}</p>
            <p class="text-sm text-slate-400">{{ $t('product.similarStyleHint') }}</p>
          </NuxtLink>
        </div>
        <div
          v-else-if="stylesError"
          role="status"
          class="text-slate-400"
        >
          <p>{{ $t('product.similarStylesFailed') }}</p>
          <button
            type="button"
            class="mt-2 text-blue-400"
            @click="loadSimilarStyles"
          >
            {{ $t('retry') }}
          </button>
        </div>
      </section>

      <!-- SEO Description -->
      <div class="mt-8 bg-slate-900/50 rounded-xl border border-slate-800 p-6 space-y-4">
        <p class="text-sm text-slate-400 leading-relaxed">
          {{ productDescription }}
        </p>
        <p class="text-sm text-slate-400 leading-relaxed">
          {{ $t('product.seo.howItWorks') }}
        </p>
        <p class="text-sm text-slate-400 leading-relaxed">
          {{ $t('product.seo.priceComparison', { name: product.name }) }}
        </p>
        <p class="text-sm text-slate-400 leading-relaxed">
          {{ $t('product.seo.disclaimer') }}
        </p>
      </div>

      <!-- Product Report Dialog -->
      <Teleport to="body">
        <div
          v-if="showProductReportDialog"
          class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          @click.self="showProductReportDialog = false"
        >
          <div class="bg-slate-800 rounded-xl p-6 max-w-md w-full mx-4 shadow-2xl border border-slate-700">
            <h3 class="text-lg font-bold text-white mb-4">
              {{ $t('product.report.title') }}
            </h3>
            <p class="text-slate-400 text-sm mb-4">
              {{ $t('product.report.prompt') }}
            </p>

            <div class="space-y-2 mb-4">
              <label
                v-for="issue in productIssueTypes"
                :key="issue.value"
                class="flex items-center gap-3 p-3 rounded-lg cursor-pointer hover:bg-slate-700/50 transition-colors"
                :class="{ 'bg-slate-700': selectedProductIssueType === issue.value }"
              >
                <input
                  v-model="selectedProductIssueType"
                  type="radio"
                  :value="issue.value"
                  class="text-blue-500 focus:ring-blue-500"
                >
                <span class="text-slate-200">{{ $t(`product.report.issue.${issue.value}`) }}</span>
              </label>
            </div>

            <div class="mb-4">
              <label class="block text-slate-400 text-sm mb-2">
                {{ $t('product.report.detailsLabel') }}
              </label>
              <textarea
                v-model="productReportDescription"
                class="w-full bg-slate-900 border border-slate-600 rounded-lg p-3 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows="3"
                :placeholder="$t('product.report.detailsPlaceholder')"
              />
            </div>

            <div class="flex gap-3 justify-end">
              <button
                class="px-4 py-2 text-slate-400 hover:text-white transition-colors"
                @click="showProductReportDialog = false"
              >
                {{ $t('cancel') }}
              </button>
              <button
                class="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
                :disabled="!selectedProductIssueType || submittingProductReport"
                @click="submitProductReport"
              >
                <span v-if="submittingProductReport">{{ $t('product.report.submitting') }}</span>
                <span v-else>{{ $t('product.report.submit') }}</span>
              </button>
            </div>
          </div>
        </div>
      </Teleport>
    </div>

    <div
      v-else
      class="text-center py-20"
    >
      <h2
        class="text-2xl text-slate-400"
        :role="productLoadFailed ? 'alert' : undefined"
      >
        {{ $t(productLoadFailed ? 'product.loadError' : 'product.notFound') }}
      </h2>
      <div class="mt-4 flex flex-wrap items-center justify-center gap-4">
        <button
          v-if="productLoadFailed"
          type="button"
          class="rounded-lg bg-blue-700 px-4 py-2 text-white hover:bg-blue-600"
          @click="refreshProduct()"
        >
          {{ $t('retry') }}
        </button>
        <NuxtLink
          :to="localePath('/')"
          class="text-blue-500 hover:underline"
        >
          {{ $t('nav.home') }}
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { hasClothingStyleReference } from '~/utils/productStyles'
import { getProduct, reportProductIssue, getPriceHistory, getPriceStats } from '~/src/api-client'
import type { ModelsIssueType as IssueType, ModelsProductMatch as ProductMatch, PricePoint, ServicesPriceHistoryStats as PriceHistoryStats } from '~/src/api-client/types.gen'
import ProductListingTable from '~/components/product/ProductListingTable.vue'
import ProductOfferFilters from '~/components/product/OfferFilters.vue'
import { useI18n } from 'vue-i18n'
import { useUserStore } from '~/stores/user'
import { useOfferCountry } from '~/composable/useOfferCountry'
import { listingIdentityKey } from '~/utils/listingIdentity'
import { buildProductResourceUrl } from '~/utils/productApiUrl'
import { buildNotifyFilterUrl } from '~/utils/notifyFilterUrl'
import { isIndividualOffer, isUnidentifiedMediaOffer } from '~/utils/searchCurrency'
import { formatHistoryPrice, historyCurrencies, chooseHistoryCurrency, selectHistoryCurrency, parseHistoryCurrency, historyTimeFraction, HISTORY_WINDOWS, parseHistoryDays } from '~/utils/priceHistory'
import {
  caseOfId,
  caseTitle,
  editionLanguageLabel,
  fetchProductRelations,
  isGameCaseProduct,
  localizedSubtitle,
  type ProductRelations,
} from '~/utils/productRelations'
import {
  activeQuickAction,
  buildMatchesParams,
  buildOfferFilterQuery,
  buildSimilarSearchQuery,
  emptyOfferFilter,
  extractApiErrorMessage,
  hasActiveOfferFilter,
  parseOfferFacets,
  parseOfferFilterQuery,
  type OfferFacets,
  type OfferFilterState,
  type OfferMatchExtras,
} from '~/utils/offerFilters'
import {
  alternativeReasonLabelKey,
  buildCategoryFallbackUrl,
  mostSpecificCategory,
  resolveAvailableOfferCount,
  shouldLoadAlternatives,
  type ProductAlternative,
  type ProductWithOffers,
} from '~/utils/productAlternatives'

const route = useRoute()
const productId = route.params.id as string
const router = useRouter()
const localePath = useLocalePath()
const { t, locale } = useI18n()
const userStore = useUserStore()
const API_BASE = useApiBaseUrl()

const zipCode = computed(() => (route.query.zip as string) || '')
const lat = computed(() => route.query.lat ? Number(route.query.lat) : undefined)
const lon = computed(() => route.query.lon ? Number(route.query.lon) : undefined)
const maxDistance = computed(() => route.query.max_distance ? Number(route.query.max_distance) : undefined)

// Offers filter: the state lives in the URL query so a filtered view can be shared.
const { country: myCountry, setCountry: setMyCountry } = useOfferCountry()
const offerFilter = computed<OfferFilterState>(() => parseOfferFilterQuery(route.query))
const offerFilterActive = computed(() => hasActiveOfferFilter(offerFilter.value))
const offerFilterNearby = computed(() => activeQuickAction(offerFilter.value, myCountry.value) === 'nearby')
const offerFacets = ref<OfferFacets | null>(null)
const matchesLoading = ref(false)
const matchesLoaded = ref(false)
const matchesBefore = ref<string>()
const matchesHasMore = ref(false)
const matchesError = ref<'initial' | 'more' | null>(null)
const zipError = ref('')

const similarSearchHref = computed(() =>
  localePath({ path: '/search', query: buildSimilarSearchQuery(product.value?.name ?? '', offerFilter.value) }),
)

function buildAlternativesUrl(id: string): string {
  return buildProductResourceUrl(API_BASE, id, 'alternatives', { limit: 3 })
}

// SEO-critical data: server-rendered when the backend is quick, otherwise a
// skeleton renders and the client re-fetches it after hydration. Alternatives are
// fetched here too (not in the client-only onMounted block below, unlike matches/
// related) so a product without offers still has links to alternatives in the SSR
// HTML — a product page must never be a dead end. Fetched only when the product's
// `hasActiveOffers` flag already says there are none; see shouldLoadAlternatives.
const { data: coreData, loading, error: productError, refresh: refreshProduct } = useRaceableAsyncData(
  `product-${productId}`,
  async () => {
    const productRes = await getProduct({ path: { id: productId } })
    const product = productRes as ProductWithOffers
    const alternatives = shouldLoadAlternatives(product.hasActiveOffers, null)
      ? await $fetch<ProductAlternative[]>(buildAlternativesUrl(productId)).catch(() => [])
      : []
    return {
      product,
      alternatives,
    }
  },
)

const product = computed<ProductWithOffers | null>(() => coreData.value?.product ?? null)
const productLoadFailed = computed(() => !!productError.value && productError.value.statusCode !== 404)
watch(() => product.value?.id, (id) => {
  if (import.meta.client && id && id !== productId) {
    void router.replace(localePath({ path: `/product/${encodeURIComponent(id)}`, query: route.query, hash: route.hash }))
  }
}, { immediate: true })
const historyDays = computed(() => parseHistoryDays(route.query.history_days))
function setHistoryDays(value: string) {
  void router.replace({ query: { ...route.query, history_days: String(parseHistoryDays(value)) }, hash: route.hash })
}
const requestedHistoryCurrency = computed(() => parseHistoryCurrency(route.query.history_currency) ?? parseHistoryCurrency(route.query.price_currency))
function setHistoryCurrency(value: string) {
  void router.replace({ query: { ...route.query, history_currency: value }, hash: route.hash })
}
const { data: historyData, loading: historyLoading, error: historyError, refresh: refreshHistory } = useRaceableAsyncData(
  `product-history-${productId}`,
  async () => {
    const days = historyDays.value
    const requestedCurrency = requestedHistoryCurrency.value
    const history = await getPriceHistory({ path: { id: productId }, query: { days } }) as PricePoint[]
    const currency = requestedCurrency ?? chooseHistoryCurrency(history, (product.value as (ProductWithOffers & { currency?: string }) | null)?.currency)
    const statsQuery = { days, ...(currency ? { currency } : {}) }
    const stats = await getPriceStats({ path: { id: productId }, query: statsQuery })
    return { days, requestedCurrency, currency, history, stats: stats as PriceHistoryStats }
  },
  { watch: [historyDays, requestedHistoryCurrency] },
)
// Keep the chart and summary bound to the same completed window, including navigation races.
const isUnidentifiedMediaPage = computed(() => isUnidentifiedMediaOffer(product.value))
const isBroadProductGroup = computed(() => isUnidentifiedMediaPage.value || (product.value?.isCatchAll === true && !isIndividualOffer(product.value)))
const currentHistory = computed(() => !historyLoading.value && !historyError.value && historyData.value?.days === historyDays.value && historyData.value?.requestedCurrency === requestedHistoryCurrency.value ? historyData.value : null)
const rawPriceHistory = computed(() => currentHistory.value?.history ?? [])
const recordedCurrency = computed(() => currentHistory.value?.currency ?? null)
const priceHistory = computed(() => selectHistoryCurrency(rawPriceHistory.value, recordedCurrency.value))
const historyCurrencyOptions = computed(() => [...new Set([requestedHistoryCurrency.value, ...historyCurrencies(historyData.value?.history ?? [])].filter((code): code is string => !!code))])
const selectedHistoryCurrency = computed(() => requestedHistoryCurrency.value ?? historyData.value?.currency ?? '')
const excludedHistoryRows = computed(() => rawPriceHistory.value.length - priceHistory.value.length)
const priceStats = computed<PriceHistoryStats | null>(() => {
  if (isBroadProductGroup.value) return null
  const stats = currentHistory.value?.stats
  return recordedCurrency.value && stats?.currency === recordedCurrency.value ? stats : null
})
const formatRecordedPrice = (amount: number | undefined) =>
  amount === undefined ? '—' : formatHistoryPrice(amount, recordedCurrency.value, locale.value)

// Localized names, case page link and other language editions. The endpoint exists only on a deployed
// API of this version: a 404 or any error simply leaves the section out. The case marker itself
// comes from the product attributes, so it does not depend on this request.
const relations = ref<ProductRelations | null>(null)
const isCasePage = computed(() => isGameCaseProduct(product.value))
const gamePageId = computed(() => relations.value?.caseOf?.id ?? caseOfId(product.value))
const nameSubtitle = computed(() =>
  isCasePage.value ? null : localizedSubtitle(relations.value?.localizedNames, locale.value, product.value?.name))

// Secondary, non-SEO data — always fetched on the client after mount.
const stylesEligible = computed(() => !isUnidentifiedMediaPage.value && hasClothingStyleReference(product.value))
const similarStyles = ref<ProductWithOffers[]>([])
const stylesError = ref(false)
const stylesLoading = ref(false)
let stylesRequest: AbortController | undefined
async function loadSimilarStyles() {
  stylesRequest?.abort()
  similarStyles.value = []
  stylesError.value = false
  stylesLoading.value = false
  if (!stylesEligible.value) return
  const request = new AbortController()
  stylesRequest = request
  stylesLoading.value = true
  try {
    const result = await $fetch<ProductWithOffers[]>(buildProductResourceUrl(API_BASE, productId, 'alternatives', {
      ...buildMatchesParams(offerFilter.value), mode: 'style', limit: 3,
    }), { signal: request.signal })
    if (!request.signal.aborted) similarStyles.value = result
  }
  catch { if (!request.signal.aborted) stylesError.value = true }
  finally { if (!request.signal.aborted) stylesLoading.value = false }
}
onBeforeUnmount(() => stylesRequest?.abort())
watch(() => stylesEligible.value && JSON.stringify(offerFilter.value), loadSimilarStyles)

const relatedProducts = ref<ProductWithOffers[]>([])
const matches = ref<(ProductMatch & OfferMatchExtras)[]>([])
const unavailableCount = ref(0)
const imageErrorCount = ref(0)

// Alternatives fetched client-side — only when the SSR fetch above didn't already
// handle it (hasActiveOffers wasn't known-false yet) and matches turned out empty
// anyway. `alternativesChecked` gates the section's visibility in that case so it
// appears fully formed instead of an empty shell that fills in after (no layout
// shift): see `showAlternatives` below.
const clientAlternatives = ref<ProductAlternative[]>([])
const alternativesChecked = ref(false)

const alternatives = computed<ProductAlternative[]>(() =>
  product.value?.hasActiveOffers === false ? (coreData.value?.alternatives ?? []) : clientAlternatives.value,
)

const showAlternatives = computed(() => {
  if (!product.value) return false
  if (product.value.hasActiveOffers === false) return true
  // a filtered empty list has its own empty state; alternatives are for products without any offer
  if (offerFilterActive.value) return false
  return matches.value.length === 0 && alternativesChecked.value
})

const categoryFallbackLabel = computed(() => {
  const category = mostSpecificCategory(product.value?.categories)
  return category ? localizeCategory(category) : null
})
const categoryFallbackHref = computed(() => {
  const url = buildCategoryFallbackUrl(product.value?.categories)
  return url ? localePath(url) : null
})

// Product image with fallback: try product.imageUrl first, then listing images
const productImageUrl = computed(() => {
  if (imageErrorCount.value === 0 && product.value?.imageUrl) {
    return product.value.imageUrl
  }
  // Try listing images as fallback
  const listingImages = matches.value
    .map(m => m.imageUrl)
    .filter((url): url is string => !!url && url !== product.value?.imageUrl)
  const fallbackIdx = imageErrorCount.value - 1
  return listingImages[fallbackIdx] || null
})

function onProductImageError() {
  imageErrorCount.value++
}

// An error that fired before hydration is never seen by the @error handler: a finished but empty
// main image (the marketplace listing is gone, the URL answers 404) is treated as failed on mount.
const mainImage = ref<{ $el?: Element } | null>(null)
function checkMainImageLoaded() {
  const element = mainImage.value?.$el
  if (element instanceof HTMLImageElement && element.complete && element.naturalWidth === 0 && element.currentSrc) {
    onProductImageError()
  }
}

// "Notify me about new offers" — always visible near the offers header, and the primary
// CTA inside ProductListingTable's empty state (see buildNotifyFilterUrl for the prefill).
const notifyFilterHref = computed(() => {
  if (!product.value) return null
  const { path, query } = buildNotifyFilterUrl(isBroadProductGroup.value ? { ...product.value, avgPrice: null } : product.value)
  return localePath({ path, query })
})

// Product report dialog state
const showProductReportDialog = ref(false)
const selectedProductIssueType = ref<IssueType | null>(null)
const productReportDescription = ref('')
const submittingProductReport = ref(false)

const productIssueTypes: { value: IssueType }[] = [
  { value: 'WrongCategory' },
  { value: 'Duplicate' },
  { value: 'IncorrectInformation' },
  { value: 'Spam' },
  { value: 'Other' },
]

const availableOfferCount = computed(() => resolveAvailableOfferCount({
  hasActiveOffers: product.value?.hasActiveOffers,
  matchesCount: matches.value.length,
  unavailableCount: unavailableCount.value,
  fallbackListingCount: product.value?.listingCount ?? 0,
}))

// Filter out 'condition' key from attributes (shown as top-level field)
const filteredAttributes = computed<Record<string, string>>(() => {
  const attrs = product.value?.attributes
  if (!attrs) return {}
  const result: Record<string, string> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (key.toLowerCase() === 'condition' || key === 'product_kind' || key === 'case_of' || key.toLowerCase() === 'specificity') continue
    result[key] = value
  }
  return result
})

// Determine if product.attributes contains at least one non-empty value
const hasAttributes = computed(() => {
  const attrs = filteredAttributes.value
  return Object.values(attrs).some((v) => {
    if (v === null || v === undefined) return false
    const s = String(v).trim()
    return s.length > 0
  })
})

const attributeOptions = computed(() => {
  if (!product.value?.attributes) return {}

  const options: Record<string, { value: string, productId: string }[]> = {}

  // Add current product's attributes
  for (const [key, value] of Object.entries(product.value.attributes)) {
    if (value) {
      options[key] = [{ value: String(value), productId: product.value.id! }]
    }
  }

  // Add related products' attributes
  for (const related of relatedProducts.value) {
    if (!related.attributes) continue

    for (const [key, value] of Object.entries(related.attributes)) {
      if (value && options[key]) {
        // Check if this value is already in the options for this key
        const existing = options[key].find(o => o.value === String(value))
        if (!existing) {
          options[key].push({ value: String(value), productId: related.id! })
        }
      }
    }
  }

  // Sort options by value
  for (const key in options) {
    options[key]?.sort((a, b) => {
      // Try numeric sort first
      const numA = Number.parseFloat(a.value)
      const numB = Number.parseFloat(b.value)
      if (!Number.isNaN(numA) && !Number.isNaN(numB)) {
        return numA - numB
      }
      return a.value.localeCompare(b.value)
    })
  }

  return options
})

function handleAttributeChange(event: Event) {
  const target = event.target as HTMLSelectElement
  const newProductId = target.value
  if (newProductId && newProductId !== productId) {
    router.push(localePath(`/product/${newProductId}`))
  }
}

// Chart computations
const chartWidth = 800
const chartHeight = 256
const chartPadding = 40
const chartInnerWidth = chartWidth - chartPadding * 2
const chartInnerHeight = chartHeight - chartPadding * 2

const chartMinPrice = computed(() => {
  if (!priceHistory.value.length) return 0
  return Math.floor(Math.min(...priceHistory.value.map(p => p.minPrice || p.medianPrice || 0)) * 0.95)
})

const chartMaxPrice = computed(() => {
  if (!priceHistory.value.length) return 100
  return Math.ceil(Math.max(...priceHistory.value.map(p => p.maxPrice || p.medianPrice || 0)) * 1.05)
})

function priceToY(price: number) {
  const range = chartMaxPrice.value - chartMinPrice.value
  if (range === 0) return chartPadding + chartInnerHeight / 2
  return chartPadding + chartInnerHeight - ((price - chartMinPrice.value) / range) * chartInnerHeight
}

function indexToX(index: number) {
  return chartPadding + historyTimeFraction(priceHistory.value, index) * chartInnerWidth
}

const medianLinePath = computed(() => {
  if (priceHistory.value.length < 2) return ''
  return priceHistory.value.map((p, i) => {
    const x = indexToX(i)
    const y = priceToY(p.medianPrice || 0)
    return `${i === 0 ? 'M' : 'L'}${x},${y}`
  }).join(' ')
})

const areaPath = computed(() => {
  if (priceHistory.value.length < 2) return ''
  const line = priceHistory.value.map((p, i) => {
    const x = indexToX(i)
    const y = priceToY(p.medianPrice || 0)
    return `${i === 0 ? 'M' : 'L'}${x},${y}`
  }).join(' ')
  const lastX = indexToX(priceHistory.value.length - 1)
  const firstX = indexToX(0)
  const bottom = chartPadding + chartInnerHeight
  return `${line} L${lastX},${bottom} L${firstX},${bottom} Z`
})

const rangePath = computed(() => {
  if (priceHistory.value.length < 2) return ''
  const topLine = priceHistory.value.map((p, i) => {
    const x = indexToX(i)
    const y = priceToY(p.maxPrice || p.medianPrice || 0)
    return `${i === 0 ? 'M' : 'L'}${x},${y}`
  }).join(' ')
  const bottomLine = [...priceHistory.value].reverse().map((p, i) => {
    const x = indexToX(priceHistory.value.length - 1 - i)
    const y = priceToY(p.minPrice || p.medianPrice || 0)
    return `L${x},${y}`
  }).join(' ')
  return `${topLine} ${bottomLine} Z`
})

function formatPrice(amount: number | undefined | null) {
  if (!amount) return 'N/A'
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(amount)
}

function formatDate(dateStr: string | undefined) {
  if (!dateStr) return ''
  return new Date(dateStr.slice(0, 10)).toLocaleDateString(locale.value, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

const attrKeyTranslationMap: Record<string, string> = {
  tool_type: 'attr_tool_type',
  article_number: 'attr_article_number',
  length_mm: 'attr_length_mm',
  wrench_size_mm: 'attr_wrench_size_mm',
  package_scope: 'attr_package_scope',
  product_kind: 'attr_product_type',
  media_format: 'attr_media_format',
  carburetor_designation: 'attr_carburetor_designation',
  compatibility_brands: 'attr_compatibility_brands',
  compatibility_source: 'attr_compatibility_source',
  color: 'attr_color',
  size: 'attr_size',
  brand: 'attr_brand',
  model: 'attr_model',
  material: 'attr_material',
  gender: 'attr_gender',
  style: 'attr_style',
  pattern: 'attr_pattern',
  condition: 'attr_condition',
  category: 'attr_category',
  type: 'attr_type',
  year: 'attr_year',
  weight: 'attr_weight',
  dimensions: 'attr_dimensions',
  voltage: 'attr_voltage',
  power: 'attr_power',
  capacity: 'attr_capacity',
  resolution: 'attr_resolution',
  refresh_rate: 'attr_refresh_rate',
  panel_type: 'attr_panel_type',
  storage: 'attr_storage',
  ram: 'attr_ram',
  processor: 'attr_processor',
  os: 'attr_os',
  camera: 'attr_camera',
  battery: 'attr_battery',
  screen_size: 'attr_screen_size',
  watch_case_size: 'attr_watch_case_size',
  watch_connectivity: 'attr_connectivity',
  sealed_product_type: 'attr_package_scope',
  connectivity: 'attr_connectivity',
  features: 'attr_features',
  warranty: 'attr_warranty',
  origin: 'attr_origin',
  manufacturer: 'attr_manufacturer',
  manufactureaddress: 'attr_manufacturer',
  manufacturertradename: 'attr_manufacturer',
  mileage: 'attr_mileage',
  fuel: 'attr_fuel',
  transmission: 'attr_transmission',
  horsepower: 'attr_horsepower',
  displacement: 'attr_displacement',
  doors: 'attr_doors',
  seats: 'attr_seats',
  drive_type: 'attr_drive_type',
  body_type: 'attr_body_type',
  registration_year: 'attr_registration_year',
}

const attrValueTranslationMap: Record<string, Record<string, string>> = {
  tool_type: {
    combination_pliers: 'tool_combination_pliers',
    diagonal_cutter: 'tool_diagonal_cutter',
    water_pump_pliers: 'tool_water_pump_pliers',
    pliers_wrench: 'tool_pliers_wrench',
    adjustable_wrench: 'tool_adjustable_wrench',
    angle_grinder: 'tool_angle_grinder',
    dust_extractor: 'tool_dust_extractor',
    drill_driver: 'tool_drill_driver',
  },
  package_scope: {
    unspecified: 'package_scope_unspecified',
  },
  product_kind: {
    hand_tool: 'product_kind_hand_tool',
    power_tool: 'product_kind_power_tool',
    furniture_offer: 'product_kind_furniture_offer',
  },
  compatibility_source: { seller_title_unverified: 'seller_title_unverified' },
  color: {
    Black: 'color_black',
    White: 'color_white',
    Red: 'color_red',
    Blue: 'color_blue',
    Green: 'color_green',
    Yellow: 'color_yellow',
    Pink: 'color_pink',
    Purple: 'color_purple',
    Orange: 'color_orange',
    Gray: 'color_gray',
    Grey: 'color_gray',
    Silver: 'color_silver',
    Gold: 'color_gold',
    Brown: 'color_brown',
    Beige: 'color_beige',
  },
  gender: {
    Male: 'gender_male',
    Female: 'gender_female',
    Unisex: 'gender_unisex',
  },
  fuel: {
    'petrol': 'fuel_petrol',
    'diesel': 'fuel_diesel',
    'electric': 'fuel_electric',
    'hybrid': 'fuel_hybrid',
    'plug-in-hybrid': 'fuel_plugin_hybrid',
    'gas': 'fuel_gas',
    'hydrogen': 'fuel_hydrogen',
  },
  transmission: {
    manual: 'transmission_manual',
    automatic: 'transmission_automatic',
  },
}

const categoryTranslationMap: Record<string, string> = {
  'elektronik': 'cat_electronics',
  'handys': 'cat_smartphones',
  'tablets': 'cat_tablets',
  'notebooks': 'cat_laptops',
  'pcs': 'cat_computers',
  'konsolen': 'cat_gaming',
  'videospiele': 'cat_gaming',
  'foto-kameras': 'cat_photography',
  'kameras': 'cat_photography',
  'audio': 'cat_audio',
  'tv-video': 'cat_tv_video',
  'mode': 'cat_clothing',
  'schuhe': 'cat_shoes',
  'uhren': 'cat_watches',
  'schmuck': 'cat_jewelry',
  'haus-garten': 'cat_home_garden',
  'sport': 'cat_sports',
  'spielzeug': 'cat_toys',
  'buecher': 'cat_books',
  'musik': 'cat_music',
  'filme': 'cat_movies',
  'fahrzeuge': 'cat_automotive',
  'autos': 'cat_automotive',
  'baby': 'cat_baby',
  'gesundheit-beauty': 'cat_health_beauty',
  'haustiere': 'cat_pet_supplies',
  'buero': 'cat_office',
  'werkzeug': 'cat_tools',
  'moebel': 'cat_furniture',
  'kueche': 'cat_kitchen',
  'garten': 'cat_garden',
  'zubehoer': 'cat_accessories',
  'pc-zubehoer': 'cat_accessories',
  'taschen': 'cat_bags',
  'sammlungen': 'cat_collectibles',
}

function localizeCategory(cat: string): string {
  const key = categoryTranslationMap[cat]
  if (key) {
    const translated = t(key, cat)
    return translated !== key ? translated : cat
  }
  return cat
}

function localizeAttrKey(key: string): string {
  const tKey = attrKeyTranslationMap[key.toLowerCase()]
  if (tKey) {
    const translated = t(tKey, key)
    return translated !== tKey ? translated : formatAttrKey(key)
  }
  return formatAttrKey(key)
}

function localizeAttrValue(attrKey: string, value: string): string {
  // Mileage ranges: format numbers with locale and add "km"
  if (attrKey.toLowerCase() === 'mileage') {
    return formatMileageRange(value)
  }
  const valueMap = attrValueTranslationMap[attrKey.toLowerCase()]
  const valueKey = attrKey.toLowerCase() === 'color' ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : value
  if (valueMap && valueMap[valueKey]) {
    const translated = t(valueMap[valueKey], value)
    return translated !== valueMap[valueKey] ? translated : value
  }
  return value
}

function formatMileageRange(value: string): string {
  const locale = t('nav.home') === 'Startseite' ? 'de-DE' : 'en-US'
  if (value.endsWith('+')) {
    const num = Number.parseInt(value.replace('+', ''))
    if (!Number.isNaN(num)) return `${num.toLocaleString(locale)}+ km`
  }
  const parts = value.split('-')
  if (parts.length === 2) {
    const a = Number.parseInt(parts[0] ?? '')
    const b = Number.parseInt(parts[1] ?? '')
    if (!Number.isNaN(a) && !Number.isNaN(b)) return `${a.toLocaleString(locale)} - ${b.toLocaleString(locale)} km`
  }
  return value
}

function formatAttrKey(key: string) {
  return key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
}

function formatCondition(condition: string) {
  const key = `condition.${condition}`
  const translated = t(key)
  return translated !== key ? translated : condition
}

function conditionClass(condition: string) {
  const classes: Record<string, string> = {
    new: 'bg-green-500/20 text-green-400 border border-green-500/30',
    like_new: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
    good: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
    used: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30',
    damaged: 'bg-orange-500/20 text-orange-400 border border-orange-500/30',
    broken: 'bg-red-500/20 text-red-400 border border-red-500/30',
  }
  return classes[condition] || 'bg-slate-700/50 text-slate-400'
}

function buildRelatedProductsUrl(id: string): string {
  return buildProductResourceUrl(API_BASE, id, 'related', {
    zip: zipCode.value,
    lat: lat.value,
    lon: lon.value,
    maxDistance: maxDistance.value,
  })
}

function buildMatchesUrl(id: string, before?: string): string {
  return buildProductResourceUrl(API_BASE, id, 'matches', { ...buildMatchesParams(offerFilter.value), limit: 50, before })
}

function buildFacetsUrl(id: string): string {
  return `${buildProductResourceUrl(API_BASE, id, 'matches')}/facets`
}

function onOfferFilterChange(next: OfferFilterState) {
  const query = buildOfferFilterQuery(next, route.query)
  if (zipError.value && JSON.stringify(query) === JSON.stringify(buildOfferFilterQuery(offerFilter.value, route.query))) void loadMatches()
  else void router.replace({ query })
}

// Client-side reload of the offers on every filter change. A newer request supersedes an older one.
let matchesSeq = 0
async function loadMatches(append = false, preserveOnError = false) {
  if (append && (matchesLoading.value || !matchesBefore.value || !matchesHasMore.value)) return
  const before = append ? matchesBefore.value : undefined
  if (!append) {
    matchesBefore.value = undefined
    matchesHasMore.value = false
  }
  matchesError.value = null
  const seq = ++matchesSeq
  matchesLoading.value = true
  zipError.value = ''
  try {
    const result = await $fetch<(ProductMatch & OfferMatchExtras)[]>(buildMatchesUrl(productId, before))
    if (seq !== matchesSeq) return
    const seen = new Set(matches.value.map(listingIdentityKey).filter(key => key !== null))
    matches.value = append
      ? [...matches.value, ...result.filter((m) => {
          const key = listingIdentityKey(m)
          if (!key) return true
          if (seen.has(key)) return false
          seen.add(key)
          return true
        })]
      : result
    const nextBefore = result.at(-1)?.postedAt
    // A short nonempty page can hit the API's bounded scan; keep walking until an empty page.
    matchesHasMore.value = !!nextBefore && nextBefore !== before
    matchesBefore.value = nextBefore || undefined
  }
  catch (error) {
    if (seq !== matchesSeq) return
    const status = (error as { statusCode?: number, status?: number })?.statusCode ?? (error as { status?: number })?.status
    if (status === 400 && offerFilter.value.zip) {
      // Preserve the requested location: resolving it must never silently broaden the search.
      if (!append) matches.value = []
      else matchesError.value = 'more'
      zipError.value = extractApiErrorMessage(error, t('product.filters.zipInvalid'))
      return
    }
    if (!append && !preserveOnError) matches.value = []
    matchesError.value = append ? 'more' : 'initial'
  }
  finally {
    if (seq === matchesSeq) {
      matchesLoading.value = false
      matchesLoaded.value = true
    }
  }
}

watch(
  () => JSON.stringify(offerFilter.value),
  () => { if (matchesLoaded.value || matchesLoading.value) loadMatches() },
)

function handleListingUnavailable() {
  unavailableCount.value++
}

async function submitProductReport() {
  if (!selectedProductIssueType.value) return
  if (!userStore.token) {
    router.push(localePath('/login'))
    return
  }

  submittingProductReport.value = true

  try {
    const description = [selectedProductIssueType.value, productReportDescription.value].filter(Boolean).join(': ')
    await reportProductIssue({
      path: { id: productId },
      body: {
        type: selectedProductIssueType.value,
        description,
      },
      headers: {
        Authorization: `Bearer ${userStore.token}`,
      },
    })

    showProductReportDialog.value = false
    selectedProductIssueType.value = null
    productReportDescription.value = ''
  }
  catch (error) {
    console.error('Failed to submit product report:', error)
  }
  finally {
    submittingProductReport.value = false
  }
}

onMounted(() => {
  checkMainImageLoaded()
  loadSimilarStyles()
  if (product.value) void loadSecondaryProductData()
  else watch(product, loadSecondaryProductData, { once: true })
})

// Listings and related products load on the client once the product is known.
async function loadSecondaryProductData() {
  fetchProductRelations(API_BASE, productId, url => $fetch(url)).then((result) => {
    relations.value = result
  })
  const [, relatedRes, facetsRes] = await Promise.all([
    loadMatches(),
    isUnidentifiedMediaPage.value ? [] : $fetch<ProductWithOffers[]>(buildRelatedProductsUrl(productId)).catch(() => []),
    // 404 on an older API: the filter then hides the counts
    $fetch<unknown>(buildFacetsUrl(productId)).catch(() => null),
  ])
  relatedProducts.value = relatedRes
  offerFacets.value = parseOfferFacets(facetsRes)

  // Recheck: hasActiveOffers said "has offers" (or wasn't known yet) but the actual
  // matches list came back empty — the SSR fetch above skipped alternatives for
  // this case, so fetch them now. Skipped when hasActiveOffers already forced the
  // SSR fetch (=== false), since that result (even if empty) is authoritative.
  if (product.value?.hasActiveOffers !== false && matches.value.length === 0 && !offerFilterActive.value) {
    clientAlternatives.value = await $fetch<ProductAlternative[]>(buildAlternativesUrl(productId)).catch(() => [])
  }
  alternativesChecked.value = true
}

const productDescription = computed(() => {
  if (!product.value) return ''
  return product.value.hasActiveOffers === false
    ? t('product.seo.descriptionNoOffers', { name: product.value.name })
    : t('product.seo.description', { name: product.value.name, count: availableOfferCount.value })
})

useSeoMeta({
  title: () => product.value?.name || 'Product',
  description: () => productDescription.value,
  ogTitle: () => product.value?.name || 'Product',
  ogDescription: () => productDescription.value,
  ogImage: () => product.value?.imageUrl || undefined,
  ogType: 'website',
  // catch-all pages (offers that could not be assigned to a product) are not indexed; the flag depends on the product, not the visitor, so the swr cache is fine
  robots: () => (product.value?.isCatchAll ? 'noindex, follow' : undefined),
})

useJsonLd(() => {
  if (!product.value) return null
  return [
    buildProductJsonLd(product.value, absoluteUrl(route.path)),
    buildBreadcrumbJsonLd([
      { name: t('nav.home'), url: '/' },
      { name: t('nav.search'), url: '/search' },
      { name: product.value.name || '', url: route.path },
    ]),
  ]
})
</script>
