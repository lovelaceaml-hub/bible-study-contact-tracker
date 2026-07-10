import type { AddDraft, Contact, LogEntry } from '../types'
import { applyEntry, contactFromDraft } from '../reducer'
import { seedContacts, SEED_TEAM, isSampleId } from '../seed'
import type { Store, StoreState } from './types'

const STORE_KEY = 'bible-contact-tracker-v1'

/** Single-device backend: everything lives in localStorage, exactly like the
 *  original prototype. Also the automatic fallback when Supabase isn't
 *  configured. */
export class LocalStore implements Store {
  supportsAuth = false
  supportsSamples = true
  supportsSharing = false

  private contacts: Contact[]
  private subs = new Set<() => void>()
  private snapshot!: StoreState

  constructor() {
    this.contacts = this.load()
    this.rebuild()
  }

  /** Cache a stable snapshot object; only replaced when data changes, so
   *  useSyncExternalStore sees a referentially-stable value between updates. */
  private rebuild() {
    this.snapshot = {
      status: 'local',
      loading: false,
      contacts: this.contacts,
      team: SEED_TEAM,
      members: [],
      me: 'You',
    }
  }

  private load(): Contact[] {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null')
      if (saved && Array.isArray(saved.contacts)) return saved.contacts
    } catch {
      /* ignore */
    }
    return seedContacts()
  }

  private persist() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ contacts: this.contacts }))
    } catch {
      /* ignore quota / private-mode errors */
    }
  }

  private emit() {
    this.persist()
    this.rebuild()
    this.subs.forEach((cb) => cb())
  }

  getState(): StoreState {
    return this.snapshot
  }

  subscribe(cb: () => void) {
    this.subs.add(cb)
    return () => this.subs.delete(cb)
  }

  async addContact(add: AddDraft): Promise<string> {
    const id = 'u' + Date.now()
    const c = contactFromDraft(add, id, 'You')
    this.contacts = [c, ...this.contacts]
    this.emit()
    return id
  }

  async logEvent(cid: string, entry: LogEntry): Promise<void> {
    this.contacts = this.contacts.map((c) => (c.id === cid ? applyEntry(c, entry) : c))
    this.emit()
  }

  async removeSamples(): Promise<void> {
    this.contacts = this.contacts.filter((c) => !isSampleId(c.id))
    this.emit()
  }
}
