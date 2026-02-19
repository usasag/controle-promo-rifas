import Link from 'next/link'
import { getServerSupabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { Team, SellerRanking, TeamRanking } from '@/lib/database.types'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  let teams: Team[] | null = null
  let topSellers: SellerRanking[] | null = null
  let teamRankings: TeamRanking[] | null = null
  let connectionError = false

  try {
    const supabase = getServerSupabase()

    const [teamsResult, sellersResult, rankingsResult] = await Promise.all([
      supabase.from('teams').select('*').order('name'),
      supabase.from('v_seller_rankings').select('*').limit(10),
      supabase.from('v_team_rankings').select('*'),
    ])

    teams = teamsResult.data as Team[] | null
    topSellers = sellersResult.data as SellerRanking[] | null
    teamRankings = rankingsResult.data as TeamRanking[] | null

    if (teamsResult.error) console.error('[Home] Erro ao buscar equipes:', teamsResult.error.message)
    if (sellersResult.error) console.error('[Home] Erro ao buscar vendedores:', sellersResult.error.message)
    if (rankingsResult.error) console.error('[Home] Erro ao buscar rankings:', rankingsResult.error.message)
  } catch (err) {
    console.error('[Home] Erro de conexao:', err instanceof Error ? err.message : err)
    connectionError = true
  }

  const hasTeamRankings = teamRankings && teamRankings.length > 0
  const hasTopSellers = topSellers && topSellers.length > 0
  const hasTeams = teams && teams.length > 0

  return (
    <div className="min-h-screen bg-gradient-to-b from-udv-dark to-udv-primary">
      <header className="border-b border-white/10 bg-udv-dark/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-udv-accent rounded-full flex items-center justify-center shadow-lg">
              <span className="text-udv-dark font-bold text-xl">R</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">UDV Promocao</h1>
              <p className="text-xs text-white/60">Sistema de Rifas</p>
            </div>
          </div>
          <nav className="flex items-center gap-4">
            <Link href="/login" className="btn-outline btn-sm text-white border-white/30 hover:bg-white/10">
              Entrar
            </Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <section className="text-center mb-12">
          <h2 className="text-4xl font-bold text-white mb-4">
            Promocao Amor de Mae 2025
          </h2>
          <p className="text-white/80 text-lg mb-6">
            R$ 12,00 o bilhete - Sorteio em 22/07/2025
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/login" className="btn-primary btn-lg shadow-lg">
              Participar
            </Link>
            <Link href="/rankings" className="btn-outline btn-lg text-white border-white hover:bg-white/10">
              Ver Rankings
            </Link>
          </div>
        </section>

        {connectionError && (
          <div className="card p-6 mb-8 bg-red-50 border-red-200 text-center">
            <p className="text-red-700 font-medium mb-2">Erro ao conectar com o servidor</p>
            <p className="text-red-600 text-sm">Nao foi possivel carregar os dados. Tente recarregar a pagina.</p>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-8 mb-12">
          <div className="card p-6">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
              Ranking de Equipes
            </h3>
            {hasTeamRankings ? (
              <div className="space-y-3">
                {teamRankings!.map((team, idx) => (
                  <div 
                    key={team.team_id} 
                    className="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-sm",
                      )} style={{ backgroundColor: team.team_color || '#3B82F6' }}>
                        {idx + 1}
                      </span>
                      <span className="font-medium text-gray-900">{team.team_name}</span>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-gray-900">
                        {team.total_tickets?.toLocaleString('pt-BR') || 0} bilhetes
                      </div>
                      <div className="text-sm text-gray-500">
                        R$ {team.total_value?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '0,00'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-3">
                  <svg className="w-12 h-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                  </svg>
                </div>
                <p className="text-gray-500 font-medium">Nenhuma equipe participando ainda</p>
                <p className="text-gray-400 text-sm mt-1">Os rankings aparecerao quando as vendas comecarem</p>
              </div>
            )}
          </div>

          <div className="card p-6">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
              Top Vendedores
            </h3>
            {hasTopSellers ? (
              <div className="space-y-3">
                {topSellers!.map((seller, idx) => (
                  <div 
                    key={seller.seller_id} 
                    className="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-sm",
                        idx === 0 && "bg-yellow-500",
                        idx === 1 && "bg-gray-400",
                        idx === 2 && "bg-amber-600",
                        idx > 2 && "bg-gray-300"
                      )}>
                        {idx + 1}
                      </span>
                      <div>
                        <div className="font-medium text-gray-900">{seller.seller_name}</div>
                        <div className="text-xs text-gray-500">{seller.team_name}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-gray-900">
                        {seller.total_tickets?.toLocaleString('pt-BR') || 0} bilhetes
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-3">
                  <svg className="w-12 h-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 01-.982-3.172M9.497 14.25a7.454 7.454 0 00.981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 007.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M7.73 9.728a6.726 6.726 0 002.748 1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32 46.32 0 012.916.52 6.003 6.003 0 01-5.395 4.972m0 0a6.726 6.726 0 01-2.749 1.35m0 0a6.772 6.772 0 01-3.044 0" />
                  </svg>
                </div>
                <p className="text-gray-500 font-medium">Nenhum vendedor no ranking ainda</p>
                <p className="text-gray-400 text-sm mt-1">Seja o primeiro a registrar uma venda!</p>
              </div>
            )}
          </div>
        </div>

        {hasTeams && (
          <section className="card p-6">
            <h3 className="text-xl font-semibold mb-4 text-gray-900">Equipes Participantes</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {teams!.map((team) => (
                <div 
                  key={team.id}
                  className="p-4 rounded-lg text-center text-white font-medium shadow-sm hover:shadow-md transition-shadow"
                  style={{ backgroundColor: team.color || '#3B82F6' }}
                >
                  {team.name}
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-white/10 bg-udv-dark/50 backdrop-blur-sm mt-12">
        <div className="container mx-auto px-4 py-6 text-center text-white/60 text-sm">
          <p>UDV - Nucleo Nova Luz do Treviso</p>
          <p className="mt-1">Sistema de controle de rifas</p>
        </div>
      </footer>
    </div>
  )
}
