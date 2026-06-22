import { createClient as createSupabaseClient, SupabaseClient } from '@supabase/supabase-js'
import AsyncStorage from '@react-native-async-storage/async-storage'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || ''
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_KEY || ''

let supabaseInstance: SupabaseClient | null = null

const isSSR = typeof window === 'undefined'

export function getSupabase() {
  // Only create on client-side
  if (isSSR) {
    throw new Error('Supabase can only be used on the client-side')
  }

  if (!supabaseInstance) {
    supabaseInstance = createSupabaseClient(supabaseUrl, supabaseKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  }

  return supabaseInstance
}

// Export a lazy proxy for compatibility
export const supabase = new Proxy({} as SupabaseClient, {
  get: (_, prop) => {
    if (isSSR) return undefined
    return (getSupabase() as any)[prop]
  },
}) as SupabaseClient
