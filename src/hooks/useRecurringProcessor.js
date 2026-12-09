import { useEffect, useState } from 'react'
import { recurringService } from '../services'

// Asks the backend to generate any recurring transactions that became due (it also does this on a schedule).
// Runs once when the app opens. Returns a key that changes when transactions were generated,
// so the current page can remount and show them.
export function useRecurringProcessor() {
  const [generation, setGeneration] = useState(0)

  useEffect(() => {
    let active = true
    recurringService
      .process()
      .then(({ created }) => active && created > 0 && setGeneration((g) => g + 1))
      .catch(() => {}) // The backend scheduler generates them anyway; a failed request is not shown.
    return () => {
      active = false
    }
  }, [])

  return generation
}
