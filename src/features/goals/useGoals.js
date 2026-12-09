import { useCallback, useMemo } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { useLookups } from '../../hooks/useLookups'
import { contributionService, goalService } from '../../services'
import { createGoal, removeEntry, removeGoal, saveEntry, setGoalStatus, updateGoal } from '../../services/goalActions'
import { todayISO } from '../../utils/finance'
import { buildContributionTrend, buildGoalInsights, buildGoalProgress, summarizeGoals } from '../../utils/goals'

const loadGoals = () => goalService.list()
const loadContributions = () => contributionService.list()

// Saved amounts and progress are derived from the contribution entries on every change.
export function useGoals() {
  const goalsResult = useAsync(loadGoals, [])
  const entriesResult = useAsync(loadContributions, [])
  const lookups = useLookups()

  const goals = goalsResult.data
  const entries = entriesResult.data
  const today = todayISO()

  const progress = useMemo(() => buildGoalProgress(goals, entries, today), [goals, entries, today])
  const summary = useMemo(() => summarizeGoals(progress), [progress])
  const insights = useMemo(() => buildGoalInsights(progress), [progress])
  const trend = useMemo(() => buildContributionTrend(entries), [entries])

  const { refresh: refreshGoals, reload: reloadGoals } = goalsResult
  const { refresh: refreshEntries, reload: reloadEntries } = entriesResult
  const { reload: reloadLookups } = lookups

  const refreshAll = useCallback(() => Promise.all([refreshGoals(), refreshEntries()]), [refreshGoals, refreshEntries])
  const reload = useCallback(() => {
    reloadGoals()
    reloadEntries()
    reloadLookups()
  }, [reloadGoals, reloadEntries, reloadLookups])

  // Every action validates against fresh data in services/goalActions.js, then refreshes the lists.
  const run = useCallback((action) => async (...args) => {
    try {
      return await action(...args)
    } finally {
      await refreshAll() // also after a refusal, so the screen shows the real state
    }
  }, [refreshAll])

  return {
    loading: goalsResult.loading || entriesResult.loading || lookups.loading,
    error: goalsResult.error ?? entriesResult.error ?? lookups.error,
    reload,
    today,
    goals,
    entries,
    progress,
    summary,
    insights,
    trend,
    accounts: lookups.accounts,
    accountById: lookups.accountById,
    createGoal: useMemo(() => run(createGoal), [run]),
    updateGoal: useMemo(() => run(updateGoal), [run]),
    removeGoal: useMemo(() => run(removeGoal), [run]),
    setStatus: useMemo(() => run(setGoalStatus), [run]),
    saveEntry: useMemo(() => run(saveEntry), [run]),
    removeEntry: useMemo(() => run(removeEntry), [run]),
  }
}
