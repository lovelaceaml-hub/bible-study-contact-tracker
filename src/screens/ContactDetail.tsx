import { useState } from 'react'
import { useApp } from '../state'
import type { Contact } from '../lib/types'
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
  respTag,
  stats,
  subjectsLabel,
} from '../lib/logic'
import { CURRICULA } from '../lib/curricula'
import { Avatar, C, cardBase } from '../ui'
import { ProgressBar } from './Studies'

const telHref = (phone: string) => 'tel:' + phone.replace(/[^0-9+]/g, '')
const smsHref = (phone: string) => 'sms:' + phone.replace(/[^0-9+]/g, '')

export default function ContactDetail({ contact: c }: { contact: Contact }) {
  const { me, uid, pending, back, openLog, markContacted, dismissPending, supportsSharing } = useApp()

  const s = stats(c)
  const days = lastDays(c)
  const b = badge(days)
  const others = c.metWith.filter((mm) => mm !== me && mm !== 'You')
  const st = c.status || 'active'
  const nextSched = (c.scheduled || [])
    .filter((x) => new Date(x.when) > new Date(Date.now() - 86400000))
    .sort((a, b2) => +new Date(a.when) - +new Date(b2.when))[0]
  const isPending = pending && pending.cid === c.id

  const statusChip =
    st === 'dnc' ? 'DNC' : st === 'follow_up' ? 'Follow up' : null
  const statusBg = st === 'dnc' ? '#F6DFD6' : '#F6ECD6'
  const statusFg = st === 'dnc' ? '#B05B4C' : '#A07A2E'

  const statTiles = [
    { label: 'Calls made', n: s.calls, color: C.ink },
    { label: 'No answer', n: s.noAnswer, color: s.noAnswer ? '#B05B4C' : '#B8A88E' },
    { label: 'Texts sent', n: s.texts, color: C.ink },
    { label: 'No reply', n: s.noReply, color: s.noReply ? '#B05B4C' : '#B8A88E' },
    { label: 'They called', n: s.calledBack, color: s.calledBack ? '#4E9963' : '#B8A88E' },
    { label: 'They texted', n: s.textedBack, color: s.textedBack ? '#4E9963' : '#B8A88E' },
    { label: 'Studies · in person', n: s.sIn, color: C.terracotta },
    { label: 'Studies · virtual', n: s.sVirt, color: C.terracotta },
    { label: 'Met in person', n: s.met, color: C.ink },
    { label: 'Came to church', n: s.church, color: s.church ? '#4E9963' : '#B8A88E' },
  ]

  const solidBtn: React.CSSProperties = {
    flex: 1,
    textAlign: 'center',
    background: C.terracotta,
    color: '#fff',
    fontSize: 14,
    fontWeight: 800,
    borderRadius: 14,
    padding: '12px 0',
  }

  return (
    <div style={{ position: 'absolute', inset: 0, background: C.bg, overflowY: 'auto', padding: '8px 18px 90px 18px', zIndex: 5 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
        <button onClick={back} style={{ border: 'none', cursor: 'pointer', background: 'none', color: C.terracotta, fontFamily: 'inherit', fontSize: 14.5, fontWeight: 700, textAlign: 'left', padding: '10px 0 0 0' }}>
          ← Back
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Avatar name={c.name} bg={avatarBg(c.name)} size={56} font={22} />
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{c.name}</div>
              {statusChip && (
                <div style={{ background: statusBg, color: statusFg, fontSize: 10.5, fontWeight: 800, borderRadius: 999, padding: '3px 9px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {statusChip}
                </div>
              )}
            </div>
            <div style={{ fontSize: 13, color: C.muted, fontWeight: 600 }}>{c.phone || 'no phone yet'}</div>
          </div>
          <div style={{ background: b.bg, color: b.fg, fontSize: 12, fontWeight: 800, borderRadius: 999, padding: '5px 11px' }}>
            {days === 0 ? 'today' : days + 'd since contact'}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <a href={telHref(c.phone)} onClick={() => markContacted(c.id, 'call')} style={solidBtn}>Call</a>
          <a href={smsHref(c.phone)} onClick={() => markContacted(c.id, 'text')} style={solidBtn}>Text</a>
          <button onClick={() => openLog(c.id, null)} style={{ flex: 1.4, border: 'none', cursor: 'pointer', background: C.dark, color: '#F7F2E9', fontFamily: 'inherit', fontSize: 14, fontWeight: 800, borderRadius: 14, padding: '12px 0' }}>
            Log something
          </button>
        </div>

        {isPending && (
          <div style={{ background: '#FFF3E4', border: '2px solid #EFC9A4', borderRadius: 16, padding: '13px 15px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#8A5A32', lineHeight: 1.4 }}>
              {'Just ' + (pending!.kind === 'call' ? 'called' : 'texted') + ' ' + c.name + '? Log what happened while it’s fresh.'}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => openLog(c.id, pending ? pending.kind : 'call')} style={{ flex: 1, border: 'none', cursor: 'pointer', background: C.terracotta, color: '#fff', fontFamily: 'inherit', fontSize: 13, fontWeight: 800, borderRadius: 11, padding: '9px 0' }}>
                Log it
              </button>
              <button onClick={dismissPending} style={{ flex: 1, border: 'none', cursor: 'pointer', background: C.cream, color: '#8A5A32', fontFamily: 'inherit', fontSize: 13, fontWeight: 700, borderRadius: 11, padding: '9px 0' }}>
                Not now
              </button>
            </div>
          </div>
        )}

        {nextSched && (
          <div style={{ background: C.dark, borderRadius: 14, padding: '12px 15px', fontSize: 13, fontWeight: 700, color: '#F2C69B' }}>
            {'Next study: ' + fmtWhen(nextSched.when) + (nextSched.subjects && nextSched.subjects.length ? ' — ' + subjectsLabel(nextSched.subjects) : '')}
          </div>
        )}

        <div style={{ background: C.cream, borderRadius: 14, padding: '11px 14px', fontSize: 12.5, fontWeight: 600, color: '#8A5A32', lineHeight: 1.45 }}>
          {'Met ' + daysAgo(c.metDate) + ' days ago at ' + c.metAt +
            (c.ownerId && uid && c.ownerId !== uid
              ? ' · ' + (c.ownerName || 'a groupmate') + '’s contact'
              : others.length
                ? ' · with ' + others.join(', ')
                : '')}
        </div>

        {supportsSharing && <Partners contact={c} />}

        {contactTracks(c).map((k) => {
          const tr = CURRICULA[k]
          const done = doneFor(c, k).length
          const total = tr.lessons.length
          const next = nextIn(c, k)
          return (
            <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 4 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <div style={{ fontSize: 13, fontWeight: 800 }}>{tr.name}</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.mutedWarm }}>{done + ' of ' + total}</div>
              </div>
              <ProgressBar pct={Math.round((done / Math.max(1, total)) * 100) + '%'} />
              <div style={{ fontSize: 12.5, color: C.muted, fontWeight: 500 }}>
                {next <= total ? 'Next: #' + next + ' ' + (tr.lessons[next - 1] || 'Subject ' + next) : 'Course complete!'}
              </div>
            </div>
          )
        })}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {statTiles.map((t) => (
            <div key={t.label} style={{ ...cardBase, borderRadius: 14, padding: '10px 13px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 2px rgba(60,45,30,0.05)' }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: C.muted }}>{t.label}</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: t.color }}>{t.n}</div>
            </div>
          ))}
        </div>

        <div style={{ fontSize: 16, fontWeight: 800 }}>History</div>
        {c.log.length === 0 && (
          <div style={{ fontSize: 13, color: C.muted, fontWeight: 500 }}>Nothing logged yet.</div>
        )}
        {c.log.map((e, i) => (
          <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '9px 2px', borderBottom: `1px solid ${C.line}` }}>
            <div style={{ width: 9, height: 9, borderRadius: '50%', background: eventDot(e), marginTop: 6, flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.4 }}>{eventLine(e, c, false, me)}</div>
              {e.note && (
                <div style={{ fontSize: 12.5, color: C.muted, fontStyle: 'italic', lineHeight: 1.4 }}>{'“' + e.note + '”'}</div>
              )}
              <div style={{ fontSize: 12, color: C.mutedWarm, fontWeight: 600 }}>
                {'by ' + e.by + ' · ' + daysLabel(daysAgo(e.date)) + (daysAgo(e.date) ? ' ago' : '') + respTag(e)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Preaching partners: the specific members working with this one person.
 *  Partners see (and can log on) this contact even from another group. */
function Partners({ contact: c }: { contact: Contact }) {
  const { members, uid, findMember, addPartner, removePartner, showToast } = useApp()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const partners = c.partners ?? []
  const partnerIds = new Set(partners.map((p) => p.id))
  // Groupmates who could be added (not me, not the owner, not already partners).
  const candidates = members.filter(
    (m) => m.id !== uid && m.id !== c.ownerId && !partnerIds.has(m.id),
  )

  const add = async (userId: string, name: string) => {
    setErr(null)
    setBusy(true)
    try {
      await addPartner(c.id, userId)
      showToast('Added ' + name + ' as a partner')
      setEmail('')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not add partner')
    } finally {
      setBusy(false)
    }
  }

  const addByEmail = async () => {
    setErr(null)
    setBusy(true)
    try {
      const found = await findMember(email)
      if (!found) {
        setErr('No member found with that email — they need to sign in to the app once first.')
        return
      }
      if (found.id === uid || found.id === c.ownerId || partnerIds.has(found.id)) {
        setErr(found.id === uid ? 'That’s you — you already see this contact.' : 'They can already see this contact.')
        return
      }
      await addPartner(c.id, found.id)
      showToast('Added ' + found.name + ' as a partner')
      setEmail('')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not add partner')
    } finally {
      setBusy(false)
    }
  }

  const chip: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 7,
    background: C.field,
    borderRadius: 999,
    padding: '7px 12px',
    fontSize: 13,
    fontWeight: 700,
    color: C.ink,
  }

  return (
    <div style={{ ...cardBase, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ fontSize: 14, fontWeight: 800 }}>Preaching partners</div>
      <div style={{ fontSize: 12, color: C.muted, fontWeight: 500, lineHeight: 1.45 }}>
        Partners see this contact and its updates — even if they’re in a different group.
      </div>

      {partners.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {partners.map((p) => (
            <span key={p.id} style={chip}>
              {p.name}
              <button
                onClick={() => {
                  void removePartner(c.id, p.id).then(
                    () => showToast('Removed ' + p.name),
                    (e: unknown) => showToast('Not saved: ' + (e instanceof Error ? e.message : 'please try again')),
                  )
                }}
                aria-label={'Remove ' + p.name}
                style={{ border: 'none', background: 'none', cursor: 'pointer', color: C.mutedWarm, fontSize: 15, fontWeight: 800, padding: 0, lineHeight: 1 }}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {candidates.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: C.mutedWarm, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Add from your group
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {candidates.map((mm) => (
              <button
                key={mm.id}
                onClick={() => void add(mm.id, mm.name)}
                disabled={busy}
                style={{ border: '2px solid #EAE0CF', cursor: 'pointer', background: '#fff', color: C.ink, fontFamily: 'inherit', fontSize: 13, fontWeight: 700, borderRadius: 999, padding: '6px 13px' }}
              >
                + {mm.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (email.trim() && !busy) void addByEmail()
        }}
        style={{ display: 'flex', gap: 8 }}
      >
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Add by email (any group)"
          style={{ flex: 1, border: 'none', outline: 'none', background: C.field, borderRadius: 12, padding: '10px 13px', fontFamily: 'inherit', fontSize: 13.5, color: C.ink }}
        />
        <button
          type="submit"
          disabled={!email.trim() || busy}
          style={{ border: 'none', cursor: email.trim() && !busy ? 'pointer' : 'default', background: email.trim() && !busy ? C.terracotta : '#D9CBB4', color: '#fff', fontFamily: 'inherit', fontSize: 13, fontWeight: 800, borderRadius: 12, padding: '0 16px' }}
        >
          {busy ? '…' : 'Add'}
        </button>
      </form>
      {err && <div style={{ fontSize: 12.5, color: '#B05B4C', fontWeight: 600 }}>{err}</div>}
    </div>
  )
}
