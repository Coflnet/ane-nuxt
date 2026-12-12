import { getPlatformUrl } from '~/utils/flipMarketplaceUrl'
import { getMatches, type ClientModelFilterMatch as FilterMatch, type ClientModelStoredListing as StoredListing } from '~/src/api-client'

export const useListingStore = defineStore('listing', () => {
  const userStore = useUserStore()
  const recentMatches = ref<FilterMatch[]>([])

  async function loadMatches() {
    if (!userStore.token) {
      console.error('No token found, can not load matches')
      return
    }

    recentMatches.value = []

    const apiToken = `Bearer ${userStore.token}`

    const response = await getMatches({
      query: { limit: 6 },
      composable: '$fetch',
      headers: { Authorization: apiToken },
    })

    recentMatches.value.push(...response)

    // Handle there being no image
    // so no need to handle it when accessing the iamge in ui
    recentMatches.value = recentMatches.value.map((item) => {
      if (item.listingData?.imageUrls?.length !== 0)
        return item
      if (item.listingData?.imageUrls) {
        item.listingData.imageUrls[0] = ''
      }
      return item
    })

    recentMatches.value = recentMatches.value.sort((a, b) => {
      return new Date(b.matchedAt ?? '').getTime() - new Date(a.matchedAt ?? '').getTime()
    })
  }

  async function loadMoreMatches(loadedItems: FilterMatch[]): Promise<[boolean, FilterMatch[]]> {
    const apiToken = `Bearer ${userStore.token}`

    const response = await getMatches({
      query: { limit: 21, before: loadedItems.at(-1)?.matchedAt ?? undefined },
      composable: '$fetch',
      headers: { Authorization: apiToken },
    })

    recentMatches.value.push(...response)

    if (response.length == 0) {
      return [false, loadedItems]
    }

    return [true, loadedItems]
  }

  function constructListingUrl(listing: StoredListing | undefined, lang: string): string | null {
    if (!listing?.platform || !listing.id) return null
    if (listing.platform === 'Ebay' && lang === 'en')
      return `https://ebay.com/itm/${listing.id}`
    return getPlatformUrl(listing.platform, listing.id, listing.attributes?.url)
  }

  return {
    recentMatches,
    constructListingUrl,

    loadMatches,
    loadMoreMatches,
  }
})
