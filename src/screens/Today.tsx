import { useMemo } from 'react'
import { useApp } from '../state'
import {
  avatarBg,
  badge,
  daysLabel,
  daysAgo,
  eventLine,
  lastDays,
  subjectsLabel,
} from '../lib/logic'
import { CURRICULA } from '../lib/curricula'
import { Avatar, C, cardBase, DayBadge } from '../ui'

const telHref = (phone: string) => 'tel:' + phone.replace(/[^0-9+]/g, '')
const smsHref = (phone: string) => 'sms:' + phone.replace(/[^0-9+]/g, '')

export default function Today() {
  const { contacts, me, reminderDays, openContact, markContacted } = useApp()

  const m = useMemo(() => {
    const now = new Date()
    const hour = now.getHours()
    const status = (c: (typeof contacts)[number]) => c.status || 'active'
    const withDays = contacts.map((c) => ({ c, days: lastDays(c) }))

    const weekEvents = contacts.flatMap((c) => c.log.filter((e) => daysAgo(e.date) < 7))

    const upcoming: { c: (typeof contacts)[number]; when: string; s: (typeof contacts)[number]['scheduled'][number] }[] = []
    contacts.forEach((c) =>
      (c.scheduled || []).forEach((s) => {
        if (new Date(s.when) > new Date(Date.now() - 86400000)) upcoming.push({ c, when: s.when, s })
      }),
    )
    upcoming.sort((a, b) => +new Date(a.when) - +new Date(b.when))

    const followUps = withDays
      .filter((x) => status(x.c) !== 'dnc' && (x.days >= reminderDays || status(x.c) === 'follow_up'))
      .sort(
        (a, b) =>
          Number(status(b.c) === 'follow_up') - Number(status(a.c) === 'follow_up') || b.days - a.days,
      )

    return {
      todayDate: now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
      greeting: hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening',
      studiesWeek: weekEvents.filter((e) => e.t === 'study').length,
      reachWeek: weekEvents.filter((e) => e.t === 'call' || e.t === 'text').length,
      upcoming,
      followUps,
    }
  }, [contacts, reminderDays])

  const noContacts = contacts.length === 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingTop: 8 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: C.mutedWarm }}>{m.todayDate}</div>
        <div style={{ fontSize: 26, fontWeight: 800 }}>{m.greeting}</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
        <Stat n={m.studiesWeek} label="studies this week" color={C.terracotta} />
        <Stat n={m.reachWeek} label="reach-outs" color={C.green} />
        <Stat n={contacts.length} label="contacts" />
      </div>

      {noContacts && (
        <div style={welcomeBox}>
          Welcome! Add your first contact in the People tab to get started.
        </div>
      )}

      {m.upcoming.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 17, fontWeight: 800 }}>Scheduled studies</div>
          {m.upcoming.map(({ c, s }, i) => {
            const dt = new Date(s.when)
            return (
              <div key={i} onClick={() => openContact(c.id)} style={schedCard}>
                <div style={schedDate}>
                  <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase' }}>
                    {dt.toLocaleDateString('en-US', { month: 'short' })}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 800, lineHeight: 1 }}>{dt.getDate()}</div>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 700, color: '#F7F2E9' }}>
                    {c.name + ' — ' + (subjectsLabel(s.subjects) || (CURRICULA[s.track ?? 'ea'] || CURRICULA.ea).name)}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#B7AE9F' }}>
                    {dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) +
                      (s.mode === 'virtual' ? ' · virtual' : ' · in person')}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 17, fontWeight: 800 }}>Follow up today</div>
        <div style={{ fontSize: 12.5, fontWeight: 600, color: C.mutedWarm }}>
          {reminderDays + '+ days quiet'}
        </div>
      </div>

      {m.followUps.map(({ c, days }) => {
        const last = c.log[0]
        const fu = (c.status || 'active') === 'follow_up'
        const b = fu ? { bg: '#F6ECD6', fg: '#A07A2E' } : badge(days)
        return (
          <div key={c.id} style={{ ...cardBase, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }} onClick={() => openContact(c.id)}>
              <Avatar name={c.name} bg={avatarBg(c.name)} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 15.5, fontWeight: 700 }}>{c.name}</div>
                <div style={{ fontSize: 12.5, color: C.muted, fontWeight: 500 }}>
                  {last ? 'Last: ' + eventLine(last, c, false, me) : 'No contact logged yet'}
                </div>
              </div>
              <DayBadge label={fu ? 'follow up' : daysLabel(days)} bg={b.bg} fg={b.fg} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <a href={telHref(c.phone)} onClick={() => markContacted(c.id, 'call')} style={quickBtn}>Call</a>
              <a href={smsHref(c.phone)} onClick={() => markContacted(c.id, 'text')} style={quickBtn}>Text</a>
            </div>
          </div>
        )
      })}

      {contacts.length > 0 && m.followUps.length === 0 && (
        <div style={allClearBox}>Everyone has been contacted recently. Well done!</div>
      )}
    </div>
  )
}

function Stat({ n, label, color }: { n: number; label: string; color?: string }) {
  return (
    <div style={{ ...cardBase, borderRadius: 16, padding: 12, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div style={{ fontSize: 22, fontWeight: 800, color: color ?? C.ink }}>{n}</div>
      <div style={{ fontSize: 11.5, fontWeight: 600, color: C.muted }}>{label}</div>
    </div>
  )
}

const welcomeBox: React.CSSProperties = {
  background: C.cream,
  borderRadius: 18,
  padding: 18,
  fontSize: 14,
  fontWeight: 600,
  color: '#8A5A32',
  textAlign: 'center',
  lineHeight: 1.5,
}
const allClearBox: React.CSSProperties = {
  background: '#EDF3EA',
  borderRadius: 18,
  padding: 18,
  fontSize: 14,
  fontWeight: 600,
  color: '#4E7A54',
  textAlign: 'center',
}
const schedCard: React.CSSProperties = {
  background: C.dark,
  borderRadius: 18,
  padding: '14px 16px',
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  cursor: 'pointer',
}
const schedDate: React.CSSProperties = {
  width: 46,
  borderRadius: 12,
  background: '#544D42',
  color: '#F2C69B',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  padding: '6px 0',
  flexShrink: 0,
}
const quickBtn: React.CSSProperties = {
  flex: 1,
  textAlign: 'center',
  background: C.cream,
  color: '#8A5A32',
  fontSize: 13,
  fontWeight: 700,
  borderRadius: 12,
  padding: '9px 0',
}
