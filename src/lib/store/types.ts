import type { AddDraft, Contact, LogEntry, Member } from '../types'

export type SyncStatus =
  | 'local' // no backend configured — single-device mode
  | 'connecting'
  | 'signed_out' // Supabase configured, needs login
  | 'onboarding' // logged in, needs a display name
  | 'ready' // synced and live
  | 'error'

export interface StoreState {
  status: SyncStatus
  loading: boolean
  contacts: Contact[]
  team: string[] // group members' display names (includes the current user)
  members: Member[] // group members with ids — for the partner picker
  me: string // current user's display name; "You" in local mode
  uid?: string // current user's id (synced mode)
  groupName?: string // undefined when the member isn't in a group
  inviteCode?: string
  email?: string
  error?: string
}

/** Everything the UI needs from a data backend. Both LocalStore and
 *  SupabaseStore implement this identically so screens never branch on it. */
export interface Store {
  getState(): StoreState
  subscribe(cb: () => void): () => void

  addContact(add: AddDraft): Promise<string> // resolves to new contact id
  logEvent(cid: string, entry: LogEntry): Promise<void>
  removeSamples(): Promise<void>

  // Auth / group / sharing — no-ops in local mode.
  supportsAuth: boolean
  supportsSamples: boolean
  supportsSharing: boolean
  signInWithEmail?(email: string): Promise<void>
  verifyOtp?(email: string, token: string): Promise<void>
  signOut?(): Promise<void>
  completeOnboarding?(displayName: string): Promise<void>
  /** Try the first load again after it failed (the error screen). */
  retry?(): Promise<void>
  createGroup?(name: string): Promise<void>
  joinGroup?(code: string): Promise<void>
  leaveGroup?(): Promise<void>
  /** Look up a registered member by their exact account email. */
  findMember?(email: string): Promise<Member | null>
  addPartner?(cid: string, userId: string): Promise<void>
  removePartner?(cid: string, userId: string): Promise<void>
}
