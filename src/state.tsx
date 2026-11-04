import {
  createContext,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { AddDraft, Contact, Draft, LogEntry, Member, Outcome, Pending } from './lib/types'
import { contactTracks, nextIn } from './lib/logic'
import { useStore } from './lib/store'

export type TabKey = 'today' | 'people' | 'log' | 'studies' | 'team'

export const REMINDER_DAYS = 7

function emptyDraft(): Draft {
  return {
    cid: null,
    action: null,
    outcome: null,
    mode: 'in_person',
    track: 'ea',
    subjects: [],
    response: null,
    note: '',
    schedDate: '',
    schedTime: '18:00',
  }
}

interface AppValue {
  contacts: Contact[]
  team: string[]
  members: Member[]
  me: string
  uid?: string
  reminderDays: number
  supportsSamples: boolean
  supportsSharing: boolean
  synced: boolean
  groupName?: string
  inviteCode?: string
  signOut?: () => void

  // Group management (synced mode only)
  createGroup(name: string): Promise<void>
  joinGroup(code: string): Promise<void>
  leaveGroup(): Promise<void>

  // Preaching partners (synced mode only)
  findMember(email: string): Promise<Member | null>
  addPartner(cid: string, userId: string): Promise<void>
  removePartner(cid: string, userId: string): Promise<void>

  tab: TabKey
  selId: string | null
  q: string
  draft: Draft
  addDraft: AddDraft
  addOpen: boolean
  pending: Pending | null
  toast: string | null

  setTab(k: TabKey): void
  openContact(id: string): void
  back(): void
  setQ(v: string): void

  toggleAdd(): void
  setAddField(k: keyof AddDraft, v: string): void
  toggleMate(name: string): void
  saveContact(): void

  setDraft(patch: Partial<Draft>): void
  openLog(cid: string | null, action?: Draft['action'], outcome?: Outcome | null): void
  pickContact(c: Contact): void
  pickAction(action: Draft['action']): void
  saveLog(): void

  markContacted(cid: string, kind: 'call' | 'text'): void
  dismissPending(): void

  removeSamples(): void
  showToast(msg: string): void
}

const Ctx = createContext<AppValue | null>(null)

export function useApp(): AppValue {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp must be used inside AppProvider')
  return v
}

export function AppProvider({ children }: { children: ReactNode }) {
  const store = useStore()
  const { contacts, team, members, me, uid, status, groupName, inviteCode } = store.getState()

  const [tab, setTabState] = useState<TabKey>('today')
  const [selId, setSelId] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [draft, setDraftState] = useState<Draft>(emptyDraft)
  const [addDraft, setAddDraft] = useState<AddDraft>({ name: '', phone: '', metAt: '', metWith: [] })
  const [addOpen, setAddOpen] = useState(false)
  const [pending, setPending] = useState<Pending | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const value = useMemo<AppValue>(() => {
    const setDraft = (patch: Partial<Draft>) => setDraftState((d) => ({ ...d, ...patch }))

    const showToast = (msg: string) => {
      setToast(msg)
      clearTimeout(toastTimer.current)
      toastTimer.current = setTimeout(() => setToast(null), 2600)
    }

    const openContact = (id: string) => setSelId(id)
    const back = () => {
      setSelId(null)
      setPending(null)
    }
    const setTab = (k: TabKey) => {
      setTabState(k)
      setSelId(null)
    }

    const openLog = (
      cid: string | null,
      action: Draft['action'] = null,
      outcome: Outcome | null = null,
    ) => {
      const c = contacts.find((x) => x.id === cid)
      const track = c ? contactTracks(c)[0] : 'ea'
      const d: Draft = { ...emptyDraft(), cid, action, outcome, track }
      if (c && action === 'study') d.subjects = [{ k: track, n: nextIn(c, track) }]
      setDraftState(d)
      setTabState('log')
      setSelId(null)
      setPending(null)
    }

    const pickContact = (c: Contact) => {
      const track = contactTracks(c)[0]
      const subjects =
        draft.action === 'study' || draft.action === 'schedule'
          ? [{ k: track, n: nextIn(c, track) }]
          : []
      setDraft({ cid: c.id, track, subjects })
    }

    const pickAction = (action: Draft['action']) => {
      const draftC = contacts.find((c) => c.id === draft.cid)
      const nd: Partial<Draft> = { action, outcome: null, response: null }
      if ((action === 'study' || action === 'schedule') && draftC && !draft.subjects.length) {
        nd.subjects = [{ k: draft.track, n: nextIn(draftC, draft.track) }]
      }
      if (action === 'schedule' && !draft.schedDate) {
        // Local calendar date (toISOString would give the UTC date, a day ahead
        // in the evening in Las Vegas).
        const d = new Date(Date.now() + 2 * 86400000)
        nd.schedDate = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
      }
      setDraft(nd)
    }

    const markContacted = (cid: string, kind: 'call' | 'text') => {
      setPending({ cid, kind })
      setSelId(cid)
    }

    const canSaveDraft = (d: Draft): boolean => {
      const showOutcome = d.action === 'call' || d.action === 'text'
      return Boolean(
        d.cid &&
          d.action &&
          (!showOutcome || d.outcome) &&
          (d.action !== 'study' || d.subjects.length > 0) &&
          (d.action !== 'schedule' || d.schedDate),
      )
    }

    const saveLog = () => {
      if (!canSaveDraft(draft)) return
      const draftC = contacts.find((c) => c.id === draft.cid)
      const others = draftC ? draftC.metWith.filter((m) => m !== me && m !== 'You') : []
      const shareLine = others.length ? others.join(' and ') + ' will see this update' : null

      const entry: LogEntry = { t: 'call', date: new Date().toISOString(), by: 'You' }
      if (draft.note) entry.note = draft.note
      if (draft.response) entry.response = draft.response
      let toastMsg = 'Logged'
      const a = draft.action

      if (a === 'call' || a === 'text') {
        entry.t = a
        entry.outcome = draft.outcome ?? undefined
      } else if (a === 'study') {
        entry.t = 'study'
        entry.mode = draft.mode
        entry.subjects = [...draft.subjects]
      } else if (a === 'visit' || a === 'church') {
        entry.t = a
      } else if (a === 'schedule') {
        entry.t = 'schedule'
        entry.mode = draft.mode
        entry.subjects = [...draft.subjects]
        entry.when = new Date(draft.schedDate + 'T' + (draft.schedTime || '18:00')).toISOString()
        toastMsg = 'Study scheduled'
      } else if (a === 'follow_up' || a === 'dnc') {
        entry.t = 'status'
        entry.status = a
        toastMsg = a === 'dnc' ? 'Marked Do Not Contact' : 'Marked for Follow Up'
      }

      const cid = draft.cid!
      setDraftState(emptyDraft())
      setSelId(cid)
      setTabState('people')
      setPending(null)
      store.logEvent(cid, entry).then(
        () => showToast(shareLine ? toastMsg + ' — ' + shareLine.toLowerCase() : toastMsg),
        (e: unknown) => showToast('Not saved: ' + (e instanceof Error ? e.message : 'please try again')),
      )
    }

    const saveContact = () => {
      if (!addDraft.name.trim()) return
      const name = addDraft.name.trim()
      setAddOpen(false)
      setAddDraft({ name: '', phone: '', metAt: '', metWith: [] })
      store.addContact(addDraft).then(
        (id) => {
          setSelId(id)
          showToast('Added ' + name)
        },
        (e: unknown) => showToast('Not saved: ' + (e instanceof Error ? e.message : 'please try again')),
      )
    }

    const notSynced = async () => {
      throw new Error('Not available in single-device mode')
    }

    return {
      contacts,
      team,
      members,
      me,
      uid,
      reminderDays: REMINDER_DAYS,
      supportsSamples: store.supportsSamples,
      supportsSharing: store.supportsSharing,
      synced: status === 'ready',
      groupName,
      inviteCode,
      signOut: store.signOut ? () => void store.signOut!() : undefined,
      createGroup: store.createGroup ? (n: string) => store.createGroup!(n) : notSynced,
      joinGroup: store.joinGroup ? (c: string) => store.joinGroup!(c) : notSynced,
      leaveGroup: store.leaveGroup ? () => store.leaveGroup!() : notSynced,
      findMember: store.findMember ? (e: string) => store.findMember!(e) : async () => null,
      addPartner: store.addPartner ? (cid: string, u: string) => store.addPartner!(cid, u) : notSynced,
      removePartner: store.removePartner ? (cid: string, u: string) => store.removePartner!(cid, u) : notSynced,
      tab,
      selId,
      q,
      draft,
      addDraft,
      addOpen,
      pending,
      toast,
      setTab,
      openContact,
      back,
      setQ,
      toggleAdd: () => setAddOpen((v) => !v),
      setAddField: (k, v) => setAddDraft((prev) => ({ ...prev, [k]: v })),
      toggleMate: (nm) =>
        setAddDraft((prev) => ({
          ...prev,
          metWith: prev.metWith.includes(nm)
            ? prev.metWith.filter((x) => x !== nm)
            : [...prev.metWith, nm],
        })),
      saveContact,
      setDraft,
      openLog,
      pickContact,
      pickAction,
      saveLog,
      markContacted,
      dismissPending: () => setPending(null),
      removeSamples: () => {
        void store.removeSamples()
        setSelId(null)
        showToast('Sample contacts removed')
      },
      showToast,
    }
  }, [store, contacts, team, members, me, uid, status, groupName, inviteCode, tab, selId, q, draft, addDraft, addOpen, pending, toast])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
