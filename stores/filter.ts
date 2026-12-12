import { defineStore } from 'pinia'
import { getFilters, addFilter, getOptions } from '~/src/api-client'
import type { ClientModelListingListener as ListingListener, ClientModelFilterOptions as FilterOptions, ClientModelStoredListing as StoredListing } from '~/src/api-client'
import { withoutInactivityPause } from '~/utils/filterState'

type NamedOption = {
  name: string
  value: FilterOptions
}

export const useFilterStore = defineStore('filter', () => {
  const userStore = useUserStore()
  const apiBase = useApiBaseUrl()

  const filters = ref<ListingListener[]>([])
  const filterOptions = ref<NamedOption[]>([])

  const getSimplifiedFilters = computed(() => {
    const simplifiedFilters: { [id: string]: [string, number] } = {}
    filters.value.map(i => simplifiedFilters[i.id ?? ''] = [i.name ?? '', i.id ?? 0])
    return simplifiedFilters
  })

  const getUserFilters = computed(() => filters.value)
  const getUserFilterById = computed(() => {
    return (id: number) => filters.value.find(filter => filter.id === id) // assuming your ListingListener type has an 'id' property.
  })

  const getFilterOptions = computed(() => filterOptions.value)

  async function loadFilters() {
    if (!userStore.token) {
      console.error('No token found, can not load filters')
      return false
    }

    const apiToken = `Bearer ${userStore.token}`

    const loadedFilters = await getFilters({
      composable: '$fetch',
      headers: { Authorization: apiToken },
    })

    if (!loadedFilters) {
      console.error('No filters found')
      return false
    }

    filters.value = loadedFilters
    return true
  }

  async function saveFilter(filterToCreate: ListingListener) {
    try {
      if (!userStore.token) {
        throw new Error('No token found, can not add filter')
      }

      const apiToken = `Bearer ${userStore.token}`

      return await addFilter({
        composable: '$fetch',
        headers: { Authorization: apiToken },
        body: filterToCreate as unknown as typeof filterToCreate,
      })
    }
    catch (e) {
      console.error('Error adding filter', e)
      throw e
    }
  }

  /** Restore push on request and clear only the inactivity pause. */
  async function reactivateFilter(id: number, pushToken?: string) {
    const filter = filters.value.find(f => f.id === id)
    if (!filter || (pushToken && filter.targetType !== 'FireBase'))
      throw new Error('Filter no longer available for reactivation')
    // the generated state type predates the inactivity flag, the API accepts the flag names
    const state = withoutInactivityPause(filter.state) as ListingListener['state']
    await saveFilter({ ...filter, state, target: pushToken ?? filter.target })
    await loadFilters()
  }

  /** `aboveMaxFactor` also returns matches (flagged `aboveMax`) that fit once the max is raised by that factor. */
  async function testFilter(filter: ListingListener, signal?: AbortSignal, aboveMaxFactor?: number): Promise<StoredListing[] | null> {
    try {
      if (!userStore.token) {
        console.error('No token found, can not test filter')
        return null
      }

      // plain $fetch: the generated client deep-clones its options, so it cannot carry the AbortSignal
      return await $fetch<StoredListing[]>(`${apiBase}/api/filters/test`, {
        method: 'POST',
        signal,
        query: aboveMaxFactor ? { aboveMaxFactor } : undefined,
        headers: { Authorization: `Bearer ${userStore.token}` },
        body: filter,
      })
    }
    catch (e) {
      console.error('Error testing filter', e)
      throw e
    }
  }

  async function loadFilterOptions() {
    try {
      const options = await getOptions({
        composable: '$fetch',
      })
      if (!options) {
        console.error('No filter options found')
        return
      }
      const namedOptions: NamedOption[] = []
      for (const [key, value] of Object.entries(options)) {
        namedOptions.push({ name: key, value })
      }
      filterOptions.value = namedOptions
    }
    catch (e) {
      console.error('Error loading filter options', e)
      throw e
    }
  }

  return {
    filters,

    getUserFilters,
    getUserFilterById,
    getFilterOptions,
    getSimplifiedFilters,

    loadFilters,
    saveFilter,
    reactivateFilter,
    testFilter,
    loadFilterOptions,
  }
})
