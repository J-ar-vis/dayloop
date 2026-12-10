import { useEffect } from 'react'

/** Re-runs callback when the user switches back to this tab or app window (cross-device sync). */
export function useFocusRefresh(onRefresh: () => void) {
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') onRefresh()
    }
    window.addEventListener('focus', onRefresh)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.removeEventListener('focus', onRefresh)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [onRefresh])
}
