import { useMemo } from 'react'
import { accountService, categoryService } from '../services'
import { useAsync } from './useAsync'

const loadLookups = async () => {
  const [categories, accounts] = await Promise.all([categoryService.list(), accountService.list()])
  return { categories, accounts }
}

export function useLookups() {
  const { data, loading, error, reload } = useAsync(loadLookups)
  const categories = data?.categories
  const accounts = data?.accounts

  const categoryById = useMemo(() => new Map((categories ?? []).map((c) => [c.id, c])), [categories])
  const accountById = useMemo(() => new Map((accounts ?? []).map((a) => [a.id, a])), [accounts])

  return { categories: categories ?? [], accounts: accounts ?? [], categoryById, accountById, loading, error, reload }
}
