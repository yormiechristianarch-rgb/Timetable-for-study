import { useState, useCallback } from 'react'
import toast from 'react-hot-toast'

export function useApi(apiFn, options = {}) {
  const [data, setData] = useState(options.initialData ?? null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const execute = useCallback(async (...args) => {
    setLoading(true)
    setError(null)
    try {
      const res = await apiFn(...args)
      const result = res.data?.data ?? res.data
      setData(result)
      if (options.successMessage) toast.success(options.successMessage)
      return result
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Something went wrong'
      setError(msg)
      if (options.showError !== false) toast.error(msg)
      throw err
    } finally {
      setLoading(false)
    }
  }, [apiFn, options.successMessage, options.showError])

  return { data, loading, error, execute, setData }
}
