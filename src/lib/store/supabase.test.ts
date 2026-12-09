import { beforeEach, describe, expect, it, vi } from 'vitest'

// A tiny stand-in for the Supabase client: each table answers with whatever
// `answers[table]` holds when the query runs, so a test can make one read fail.
type Answer = { data: unknown; error: { message: string } | null }
const answers: Record<string, Answer> = {}
let onChange: (() => void) | null = null

const query = (table: string) => {
  const result = () => Promise.resolve(answers[table])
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
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }),
    getUser: async () => ({ data: { user: { id: 'u1', email: 'member@example.test' } } }),
  },
  from: (table: string) => query(table),
  channel: () => {
    const channel = {
      on: (_kind: string, _filter: unknown, cb: () => void) => {
        onChange = cb
        return channel
      },
      subscribe: () => channel,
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

beforeEach(() => {
  onChange = null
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
})
