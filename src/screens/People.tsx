import { useMemo } from 'react'
import { useApp } from '../state'
import { avatarBg, badge, daysAgo, daysLabel, lastDays, progressSummary } from '../lib/logic'
import { Avatar, C, cardBase, DayBadge, sectionLabel, selStyle } from '../ui'

const field: React.CSSProperties = {
  border: 'none',
  outline: 'none',
  background: C.field,
  borderRadius: 12,
  padding: '11px 14px',
  fontFamily: 'inherit',
  fontSize: 14,
  color: C.ink,
}

export default function People() {
  const {
    contacts,
    team,
    me,
    uid,
    q,
    setQ,
    addOpen,
    toggleAdd,
    addDraft,
    setAddField,
    toggleMate,
    saveContact,
    openContact,
  } = useApp()

  const rows = useMemo(() => {
    const status = (c: (typeof contacts)[number]) => c.status || 'active'
    return contacts
      .map((c) => ({ c, days: lastDays(c) }))
      .filter((x) => x.c.name.toLowerCase().includes(q.toLowerCase()))
      .sort(
        (a, b) => Number(status(a.c) === 'dnc') - Number(status(b.c) === 'dnc') || b.days - a.days,
      )
  }, [contacts, q])

  const mates = team.filter((t) => t !== me && t !== 'You')
  const adCanSave = addDraft.name.trim().length > 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 }}>
        <div style={{ fontSize: 26, fontWeight: 800 }}>People</div>
        <button
          onClick={toggleAdd}
          style={{
            border: 'none',
            cursor: 'pointer',
            background: addOpen ? C.field : C.terracotta,
            color: addOpen ? '#8A5A32' : '#fff',
            fontFamily: 'inherit',
            fontSize: 13,
            fontWeight: 800,
            borderRadius: 999,
            padding: '8px 15px',
          }}
        >
          {addOpen ? 'Cancel' : '+ Add'}
        </button>
      </div>

      {addOpen && (
        <div style={{ ...cardBase, padding: '15px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input value={addDraft.name} onChange={(e) => setAddField('name', e.target.value)} placeholder="Name" style={field} />
          <input value={addDraft.phone} onChange={(e) => setAddField('phone', e.target.value)} placeholder="Phone (optional)" style={field} />
          <input value={addDraft.metAt} onChange={(e) => setAddField('metAt', e.target.value)} placeholder="Where did you meet? (optional)" style={field} />
          {mates.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ ...sectionLabel, fontSize: 11.5 }}>Who was with you?</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {mates.map((t) => {
                  const sel = addDraft.metWith.includes(t)
                  const s = selStyle(sel)
                  return (
                    <button
                      key={t}
                      onClick={() => toggleMate(t)}
                      style={{
                        border: `2px solid ${s.border}`,
                        cursor: 'pointer',
                        background: s.bg,
                        color: s.fg,
                        fontFamily: 'inherit',
                        fontSize: 13,
                        fontWeight: 700,
                        borderRadius: 999,
                        padding: '7px 14px',
                      }}
                    >
                      {t}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
          <button
            onClick={saveContact}
            disabled={!adCanSave}
            style={{
              border: 'none',
              cursor: adCanSave ? 'pointer' : 'default',
              background: adCanSave ? C.terracotta : '#D9CBB4',
              color: '#fff',
              fontFamily: 'inherit',
              fontSize: 14,
              fontWeight: 800,
              borderRadius: 13,
              padding: '12px 0',
            }}
          >
            Add contact
          </button>
        </div>
      )}

      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search contacts" style={{ ...field, borderRadius: 14, padding: '12px 16px', fontSize: 14.5 }} />
      <div style={sectionLabel}>Longest since last contact first</div>

      {contacts.length === 0 && (
        <div style={{ background: C.cream, borderRadius: 18, padding: 18, fontSize: 14, fontWeight: 600, color: '#8A5A32', textAlign: 'center' }}>
          No contacts yet — tap + Add to create your first one.
        </div>
      )}

      {rows.map(({ c, days }) => {
        const dnc = (c.status || 'active') === 'dnc'
        const b = dnc ? { bg: '#E8E2D6', fg: '#8A8072' } : badge(days)
        const others = c.metWith.filter((mm) => mm !== me && mm !== 'You')
        const ownerLabel = c.ownerId && uid && c.ownerId !== uid ? c.ownerName : null
        return (
          <div
            key={c.id}
            onClick={() => openContact(c.id)}
            style={{
              ...cardBase,
              padding: '13px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginBottom: 9,
              cursor: 'pointer',
              opacity: dnc ? 0.55 : 1,
            }}
          >
            <Avatar name={c.name} bg={avatarBg(c.name)} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <div style={{ fontSize: 15.5, fontWeight: 700 }}>{c.name}</div>
                {ownerLabel && (
                  <div style={{ background: C.field, color: C.mutedWarm, fontSize: 10, fontWeight: 800, borderRadius: 999, padding: '2px 8px', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                    {ownerLabel}
                  </div>
                )}
              </div>
              <div style={{ fontSize: 12.5, color: C.muted, fontWeight: 500 }}>
                {(others.length ? 'with ' + others.join(', ') + ' · ' : '') + progressSummary(c)}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
              <DayBadge label={dnc ? 'DNC' : daysLabel(days)} bg={b.bg} fg={b.fg} />
              <div style={{ fontSize: 11.5, fontWeight: 600, color: C.mutedWarm }}>
                {'met ' + daysAgo(c.metDate) + 'd ago'}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
