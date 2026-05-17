'use client'
import useSWR from 'swr'
const fetcher = (url: string) => fetch(url).then(r => r.json())
export function useDashboard() {
  const { data, error, mutate } = useSWR('/api/dashboard', fetcher, { refreshInterval: 30000 })
  return { data, loading: !data && !error, error, mutate }
}