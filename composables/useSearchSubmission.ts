import type { RouteLocationRaw } from 'vue-router'

export function createSearchSubmissionId() {
  if (globalThis.navigator?.webdriver) return
  const uuid = globalThis.crypto?.randomUUID?.()
  return uuid ? `${new Date().toISOString().slice(0, 10)}.${uuid}` : undefined
}

export function useSearchSubmission() {
  const router = useRouter()
  const pending = useState<{ path: string, id: string } | null>('pending-search-submission', () => null)

  watch(router.currentRoute, (to) => {
    if (pending.value && pending.value.path !== to.fullPath) pending.value = null
  }, { flush: 'sync' })

  function takeSearchSubmission(path: string) {
    if (pending.value?.path !== path) return
    const { id } = pending.value
    pending.value = null
    return id
  }

  async function submitSearch(to: RouteLocationRaw, text: string, repeat?: (id: string) => Promise<void>) {
    const id = text.trim() ? createSearchSubmissionId() : undefined
    if (!id) return router.push(to)
    const path = router.resolve(to).fullPath
    if (repeat && path === router.currentRoute.value.fullPath) return repeat(id)

    // The marker travels through memory, never the navigation URL or browser history.
    pending.value = { path, id }
    let arrived = false
    try {
      const failure = await router.push(to)
      arrived = !failure && router.currentRoute.value.fullPath === path
    }
    finally {
      if (!arrived && pending.value?.id === id) pending.value = null
    }
  }

  function submitSearchLink(event: MouseEvent, text: string) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const path = (event.currentTarget as HTMLAnchorElement | null)?.getAttribute('href')
    if (!path) return
    event.preventDefault()
    void submitSearch(path, text)
  }

  return { submitSearch, submitSearchLink, takeSearchSubmission }
}
