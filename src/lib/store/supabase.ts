import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import type { AddDraft, Contact, LogEntry } from '../types'
import { applyEntry, contactFromDraft } from '../reducer'
import type { GroupChoice, Store, StoreState } from './types'

interface ContactRow {
  id: string
  group_id: string
  data: Omit<Contact, 'id'>
}

const rowToContact = (r: ContactRow): Contact => ({ id: r.id, ...r.data })

const msg = (e: unknown) => (e instanceof Error && e.message ? e.message : String(e))

/** Real cross-phone backend: Supabase Postgres + Auth + realtime.
 *
 *  A contact is stored as one row whose `data` jsonb column holds the whole
 *  Contact object (minus id). This keeps the app's rich nested shape (log,
 *  completed, scheduled, metWith) intact and lets a single realtime channel on
 *  the `contacts` table keep every teammate's phone live. Writes are
 *  whole-row (last-write-wins per contact) — fine for a small ministry team.
 */
export class SupabaseStore implements Store {
  supportsAuth = true
  supportsSamples = false

  private state: StoreState = {
    status: 'connecting',
    loading: true,
    contacts: [],
    team: [],
    me: '',
  }
  private subs = new Set<() => void>()
  private channel: RealtimeChannel | null = null
  private groupId: string | null = null
  private uid: string | null = null

  constructor() {
    void this.init()
  }

  private sb() {
    if (!supabase) throw new Error('Supabase client not configured')
    return supabase
  }

  private set(patch: Partial<StoreState>) {
    this.state = { ...this.state, ...patch }
    this.subs.forEach((cb) => cb())
  }

  private async init() {
    try {
      const sb = this.sb()
      sb.auth.onAuthStateChange((_evt, session) => {
        if (session?.user) void this.loadProfile()
        else this.set({ status: 'signed_out', loading: false, email: undefined })
      })
      const { data } = await sb.auth.getSession()
      if (data.session?.user) await this.loadProfile()
      else this.set({ status: 'signed_out', loading: false })
    } catch (e) {
      this.set({ status: 'signed_out', loading: false, error: msg(e) })
    }
  }

  private async loadProfile() {
    try {
      await this.loadProfileInner()
    } catch (e) {
      this.set({ status: 'error', loading: false, error: msg(e) })
    }
  }

  private async loadProfileInner() {
    const sb = this.sb()
    const { data: userRes } = await sb.auth.getUser()
    const user = userRes.user
    if (!user) return this.set({ status: 'signed_out', loading: false })
    this.uid = user.id

    const { data: profile } = await sb
      .from('profiles')
      .select('display_name, group_id')
      .eq('id', user.id)
      .maybeSingle()

    if (!profile || !profile.display_name || !profile.group_id) {
      this.set({ status: 'onboarding', loading: false, email: user.email ?? undefined })
      return
    }

    this.groupId = profile.group_id
    const { data: group } = await sb
      .from('groups')
      .select('name, invite_code')
      .eq('id', profile.group_id)
      .maybeSingle()

    this.set({
      me: profile.display_name,
      email: user.email ?? undefined,
      groupName: group?.name,
      inviteCode: group?.invite_code,
    })
    await this.loadData()
    this.subscribeRealtime()
    this.set({ status: 'ready', loading: false })
  }

  private async loadData() {
    const sb = this.sb()
    if (!this.groupId) return
    const [{ data: rows }, { data: members }] = await Promise.all([
      sb.from('contacts').select('id, group_id, data').eq('group_id', this.groupId),
      sb.from('profiles').select('display_name').eq('group_id', this.groupId),
    ])
    const contacts = (rows as ContactRow[] | null)?.map(rowToContact) ?? []
    // Newest activity first — mirror the design's implicit ordering.
    contacts.sort((a, b) => a.name.localeCompare(b.name))
    const team = (members as { display_name: string }[] | null)?.map((m) => m.display_name) ?? []
    // Ensure the current user sorts first in the team list.
    team.sort((a, b) => (a === this.state.me ? -1 : b === this.state.me ? 1 : a.localeCompare(b)))
    this.set({ contacts, team })
  }

  private subscribeRealtime() {
    if (this.channel || !this.groupId) return
    const sb = this.sb()
    this.channel = sb
      .channel('group-' + this.groupId)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'contacts', filter: 'group_id=eq.' + this.groupId },
        () => void this.loadData(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: 'group_id=eq.' + this.groupId },
        () => void this.loadData(),
      )
      .subscribe()
  }

  getState() {
    return this.state
  }

  subscribe(cb: () => void) {
    this.subs.add(cb)
    return () => this.subs.delete(cb)
  }

  // ---- auth ----
  async signInWithEmail(email: string) {
    const sb = this.sb()
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    })
    if (error) throw error
    this.set({ email })
  }

  async verifyOtp(email: string, token: string) {
    const sb = this.sb()
    const { error } = await sb.auth.verifyOtp({ email, token, type: 'email' })
    if (error) throw error
    // onAuthStateChange -> loadProfile()
  }

  async signOut() {
    const sb = this.sb()
    this.channel?.unsubscribe()
    this.channel = null
    this.groupId = null
    await sb.auth.signOut()
    this.set({ status: 'signed_out', loading: false, contacts: [], team: [], me: '' })
  }

  async completeOnboarding(displayName: string, group: GroupChoice) {
    const sb = this.sb()
    if (!this.uid) throw new Error('Not signed in')
    const name = displayName.trim()
    if (!name) throw new Error('Please enter your name')

    const { error: upErr } = await sb
      .from('profiles')
      .upsert({ id: this.uid, display_name: name })
    if (upErr) throw upErr

    if (group.kind === 'create') {
      const { error } = await sb.rpc('create_group', { p_name: group.name.trim() || 'My Team' })
      if (error) throw error
    } else {
      const { error } = await sb.rpc('join_group', { p_code: group.code.trim().toUpperCase() })
      if (error) throw error
    }
    await this.loadProfile()
  }

  // ---- data ----
  async addContact(add: AddDraft): Promise<string> {
    const sb = this.sb()
    if (!this.groupId) throw new Error('No group')
    const tmp = contactFromDraft(add, 'pending', this.state.me)
    const { id: _omit, ...data } = tmp
    void _omit
    const { data: inserted, error } = await sb
      .from('contacts')
      .insert({ group_id: this.groupId, data, updated_by: this.uid })
      .select('id')
      .single()
    if (error) throw error
    await this.loadData()
    return (inserted as { id: string }).id
  }

  async logEvent(cid: string, entry: LogEntry) {
    const sb = this.sb()
    const current = this.state.contacts.find((c) => c.id === cid)
    if (!current) throw new Error('Contact not found')
    const stamped: LogEntry = { ...entry, by: entry.by === 'You' ? this.state.me : entry.by }
    const updated = applyEntry(current, stamped)
    const { id: _omit, ...data } = updated
    void _omit
    const { error } = await sb
      .from('contacts')
      .update({ data, updated_by: this.uid })
      .eq('id', cid)
    if (error) throw error
    // Optimistic local update; realtime will reconcile.
    this.set({ contacts: this.state.contacts.map((c) => (c.id === cid ? updated : c)) })
  }

  async removeSamples() {
    // No sample data in a real backend.
  }
}
