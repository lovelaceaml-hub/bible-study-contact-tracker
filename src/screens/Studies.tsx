import { useMemo } from 'react'
import { useApp } from '../state'
import { contactTracks, daysAgo, doneFor, nextIn } from '../lib/logic'
import { CURRICULA } from '../lib/curricula'
import { C, cardBase } from '../ui'

export default function Studies() {
  const { contacts, openContact } = useApp()

  const m = useMemo(() => {
    const monthEvents = contacts.flatMap((c) => c.log.filter((e) => daysAgo(e.date) < 30))
    const cards: {
      id: string
      name: string
      trackLabel: string
      pct: string
      nextLine: string
    }[] = []
    contacts.forEach((c) => {
      if ((c.status || 'active') === 'dnc') return
      contactTracks(c).forEach((k) => {
        const tr = CURRICULA[k]
        const done = doneFor(c, k).length
        const total = tr.lessons.length
        const next = nextIn(c, k)
        cards.push({
          id: c.id,
          name: c.name,
          trackLabel: tr.name + ' · ' + done + '/' + total,
          pct: Math.round((done / Math.max(1, total)) * 100) + '%',
          nextLine:
            next <= total
              ? 'Next: #' + next + ' ' + (tr.lessons[next - 1] || 'Subject ' + next)
              : 'Course complete!',
        })
      })
    })
    return {
      studiesMonth: monthEvents.filter((e) => e.t === 'study').length,
      churchMonth: monthEvents.filter((e) => e.t === 'church').length,
      cards,
    }
  }, [contacts])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ fontSize: 26, fontWeight: 800, paddingTop: 8 }}>Studies</div>

      <div style={{ background: C.dark, borderRadius: 18, padding: '16px 18px', display: 'flex', gap: 20 }}>
        <DarkStat n={m.studiesMonth} label="studies this month" />
        <DarkStat n={m.churchMonth} label="church visits" />
      </div>

      {m.cards.map((sc, i) => (
        <div
          key={sc.id + i}
          onClick={() => openContact(sc.id)}
          style={{ ...cardBase, padding: '15px 16px', display: 'flex', flexDirection: 'column', gap: 9, marginBottom: 9, cursor: 'pointer' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{sc.name}</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.mutedWarm }}>{sc.trackLabel}</div>
          </div>
          <ProgressBar pct={sc.pct} />
          <div style={{ fontSize: 12.5, color: C.muted, fontWeight: 500 }}>{sc.nextLine}</div>
        </div>
      ))}
    </div>
  )
}

function DarkStat({ n, label }: { n: number; label: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div style={{ fontSize: 22, fontWeight: 800, color: '#F2C69B' }}>{n}</div>
      <div style={{ fontSize: 11.5, fontWeight: 600, color: '#B7AE9F' }}>{label}</div>
    </div>
  )
}

export function ProgressBar({ pct }: { pct: string }) {
  return (
    <div style={{ height: 8, borderRadius: 999, background: C.field, overflow: 'hidden' }}>
      <div style={{ height: '100%', borderRadius: 999, background: C.terracotta, width: pct }} />
    </div>
  )
}
