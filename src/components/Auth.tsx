import { useState } from 'react'
import type { Store } from '../lib/store'
import { C } from '../ui'

function BrandHeader({ subtitle }: { subtitle: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, marginBottom: 26 }}>
      <div style={{ width: 72, height: 72, borderRadius: 22, background: C.terracotta, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg viewBox="0 0 120 120" width="44" height="44">
          <circle cx="60" cy="50" r="15" fill="#FAF5EC" />
          <path d="M33 88c5-16 15-23 27-23s22 7 27 23z" fill="#FAF5EC" />
        </svg>
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 22, fontWeight: 800, color: C.ink }}>Bible Study Tracker</div>
        <div style={{ fontSize: 14, fontWeight: 600, color: C.muted, marginTop: 4 }}>{subtitle}</div>
      </div>
    </div>
  )
}

const field: React.CSSProperties = {
  border: 'none',
  outline: 'none',
  background: C.field,
  borderRadius: 14,
  padding: '13px 16px',
  fontFamily: 'inherit',
  fontSize: 15,
  color: C.ink,
  width: '100%',
  boxSizing: 'border-box',
}

const primaryBtn = (enabled: boolean): React.CSSProperties => ({
  border: 'none',
  cursor: enabled ? 'pointer' : 'default',
  background: enabled ? C.terracotta : '#D9CBB4',
  color: '#fff',
  fontFamily: 'inherit',
  fontSize: 15.5,
  fontWeight: 800,
  borderRadius: 15,
  padding: '14px 0',
  width: '100%',
})

export default function Auth({ store, status }: { store: Store; status: string }) {
  if (status === 'connecting') {
    return (
      <Screen>
        <BrandHeader subtitle="Connecting…" />
      </Screen>
    )
  }
  if (status === 'error') {
    return (
      <Screen>
        <BrandHeader subtitle="Something went wrong" />
        <div style={{ fontSize: 14, color: '#B05B4C', textAlign: 'center' }}>
          {store.getState().error || 'Please reload and try again.'}
        </div>
      </Screen>
    )
  }
  if (status === 'onboarding') return <Onboarding store={store} />
  return <SignIn store={store} />
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-frame" style={{ justifyContent: 'center' }}>
      <div style={{ padding: '0 26px', display: 'flex', flexDirection: 'column', justifyContent: 'center', flex: 1, maxWidth: 420, width: '100%', margin: '0 auto' }}>
        {children}
      </div>
    </div>
  )
}

function SignIn({ store }: { store: Store }) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const send = async () => {
    setErr(null)
    setBusy(true)
    try {
      await store.signInWithEmail!(email.trim())
      setSent(true)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not send the code')
    } finally {
      setBusy(false)
    }
  }

  const verify = async () => {
    setErr(null)
    setBusy(true)
    try {
      await store.verifyOtp!(email.trim(), code.trim())
      // onAuthStateChange advances the app.
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'That code did not work')
      setBusy(false)
    }
  }

  return (
    <Screen>
      <BrandHeader subtitle={sent ? 'Check your email' : 'Sign in to sync with your team'} />
      {!sent ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (email.trim() && !busy) void send()
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" style={field} />
          <button type="submit" disabled={!email.trim() || busy} style={primaryBtn(!!email.trim() && !busy)}>
            {busy ? 'Sending…' : 'Email me a sign-in code'}
          </button>
          {err && <ErrLine>{err}</ErrLine>}
          <p style={hint}>We’ll email you a 6-digit code (and a magic link). No password needed.</p>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (code.trim() && !busy) void verify()
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <p style={{ ...hint, textAlign: 'center', marginTop: 0 }}>
            Enter the code we sent to <strong>{email}</strong>, or tap the link in that email.
          </p>
          <input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" style={{ ...field, textAlign: 'center', letterSpacing: '0.3em', fontSize: 20, fontWeight: 700 }} />
          <button type="submit" disabled={!code.trim() || busy} style={primaryBtn(!!code.trim() && !busy)}>
            {busy ? 'Verifying…' : 'Verify & continue'}
          </button>
          {err && <ErrLine>{err}</ErrLine>}
          <button type="button" onClick={() => { setSent(false); setCode(''); setErr(null) }} style={linkBtn}>
            Use a different email
          </button>
        </form>
      )}
    </Screen>
  )
}

function Onboarding({ store }: { store: Store }) {
  const [name, setName] = useState('')
  const [mode, setMode] = useState<'create' | 'join'>('create')
  const [groupName, setGroupName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const canSubmit =
    name.trim().length > 0 && (mode === 'create' ? groupName.trim().length > 0 : code.trim().length > 0)

  const submit = async () => {
    setErr(null)
    setBusy(true)
    try {
      await store.completeOnboarding!(
        name,
        mode === 'create' ? { kind: 'create', name: groupName } : { kind: 'join', code },
      )
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not set up your team')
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
    <Screen>
      <BrandHeader subtitle="Set up your ministry team" />
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (canSubmit && !busy) void submit()
        }}
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <label style={label}>Your name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ada" style={field} />

        <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
          <button type="button" onClick={() => setMode('create')} style={toggle('create')}>Start a team</button>
          <button type="button" onClick={() => setMode('join')} style={toggle('join')}>Join a team</button>
        </div>

        {mode === 'create' ? (
          <>
            <label style={label}>Team name</label>
            <input value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="e.g. Downtown Outreach" style={field} />
          </>
        ) : (
          <>
            <label style={label}>Invite code</label>
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="6-character code" style={{ ...field, letterSpacing: '0.15em', fontWeight: 700 }} />
          </>
        )}

        <button type="submit" disabled={!canSubmit || busy} style={{ ...primaryBtn(canSubmit && !busy), marginTop: 6 }}>
          {busy ? 'Setting up…' : mode === 'create' ? 'Create team' : 'Join team'}
        </button>
        {err && <ErrLine>{err}</ErrLine>}
        <button type="button" onClick={() => void store.signOut!()} style={linkBtn}>Sign out</button>
      </form>
    </Screen>
  )
}

const hint: React.CSSProperties = { fontSize: 12.5, color: C.mutedWarm, fontWeight: 500, lineHeight: 1.5, marginTop: 4 }
const label: React.CSSProperties = { fontSize: 12, fontWeight: 700, color: C.mutedWarm, textTransform: 'uppercase', letterSpacing: '0.06em' }
const linkBtn: React.CSSProperties = { border: 'none', background: 'none', color: C.terracotta, fontFamily: 'inherit', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', padding: '8px 0' }

function ErrLine({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 13, color: '#B05B4C', fontWeight: 600, textAlign: 'center' }}>{children}</div>
}
