'use client'

import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { Profile, UserRole } from '@/lib/database.types'

const LOG_PREFIX = '[Auth]'

interface AuthContextType {
  user: User | null
  profile: Profile | null
  loading: boolean
  error: string | null
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (email: string, password: string, name: string, phone?: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  isAdmin: boolean
  isTreasurer: boolean
  isLeader: boolean
  isSeller: boolean
  hasRole: (roles: UserRole[]) => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function translateAuthError(message: string): string {
  if (message.includes('Invalid login credentials')) {
    return 'Email ou senha incorretos.'
  }
  if (message.includes('Email not confirmed')) {
    return 'Email ainda não confirmado. Verifique sua caixa de entrada.'
  }
  if (message.includes('User already registered')) {
    return 'Este email já está cadastrado.'
  }
  if (message.includes('Password should be at least')) {
    return 'A senha deve ter no mínimo 6 caracteres.'
  }
  if (message.includes('fetch') || message.includes('ECONNREFUSED') || message.includes('Failed to fetch') || message.includes('network')) {
    return 'Erro de conexão. Verifique sua internet e tente novamente.'
  }
  if (message.includes('rate limit') || message.includes('too many requests')) {
    return 'Muitas tentativas. Aguarde alguns minutos e tente novamente.'
  }
  if (message.includes('JWT') || message.includes('token')) {
    return 'Sessão expirada. Faça login novamente.'
  }
  return message
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchProfile = useCallback(async (userId: string): Promise<Profile | null> => {
    console.log(`${LOG_PREFIX} Buscando perfil do usuario: ${userId.substring(0, 8)}...`)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()
      
      if (error) {
        console.error(`${LOG_PREFIX} Erro ao buscar perfil:`, error.message)
        return null
      }
      
      if (!data) {
        console.warn(`${LOG_PREFIX} Perfil nao encontrado para o usuario`)
        return null
      }
      
      const profileData = data as Profile
      console.log(`${LOG_PREFIX} Perfil carregado: ${profileData.name} (${profileData.role})`)
      return profileData
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido'
      console.error(`${LOG_PREFIX} Erro de conexao ao buscar perfil:`, message)
      return null
    }
  }, [])

  useEffect(() => {
    let mounted = true

    const getSession = async () => {
      console.log(`${LOG_PREFIX} Verificando sessao...`)
      setError(null)
      
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession()
        
        if (!mounted) return

        if (sessionError) {
          console.error(`${LOG_PREFIX} Erro na sessao:`, sessionError.message)
          setError(translateAuthError(sessionError.message))
          setLoading(false)
          return
        }
        
        console.log(`${LOG_PREFIX} Sessao: ${session ? 'encontrada' : 'nao encontrada'}`)
        setUser(session?.user ?? null)
        
        if (session?.user) {
          const profileData = await fetchProfile(session.user.id)
          if (mounted) {
            setProfile(profileData)
            if (!profileData) {
              console.warn(`${LOG_PREFIX} Perfil nao encontrado - pode estar sendo criado`)
            }
          }
        }
      } catch (err) {
        if (!mounted) return
        const message = err instanceof Error ? err.message : 'Erro desconhecido'
        console.error(`${LOG_PREFIX} Erro inesperado:`, message)
        setError(translateAuthError(message))
      }
      
      if (mounted) {
        setLoading(false)
      }
    }

    getSession()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return
      console.log(`${LOG_PREFIX} Estado da autenticacao mudou: ${event}`)
      setError(null)
      setUser(session?.user ?? null)
      
      if (session?.user) {
        const profileData = await fetchProfile(session.user.id)
        if (mounted) {
          setProfile(profileData)
        }
      } else {
        setProfile(null)
      }
      
      if (mounted) {
        setLoading(false)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [fetchProfile])

  const signIn = async (email: string, password: string): Promise<{ error: string | null }> => {
    console.log(`${LOG_PREFIX} Login: ${email}`)
    setError(null)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        const translated = translateAuthError(error.message)
        console.error(`${LOG_PREFIX} Erro no login:`, error.message)
        return { error: translated }
      }
      console.log(`${LOG_PREFIX} Login realizado com sucesso`)
      return { error: null }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro de conexão'
      console.error(`${LOG_PREFIX} Erro de conexao no login:`, message)
      return { error: translateAuthError(message) }
    }
  }

  const signUp = async (email: string, password: string, name: string, phone?: string): Promise<{ error: string | null }> => {
    console.log(`${LOG_PREFIX} Cadastro: ${email}`)
    setError(null)
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name, phone }
        }
      })
      if (error) {
        const translated = translateAuthError(error.message)
        console.error(`${LOG_PREFIX} Erro no cadastro:`, error.message)
        return { error: translated }
      }
      console.log(`${LOG_PREFIX} Cadastro realizado com sucesso`)
      return { error: null }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro de conexão'
      console.error(`${LOG_PREFIX} Erro de conexao no cadastro:`, message)
      return { error: translateAuthError(message) }
    }
  }

  const signOut = async () => {
    console.log(`${LOG_PREFIX} Saindo...`)
    try {
      await supabase.auth.signOut()
    } catch (err) {
      console.error(`${LOG_PREFIX} Erro ao sair:`, err)
    }
    setUser(null)
    setProfile(null)
  }

  const refreshProfile = async () => {
    if (user) {
      const profileData = await fetchProfile(user.id)
      setProfile(profileData)
    }
  }

  const hasRole = (roles: UserRole[]) => {
    return profile ? roles.includes(profile.role) : false
  }

  const value: AuthContextType = {
    user,
    profile,
    loading,
    error,
    signIn,
    signUp,
    signOut,
    refreshProfile,
    isAdmin: profile?.role === 'admin',
    isTreasurer: profile?.role === 'treasurer' || profile?.role === 'admin',
    isLeader: profile?.role === 'leader' || profile?.role === 'admin',
    isSeller: !!profile,
    hasRole,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
