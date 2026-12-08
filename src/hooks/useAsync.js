import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../services/apiClient'

export function useAsync(asyncFn, initialData = null) {
  const [data, setData] = useState(initialData)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const run = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setData(await asyncFn())
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [asyncFn])

  useEffect(() => {
    run()
  }, [run])

  return { data, loading, error, reload: run, setData }
}
