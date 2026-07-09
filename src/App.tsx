import { useStore } from './lib/store'
import { AppProvider } from './state'
import AppShell from './components/AppShell'
import Auth from './components/Auth'

export default function App() {
  const store = useStore()
  const { status } = store.getState()

  // Local mode and fully-synced mode show the app; otherwise the auth flow.
  if (status === 'local' || status === 'ready') {
    return (
      <AppProvider>
        <AppShell />
      </AppProvider>
    )
  }
  return <Auth store={store} status={status} />
}
