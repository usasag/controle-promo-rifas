'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/auth/auth-provider'
import { supabase } from '@/lib/supabase'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Sale } from '@/lib/database.types'
import Link from 'next/link'

const LOG_PREFIX = '[Dashboard]'

interface DashboardStats {
  salesCount: number
  ticketsSold: number
  totalValue: number
  confirmedCount: number
  pendingCount: number
}

export default function DashboardPage() {
  const { user, profile, loading, error, signOut } = useAuth()
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats>({
    salesCount: 0,
    ticketsSold: 0,
    totalValue: 0,
    confirmedCount: 0,
    pendingCount: 0,
  })
  const [recentSales, setRecentSales] = useState<Sale[]>([])
  const [dataLoading, setDataLoading] = useState(true)
  const [dataError, setDataError] = useState<string | null>(null)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  const fetchDashboardData = useCallback(async () => {
    if (!user) return
    setDataLoading(true)
    setDataError(null)

    try {
      console.log(`${LOG_PREFIX} Carregando dados do dashboard...`)
      
      const { data: sales, error: salesError } = await supabase
        .from('sales')
        .select('*')
        .eq('seller_id', user.id)
        .order('created_at', { ascending: false })

      if (salesError) {
        console.error(`${LOG_PREFIX} Erro ao buscar vendas:`, salesError.message)
        if (salesError.message?.includes('fetch') || salesError.message?.includes('Failed to fetch')) {
          setDataError('Erro de conexao. Verifique sua internet e tente novamente.')
        } else {
          setDataError('Erro ao carregar suas vendas.')
        }
        return
      }

      const salesData = (sales || []) as Sale[]
      
      const salesCount = salesData.length
      const ticketsSold = salesData.reduce((acc, s) => acc + (s.quantity || 0), 0)
      const totalValue = salesData.reduce((acc, s) => acc + (s.total_value || 0), 0)
      const confirmedCount = salesData.filter(s => s.status === 'confirmed').length
      const pendingCount = salesData.filter(s => s.status === 'pending').length

      setStats({ salesCount, ticketsSold, totalValue, confirmedCount, pendingCount })
      setRecentSales(salesData.slice(0, 5))
      console.log(`${LOG_PREFIX} Dashboard carregado: ${salesCount} vendas, ${ticketsSold} bilhetes`)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido'
      console.error(`${LOG_PREFIX} Erro de conexao:`, message)
      if (message.includes('fetch') || message.includes('ECONNREFUSED') || message.includes('Failed to fetch')) {
        setDataError('Nao foi possivel conectar ao servidor. Verifique sua conexao.')
      } else {
        setDataError('Erro ao carregar dados do dashboard.')
      }
    } finally {
      setDataLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (user && profile) {
      fetchDashboardData()
    }
  }, [user, profile, fetchDashboardData])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <svg className="animate-spin h-8 w-8 mx-auto mb-4 text-green-600" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <div className="text-lg font-medium text-gray-700">Carregando...</div>
          <div className="text-sm text-gray-500 mt-1">Verificando autenticacao</div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="card p-8 max-w-md text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">Erro de autenticacao</h1>
          <p className="text-gray-500 mb-6">{error}</p>
          <Link href="/login" className="btn-primary">Voltar ao login</Link>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <svg className="animate-spin h-6 w-6 mx-auto mb-3 text-gray-400" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <div className="text-gray-500">Redirecionando para login...</div>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="card p-8 max-w-md text-center">
          <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">Perfil nao encontrado</h1>
          <p className="text-gray-500 mb-2">
            Seu usuario esta autenticado, mas seu perfil ainda nao foi criado.
            Isso pode acontecer se o cadastro ainda esta sendo processado.
          </p>
          <p className="text-sm text-gray-400 mb-6">
            Email: {user.email}
          </p>
          <div className="flex items-center justify-center gap-3">
            <button 
              onClick={() => window.location.reload()} 
              className="btn-primary"
            >
              Tentar novamente
            </button>
            <button 
              onClick={() => signOut().then(() => router.push('/login'))}
              className="btn-outline"
            >
              Sair
            </button>
          </div>
        </div>
      </div>
    )
  }

  const roleLabels: Record<string, string> = {
    admin: 'Administrador',
    treasurer: 'Tesoureiro',
    leader: 'Lider',
    seller: 'Vendedor',
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-udv-primary text-white shadow-md">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <span className="font-bold text-xl">R</span>
            </div>
            <div>
              <h1 className="text-lg font-bold">Dashboard</h1>
              <p className="text-xs text-white/70">Ola, {profile.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="badge bg-white/20 text-white border-white/30">
              {roleLabels[profile.role] || profile.role}
            </span>
            <button
              onClick={() => signOut().then(() => router.push('/login'))}
              className="text-white/70 hover:text-white text-sm transition-colors"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {dataError && (
          <div className="card p-4 mb-6 bg-red-50 border-red-200">
            <div className="flex items-center gap-3">
              <svg className="w-5 h-5 text-red-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <div className="flex-1">
                <p className="text-red-700 text-sm font-medium">{dataError}</p>
              </div>
              <button 
                onClick={fetchDashboardData}
                className="btn-outline btn-sm text-red-600 border-red-300 hover:bg-red-50"
              >
                Tentar novamente
              </button>
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="card p-6">
            <div className="text-sm text-gray-500 mb-1">Suas Vendas</div>
            {dataLoading ? (
              <div className="animate-pulse">
                <div className="h-9 bg-gray-200 rounded w-16 mb-1"></div>
                <div className="h-4 bg-gray-100 rounded w-24"></div>
              </div>
            ) : (
              <>
                <div className="text-3xl font-bold text-gray-900">{stats.salesCount}</div>
                <div className="text-sm text-gray-500">{formatCurrency(stats.totalValue)} total</div>
              </>
            )}
          </div>
          <div className="card p-6">
            <div className="text-sm text-gray-500 mb-1">Bilhetes Vendidos</div>
            {dataLoading ? (
              <div className="animate-pulse">
                <div className="h-9 bg-gray-200 rounded w-16 mb-1"></div>
                <div className="h-4 bg-gray-100 rounded w-24"></div>
              </div>
            ) : (
              <>
                <div className="text-3xl font-bold text-gray-900">{stats.ticketsSold}</div>
                <div className="text-sm text-gray-500">de 5.000</div>
              </>
            )}
          </div>
          <div className="card p-6">
            <div className="text-sm text-gray-500 mb-1">Status</div>
            {dataLoading ? (
              <div className="animate-pulse">
                <div className="h-7 bg-gray-200 rounded w-28 mb-1"></div>
                <div className="h-4 bg-gray-100 rounded w-32"></div>
              </div>
            ) : stats.salesCount === 0 ? (
              <>
                <div className="text-lg font-semibold text-gray-400">Sem vendas</div>
                <div className="text-sm text-gray-400">Registre sua primeira venda</div>
              </>
            ) : (
              <>
                <div className="text-lg font-semibold text-green-600">{stats.confirmedCount} confirmadas</div>
                <div className="text-sm text-gray-500">{stats.pendingCount} pendentes</div>
              </>
            )}
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Registrar Nova Venda</h2>
          </div>
          <p className="text-gray-500 mb-4">
            Clique no botao abaixo para registrar uma nova venda de bilhetes.
          </p>
          <Link href="/vendas/nova" className="btn-primary inline-flex">
            Nova Venda
          </Link>
        </div>

        <div className="card p-6 mt-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Suas Ultimas Vendas</h2>
          {dataLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse flex items-center justify-between p-3 rounded-lg bg-gray-50">
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
                    <div className="h-3 bg-gray-100 rounded w-24"></div>
                  </div>
                  <div className="h-4 bg-gray-200 rounded w-16"></div>
                </div>
              ))}
            </div>
          ) : recentSales.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-300 mb-3">
                <svg className="w-16 h-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="text-gray-500 font-medium">Nenhuma venda registrada ainda</p>
              <p className="text-gray-400 text-sm mt-1 mb-4">Comece registrando sua primeira venda</p>
              <Link href="/vendas/nova" className="btn-primary btn-sm">
                Registrar primeira venda
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentSales.map((sale) => (
                <div key={sale.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                  <div>
                    <div className="font-medium text-gray-900">{sale.buyer_name}</div>
                    <div className="text-sm text-gray-500">
                      {sale.quantity} bilhete{sale.quantity > 1 ? 's' : ''} - {formatDate(sale.created_at)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-gray-900">{formatCurrency(sale.total_value)}</span>
                    <span className={`badge text-xs ${
                      sale.status === 'confirmed' ? 'status-confirmed' : 
                      sale.status === 'cancelled' ? 'status-cancelled' : 
                      'status-pending'
                    }`}>
                      {sale.status === 'confirmed' ? 'Confirmada' : 
                       sale.status === 'cancelled' ? 'Cancelada' : 
                       'Pendente'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
