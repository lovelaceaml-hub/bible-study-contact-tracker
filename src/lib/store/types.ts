import type { AddDraft, Contact, LogEntry } from '../types'

export type SyncStatus =
  | 'local' // no backend configured — single-device mode
  | 'connecting'
  | 'signed_out' // Supabase configured, needs login
  | 'onboarding' // logged in, needs display name / group
  | 'ready' // synced and live
  | 'error'

export interface StoreState {
  status: SyncStatus
  loading: boolean
  contacts: Contact[]
  team: string[] // teammate display names (includes the current user)
  me: string // current user's display name; "You" in local mode
  groupName?: string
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

  // Auth / group management — no-ops in local mode.
  supportsAuth: boolean
  supportsSamples: boolean
  signInWithEmail?(email: string): Promise<void>
  verifyOtp?(email: string, token: string): Promise<void>
  signOut?(): Promise<void>
  completeOnboarding?(displayName: string, group: GroupChoice): Promise<void>
}

export type GroupChoice =
  | { kind: 'create'; name: string }
  | { kind: 'join'; code: string }
