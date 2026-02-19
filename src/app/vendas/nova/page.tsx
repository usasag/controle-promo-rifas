'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/auth/auth-provider'
import { supabase } from '@/lib/supabase'
import { formatCurrency } from '@/lib/utils'
import { Promotion } from '@/lib/database.types'
import Link from 'next/link'

const LOG_PREFIX = '[NovaVenda]'

interface SaleSuccess {
  ticket_start: number
  ticket_end: number
  total_value: number
}

export default function NovaVendaPage() {
  const { user, profile, loading: authLoading, signOut } = useAuth()
  const router = useRouter()
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<SaleSuccess | null>(null)
  
  const [formData, setFormData] = useState({
    buyer_name: '',
    buyer_phone: '',
    quantity: 1,
    origin: 'UDV' as 'UDV' | 'Externo',
    notes: ''
  })

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
    }
  }, [authLoading, user, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      if (!user) {
        throw new Error('Voce precisa estar logado')
      }

      if (!formData.buyer_name.trim()) {
        throw new Error('Informe o nome do comprador')
      }

      if (!formData.buyer_phone.trim()) {
        throw new Error('Informe o telefone do comprador')
      }

      if (formData.quantity < 1 || formData.quantity > 100) {
        throw new Error('Quantidade deve ser entre 1 e 100 bilhetes')
      }

      console.log(`${LOG_PREFIX} Registrando venda: ${formData.quantity} bilhete(s) para ${formData.buyer_name}`)

      const { data: activePromotion, error: promoError } = await supabase
        .from('promotions')
        .select('id')
        .eq('is_active', true)
        .single()

      if (promoError || !activePromotion) {
        console.error(`${LOG_PREFIX} Erro ao buscar promocao:`, promoError?.message)
        throw new Error('Nao ha promocao ativa no momento.')
      }

      const promo = activePromotion as Promotion

      const { data, error: insertError } = await (supabase as any)
        .from('sales')
        .insert({
          promotion_id: promo.id,
          seller_id: user.id,
          buyer_name: formData.buyer_name.trim(),
          buyer_phone: formData.buyer_phone.replace(/\D/g, ''),
          quantity: formData.quantity,
          origin: formData.origin,
          status: 'pending',
          notes: formData.notes.trim() || null
        })
        .select('ticket_start, ticket_end, total_value')
        .single()

      if (insertError) {
        console.error(`${LOG_PREFIX} Erro ao inserir venda:`, insertError.message)
        if (insertError.message?.includes('fetch') || insertError.message?.includes('Failed to fetch')) {
          throw new Error('Erro de conexao. Verifique sua internet e tente novamente.')
        }
        throw new Error(insertError.message)
      }

      console.log(`${LOG_PREFIX} Venda registrada com sucesso: bilhetes ${data.ticket_start}-${data.ticket_end}`)
      setSuccess(data as SaleSuccess)
      setFormData({
        buyer_name: '',
        buyer_phone: '',
        quantity: 1,
        origin: 'UDV',
        notes: ''
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao registrar venda'
      console.error(`${LOG_PREFIX} Erro:`, message)
      if (message.includes('fetch') || message.includes('ECONNREFUSED') || message.includes('Failed to fetch')) {
        setError('Nao foi possivel conectar ao servidor. Verifique sua conexao e tente novamente.')
      } else {
        setError(message)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: name === 'quantity' ? parseInt(value) || 1 : value }))
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <svg className="animate-spin h-8 w-8 mx-auto mb-4 text-green-600" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <div className="text-gray-500">Carregando...</div>
        </div>
      </div>
    )
  }

  if (!user || !profile) {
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

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-udv-primary text-white shadow-md">
        <div className="container mx-auto px-4 py-4">
          <Link href="/dashboard" className="text-white/80 hover:text-white flex items-center gap-2 mb-2 transition-colors text-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Voltar ao Dashboard
          </Link>
          <h1 className="text-2xl font-bold">Registrar Nova Venda</h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-xl">
        {success && (
          <div className="card p-6 mb-6 bg-green-50 border-green-200">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-green-800 mb-1">Venda Registrada!</h3>
                <p className="text-green-700">
                  Bilhetes: <strong>{success.ticket_start?.toString().padStart(5, '0')} a {success.ticket_end?.toString().padStart(5, '0')}</strong>
                </p>
                <p className="text-green-700">
                  Valor: <strong>{formatCurrency(success.total_value)}</strong>
                </p>
                <button
                  onClick={() => setSuccess(null)}
                  className="mt-4 btn-outline btn-sm text-green-700 border-green-300 hover:bg-green-100"
                >
                  Registrar outra venda
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label block mb-2">Nome do Comprador *</label>
              <input
                type="text"
                name="buyer_name"
                value={formData.buyer_name}
                onChange={handleChange}
                className="input w-full"
                required
                placeholder="Nome completo"
                disabled={loading}
              />
            </div>

            <div>
              <label className="label block mb-2">Telefone do Comprador *</label>
              <input
                type="tel"
                name="buyer_phone"
                value={formData.buyer_phone}
                onChange={handleChange}
                className="input w-full"
                required
                placeholder="(85) 99999-9999"
                disabled={loading}
              />
            </div>

            <div>
              <label className="label block mb-2">Quantidade de Bilhetes *</label>
              <input
                type="number"
                name="quantity"
                value={formData.quantity}
                onChange={handleChange}
                className="input w-full"
                required
                min={1}
                max={100}
                disabled={loading}
              />
              <p className="text-sm text-gray-500 mt-1">
                Valor total: <strong>{formatCurrency(formData.quantity * 12)}</strong>
              </p>
            </div>

            <div>
              <label className="label block mb-2">Origem</label>
              <select
                name="origin"
                value={formData.origin}
                onChange={handleChange}
                className="input w-full"
                disabled={loading}
              >
                <option value="UDV">UDV (membro)</option>
                <option value="Externo">Externo</option>
              </select>
            </div>

            <div>
              <label className="label block mb-2">Observacoes</label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                className="input w-full"
                rows={3}
                placeholder="Opcional"
                disabled={loading}
              />
            </div>

            {error && (
              <div className="bg-red-50 text-red-700 text-sm p-4 rounded-lg border border-red-200 flex items-start gap-3">
                <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full h-12"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Registrando...
                </span>
              ) : (
                'Registrar Venda'
              )}
            </button>
          </form>
        </div>

        <div className="card p-6 mt-6">
          <h3 className="font-semibold mb-2 text-gray-900">Tambem via WhatsApp</h3>
          <p className="text-sm text-gray-500">
            Voce tambem pode registrar vendas enviando uma mensagem no grupo do WhatsApp com:
          </p>
          <pre className="mt-2 p-3 bg-gray-50 rounded-lg text-sm text-gray-700 border border-gray-200">
            Venda{'\n'}
            Comprador: Nome{'\n'}
            Telefone: 85 99999-9999{'\n'}
            Qtde: 5
          </pre>
        </div>
      </main>
    </div>
  )
}
