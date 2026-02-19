import { getServerSupabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { SellerRanking, TeamRanking, Promotion } from '@/lib/database.types'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function RankingsPage() {
  let sellerRankings: SellerRanking[] | null = null
  let teamRankings: TeamRanking[] | null = null
  let promotion: Promotion | null = null
  let connectionError = false

  try {
    const supabase = getServerSupabase()

    const [sellersResult, teamsResult, promoResult] = await Promise.all([
      supabase.from('v_seller_rankings').select('*').limit(30),
      supabase.from('v_team_rankings').select('*'),
      supabase.from('promotions').select('*').eq('is_active', true).single(),
    ])

    sellerRankings = sellersResult.data as SellerRanking[] | null
    teamRankings = teamsResult.data as TeamRanking[] | null
    promotion = promoResult.data as Promotion | null

    if (sellersResult.error) console.error('[Rankings] Erro ao buscar vendedores:', sellersResult.error.message)
    if (teamsResult.error) console.error('[Rankings] Erro ao buscar equipes:', teamsResult.error.message)
    if (promoResult.error && promoResult.error.code !== 'PGRST116') {
      console.error('[Rankings] Erro ao buscar promocao:', promoResult.error.message)
    }
  } catch (err) {
    console.error('[Rankings] Erro de conexao:', err instanceof Error ? err.message : err)
    connectionError = true
  }

  const hasSellerRankings = sellerRankings && sellerRankings.length > 0
  const hasTeamRankings = teamRankings && teamRankings.length > 0

  return (
    <div className="min-h-screen bg-gradient-to-b from-udv-dark to-udv-primary">
      <header className="border-b border-white/10 bg-udv-dark/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-udv-accent rounded-full flex items-center justify-center shadow-lg">
              <span className="text-udv-dark font-bold text-xl">R</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Rankings</h1>
              <p className="text-xs text-white/60">{promotion?.name || 'UDV Promocao'}</p>
            </div>
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/login" className="btn-outline btn-sm text-white border-white/30 hover:bg-white/10">
              Entrar
            </Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {connectionError && (
          <div className="card p-6 mb-8 bg-red-50 border-red-200 text-center">
            <p className="text-red-700 font-medium mb-2">Erro ao conectar com o servidor</p>
            <p className="text-red-600 text-sm">Nao foi possivel carregar os rankings. Tente recarregar a pagina.</p>
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-8">
          <section className="card p-6">
            <h2 className="text-2xl font-bold mb-6 text-gray-900">
              Ranking de Equipes
            </h2>
            {hasTeamRankings ? (
              <div className="space-y-3">
                {teamRankings!.map((team, idx) => (
                  <div 
                    key={team.team_id}
                    className="flex items-center justify-between p-4 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div 
                        className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shadow-sm",
                          idx === 0 && "ring-2 ring-yellow-400"
                        )}
                        style={{ backgroundColor: team.team_color || '#3B82F6' }}
                      >
                        {idx + 1}
                      </div>
                      <div>
                        <div className="font-semibold text-lg text-gray-900">{team.team_name}</div>
                        <div className="text-sm text-gray-500">
                          {team.active_sellers || 0} vendedores ativos
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-gray-900">
                        {team.total_tickets?.toLocaleString('pt-BR') || 0}
                      </div>
                      <div className="text-sm text-gray-500">bilhetes</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="text-gray-300 mb-4">
                  <svg className="w-16 h-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                  </svg>
                </div>
                <p className="text-gray-500 font-medium text-lg">Nenhuma equipe no ranking ainda</p>
                <p className="text-gray-400 text-sm mt-2">Os dados aparecerao conforme as vendas forem registradas</p>
              </div>
            )}
          </section>

          <section className="card p-6">
            <h2 className="text-2xl font-bold mb-6 text-gray-900">
              Top 30 Vendedores
            </h2>
            {hasSellerRankings ? (
              <div className="space-y-2">
                {sellerRankings!.map((seller, idx) => (
                  <div 
                    key={seller.seller_id}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div 
                        className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shadow-sm",
                          idx === 0 && "bg-yellow-500 text-white",
                          idx === 1 && "bg-gray-400 text-white",
                          idx === 2 && "bg-amber-600 text-white",
                          idx > 2 && "bg-gray-200 text-gray-600"
                        )}
                      >
                        {idx + 1}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{seller.seller_name}</div>
                        <div 
                          className="text-xs px-2 py-0.5 rounded inline-block"
                          style={{ 
                            backgroundColor: seller.team_color ? `${seller.team_color}20` : '#f3f4f6',
                            color: seller.team_color || '#6b7280'
                          }}
                        >
                          {seller.team_name}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-gray-900">
                        {seller.total_tickets?.toLocaleString('pt-BR') || 0}
                      </div>
                      <div className="text-xs text-gray-500">
                        R$ {seller.total_value?.toLocaleString('pt-BR', { minimumFractionDigits: 0 }) || 0}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="text-gray-300 mb-4">
                  <svg className="w-16 h-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 01-.982-3.172M9.497 14.25a7.454 7.454 0 00.981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 007.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M7.73 9.728a6.726 6.726 0 002.748 1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32 46.32 0 012.916.52 6.003 6.003 0 01-5.395 4.972m0 0a6.726 6.726 0 01-2.749 1.35m0 0a6.772 6.772 0 01-3.044 0" />
                  </svg>
                </div>
                <p className="text-gray-500 font-medium text-lg">Nenhum vendedor no ranking ainda</p>
                <p className="text-gray-400 text-sm mt-2">Seja o primeiro a registrar uma venda!</p>
              </div>
            )}
          </section>
        </div>
      </main>

      <footer className="border-t border-white/10 bg-udv-dark/50 backdrop-blur-sm mt-12">
        <div className="container mx-auto px-4 py-6 text-center text-white/60 text-sm">
          <Link href="/" className="hover:text-white transition-colors">Voltar para inicio</Link>
        </div>
      </footer>
    </div>
  )
}
