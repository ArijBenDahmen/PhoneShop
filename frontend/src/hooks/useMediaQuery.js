import { useMemo, useSyncExternalStore } from 'react'

export function useMediaQuery(query) {
  const media = useMemo(() => {
    const list = window.matchMedia(query)
    return {
      matches: () => list.matches,
      subscribe(notify) {
        list.addEventListener('change', notify)
        return () => list.removeEventListener('change', notify)
      },
    }
  }, [query])
  return useSyncExternalStore(media.subscribe, media.matches)
}
