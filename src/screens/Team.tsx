import { useMemo } from 'react'
import { useApp } from '../state'
import { avatarBg, daysAgo, daysLabel, eventDot, eventLine, respTag } from '../lib/logic'
import { isSampleId } from '../lib/seed'
import { Avatar, C, cardBase } from '../ui'

export default function Team() {
  const { contacts, team, me, supportsSamples, removeSamples, synced, groupName, inviteCode, signOut } =
    useApp()

  const m = useMemo(() => {
    const mates = team.filter((t) => t !== me && t !== 'You')
    const teammates = mates.map((t) => {
      const shared = contacts.filter((c) => c.metWith.includes(t)).length
      return {
        name: t,
        shared,
        subLine: shared + ' shared contact' + (shared === 1 ? '' : 's'),
      }
    })
    const feed = contacts
      .flatMap((c) => c.log.map((e) => ({ e, c })))
      .sort((a, b) => +new Date(b.e.date) - +new Date(a.e.date))
      .slice(0, 12)
      .map(({ e, c }) => ({
        line: eventLine(e, c, true, me),
        meta:
          daysLabel(daysAgo(e.date)) +
          (daysAgo(e.date) ? ' ago' : '') +
          respTag(e) +
          ' · shared with ' +
          (c.metWith.filter((mm) => mm !== e.by).join(', ') || 'just you'),
        dot: eventDot(e),
      }))
    return { teammates, feed }
  }, [contacts, team, me])

  const hasSample = contacts.some((c) => isSampleId(c.id))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ fontSize: 26, fontWeight: 800, paddingTop: 8 }}>Team</div>

      <div style={{ background: C.cream, borderRadius: 16, padding: '13px 16px', fontSize: 13, fontWeight: 600, color: '#8A5A32', lineHeight: 1.45 }}>
        Contacts are shared with whoever was with you when you met them. When anyone logs a call, text, or study, the whole group sees it.
      </div>

      {synced && inviteCode && (
        <div style={{ ...cardBase, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 800 }}>{groupName || 'Your team'}</div>
              <div style={{ fontSize: 12, color: C.muted, fontWeight: 600 }}>Signed in as {me}</div>
            </div>
            {signOut && (
              <button onClick={signOut} style={{ border: 'none', background: 'none', color: C.terracotta, fontFamily: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                Sign out
              </button>
            )}
          </div>
          <button
            onClick={() => {
              void navigator.clipboard?.writeText(inviteCode)
            }}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, border: '2px dashed #E0C9A6', background: C.field, borderRadius: 12, padding: '11px 14px', cursor: 'pointer', fontFamily: 'inherit' }}
          >
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.mutedWarm, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Invite code — tap to copy</div>
              <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: '0.18em', color: C.ink }}>{inviteCode}</div>
            </div>
            <span style={{ fontSize: 12, fontWeight: 700, color: C.terracotta }}>Copy</span>
          </button>
          <div style={{ fontSize: 12, color: C.muted, fontWeight: 500, lineHeight: 1.4 }}>
            Share this code so teammates can join and sync the same contacts.
          </div>
        </div>
      )}

      {m.teammates.map((tm) => (
        <div key={tm.name} style={{ ...cardBase, padding: '13px 16px', display: 'flex', alignItems: 'center', gap: 12, marginBottom: 9 }}>
          <Avatar name={tm.name} bg={avatarBg(tm.name)} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{tm.name}</div>
            <div style={{ fontSize: 12.5, color: C.muted, fontWeight: 500 }}>{tm.subLine}</div>
          </div>
        </div>
      ))}

      <div style={{ fontSize: 17, fontWeight: 800, marginTop: 4 }}>Shared activity</div>
      {m.feed.map((tf, i) => (
        <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '10px 4px', borderBottom: `1px solid ${C.line}` }}>
          <div style={{ width: 9, height: 9, borderRadius: '50%', background: tf.dot, marginTop: 6, flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.4 }}>{tf.line}</div>
            <div style={{ fontSize: 12, color: C.mutedWarm, fontWeight: 600 }}>{tf.meta}</div>
          </div>
        </div>
      ))}

      {supportsSamples && hasSample && (
        <button
          onClick={removeSamples}
          style={{ border: '2px solid #EAE0CF', cursor: 'pointer', background: 'none', color: C.muted, fontFamily: 'inherit', fontSize: 13, fontWeight: 700, borderRadius: 13, padding: '11px 0', marginTop: 8 }}
        >
          Remove sample contacts &amp; start fresh
        </button>
      )}
    </div>
  )
}
