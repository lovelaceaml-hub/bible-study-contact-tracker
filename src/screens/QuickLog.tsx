import { useApp } from '../state'
import type { Draft, Outcome, StudyMode } from '../lib/types'
import { doneFor, subjectsLabel } from '../lib/logic'
import { CURRICULA, TRACK_KEYS } from '../lib/curricula'
import { C, sectionLabel, selStyle } from '../ui'

const RESP_COLORS = ['#B05B4C', '#C08A3E', '#B8A88E', '#7A9464', '#4E9963']

const ACTIONS: { k: NonNullable<Draft['action']>; label: string }[] = [
  { k: 'call', label: 'Called' },
  { k: 'text', label: 'Texted' },
  { k: 'study', label: 'Studied' },
  { k: 'schedule', label: 'Schedule a study' },
  { k: 'visit', label: 'Met in person' },
  { k: 'church', label: 'Came to church' },
  { k: 'follow_up', label: 'Mark: Follow Up' },
  { k: 'dnc', label: 'Mark: DNC' },
]

const field: React.CSSProperties = {
  border: 'none',
  outline: 'none',
  background: C.field,
  borderRadius: 12,
  padding: '11px 12px',
  fontFamily: 'inherit',
  fontSize: 13.5,
  fontWeight: 600,
  color: C.ink,
}

export default function QuickLog() {
  const { contacts, me, draft, setDraft, pickContact, pickAction, saveLog } = useApp()
  const draftC = contacts.find((c) => c.id === draft.cid)

  const showOutcome = draft.action === 'call' || draft.action === 'text'
  const showMode = draft.action === 'study' || draft.action === 'schedule'
  const showSubjects = draft.action === 'study' || draft.action === 'schedule'
  const showSchedule = draft.action === 'schedule'
  const showResponse =
    ['study', 'visit', 'church'].includes(draft.action ?? '') ||
    (draft.action === 'call' && ['answered', 'they_called'].includes(draft.outcome ?? '')) ||
    (draft.action === 'text' && ['replied', 'they_texted'].includes(draft.outcome ?? ''))

  const OUTCOMES: { k: Outcome; label: string }[] =
    draft.action === 'call'
      ? [
          { k: 'answered', label: 'Answered' },
          { k: 'no_answer', label: 'No answer' },
          { k: 'they_called', label: 'They called me' },
        ]
      : [
          { k: 'replied', label: 'Replied' },
          { k: 'no_reply', label: 'No reply' },
          { k: 'they_texted', label: 'They texted me' },
        ]

  const countIn = (k: string) => draft.subjects.filter((s) => s.k === k).length
  const pickedLine = draft.subjects.length ? 'Selected: ' + subjectsLabel(draft.subjects) : null

  const others = draftC ? draftC.metWith.filter((mm) => mm !== me && mm !== 'You') : []
  const draftShareLine = others.length ? others.join(' and ') + ' will see this update' : null

  const canSave = Boolean(
    draft.cid &&
      draft.action &&
      (!showOutcome || draft.outcome) &&
      (draft.action !== 'study' || draft.subjects.length > 0) &&
      (draft.action !== 'schedule' || draft.schedDate),
  )
  const nSub = draft.subjects.length
  const saveLabel =
    draft.action === 'schedule'
      ? 'Schedule'
      : draft.action === 'study' && nSub > 1
        ? 'Save ' + nSub + ' subjects'
        : 'Save'

  const chip = (
    label: string,
    s: { bg: string; fg: string; border: string },
    onClick: () => void,
    extra?: React.CSSProperties,
  ) => (
    <button
      onClick={onClick}
      style={{
        border: `2px solid ${s.border}`,
        cursor: 'pointer',
        background: s.bg,
        color: s.fg,
        fontFamily: 'inherit',
        fontSize: 13.5,
        fontWeight: 700,
        borderRadius: 999,
        padding: '8px 15px',
        ...extra,
      }}
    >
      {label}
    </button>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
      <div style={{ fontSize: 26, fontWeight: 800, paddingTop: 8 }}>Quick log</div>

      {contacts.length === 0 && (
        <div style={{ background: C.cream, borderRadius: 18, padding: 18, fontSize: 14, fontWeight: 600, color: '#8A5A32', textAlign: 'center' }}>
          Add a contact in the People tab first.
        </div>
      )}

      <div style={sectionLabel}>Who?</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {contacts.map((c) => chip(c.name, selStyle(draft.cid === c.id), () => pickContact(c)))}
      </div>

      <div style={sectionLabel}>What happened?</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
        {ACTIONS.map((a) => {
          const s = selStyle(draft.action === a.k, a.k === 'dnc')
          return (
            <button
              key={a.k}
              onClick={() => pickAction(a.k)}
              style={{
                border: `2px solid ${s.border}`,
                cursor: 'pointer',
                background: s.bg,
                color: s.fg,
                fontFamily: 'inherit',
                fontSize: 13.5,
                fontWeight: 700,
                borderRadius: 14,
                padding: '12px 10px',
                textAlign: 'left',
                lineHeight: 1.3,
              }}
            >
              {a.label}
            </button>
          )
        })}
      </div>

      {showOutcome && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={sectionLabel}>Outcome</div>
          <div style={{ display: 'flex', gap: 8 }}>
            {OUTCOMES.map((o) => {
              const s = selStyle(draft.outcome === o.k)
              return chip(
                o.label,
                s,
                () => setDraft({ outcome: o.k }),
                { flex: 1, fontSize: 12.5, borderRadius: 12, padding: '9px 4px', lineHeight: 1.25 },
              )
            })}
          </div>
        </div>
      )}

      {showMode && (
        <div style={{ display: 'flex', gap: 8 }}>
          {(['in_person', 'virtual'] as StudyMode[]).map((k) => {
            const s = selStyle(draft.mode === k)
            return chip(
              k === 'in_person' ? 'In person' : 'Virtual',
              s,
              () => setDraft({ mode: k }),
              { flex: 1, fontSize: 13, borderRadius: 12, padding: '9px 0' },
            )
          })}
        </div>
      )}

      {showSchedule && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={sectionLabel}>When?</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input type="date" value={draft.schedDate} onChange={(e) => setDraft({ schedDate: e.target.value })} style={{ ...field, flex: 1.4 }} />
            <input type="time" value={draft.schedTime} onChange={(e) => setDraft({ schedTime: e.target.value })} style={{ ...field, flex: 1 }} />
          </div>
        </div>
      )}

      {showSubjects && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <div style={sectionLabel}>Courses &amp; subjects</div>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: C.mutedWarm }}>mix courses freely</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {TRACK_KEYS.map((k) => {
              const active = draft.track === k
              const n = countIn(k)
              return (
                <button
                  key={k}
                  onClick={() => setDraft({ track: k })}
                  style={{
                    flex: 1,
                    border: `2px solid ${active ? C.terracotta : n ? '#E0C9A6' : '#EAE0CF'}`,
                    cursor: 'pointer',
                    background: active ? C.terracotta : n ? '#F1DFC9' : '#fff',
                    color: active ? '#fff' : C.ink,
                    fontFamily: 'inherit',
                    fontSize: 14,
                    fontWeight: 800,
                    borderRadius: 12,
                    padding: '10px 0',
                  }}
                >
                  {CURRICULA[k].short + (n ? ' · ' + n : '')}
                </button>
              )
            })}
          </div>
          <div style={{ maxHeight: 180, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5, background: '#fff', borderRadius: 14, padding: 9, boxShadow: '0 1px 2px rgba(60,45,30,0.05)' }}>
            {(CURRICULA[draft.track] || CURRICULA.ea).lessons.map((t, i) => {
              const n = i + 1
              const sel = draft.subjects.some((s) => s.k === draft.track && s.n === n)
              const already = (draftC ? doneFor(draftC, draft.track) : []).includes(n)
              return (
                <button
                  key={n}
                  onClick={() =>
                    setDraft({
                      subjects: sel
                        ? draft.subjects.filter((s) => !(s.k === draft.track && s.n === n))
                        : [...draft.subjects, { k: draft.track, n }],
                    })
                  }
                  style={{
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    background: sel ? C.terracotta : already ? '#F7F1E6' : 'transparent',
                    color: sel ? '#fff' : already ? '#B8A88E' : C.ink,
                    fontFamily: 'inherit',
                    fontSize: 13,
                    fontWeight: 600,
                    borderRadius: 10,
                    padding: '9px 11px',
                    lineHeight: 1.3,
                  }}
                >
                  {(sel ? '✓ ' : '') + '#' + n + ' — ' + t + (already && !sel ? ' (done)' : '')}
                </button>
              )
            })}
          </div>
          {pickedLine && (
            <div style={{ background: C.cream, borderRadius: 12, padding: '9px 13px', fontSize: 12.5, fontWeight: 700, color: '#8A5A32' }}>
              {pickedLine}
            </div>
          )}
        </div>
      )}

      {showResponse && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={sectionLabel}>How did they respond?</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#B05B4C' }}>Negative</div>
            <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between', gap: 6 }}>
              {[1, 2, 3, 4, 5].map((n) => {
                const sel = draft.response === n
                return (
                  <button
                    key={n}
                    onClick={() => setDraft({ response: sel ? null : n })}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      border: `2px solid ${RESP_COLORS[n - 1]}`,
                      cursor: 'pointer',
                      background: sel ? RESP_COLORS[n - 1] : '#fff',
                      color: sel ? '#fff' : RESP_COLORS[n - 1],
                      fontFamily: 'inherit',
                      fontSize: 14,
                      fontWeight: 800,
                    }}
                  >
                    {n}
                  </button>
                )
              })}
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#4E9963' }}>Positive</div>
          </div>
        </div>
      )}

      <textarea
        value={draft.note}
        onChange={(e) => setDraft({ note: e.target.value })}
        placeholder="Note (optional)"
        rows={2}
        style={{ border: 'none', outline: 'none', resize: 'none', background: C.field, borderRadius: 14, padding: '12px 16px', fontFamily: 'inherit', fontSize: 14, color: C.ink }}
      />

      {draftShareLine && (
        <div style={{ background: '#EDF3EA', borderRadius: 12, padding: '10px 14px', fontSize: 12.5, fontWeight: 600, color: '#4E7A54' }}>
          {draftShareLine}
        </div>
      )}

      <button
        onClick={saveLog}
        disabled={!canSave}
        style={{
          border: 'none',
          cursor: canSave ? 'pointer' : 'default',
          background: canSave ? C.terracotta : '#D9CBB4',
          color: '#fff',
          fontFamily: 'inherit',
          fontSize: 15.5,
          fontWeight: 800,
          borderRadius: 16,
          padding: '15px 0',
        }}
      >
        {saveLabel}
      </button>
    </div>
  )
}
