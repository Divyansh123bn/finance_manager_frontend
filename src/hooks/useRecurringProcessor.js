import { useEffect, useState } from 'react'
import { processDueRecurring } from '../services/recurringProcessor'

// Runs once when the app opens. Returns a key that changes when transactions were generated,
// so the current page can remount and show them.
export function useRecurringProcessor() {
  const [generation, setGeneration] = useState(0)

  useEffect(() => {
    let active = true
    processDueRecurring()
      .then(({ created }) => active && created > 0 && setGeneration((g) => g + 1))
      .catch(() => {}) // Generation is retried on the next app open; keys prevent duplicates.
    return () => {
      active = false
    }
  }, [])

  return generation
}
