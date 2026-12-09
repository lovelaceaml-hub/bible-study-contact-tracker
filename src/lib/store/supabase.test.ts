import { beforeEach, describe, expect, it, vi } from 'vitest'

// A tiny stand-in for the Supabase client: each table answers with whatever
// `answers[table]` holds when the query runs, so a test can make one read fail.
type Answer = { data: unknown; error: { message: string } | null }
const answers: Record<string, Answer> = {}
// One-off answers, used before `answers`: lets a test hold a read in flight.
const queued: Record<string, Promise<Answer>[]> = {}
let onChange: (() => void) | null = null
type AuthCb = (event: string, session: { user: { id: string } } | null) => void
let onAuth: AuthCb | null = null
let currentUser: { id: string; email: string } | null = { id: 'u1', email: 'member@example.test' }

const query = (table: string) => {
  const result = () => Promise.resolve(queued[table]?.shift() ?? answers[table])
  const chain = {
    select: () => chain,
    eq: () => chain,
    maybeSingle: () =>
      result().then((r) => ({ ...r, data: Array.isArray(r.data) ? (r.data[0] ?? null) : r.data })),
    then: (ok: (r: Answer) => unknown, fail?: (e: unknown) => unknown) => result().then(ok, fail),
  }
  return chain
}

const fakeClient = {
  auth: {
    onAuthStateChange: (cb: AuthCb) => {
      onAuth = cb
      return { data: { subscription: { unsubscribe() {} } } }
    },
    getSession: async () => ({ data: { session: currentUser ? { user: currentUser } : null } }),
    getUser: async () => ({ data: { user: currentUser }, error: null }),
    signOut: async () => ({ error: null }),
  },
  from: (table: string) => query(table),
  channel: () => {
    const channel = {
      on: (_kind: string, _filter: unknown, cb: () => void) => {
        onChange = cb
        return channel
      },
      subscribe: () => channel,
      unsubscribe: () => {},
    }
    return channel
  },
}

vi.mock('../supabase', () => ({ supabase: fakeClient, SUPABASE_ENABLED: true }))

const { SupabaseStore } = await import('./supabase')

const ok = (data: unknown): Answer => ({ data, error: null })
const failed: Answer = { data: null, error: { message: 'network down' } }
const contactRow = {
  id: 'c1',
  owner_id: 'u1',
  data: { name: 'Sample Contact', metWith: [], status: 'active', completed: {}, scheduled: [], log: [] },
}

async function ready(store: InstanceType<typeof SupabaseStore>) {
  await vi.waitFor(() => expect(['ready', 'error', 'onboarding']).toContain(store.getState().status))
}

const row = (id: string, owner: string) => ({ ...contactRow, id, owner_id: owner })
const ids = (store: InstanceType<typeof SupabaseStore>) => store.getState().contacts.map((c) => c.id)
const settle = () => new Promise((r) => setTimeout(r, 0))
const authEvent = async (event: string, uid: string | null) => {
  currentUser = uid ? { id: uid, email: uid + '@example.test' } : null
  onAuth!(event, uid ? { user: { id: uid } } : null)
  await settle()
}
function deferred() {
  let resolve!: (a: Answer) => void
  const promise = new Promise<Answer>((r) => (resolve = r))
  return { promise, resolve }
}

beforeEach(() => {
  onChange = null
  onAuth = null
  currentUser = { id: 'u1', email: 'member@example.test' }
  for (const k of Object.keys(queued)) delete queued[k]
  answers.profiles = ok([{ id: 'u1', display_name: 'Sample Member', group_id: null }])
  answers.contacts = ok([contactRow])
  answers.contact_shares = ok([])
  answers.groups = ok(null)
})

describe('SupabaseStore loading', () => {
  it('loads contacts when every read succeeds', async () => {
    const store = new SupabaseStore()
    await ready(store)
    expect(store.getState().status).toBe('ready')
    expect(store.getState().contacts.map((c) => c.id)).toEqual(['c1'])
  })

  it('shows an error, not onboarding, when the profile read fails', async () => {
    answers.profiles = failed
    const store = new SupabaseStore()
    await ready(store)
    expect(store.getState().status).toBe('error')
  })

  it('shows an error, not an empty list, when the first contacts read fails', async () => {
    answers.contacts = failed
    const store = new SupabaseStore()
    await ready(store)
    expect(store.getState().status).toBe('error')
    expect(store.getState().contacts).toEqual([])
  })

  it('keeps the contacts on screen when a realtime reload fails', async () => {
    const store = new SupabaseStore()
    await ready(store)
    expect(onChange).not.toBeNull()
    answers.contacts = failed
    onChange!()
    await new Promise((r) => setTimeout(r, 0))
    expect(store.getState().contacts.map((c) => c.id)).toEqual(['c1'])
    expect(store.getState().status).toBe('ready')
  })

  it('keeps the contacts on screen when a token-refresh reload fails', async () => {
    const store = new SupabaseStore()
    await ready(store)
    answers.contacts = failed
    await authEvent('TOKEN_REFRESHED', 'u1')
    expect(store.getState().status).toBe('ready')
    expect(ids(store)).toEqual(['c1'])
  })

  it('updates normally on the next good load after a failed reload', async () => {
    const store = new SupabaseStore()
    await ready(store)
    answers.contacts = failed
    await authEvent('TOKEN_REFRESHED', 'u1')
    answers.contacts = ok([contactRow, row('c2', 'u1')])
    onChange!()
    await settle()
    expect(store.getState().status).toBe('ready')
    expect(ids(store)).toEqual(['c1', 'c2'])
    answers.contacts = ok([row('c3', 'u1')])
    await authEvent('SIGNED_IN', 'u1')
    expect(ids(store)).toEqual(['c3'])
  })

  it('recovers from the first-load error screen with retry', async () => {
    answers.contacts = failed
    const store = new SupabaseStore()
    await ready(store)
    expect(store.getState().status).toBe('error')
    answers.contacts = ok([contactRow])
    await store.retry()
    expect(store.getState().status).toBe('ready')
    expect(ids(store)).toEqual(['c1'])
  })

  it('stays ready when an earlier first load fails after a later one succeeded', async () => {
    const slow = deferred()
    queued.contacts = [slow.promise]
    const store = new SupabaseStore()
    await vi.waitFor(() => expect(queued.contacts.length).toBe(0))
    await authEvent('SIGNED_IN', 'u1')
    expect(store.getState().status).toBe('ready')
    slow.resolve(failed)
    await settle()
    expect(store.getState().status).toBe('ready')
    expect(ids(store)).toEqual(['c1'])
  })

  it('drops the last member on sign-out and never shows them to the next member', async () => {
    const store = new SupabaseStore()
    await ready(store)
    await authEvent('SIGNED_OUT', null)
    expect(store.getState().status).toBe('signed_out')
    expect(store.getState().contacts).toEqual([])
    answers.profiles = ok([{ id: 'u2', display_name: 'Second Member', group_id: null }])
    answers.contacts = failed
    await authEvent('SIGNED_IN', 'u2')
    expect(store.getState().status).toBe('error')
    expect(store.getState().contacts).toEqual([])
  })

  it('treats a different member signing in as a first load, with no carried-over contacts', async () => {
    const store = new SupabaseStore()
    await ready(store)
    answers.profiles = ok([{ id: 'u2', display_name: 'Second Member', group_id: null }])
    answers.contacts = failed
    await authEvent('SIGNED_IN', 'u2')
    expect(store.getState().status).toBe('error')
    expect(store.getState().contacts).toEqual([])
    answers.contacts = ok([row('c9', 'u2')])
    await authEvent('TOKEN_REFRESHED', 'u2')
    expect(store.getState().status).toBe('ready')
    expect(ids(store)).toEqual(['c9'])
  })

  it('never marks the last member ready when their first load lands after a switch', async () => {
    const slow = deferred()
    queued.contacts = [slow.promise]
    const store = new SupabaseStore()
    await vi.waitFor(() => expect(queued.contacts.length).toBe(0))
    answers.profiles = ok([{ id: 'u2', display_name: 'Second Member', group_id: null }])
    answers.contacts = failed
    await authEvent('SIGNED_IN', 'u2')
    expect(store.getState().status).toBe('error')
    slow.resolve(ok([contactRow]))
    await settle()
    expect(store.getState().status).toBe('error')
    expect(store.getState().contacts).toEqual([])
  })

  it('shows the error screen, not a stuck spinner, when a switch found by the user check then fails', async () => {
    const store = new SupabaseStore()
    await ready(store)
    currentUser = { id: 'u2', email: 'u2@example.test' }
    answers.profiles = ok([{ id: 'u2', display_name: 'Second Member', group_id: null }])
    answers.contacts = failed
    await store.retry()
    expect(store.getState().status).toBe('error')
    expect(store.getState().contacts).toEqual([])
  })

  it('discards a read for the last member that lands after a switch', async () => {
    const store = new SupabaseStore()
    await ready(store)
    const slow = deferred()
    queued.contacts = [slow.promise]
    onChange!() // a realtime reload for the first member, still in flight
    await authEvent('SIGNED_OUT', null)
    answers.profiles = ok([{ id: 'u2', display_name: 'Second Member', group_id: null }])
    answers.contacts = ok([row('c9', 'u2')])
    await authEvent('SIGNED_IN', 'u2')
    expect(ids(store)).toEqual(['c9'])
    slow.resolve(ok([contactRow]))
    await settle()
    expect(ids(store)).toEqual(['c9'])
  })

  it('keeps the screen when the user check fails offline on a refresh', async () => {
    const store = new SupabaseStore()
    await ready(store)
    const getUser = fakeClient.auth.getUser
    fakeClient.auth.getUser = async () => ({ data: { user: null }, error: { message: 'offline' } }) as never
    try {
      onAuth!('SIGNED_IN', { user: { id: 'u1' } })
      await settle()
    } finally {
      fakeClient.auth.getUser = getUser
    }
    expect(store.getState().status).toBe('ready')
    expect(ids(store)).toEqual(['c1'])
  })
})
