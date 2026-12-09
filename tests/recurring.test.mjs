import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { createHarness } from './helpers.mjs'

// Generation and bill payment are done by the backend (and tested there); only the schedule helpers the screens
// still use for previews are tested here.
let h
before(async () => {
  h = await createHarness()
})
after(() => h.close())

const open = async () => {
  const [rec] = await h.session('/src/utils/recurrence.js')
  return { rec }
}

describe('schedule calculation', () => {
  it('computes every frequency from the start date', async () => {
    const { rec } = await open()
    assert.equal(rec.occurrenceDate('2026-01-30', 'DAILY', 3), '2026-02-02')
    assert.equal(rec.occurrenceDate('2026-01-01', 'WEEKLY', 2), '2026-01-15')
    assert.equal(rec.occurrenceDate('2026-01-31', 'MONTHLY', 1), '2026-02-28')
    assert.equal(rec.occurrenceDate('2026-01-31', 'MONTHLY', 2), '2026-03-31') // no drift to the 28th
    assert.equal(rec.occurrenceDate('2026-01-31', 'QUARTERLY', 1), '2026-04-30')
    assert.equal(rec.occurrenceDate('2024-02-29', 'YEARLY', 1), '2025-02-28')
  })
  it('completes a schedule whose next occurrence is past the end date', async () => {
    const { rec } = await open()
    assert.deepEqual(rec.computeSchedule({ startDate: '2026-01-15', endDate: '2026-02-20', frequency: 'MONTHLY' }, '2026-02-15'), { nextDueDate: null, status: 'COMPLETED' })
    assert.deepEqual(rec.computeSchedule({ startDate: '2026-01-15', endDate: null, frequency: 'MONTHLY' }, '2026-02-15'), { nextDueDate: '2026-03-15', status: 'ACTIVE' })
  })
})
