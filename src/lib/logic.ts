import type { Contact, Curricula, LogEntry, SubjectRef, TrackKey } from './types'
import { CURRICULA, TRACK_KEYS } from './curricula'

// Pure domain helpers, ported from the v4 design's Component.renderVals methods.
// Everything here is stateless: given a contact (+ the current user's display
// name where relevant) it derives the numbers and labels the UI renders.

const cu = (): Curricula => CURRICULA

export function doneFor(c: Contact, k: TrackKey): number[] {
  return (c.completed && c.completed[k]) || []
}

export function daysAgo(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000))
}

/** Days since the most recent contact (log entry or the day they were met). */
export function lastDays(c: Contact): number {
  const dates = c.log.map((e) => e.date).concat([c.metDate])
  return Math.min(...dates.map((dd) => daysAgo(dd)))
}

export interface ContactStats {
  calls: number
  noAnswer: number
  texts: number
  noReply: number
  calledBack: number
  textedBack: number
  sIn: number
  sVirt: number
  met: number
  church: number
}

export function stats(c: Contact): ContactStats {
  const s: ContactStats = {
    calls: 0, noAnswer: 0, texts: 0, noReply: 0, calledBack: 0,
    textedBack: 0, sIn: 0, sVirt: 0, met: 0, church: 0,
  }
  c.log.forEach((e) => {
    if (e.t === 'call') {
      if (e.outcome === 'they_called') s.calledBack++
      else {
        s.calls++
        if (e.outcome === 'no_answer') s.noAnswer++
      }
    }
    if (e.t === 'text') {
      if (e.outcome === 'they_texted') s.textedBack++
      else {
        s.texts++
        if (e.outcome === 'no_reply') s.noReply++
      }
    }
    if (e.t === 'study') e.mode === 'virtual' ? s.sVirt++ : s.sIn++
    if (e.t === 'visit') s.met++
    if (e.t === 'church') s.church++
  })
  return s
}

export function badge(days: number): { bg: string; fg: string } {
  if (days <= 3) return { bg: '#E4EFE2', fg: '#4E7A54' }
  if (days <= 7) return { bg: '#F6ECD6', fg: '#A07A2E' }
  return { bg: '#F6DFD6', fg: '#B05B4C' }
}

const AVATAR_HUES = ['#C56A3D', '#7A9464', '#64868F', '#B08A4E', '#9A6B8C', '#5B8467']
export function avatarBg(name: string): string {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 997
  return AVATAR_HUES[h % AVATAR_HUES.length]
}

export function respTag(e: LogEntry): string {
  return e.response ? ' · response ' + e.response + '/5' : ''
}

export function subjectsLabel(subjects: SubjectRef[] | undefined): string {
  const c = cu()
  const list = subjects || []
  if (!list.length) return ''
  const byK: Record<string, number[]> = {}
  list.forEach((s) => {
    ;(byK[s.k] = byK[s.k] || []).push(s.n)
  })
  return Object.keys(byK)
    .map((k) => {
      const tr = c[k] || { short: k, lessons: [] as string[], name: k }
      const nums = byK[k].sort((a, b) => a - b)
      const label = tr.short + ' #' + nums.join(', #')
      if (list.length === 1) {
        const t = tr.lessons[nums[0] - 1]
        return label + (t ? ' ' + t : '')
      }
      return label
    })
    .join(' + ')
}

export function fmtWhen(iso: string): string {
  const dt = new Date(iso)
  return (
    dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) +
    ' ' +
    dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  )
}

export function eventLine(e: LogEntry, c: Contact, withName: boolean, me: string): string {
  const who = e.by === me ? 'You' : e.by
  const nm = withName ? ' ' + c.name : ''
  switch (e.t) {
    case 'call':
      if (e.outcome === 'they_called') return c.name + ' called back'
      return who + ' called' + nm + (e.outcome === 'answered' ? ' — answered' : ' — no answer')
    case 'text':
      if (e.outcome === 'they_texted') return c.name + ' texted back'
      return who + ' texted' + nm + (e.outcome === 'replied' ? ' — they replied' : ' — no reply')
    case 'study':
      return (
        who + ' studied ' + subjectsLabel(e.subjects) +
        (withName ? ' with ' + c.name : '') +
        (e.mode === 'virtual' ? ' (virtual)' : ' (in person)')
      )
    case 'visit':
      return who + ' met' + (withName ? ' ' + c.name : '') + ' in person'
    case 'church':
      return c.name + ' came to church'
    case 'schedule':
      return (
        who + ' scheduled a study' +
        (withName ? ' with ' + c.name : '') +
        (e.subjects && e.subjects.length ? ' — ' + subjectsLabel(e.subjects) : '') +
        ' for ' + fmtWhen(e.when!)
      )
    case 'status':
      return e.status === 'dnc'
        ? who + ' marked' + nm + ' Do Not Contact'
        : who + ' marked' + nm + ' for Follow Up'
    default:
      return ''
  }
}

export function eventDot(e: LogEntry): string {
  if (e.t === 'study' || e.t === 'schedule') return '#C56A3D'
  if (e.t === 'church') return '#4E9963'
  if (e.t === 'status') return e.status === 'dnc' ? '#B05B4C' : '#C08A3E'
  if (e.outcome === 'they_called' || e.outcome === 'they_texted') return '#4E9963'
  if (e.outcome === 'no_answer' || e.outcome === 'no_reply') return '#B05B4C'
  return '#B8A88E'
}

export function daysLabel(d: number): string {
  return d === 0 ? 'today' : d + 'd'
}

/** Next subject number to study in a course (max done + 1). */
export function nextIn(c: Contact, k: TrackKey): number {
  const done = doneFor(c, k)
  return (done.length ? Math.max(...done) : 0) + 1
}

/** Courses a contact has progress in (defaults to ['ea'] when none started). */
export function contactTracks(c: Contact): TrackKey[] {
  const withProgress = TRACK_KEYS.filter((k) => doneFor(c, k).length > 0)
  return withProgress.length ? withProgress : ['ea']
}

export function progressSummary(c: Contact): string {
  const c2 = cu()
  const parts = TRACK_KEYS.filter((k) => doneFor(c, k).length > 0).map(
    (k) => c2[k].short + ' ' + doneFor(c, k).length + '/' + c2[k].lessons.length,
  )
  return parts.length ? parts.join(' · ') : 'not started'
}
