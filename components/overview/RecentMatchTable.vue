<template>
  <UiDefaultContainer class="mb-6 p-6">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
      <UiHeaderLabel :label="props.title" />
      <NuxtLink
        :to="localePath('/auctions')"
        class="text-sm text-indigo-300 underline"
      >
        {{ $t('viewMatches') }}
      </NuxtLink>
    </div>
    <p
      v-if="loading && !matches.length"
      role="status"
    >
      {{ $t('loading') }}
    </p>
    <table
      v-else-if="matches.length"
      class="w-full"
    >
      <OverviewTableHeader :headers="tableHeader" />
      <tbody>
        <tr
          v-for="(auction, index) in props.matches"
          :key="index"
          class="border-b border-slate-700 hover:bg-slate-700/50 cursor-pointer"
          :aria-label="`Auction ${auction.listingData?.title ?? 'Unknown'}`"
          @click="tableClicked($event, auction)"
        >
          <td class="px-4 py-3 text-sm text-white">
            <div class="flex items-center space-x-3">
              <img
                v-if="auction.listingData?.imageUrls?.[0]"
                :src="auction.listingData.imageUrls[0]"
                loading="lazy"
                alt=""
                class="w-10 h-10 rounded-md object-cover"
              >
              <div>
                <p class="font-medium line-clamp-2">
                  {{ auction.listingData?.title }}
                </p>
                <p
                  v-if="unavailableIds.has(auction.listingData?.id ?? '')"
                  class="text-xs text-red-400"
                  role="status"
                >
                  {{ $t('product.soldOrRemoved', 'Already sold or removed') }}
                  <a
                    :href="listingStore.constructListingUrl(auction.listingData, locale) ?? undefined"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="underline hover:text-red-300 ml-1"
                    @click.stop
                  >{{ $t('product.openAnyway', 'open anyway') }}</a>
                </p>
                <UiFooterLabel
                  v-if="auction.listingData?.platform"
                  :label="auction.listingData?.platform"
                  :xs="true"
                />
              </div>
            </div>
          </td>
          <td
            v-if="overview"
            class="px-4 py-3 text-sm font-medium text-white hidden md:table-cell"
          >
            {{ filters.getSimplifiedFilters?.[auction.listenerId ?? 0]?.[0] ?? '' }}
          </td>
          <td class="px-4 py-3 text-sm font-medium text-white">
            {{ useFormat().formatCurrency(
              auction.listingData?.price ?? 0,
              auction.listingData?.currency ?? '',
              locale,
            ) }}
          </td>
          <td
            v-if="!overview"
            class="px-4 py-3 text-sm font-medium text-white hidden md:table-cell"
          >
            <!-- the <p> is required because <td> handles line clamping weird -->
            <p class="line-clamp-3">
              {{ auction.listingData?.descriptionShort }}
            </p>
          </td>
          <td class="px-4 py-3 text-sm font-medium text-white hidden md:table-cell">
            {{ timeAgo(auction) }}
          </td>
        </tr>
      </tbody>
    </table>

    <div
      v-else
      class="py-12 text-center"
    >
      <Icon
        name="tabler:file-sad"
        class="size-11 text-white"
      />
      <UiHeaderLabel :label="$t('noAuctions')" />
      <UiFooterLabel :label="$t('createOrAdjustFilters')" />
    </div>
  </UiDefaultContainer>
</template>

<script setup lang="ts">
import { useWindowSize } from '@vueuse/core'
import humanizeDuration from 'humanize-duration'
import type { ClientModelFilterMatch as FilterMatch } from '~/src/api-client'
import { useFormat } from '~/composable/useFormat'
import { useListingOpener } from '~/composable/useListingOpener'

const { width } = useWindowSize()
const { locale } = useI18n()
const localePath = useLocalePath()

const props = defineProps({
  overview: { type: Boolean },
  matches: {
    type: Array<FilterMatch>,
    required: true,
  },
  title: {
    type: String,
    default: 'Recent Matches',
  },
  loading: {
    type: Boolean,
    required: false,
    default: false,
  },
})

const listingStore = useListingStore()
const { openListing } = useListingOpener()

const unavailableIds = ref<Set<string | number>>(new Set())

async function tableClicked(e: MouseEvent, auction: FilterMatch) {
  const url = listingStore.constructListingUrl(auction.listingData, locale.value)
  const listingId = auction.listingData?.id

  await openListing(e, {
    listingId,
    platform: auction.listingData?.platform,
    url,
    onUnavailable: () => {
      if (listingId) unavailableIds.value.add(listingId)
    },
    fallback: () => {
      navigateTo(url, { external: true, open: { target: '_blank' } })
    },
  })
}

const tableHeader = computed(() => {
  if (width.value > 768)
    return props.overview ? ['auction', 'filter', 'price', 'matched'] : ['auction', 'price']

  return ['auction', 'price']
})

const filters = useFilterStore()

function timeAgo(auction: FilterMatch): string {
  const past = new Date(auction.matchedAt ?? '')
  const t = Math.round(new Date().getTime() - past.getTime())

  const str = humanizeDuration(t, {
    units: ['d', 'h', 'm'],
    largest: 1,
    round: true,
    language: navigator.language?.startsWith('de') ? 'de' : 'en',
    fallbacks: ['en', 'de'],
  })
  return str
}
</script>
