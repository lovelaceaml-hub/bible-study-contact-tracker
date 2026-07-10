// Domain types for the Bible study contact tracker.
// Ported from the v4 design's data model (see project/data.js).

export type TrackKey = string // "ea" | "som" | "pa" and any future course

export type ContactStatus = 'active' | 'follow_up' | 'dnc'

export type LogType =
  | 'call'
  | 'text'
  | 'study'
  | 'visit'
  | 'church'
  | 'schedule'
  | 'status'

export type CallOutcome = 'answered' | 'no_answer' | 'they_called'
export type TextOutcome = 'replied' | 'no_reply' | 'they_texted'
export type Outcome = CallOutcome | TextOutcome

export type StudyMode = 'in_person' | 'virtual'

/** A single subject within a course, e.g. { k: "ea", n: 4 }. */
export interface SubjectRef {
  k: TrackKey
  n: number
}

export interface LogEntry {
  id?: string
  t: LogType
  date: string // ISO
  by: string // display name of who logged it
  outcome?: Outcome
  mode?: StudyMode
  subjects?: SubjectRef[]
  response?: number // 1..5
  note?: string
  when?: string // ISO — for scheduled studies
  status?: ContactStatus // for status entries
}

export interface Scheduled {
  when: string // ISO
  track?: TrackKey
  subjects?: SubjectRef[]
  mode?: StudyMode
}

/** A registered app member (someone with an account), e.g. a groupmate or a
 *  preaching partner. Distinct from a Contact, which is a person being taught. */
export interface Member {
  id: string
  name: string
}

export interface Contact {
  id: string
  name: string
  phone: string
  metWith: string[] // display names present when met (includes "You" / current user)
  metAt: string
  metDate: string // ISO
  status: ContactStatus
  completed: Record<TrackKey, number[]> // subjects done per course
  scheduled: Scheduled[]
  log: LogEntry[]
  // Synced mode only (not stored in the jsonb payload):
  ownerId?: string // which member this contact belongs to
  ownerName?: string // that member's display name
  partners?: Member[] // preaching partners added to this specific contact
}

export interface Curriculum {
  name: string
  short: string
  lessons: string[]
}

export type Curricula = Record<TrackKey, Curriculum>

/** The draft used by the Quick Log flow. */
export interface Draft {
  cid: string | null
  action: LogType | 'follow_up' | 'dnc' | null
  outcome: Outcome | null
  mode: StudyMode
  track: TrackKey
  subjects: SubjectRef[]
  response: number | null
  note: string
  schedDate: string
  schedTime: string
}

export interface AddDraft {
  name: string
  phone: string
  metAt: string
  metWith: string[]
}

/** Pending "you just called/texted — log it?" prompt. */
export interface Pending {
  cid: string
  kind: 'call' | 'text'
}
