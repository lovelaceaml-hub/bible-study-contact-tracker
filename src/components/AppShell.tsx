import { useApp } from '../state'
import Today from '../screens/Today'
import People from '../screens/People'
import QuickLog from '../screens/QuickLog'
import Studies from '../screens/Studies'
import Group from '../screens/Group'
import ContactDetail from '../screens/ContactDetail'
import TabBar from './TabBar'
import { C } from '../ui'

/** The full-screen app (bezel dropped). A scrolling content area, a fixed
 *  bottom tab bar, an absolutely-positioned contact-detail overlay, and a
 *  toast — matching the v4 layout, sans phone frame. */
export default function AppShell() {
  const { tab, selId, contacts, toast } = useApp()
  const selected = selId ? contacts.find((c) => c.id === selId) : null

  return (
    <div className="app-frame">
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '8px 18px calc(90px + env(safe-area-inset-bottom)) 18px',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {tab === 'today' && <Today />}
        {tab === 'people' && <People />}
        {tab === 'log' && <QuickLog />}
        {tab === 'studies' && <Studies />}
        {tab === 'team' && <Group />}
      </div>

      {selected && <ContactDetail contact={selected} />}

      {toast && (
        <div
          style={{
            position: 'absolute',
            left: 20,
            right: 20,
            bottom: 'calc(100px + env(safe-area-inset-bottom))',
            background: C.dark,
            color: '#F7F2E9',
            borderRadius: 14,
            padding: '13px 16px',
            fontSize: 13.5,
            fontWeight: 700,
            textAlign: 'center',
            zIndex: 20,
            boxShadow: '0 8px 24px rgba(40,30,15,0.25)',
          }}
        >
          {toast}
        </div>
      )}

      <TabBar />
    </div>
  )
}
