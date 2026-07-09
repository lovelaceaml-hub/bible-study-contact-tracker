import { useSyncExternalStore } from 'react'
import { SUPABASE_ENABLED } from '../supabase'
import { LocalStore } from './local'
import { SupabaseStore } from './supabase'
import type { Store } from './types'

export * from './types'

let instance: Store | null = null

/** The app's single data backend. Supabase when configured, else local. */
export function getStore(): Store {
  if (!instance) instance = SUPABASE_ENABLED ? new SupabaseStore() : new LocalStore()
  return instance
}

/** Subscribe a component to the store; re-renders on every data change. */
export function useStore(): Store {
  const store = getStore()
  useSyncExternalStore(
    (cb) => store.subscribe(cb),
    () => store.getState(),
  )
  return store
}
