import { createClient, SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const LOG_PREFIX = '[Supabase]'

function getSupabaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!url) {
    console.error(`${LOG_PREFIX} NEXT_PUBLIC_SUPABASE_URL is not set. Supabase will not work.`)
    return 'https://placeholder.supabase.co'
  }
  return url
}

function getSupabaseAnonKey(): string {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!key) {
    console.error(`${LOG_PREFIX} NEXT_PUBLIC_SUPABASE_ANON_KEY is not set. Supabase will not work.`)
    return 'placeholder-key'
  }
  return key
}

function getSupabaseServiceKey(): string {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) {
    console.error(`${LOG_PREFIX} SUPABASE_SERVICE_ROLE_KEY is not set. Server-side Supabase will not work.`)
    return 'placeholder-key'
  }
  return key
}

function isConfigured(): boolean {
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
}

export const supabase = createClient<Database>(getSupabaseUrl(), getSupabaseAnonKey(), {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
})

export const getServerSupabase = (): SupabaseClient<Database> => {
  return createClient<Database>(
    getSupabaseUrl(),
    getSupabaseServiceKey(),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}

/**
 * Wraps a Supabase query with connection error handling.
 * Returns { data, error } where error includes user-friendly messages for connection issues.
 */
export async function safeQuery<T>(
  queryFn: () => Promise<{ data: T | null; error: any }>
): Promise<{ data: T | null; error: string | null }> {
  try {
    if (!isConfigured()) {
      return { data: null, error: 'Sistema não configurado. Contate o administrador.' }
    }
    const { data, error } = await queryFn()
    if (error) {
      console.error(`${LOG_PREFIX} Query error:`, error.message)
      if (error.message?.includes('fetch') || error.message?.includes('network') || error.message?.includes('Failed to fetch')) {
        return { data: null, error: 'Erro de conexão com o servidor. Verifique sua internet e tente novamente.' }
      }
      if (error.code === 'PGRST301' || error.message?.includes('JWT')) {
        return { data: null, error: 'Sessão expirada. Faça login novamente.' }
      }
      return { data: null, error: error.message }
    }
    return { data, error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido'
    console.error(`${LOG_PREFIX} Connection error:`, message)
    if (message.includes('fetch') || message.includes('ECONNREFUSED') || message.includes('network') || message.includes('Failed to fetch')) {
      return { data: null, error: 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.' }
    }
    return { data: null, error: message }
  }
}

export type { Database }
