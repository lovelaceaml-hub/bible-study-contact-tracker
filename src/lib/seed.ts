import type { Contact } from './types'

// Seed data ported from the v4 design (project/data.js). Dates are computed
// relative to "now" so the demo always looks fresh. Contact ids c1..c6 are the
// "sample" markers used by the "remove sample contacts" button.
export const SEED_TEAM = ['You', 'Sky', 'Elder Kim']

const DAY = 86400000
const d = (n: number) => new Date(Date.now() - n * DAY).toISOString()
const dp = (n: number) => new Date(Date.now() + n * DAY).toISOString()

export function seedContacts(): Contact[] {
  return [
    {
      id: 'c1',
      name: 'Dominic',
      phone: '(555) 201-8834',
      metWith: ['You', 'Sky'],
      metAt: 'Downtown preaching',
      metDate: d(21),
      status: 'active',
      completed: { ea: [1, 2, 3] },
      scheduled: [
        { when: dp(2), track: 'ea', subjects: [{ k: 'ea', n: 4 }], mode: 'in_person' },
      ],
      log: [
        { t: 'study', mode: 'in_person', subjects: [{ k: 'ea', n: 3 }], response: 5, date: d(2), by: 'You', note: 'Very engaged, asked about the Tree of Life' },
        { t: 'text', outcome: 'replied', response: 4, date: d(4), by: 'You' },
        { t: 'study', mode: 'virtual', subjects: [{ k: 'ea', n: 2 }], response: 4, date: d(8), by: 'You' },
        { t: 'text', outcome: 'they_texted', response: 4, date: d(9), by: 'You' },
        { t: 'study', mode: 'in_person', subjects: [{ k: 'ea', n: 1 }], response: 3, date: d(13), by: 'Sky' },
        { t: 'call', outcome: 'answered', response: 3, date: d(15), by: 'You' },
        { t: 'call', outcome: 'no_answer', date: d(20), by: 'You' },
      ],
    },
    {
      id: 'c2',
      name: 'Maria S.',
      phone: '(555) 318-0042',
      metWith: ['You'],
      metAt: 'Bus stop, 5th Ave',
      metDate: d(45),
      status: 'active',
      completed: { ea: [1, 2, 3, 4, 5, 6, 7], som: [1] },
      scheduled: [],
      log: [
        { t: 'church', response: 5, date: d(3), by: 'You', note: 'Came to Sabbath service!' },
        { t: 'study', mode: 'in_person', subjects: [{ k: 'ea', n: 6 }, { k: 'ea', n: 7 }, { k: 'som', n: 1 }], response: 5, date: d(6), by: 'You' },
        { t: 'call', outcome: 'they_called', response: 4, date: d(7), by: 'You' },
        { t: 'study', mode: 'virtual', subjects: [{ k: 'ea', n: 5 }], response: 4, date: d(18), by: 'You' },
        { t: 'call', outcome: 'answered', response: 3, date: d(20), by: 'You' },
      ],
    },
    {
      id: 'c3',
      name: 'James T.',
      phone: '(555) 774-2210',
      metWith: ['You', 'Sky', 'Elder Kim'],
      metAt: 'Campus outreach',
      metDate: d(30),
      status: 'follow_up',
      completed: { ea: [1] },
      scheduled: [],
      log: [
        { t: 'status', status: 'follow_up', date: d(8), by: 'Sky', note: 'Busy season at work — try again in a couple weeks' },
        { t: 'text', outcome: 'no_reply', date: d(9), by: 'Sky' },
        { t: 'call', outcome: 'no_answer', date: d(11), by: 'You' },
        { t: 'study', mode: 'virtual', subjects: [{ k: 'ea', n: 1 }], response: 2, date: d(16), by: 'Sky' },
      ],
    },
    {
      id: 'c4',
      name: 'Aaliyah',
      phone: '(555) 640-9917',
      metWith: ['Sky'],
      metAt: 'Park preaching',
      metDate: d(12),
      status: 'active',
      completed: {},
      scheduled: [
        { when: dp(5), track: 'ea', subjects: [{ k: 'ea', n: 1 }], mode: 'virtual' },
      ],
      log: [
        { t: 'text', outcome: 'replied', response: 4, date: d(5), by: 'Sky', note: 'Wants to study next week' },
        { t: 'call', outcome: 'no_answer', date: d(8), by: 'Sky' },
      ],
    },
    {
      id: 'c5',
      name: 'Peter O.',
      phone: '(555) 883-1276',
      metWith: ['You'],
      metAt: 'Laundromat',
      metDate: d(60),
      status: 'active',
      completed: { som: [1, 2] },
      scheduled: [],
      log: [
        { t: 'call', outcome: 'no_answer', date: d(14), by: 'You' },
        { t: 'text', outcome: 'no_reply', date: d(14), by: 'You' },
        { t: 'study', mode: 'in_person', subjects: [{ k: 'som', n: 2 }], response: 3, date: d(26), by: 'You' },
        { t: 'visit', response: 4, date: d(33), by: 'You' },
        { t: 'study', mode: 'in_person', subjects: [{ k: 'som', n: 1 }], response: 4, date: d(40), by: 'You' },
      ],
    },
    {
      id: 'c6',
      name: 'Rob K.',
      phone: '(555) 402-5561',
      metWith: ['You'],
      metAt: 'Street preaching',
      metDate: d(38),
      status: 'dnc',
      completed: {},
      scheduled: [],
      log: [
        { t: 'status', status: 'dnc', date: d(15), by: 'You', note: 'Asked not to be contacted again' },
        { t: 'call', outcome: 'answered', response: 1, date: d(15), by: 'You' },
        { t: 'text', outcome: 'no_reply', date: d(22), by: 'You' },
      ],
    },
  ]
}

export const isSampleId = (id: string) => /^c\d$/.test(id)
