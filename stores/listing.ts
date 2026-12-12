import { getPlatformUrl } from '~/utils/flipMarketplaceUrl'
import { getMatches, type ClientModelFilterMatch as FilterMatch, type ClientModelStoredListing as StoredListing } from '~/src/api-client'

export const useListingStore = defineStore('listing', () => {
  const userStore = useUserStore()
  const recentMatches = ref<FilterMatch[]>([])

  async function fetchMatches(limit: number, before?: string): Promise<FilterMatch[]> {
    if (!userStore.token)
      throw new Error('Sign in before loading matches')

    const matches = await getMatches({
      query: { limit, before },
      composable: '$fetch',
      headers: { Authorization: `Bearer ${userStore.token}` },
    })
    return matches.sort((a, b) => Date.parse(b.matchedAt ?? '') - Date.parse(a.matchedAt ?? ''))
  }

  async function loadMatches() {
    recentMatches.value = []
    recentMatches.value = await fetchMatches(6)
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
    fetchMatches,
  }
})
