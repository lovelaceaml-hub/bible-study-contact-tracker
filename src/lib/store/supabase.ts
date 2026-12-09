import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import type { AddDraft, Contact, LogEntry, Member } from '../types'
import { applyEntry, contactFromDraft } from '../reducer'
import type { Store, StoreState } from './types'

interface ContactRow {
  id: string
  owner_id: string
  data: Omit<Contact, 'id' | 'ownerId' | 'ownerName' | 'partners'>
}

interface ProfileRow {
  id: string
  display_name: string | null
  group_id: string | null
}

interface ShareRow {
  contact_id: string
  user_id: string
}

const msg = (e: unknown) => (e instanceof Error && e.message ? e.message : String(e))

/** Strip the synced-only fields so they never leak into the jsonb payload. */
const toRowData = (c: Contact) => {
  const { id: _id, ownerId: _o, ownerName: _n, partners: _p, ...data } = c
  void _id
  void _o
  void _n
  void _p
  return data
}

/** Real cross-phone backend: Supabase Postgres + Auth + realtime.
 *
 *  A contact is one row owned by one member; its `data` jsonb column holds the
 *  whole Contact object. Row-level security decides visibility: the owner,
 *  everyone in the owner's group, and any preaching partners added in
 *  `contact_shares`. The client just selects everything it's allowed to see
 *  and subscribes to changes — the database does the scoping. Writes are
 *  whole-row (last-write-wins per contact) — fine for a small ministry team.
 */
export class SupabaseStore implements Store {
  supportsAuth = true
  supportsSamples = false
  supportsSharing = true

  private state: StoreState = {
    status: 'connecting',
    loading: true,
    contacts: [],
    team: [],
    members: [],
    me: '',
  }
  private subs = new Set<() => void>()
  private channel: RealtimeChannel | null = null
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

    const { data: profile, error: profileError } = await sb
      .from('profiles')
      .select('display_name, group_id')
      .eq('id', user.id)
      .maybeSingle()
    // A failed read is not a missing profile: don't send a member who already
    // has a name back to onboarding.
    if (profileError) throw profileError

    // A display name is all that's required — groups are optional.
    if (!profile || !profile.display_name) {
      this.set({ status: 'onboarding', loading: false, email: user.email ?? undefined })
      return
    }

    this.set({ me: profile.display_name, uid: user.id, email: user.email ?? undefined })
    if (!(await this.loadData())) throw new Error('Could not load your contacts. Please reload and try again.')
    this.subscribeRealtime()
    this.set({ status: 'ready', loading: false })
  }

  /** Fetch everything RLS lets this member see: their own contacts, their
   *  groupmates' contacts, and contacts shared with them as a partner.
   *  Returns false, and keeps what is already shown, when any read fails, so a
   *  dropped connection never looks like an empty contact list. */
  private async loadData(): Promise<boolean> {
    const sb = this.sb()
    if (!this.uid) return false
    const [{ data: rows, error: rowsError }, { data: profs, error: profsError }, { data: shares, error: sharesError }] =
      await Promise.all([
        sb.from('contacts').select('id, owner_id, data'),
        sb.from('profiles').select('id, display_name, group_id'),
        sb.from('contact_shares').select('contact_id, user_id'),
      ])
    if (rowsError || profsError || sharesError) return false

    const profiles = (profs as ProfileRow[] | null) ?? []
    const nameOf = new Map(profiles.map((p) => [p.id, p.display_name || 'Member']))
    const myGroupId = profiles.find((p) => p.id === this.uid)?.group_id ?? null

    const shareRows = (shares as ShareRow[] | null) ?? []
    const partnersByContact = new Map<string, Member[]>()
    for (const s of shareRows) {
      const list = partnersByContact.get(s.contact_id) ?? []
      list.push({ id: s.user_id, name: nameOf.get(s.user_id) || 'Member' })
      partnersByContact.set(s.contact_id, list)
    }

    const contacts = ((rows as ContactRow[] | null) ?? []).map(
      (r): Contact => ({
        id: r.id,
        ...r.data,
        ownerId: r.owner_id,
        ownerName: nameOf.get(r.owner_id) || 'Member',
        partners: partnersByContact.get(r.id) ?? [],
      }),
    )
    contacts.sort((a, b) => a.name.localeCompare(b.name))

    // Group roster (with me first) — empty when not in a group.
    const members: Member[] = myGroupId
      ? profiles
          .filter((p) => p.group_id === myGroupId)
          .map((p) => ({ id: p.id, name: p.display_name || 'Member' }))
      : [{ id: this.uid, name: this.state.me }]
    members.sort((a, b) => (a.id === this.uid ? -1 : b.id === this.uid ? 1 : a.name.localeCompare(b.name)))

    let groupName: string | undefined
    let inviteCode: string | undefined
    if (myGroupId) {
      const { data: group, error: groupError } = await sb
        .from('groups')
        .select('name, invite_code')
        .eq('id', myGroupId)
        .maybeSingle()
      if (groupError) return false
      groupName = group?.name
      inviteCode = group?.invite_code
    }

    this.set({
      contacts,
      members,
      team: members.map((m) => m.name),
      groupName,
      inviteCode,
    })
    return true
  }

  private subscribeRealtime() {
    if (this.channel || !this.uid) return
    const sb = this.sb()
    // No client-side filter: row-level security already scopes which change
    // events this member receives. Any relevant change just triggers a reload.
    const reload = () => void this.loadData()
    this.channel = sb
      .channel('member-' + this.uid)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contacts' }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contact_shares' }, reload)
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
    await sb.auth.signOut()
    this.uid = null
    // Clear everything from the last member so nothing lingers on a shared phone.
    this.set({
      status: 'signed_out', loading: false, contacts: [], team: [], members: [], me: '',
      uid: undefined, groupName: undefined, inviteCode: undefined, email: undefined, error: undefined,
    })
  }

  async completeOnboarding(displayName: string) {
    const sb = this.sb()
    if (!this.uid) throw new Error('Not signed in')
    const name = displayName.trim()
    if (!name) throw new Error('Please enter your name')
    const { error } = await sb.from('profiles').upsert({ id: this.uid, display_name: name })
    if (error) throw error
    await this.loadProfile()
  }

  // ---- group ----
  async createGroup(name: string) {
    const sb = this.sb()
    const { error } = await sb.rpc('create_group', { p_name: name.trim() || 'My Group' })
    if (error) throw error
    await this.loadData()
  }

  async joinGroup(code: string) {
    const sb = this.sb()
    const { error } = await sb.rpc('join_group', { p_code: code.trim().toUpperCase() })
    if (error) throw error
    await this.loadData()
  }

  async leaveGroup() {
    const sb = this.sb()
    const { error } = await sb.rpc('leave_group')
    if (error) throw error
    await this.loadData()
  }

  // ---- preaching partners ----
  async findMember(email: string): Promise<Member | null> {
    const sb = this.sb()
    const { data, error } = await sb.rpc('find_member', { p_email: email.trim() })
    if (error) throw error
    const row = (data as { user_id: string; display_name: string }[] | null)?.[0]
    return row ? { id: row.user_id, name: row.display_name } : null
  }

  async addPartner(cid: string, userId: string) {
    const sb = this.sb()
    if (!this.uid) throw new Error('Not signed in')
    const { error } = await sb
      .from('contact_shares')
      .upsert({ contact_id: cid, user_id: userId, added_by: this.uid })
    if (error) throw error
    await this.loadData()
  }

  async removePartner(cid: string, userId: string) {
    const sb = this.sb()
    const { error } = await sb
      .from('contact_shares')
      .delete()
      .eq('contact_id', cid)
      .eq('user_id', userId)
    if (error) throw error
    await this.loadData()
  }

  // ---- data ----
  async addContact(add: AddDraft): Promise<string> {
    const sb = this.sb()
    if (!this.uid) throw new Error('Not signed in')
    const tmp = contactFromDraft(add, 'pending', this.state.me)
    const { data: inserted, error } = await sb
      .from('contacts')
      .insert({ owner_id: this.uid, data: toRowData(tmp), updated_by: this.uid })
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
    const { error } = await sb
      .from('contacts')
      .update({ data: toRowData(updated), updated_by: this.uid })
      .eq('id', cid)
    if (error) throw error
    // Optimistic local update; realtime will reconcile.
    this.set({ contacts: this.state.contacts.map((c) => (c.id === cid ? updated : c)) })
  }

  async removeSamples() {
    // No sample data in a real backend.
  }
}
