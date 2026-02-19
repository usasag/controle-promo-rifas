'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/components/auth/auth-provider'

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  
  const { signIn, signUp } = useAuth()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setLoading(true)

    try {
      if (isLogin) {
        const { error } = await signIn(email, password)
        if (error) {
          setError(error)
          return
        }
        router.push('/dashboard')
      } else {
        if (!name.trim()) {
          setError('Informe seu nome completo.')
          return
        }
        if (password.length < 6) {
          setError('A senha deve ter no minimo 6 caracteres.')
          return
        }
        const { error } = await signUp(email, password, name, phone)
        if (error) {
          setError(error)
          return
        }
        setSuccess('Cadastro realizado! Verifique seu email para confirmar a conta.')
        setIsLogin(true)
        setEmail('')
        setPassword('')
        setName('')
        setPhone('')
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ocorreu um erro inesperado. Tente novamente.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-udv-dark to-udv-primary flex items-center justify-center px-4">
      <div className="card w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-udv-primary rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-2xl">R</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">UDV Promocao Rifa</h1>
          <p className="text-gray-500 mt-2">
            {isLogin ? 'Entre para gerenciar suas vendas' : 'Crie sua conta para comecar'}
          </p>
        </div>

        {success && (
          <div className="bg-green-50 text-green-700 text-sm p-4 rounded-lg mb-4 border border-green-200">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <>
              <div>
                <label className="label block mb-2">Nome completo</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input w-full"
                  placeholder="Seu nome completo"
                  required
                  disabled={loading}
                />
              </div>
              <div>
                <label className="label block mb-2">Telefone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input w-full"
                  placeholder="(00) 00000-0000"
                  disabled={loading}
                />
              </div>
            </>
          )}

          <div>
            <label className="label block mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input w-full"
              placeholder="seu@email.com"
              required
              disabled={loading}
            />
          </div>

          <div>
            <label className="label block mb-2">Senha</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input w-full"
              placeholder={isLogin ? 'Sua senha' : 'Minimo 6 caracteres'}
              required
              minLength={6}
              disabled={loading}
            />
          </div>

          {error && (
            <div className="bg-red-50 text-red-700 text-sm p-4 rounded-lg border border-red-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full h-11"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                {isLogin ? 'Entrando...' : 'Cadastrando...'}
              </span>
            ) : (
              isLogin ? 'Entrar' : 'Cadastrar'
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => {
              setIsLogin(!isLogin)
              setError(null)
              setSuccess(null)
            }}
            className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
          >
            {isLogin ? 'Nao tem conta? Cadastre-se' : 'Ja tem conta? Entre'}
          </button>
        </div>

        <div className="mt-4 text-center">
          <Link href="/" className="text-sm text-gray-500 hover:text-gray-900 transition-colors">
            Voltar para inicio
          </Link>
        </div>
      </div>
    </div>
  )
}
