import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../services/apiClient'

export function useAsync(asyncFn, initialData = null) {
  const [data, setData] = useState(initialData)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const run = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true)
      setError(null)
      try {
        setData(await asyncFn())
      } catch (err) {
        setError(getErrorMessage(err))
      } finally {
        setLoading(false)
      }
    },
    [asyncFn],
  )

  // reload shows the loading state; refresh re-fetches in the background (e.g. after a save).
  const reload = useCallback(() => run(), [run])
  const refresh = useCallback(() => run({ silent: true }), [run])

  useEffect(() => {
    run()
  }, [run])

  return { data, loading, error, reload, refresh }
}
