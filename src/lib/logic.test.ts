import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  avatarBg,
  badge,
  contactTracks,
  daysAgo,
  daysLabel,
  doneFor,
  eventDot,
  eventLine,
  fmtWhen,
  lastDays,
  nextIn,
  progressSummary,
  respTag,
  stats,
  subjectsLabel,
} from './logic'
import { CURRICULA } from './curricula'
import type { Contact, LogEntry } from './types'

const NOW = new Date('2026-09-24T12:00:00Z')
const daysBefore = (n: number) => new Date(NOW.getTime() - n * 86400000).toISOString()

function contact(over: Partial<Contact> = {}): Contact {
  return {
    id: 'c1',
    name: 'Grace',
    phone: '555-0100',
    metWith: ['You'],
    metAt: 'park',
    metDate: daysBefore(20),
    status: 'active',
    completed: {},
    scheduled: [],
    log: [],
    ...over,
  }
}

const entry = (e: Partial<LogEntry> & Pick<LogEntry, 't'>): LogEntry => ({
  date: NOW.toISOString(),
  by: 'You',
  ...e,
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})
afterEach(() => {
  vi.useRealTimers()
})

describe('dates', () => {
  it('daysAgo counts whole days and never goes negative', () => {
    expect(daysAgo(daysBefore(3))).toBe(3)
    expect(daysAgo(daysBefore(0.5))).toBe(0)
    expect(daysAgo(daysBefore(-2))).toBe(0)
  })

  it('lastDays uses the most recent log entry, or the met date', () => {
    expect(lastDays(contact())).toBe(20)
    expect(lastDays(contact({ log: [entry({ t: 'call', date: daysBefore(4) })] }))).toBe(4)
  })

  it('daysLabel says "today" for zero', () => {
    expect(daysLabel(0)).toBe('today')
    expect(daysLabel(5)).toBe('5d')
  })

  it('badge colours by silence: green up to 3 days, amber up to 7, red after', () => {
    expect(badge(3).fg).toBe('#4E7A54')
    expect(badge(7).fg).toBe('#A07A2E')
    expect(badge(8).fg).toBe('#B05B4C')
  })
})

describe('stats', () => {
  it('counts each kind of activity', () => {
    const s = stats(
      contact({
        log: [
          entry({ t: 'call', outcome: 'answered' }),
          entry({ t: 'call', outcome: 'no_answer' }),
          entry({ t: 'call', outcome: 'they_called' }),
          entry({ t: 'text', outcome: 'no_reply' }),
          entry({ t: 'text', outcome: 'they_texted' }),
          entry({ t: 'study', mode: 'virtual' }),
          entry({ t: 'study', mode: 'in_person' }),
          entry({ t: 'study' }),
          entry({ t: 'visit' }),
          entry({ t: 'church' }),
        ],
      }),
    )
    expect(s).toEqual({
      calls: 2, noAnswer: 1, texts: 1, noReply: 1, calledBack: 1,
      textedBack: 1, sIn: 2, sVirt: 1, met: 1, church: 1,
    })
  })
})

describe('course progress', () => {
  const c = contact({ completed: { ea: [1, 2, 5], som: [] } })

  it('doneFor returns an empty list for untouched courses', () => {
    expect(doneFor(c, 'ea')).toEqual([1, 2, 5])
    expect(doneFor(c, 'pa')).toEqual([])
  })

  it('nextIn is one past the highest subject done', () => {
    expect(nextIn(c, 'ea')).toBe(6)
    expect(nextIn(c, 'pa')).toBe(1)
  })

  it('contactTracks lists courses with progress, defaulting to EA', () => {
    expect(contactTracks(c)).toEqual(['ea'])
    expect(contactTracks(contact({ completed: { som: [1], pa: [2] } }))).toEqual(['som', 'pa'])
    expect(contactTracks(contact())).toEqual(['ea'])
  })

  it('progressSummary shows done/total per course', () => {
    expect(progressSummary(c)).toBe(`EA 3/${CURRICULA.ea.lessons.length}`)
    expect(progressSummary(contact())).toBe('not started')
  })
})

describe('labels', () => {
  it('subjectsLabel includes the title for a single subject', () => {
    expect(subjectsLabel([{ k: 'ea', n: 1 }])).toBe('EA #1 ' + CURRICULA.ea.lessons[0])
  })

  it('subjectsLabel groups and sorts several subjects by course', () => {
    expect(
      subjectsLabel([
        { k: 'ea', n: 3 },
        { k: 'som', n: 2 },
        { k: 'ea', n: 1 },
      ]),
    ).toBe('EA #1, #3 + SM #2')
  })

  it('subjectsLabel is empty when there are no subjects', () => {
    expect(subjectsLabel(undefined)).toBe('')
    expect(subjectsLabel([])).toBe('')
  })

  it('respTag shows the response score when present', () => {
    expect(respTag(entry({ t: 'study', response: 4 }))).toBe(' · response 4/5')
    expect(respTag(entry({ t: 'study' }))).toBe('')
  })

  it('avatarBg is stable for the same name', () => {
    expect(avatarBg('Grace')).toBe(avatarBg('Grace'))
    expect(avatarBg('Grace')).toMatch(/^#[0-9A-F]{6}$/)
  })
})

describe('eventLine', () => {
  const c = contact()

  it('says "You" for the current user and the name for others', () => {
    expect(eventLine(entry({ t: 'call', outcome: 'answered', by: 'Ann' }), c, false, 'Ann')).toBe(
      'You called — answered',
    )
    expect(eventLine(entry({ t: 'call', outcome: 'no_answer', by: 'Sky' }), c, true, 'Ann')).toBe(
      'Sky called Grace — no answer',
    )
  })

  it('describes replies from the contact', () => {
    expect(eventLine(entry({ t: 'call', outcome: 'they_called' }), c, false, 'You')).toBe('Grace called back')
    expect(eventLine(entry({ t: 'text', outcome: 'they_texted' }), c, false, 'You')).toBe('Grace texted back')
    expect(eventLine(entry({ t: 'text', outcome: 'replied' }), c, false, 'You')).toBe('You texted — they replied')
  })

  it('describes studies, visits, church and status changes', () => {
    expect(
      eventLine(entry({ t: 'study', mode: 'virtual', subjects: [{ k: 'som', n: 1 }] }), c, true, 'You'),
    ).toBe('You studied SM #1 ' + CURRICULA.som.lessons[0] + ' with Grace (virtual)')
    expect(eventLine(entry({ t: 'visit' }), c, true, 'You')).toBe('You met Grace in person')
    expect(eventLine(entry({ t: 'church' }), c, false, 'You')).toBe('Grace came to church')
    expect(eventLine(entry({ t: 'status', status: 'dnc' }), c, true, 'You')).toBe(
      'You marked Grace Do Not Contact',
    )
    expect(eventLine(entry({ t: 'status', status: 'follow_up' }), c, false, 'You')).toBe(
      'You marked for Follow Up',
    )
  })

  it('describes scheduled studies with the date', () => {
    const when = '2026-09-30T12:00:00Z'
    expect(fmtWhen(when)).toMatch(/^\w{3}, \w{3} \d{1,2} \d{1,2}:\d{2}\s?[AP]M$/)
    expect(eventLine(entry({ t: 'schedule', when }), c, false, 'You')).toBe(
      'You scheduled a study for ' + fmtWhen(when),
    )
  })
})

describe('eventDot', () => {
  it('colours by event kind and outcome', () => {
    expect(eventDot(entry({ t: 'study' }))).toBe('#C56A3D')
    expect(eventDot(entry({ t: 'church' }))).toBe('#4E9963')
    expect(eventDot(entry({ t: 'status', status: 'dnc' }))).toBe('#B05B4C')
    expect(eventDot(entry({ t: 'call', outcome: 'they_called' }))).toBe('#4E9963')
    expect(eventDot(entry({ t: 'text', outcome: 'no_reply' }))).toBe('#B05B4C')
    expect(eventDot(entry({ t: 'call', outcome: 'answered' }))).toBe('#B8A88E')
  })
})
