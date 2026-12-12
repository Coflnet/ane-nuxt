<template>
  <div class="relative">
    <a
      :href="auctionUrl"
      :aria-label="auction.listingData?.title ?? undefined"
      target="_blank"
      rel="noopener noreferrer"
      @click="handleAuctionClick"
    >
      <img
        v-if="auction.listingData?.imageUrls?.[0]"
        :src="auction.listingData.imageUrls[0]"
        loading="lazy"
        alt=""
        class="w-full h-48 object-cover rounded-t-lg"
      >
      <div
        v-else
        class="h-48 items-center flex flex-col justify-center"
      >
        <Icon
          name="tabler:search"
          class="w-16 h-16 text-slate-400 mx-auto mb-4 mt-3"
        />
        <UiHeaderLabel :label="$t('noImageForAuction')" />
      </div>
      <div class="absolute top-2 right-2">
        <span
          class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-900 text-indigo-200"
        >
          {{ auction.listingData?.platform }}
        </span>
      </div>
    </a>
  </div>

  <div class="p-4">
    <p
      v-if="unavailable"
      class="text-xs text-red-400 mb-2"
      role="status"
    >
      {{ $t('product.soldOrRemoved', 'Already sold or removed') }}
      <a
        :href="auctionUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="underline hover:text-red-300 ml-1"
      >{{ $t('product.openAnyway', 'open anyway') }}</a>
    </p>
    <div class="flex justify-between">
      <a
        :href="auctionUrl"
        target="_blank"
        rel="noopener noreferrer"
        @click="handleAuctionClick"
      >
        <div class="flex items-start justify-between mb-2">
          <h3 class="font-medium text-lg text-white line-clamp-2">
            {{ auction.listingData?.title }}
          </h3>
        </div>
      </a>
      <AuctionsItemPopover :auction="auction">
        <Icon
          class="size-5 text-slate-400"
          name="tabler:dots-vertical"
        />
      </AuctionsItemPopover>
    </div>

    <div class="flex items-center justify-between mb-3">
      <UiHeaderLabel
        :label="useFormat().formatCurrency(
          auction.listingData?.price ?? 0,
          auction.listingData?.currency ?? '',
          locale,
        )"
      />
    </div>

    <div class="flex items-center justify-between pt-3 border-t border-slate-700">
      <div
        v-if="matchedFilter"
        class="flex items-center space-x-1"
      >
        <span class="text-sm text-slate-400">{{ $t('matchFilter') }}</span>
        <UiLinkLabel :href="localePath(`/filters/create?id=${matchedFilter[1]}`)">
          {{ matchedFilter[0] }}
        </UiLinkLabel>
      </div>
      <UiLinkLabel
        v-else
        :href="localePath('/filters')"
      >
        {{ $t('filters') }}
      </UiLinkLabel>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Icon, UiHeaderLabel } from '#components'
import type { ClientModelFilterMatch as FilterMatch } from '~/src/api-client'
import { useFormat } from '~/composable/useFormat'
import { useListingOpener } from '~/composable/useListingOpener'

const { locale } = useI18n()
const localePath = useLocalePath()

const filterStore = useFilterStore()
const listingStore = useListingStore()
const { openListing } = useListingOpener()

const props = defineProps<{
  auction: FilterMatch
}>()

const matchedFilter = computed(() => filterStore.getSimplifiedFilters[props.auction.listenerId ?? 0])
const auctionUrl = computed(() => listingStore.constructListingUrl(props.auction.listingData, locale.value) ?? undefined)

const unavailable = ref(false)

function handleAuctionClick(e: MouseEvent) {
  return openListing(e, {
    listingId: props.auction.listingData?.id,
    platform: props.auction.listingData?.platform,
    url: auctionUrl.value,
    onUnavailable: () => {
      unavailable.value = true
    },
  })
}
</script>
