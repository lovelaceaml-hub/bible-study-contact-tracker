import { useApp, type TabKey } from '../state'
import { C } from '../ui'

const TABS: { k: TabKey; label: string }[] = [
  { k: 'today', label: 'Today' },
  { k: 'people', label: 'People' },
  { k: 'log', label: 'Log' },
  { k: 'studies', label: 'Studies' },
  { k: 'team', label: 'Group' },
]

export default function TabBar() {
  const { tab, selId, setTab } = useApp()

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(250,245,236,0.92)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderTop: '1px solid #EDE3D2',
        display: 'flex',
        padding: '8px 6px calc(22px + env(safe-area-inset-bottom))',
        zIndex: 10,
      }}
    >
      {TABS.map((t) => {
        const sel = tab === t.k && !selId
        return (
          <button
            key={t.k}
            onClick={() => setTab(t.k)}
            style={{ flex: 1, border: 'none', cursor: 'pointer', background: 'none', fontFamily: 'inherit', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, padding: '4px 0' }}
          >
            <div style={{ width: 34, height: 24, borderRadius: 8, background: sel ? '#F1DFC9' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: 8, height: 8, borderRadius: t.k === 'log' ? 2 : '50%', background: sel ? C.terracotta : '#C9BCA5' }} />
            </div>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: sel ? C.ink : C.mutedWarm }}>{t.label}</div>
          </button>
        )
      })}
    </div>
  )
}
