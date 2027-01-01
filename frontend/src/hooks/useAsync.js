import { useCallback, useEffect, useRef, useState } from 'react'

export function useAsync(asyncFn, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const latest = useRef(0)

  const run = useCallback(async () => {
    const request = ++latest.current
    setLoading(true)
    setError(null)
    try {
      const result = await asyncFn()
      if (request === latest.current) setData(result)
    } catch (err) {
      if (request === latest.current) setError(err)
    } finally {
      if (request === latest.current) setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    // Skip mounts discarded by StrictMode and ignore late replies after a filter change.
    const mount = latest.current
    queueMicrotask(() => {
      if (mount === latest.current) run()
    })
    return () => { latest.current += 1 }
  }, [run])

  return { data, loading, error, reload: run }
}
