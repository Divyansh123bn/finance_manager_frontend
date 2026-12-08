import { COLLECTION_NAMES, exportCollections, replaceCollections } from './mockAdapter'
import { normalizeCollection } from './normalize'
import { seedData } from './seed'
import { normalizeSettings } from '../settings/settingsModel'
import { getSettings, saveSettings } from '../settings/settingsStore'

export const BACKUP_FORMAT = 'finance-manager-backup'
export const BACKUP_VERSION = 1
const MAX_BACKUP_BYTES = 10 * 1024 * 1024
const MAX_REPORTED_ERRORS = 8

// Which collections may reference which (collection -> [field, target collection, required]).
const REFERENCES = {
  transactions: [['accountId', 'accounts', true], ['categoryId', 'categories', true]],
  transfers: [['fromAccountId', 'accounts', true], ['toAccountId', 'accounts', true]],
  budgets: [['categoryId', 'categories', true]],
  recurring: [['accountId', 'accounts', true], ['categoryId', 'categories', true]],
  bills: [['accountId', 'accounts', true], ['categoryId', 'categories', true]],
  goals: [['accountId', 'accounts', false]],
  contributions: [['goalId', 'goals', true], ['accountId', 'accounts', false]],
}

export function buildBackup(now = new Date()) {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    settings: getSettings(),
    data: exportCollections(),
  }
}

function checkIntegrity(collections) {
  const errors = []
  const ids = Object.fromEntries(COLLECTION_NAMES.map((name) => [name, new Set()]))

  for (const name of COLLECTION_NAMES) {
    for (const item of collections[name]) {
      if (ids[name].has(item.id)) errors.push(`${name}: duplicate id "${item.id}"`)
      ids[name].add(item.id)
    }
  }
  for (const [name, rules] of Object.entries(REFERENCES)) {
    for (const item of collections[name]) {
      for (const [field, target, required] of rules) {
        const value = item[field]
        if ((value || required) && !ids[target].has(value)) errors.push(`${name} "${item.id}" refers to a missing ${target} record`)
      }
    }
  }
  return errors
}

/**
 * Validates a backup file's text without touching any existing data.
 * Returns { ok: true, backup } or { ok: false, errors }. Any invalid record rejects the whole import.
 */
export function parseBackup(text) {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_BYTES) return { ok: false, errors: ['The file is empty or larger than 10 MB.'] }

  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['The file is not valid JSON.'] }
  }
  if (parsed?.format !== BACKUP_FORMAT) return { ok: false, errors: ['This is not a Finance Manager backup file.'] }
  if (parsed.version !== BACKUP_VERSION) {
    return { ok: false, errors: [`Backup version ${String(parsed.version)} is not supported (this app reads version ${BACKUP_VERSION}).`] }
  }
  if (!parsed.data || typeof parsed.data !== 'object') return { ok: false, errors: ['The backup has no data section.'] }

  const errors = []
  const collections = {}
  for (const name of COLLECTION_NAMES) {
    const items = parsed.data[name]
    if (!Array.isArray(items)) {
      errors.push(`Missing or invalid collection "${name}".`)
      continue
    }
    collections[name] = normalizeCollection(name, items)
    const rejected = items.length - collections[name].length
    if (rejected > 0) errors.push(`${rejected} invalid ${rejected === 1 ? 'record' : 'records'} in "${name}".`)
  }
  if (errors.length === 0) errors.push(...checkIntegrity(collections))
  if (errors.length > 0) return { ok: false, errors: errors.slice(0, MAX_REPORTED_ERRORS) }

  return {
    ok: true,
    backup: {
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : null,
      collections,
      settings: parsed.settings ? normalizeSettings(parsed.settings) : null,
      counts: Object.fromEntries(COLLECTION_NAMES.map((name) => [name, collections[name].length])),
    },
  }
}

// Replaces all data with a validated backup. Throws (leaving existing data untouched) if it cannot be saved.
export function applyBackup(backup) {
  replaceCollections(backup.collections)
  if (backup.settings) saveSettings(backup.settings)
}

// Empties every user collection. Default categories are kept so forms remain usable. Settings are kept.
export function clearAllData() {
  const empty = Object.fromEntries(COLLECTION_NAMES.map((name) => [name, []]))
  replaceCollections({ ...empty, categories: structuredClone(seedData.categories) })
}
