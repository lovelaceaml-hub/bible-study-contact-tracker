import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyEntry, contactFromDraft } from './reducer'
import type { Contact, LogEntry } from './types'

const NOW = new Date('2026-09-24T12:00:00Z')

function contact(over: Partial<Contact> = {}): Contact {
  return {
    id: 'c1',
    name: 'Grace',
    phone: '555-0100',
    metWith: ['You'],
    metAt: 'park',
    metDate: '2026-09-01T12:00:00Z',
    status: 'active',
    completed: {},
    scheduled: [],
    log: [],
    ...over,
  }
}

describe('applyEntry', () => {
  it('prepends the entry to the log', () => {
    const old: LogEntry = { t: 'call', date: '2026-09-01T00:00:00Z', by: 'You', outcome: 'answered' }
    const entry: LogEntry = { t: 'text', date: '2026-09-02T00:00:00Z', by: 'You', outcome: 'replied' }
    const next = applyEntry(contact({ log: [old] }), entry)
    expect(next.log).toEqual([entry, old])
  })

  it('marks studied subjects complete, sorted and without duplicates', () => {
    const c = contact({ completed: { ea: [1, 3] } })
    const next = applyEntry(c, {
      t: 'study',
      date: NOW.toISOString(),
      by: 'You',
      subjects: [
        { k: 'ea', n: 2 },
        { k: 'ea', n: 3 },
        { k: 'som', n: 1 },
      ],
    })
    expect(next.completed).toEqual({ ea: [1, 2, 3], som: [1] })
  })

  it('does not mutate the original contact', () => {
    const c = contact({ completed: { ea: [1] } })
    applyEntry(c, { t: 'study', date: NOW.toISOString(), by: 'You', subjects: [{ k: 'ea', n: 2 }] })
    expect(c.completed).toEqual({ ea: [1] })
    expect(c.log).toEqual([])
  })

  it('adds a scheduled study for schedule entries', () => {
    const next = applyEntry(contact(), {
      t: 'schedule',
      date: NOW.toISOString(),
      by: 'You',
      when: '2026-09-30T18:00:00Z',
      mode: 'virtual',
      subjects: [{ k: 'ea', n: 1 }],
    })
    expect(next.scheduled).toEqual([
      { when: '2026-09-30T18:00:00Z', mode: 'virtual', subjects: [{ k: 'ea', n: 1 }] },
    ])
  })

  it('updates status only for status entries', () => {
    const c = contact()
    expect(applyEntry(c, { t: 'status', date: NOW.toISOString(), by: 'You', status: 'dnc' }).status).toBe('dnc')
    expect(applyEntry(c, { t: 'call', date: NOW.toISOString(), by: 'You', outcome: 'no_answer' }).status).toBe('active')
  })
})

describe('contactFromDraft', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('builds a trimmed, active contact with the current user first in metWith', () => {
    const c = contactFromDraft(
      { name: '  Grace ', phone: ' 555-0100 ', metAt: '  ', metWith: ['Sky', 'Ann'] },
      'id-1',
      'Ann',
    )
    expect(c).toEqual({
      id: 'id-1',
      name: 'Grace',
      phone: '555-0100',
      metWith: ['Ann', 'Sky'],
      metAt: 'outreach',
      metDate: NOW.toISOString(),
      status: 'active',
      completed: {},
      scheduled: [],
      log: [],
    })
  })

  it('defaults the current user to "You"', () => {
    expect(contactFromDraft({ name: 'A', phone: '', metAt: 'park', metWith: [] }, 'x').metWith).toEqual(['You'])
  })
})
