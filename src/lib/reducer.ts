import type { AddDraft, Contact, LogEntry } from './types'

// The single source of truth for how a new log entry mutates a contact.
// Ported from the v4 design's saveLog side-effects, shared by every store
// backend so local and synced data behave identically.
export function applyEntry(c: Contact, entry: LogEntry): Contact {
  const completed = { ...(c.completed || {}) }
  if (entry.t === 'study' && entry.subjects) {
    entry.subjects.forEach((su) => {
      const cur = completed[su.k] || []
      if (!cur.includes(su.n)) completed[su.k] = [...cur, su.n].sort((a, b) => a - b)
    })
  }
  const scheduled =
    entry.t === 'schedule'
      ? [
          ...(c.scheduled || []),
          { when: entry.when!, mode: entry.mode, subjects: entry.subjects },
        ]
      : c.scheduled
  const status = entry.t === 'status' ? entry.status! : c.status
  return { ...c, completed, scheduled, status, log: [entry, ...c.log] }
}

/** Build a fresh Contact from the "Add contact" form. `me` is the current
 *  user's display name — "You" in local mode, the account name when synced. */
export function contactFromDraft(add: AddDraft, id: string, me = 'You'): Contact {
  return {
    id,
    name: add.name.trim(),
    phone: add.phone.trim(),
    metWith: [me, ...add.metWith.filter((m) => m !== me)],
    metAt: add.metAt.trim() || 'outreach',
    metDate: new Date().toISOString(),
    status: 'active',
    completed: {},
    scheduled: [],
    log: [],
  }
}
