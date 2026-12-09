import { useMemo, useState } from 'react'
import { useApp } from '../state'
import { avatarBg, daysAgo, daysLabel, eventDot, eventLine, respTag } from '../lib/logic'
import { isSampleId } from '../lib/seed'
import { Avatar, C, cardBase } from '../ui'

/** The Group tab. Your contacts are yours; a group is an optional circle of
 *  members who automatically see each other's contacts and updates. */
export default function Group() {
  const {
    contacts,
    members,
    me,
    uid,
    supportsSamples,
    removeSamples,
    synced,
    groupName,
    inviteCode,
    signOut,
    createGroup,
    joinGroup,
    leaveGroup,
    showToast,
  } = useApp()

  const inGroup = synced && Boolean(inviteCode)

  const m = useMemo(() => {
    const mates = members.filter((mm) => mm.id !== uid)
    const roster = mates.map((mm) => {
      const owned = contacts.filter((c) => c.ownerId === mm.id).length
      return { ...mm, subLine: owned + ' contact' + (owned === 1 ? '' : 's') }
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
          ' · ' +
          (!c.ownerId || c.ownerId === uid ? 'your contact' : c.ownerName + '’s contact'),
        dot: eventDot(e),
      }))
    return { roster, feed }
  }, [contacts, members, me, uid])

  const hasSample = contacts.some((c) => isSampleId(c.id))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ fontSize: 26, fontWeight: 800, paddingTop: 8 }}>Group</div>

      <div style={{ background: C.cream, borderRadius: 16, padding: '13px 16px', fontSize: 13, fontWeight: 600, color: '#8A5A32', lineHeight: 1.45 }}>
        Your contacts are yours. Join a group and everyone in it sees each other’s contacts and
        updates. To work with someone outside your group on one person, add them as a preaching
        partner on that contact.
      </div>

      {synced && !inGroup && <JoinOrCreate createGroup={createGroup} joinGroup={joinGroup} showToast={showToast} />}

      {inGroup && (
        <div style={{ ...cardBase, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 800 }}>{groupName || 'Your group'}</div>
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
              void navigator.clipboard?.writeText(inviteCode!)
              showToast('Invite code copied')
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
            Share this code so others can join your group and see each other’s contacts.
          </div>
        </div>
      )}

      {inGroup && m.roster.length === 0 && (
        <div style={{ background: C.cream, borderRadius: 16, padding: '13px 16px', fontSize: 13, fontWeight: 600, color: '#8A5A32', lineHeight: 1.45 }}>
          No one else has joined yet — share the invite code above.
        </div>
      )}

      {m.roster.map((tm) => (
        <div key={tm.id} style={{ ...cardBase, padding: '13px 16px', display: 'flex', alignItems: 'center', gap: 12, marginBottom: 9 }}>
          <Avatar name={tm.name} bg={avatarBg(tm.name)} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{tm.name}</div>
            <div style={{ fontSize: 12.5, color: C.muted, fontWeight: 500 }}>{tm.subLine}</div>
          </div>
        </div>
      ))}

      {(inGroup || !synced) && (
        <>
          <div style={{ fontSize: 17, fontWeight: 800, marginTop: 4 }}>Recent activity</div>
          {m.feed.length === 0 && (
            <div style={{ fontSize: 13, color: C.muted, fontWeight: 500 }}>
              Nothing logged yet.
            </div>
          )}
          {m.feed.map((tf, i) => (
            <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '10px 4px', borderBottom: `1px solid ${C.line}` }}>
              <div style={{ width: 9, height: 9, borderRadius: '50%', background: tf.dot, marginTop: 6, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.4 }}>{tf.line}</div>
                <div style={{ fontSize: 12, color: C.mutedWarm, fontWeight: 600 }}>{tf.meta}</div>
              </div>
            </div>
          ))}
        </>
      )}

      {inGroup && (
        <button
          onClick={() => {
            if (window.confirm('Leave this group? Your contacts stay yours; groupmates will no longer see them.')) {
              void leaveGroup().then(
                () => showToast('You left the group'),
                (e: unknown) => showToast('Not saved: ' + (e instanceof Error ? e.message : 'please try again')),
              )
            }
          }}
          style={{ border: '2px solid #EAE0CF', cursor: 'pointer', background: 'none', color: C.muted, fontFamily: 'inherit', fontSize: 13, fontWeight: 700, borderRadius: 13, padding: '11px 0', marginTop: 8 }}
        >
          Leave group
        </button>
      )}

      {synced && !inGroup && signOut && (
        <button onClick={signOut} style={{ border: 'none', background: 'none', color: C.terracotta, fontFamily: 'inherit', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', padding: '8px 0' }}>
          Sign out ({me})
        </button>
      )}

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

function JoinOrCreate({
  createGroup,
  joinGroup,
  showToast,
}: {
  createGroup: (name: string) => Promise<void>
  joinGroup: (code: string) => Promise<void>
  showToast: (msg: string) => void
}) {
  const [mode, setMode] = useState<'create' | 'join'>('create')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const canSubmit = mode === 'create' ? name.trim().length > 0 : code.trim().length > 0

  const submit = async () => {
    setErr(null)
    setBusy(true)
    try {
      if (mode === 'create') {
        await createGroup(name)
        showToast('Group created')
      } else {
        await joinGroup(code)
        showToast('Joined the group')
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  const toggle = (m: 'create' | 'join'): React.CSSProperties => ({
    flex: 1,
    border: `2px solid ${mode === m ? C.terracotta : '#EAE0CF'}`,
    background: mode === m ? C.terracotta : '#fff',
    color: mode === m ? '#fff' : C.ink,
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: 14,
    fontWeight: 800,
    borderRadius: 12,
    padding: '11px 0',
  })

  return (
    <div style={{ ...cardBase, padding: '15px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ fontSize: 15, fontWeight: 800 }}>You’re not in a group yet</div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" onClick={() => setMode('create')} style={toggle('create')}>Start a group</button>
        <button type="button" onClick={() => setMode('join')} style={toggle('join')}>Join with a code</button>
      </div>
      {mode === 'create' ? (
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Group name, e.g. Downtown Outreach"
          style={fieldStyle}
        />
      ) : (
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="6-character invite code"
          style={{ ...fieldStyle, letterSpacing: '0.15em', fontWeight: 700 }}
        />
      )}
      <button
        onClick={() => {
          if (canSubmit && !busy) void submit()
        }}
        disabled={!canSubmit || busy}
        style={{
          border: 'none',
          cursor: canSubmit && !busy ? 'pointer' : 'default',
          background: canSubmit && !busy ? C.terracotta : '#D9CBB4',
          color: '#fff',
          fontFamily: 'inherit',
          fontSize: 14,
          fontWeight: 800,
          borderRadius: 13,
          padding: '12px 0',
        }}
      >
        {busy ? 'Working…' : mode === 'create' ? 'Create group' : 'Join group'}
      </button>
      {err && <div style={{ fontSize: 13, color: '#B05B4C', fontWeight: 600, textAlign: 'center' }}>{err}</div>}
    </div>
  )
}

const fieldStyle: React.CSSProperties = {
  border: 'none',
  outline: 'none',
  background: C.field,
  borderRadius: 12,
  padding: '11px 14px',
  fontFamily: 'inherit',
  fontSize: 14,
  color: C.ink,
}
