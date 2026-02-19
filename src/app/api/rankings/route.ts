import { NextRequest, NextResponse } from 'next/server'
import { getServerSupabase } from '@/lib/supabase'

const LOG_PREFIX = '[API Rankings]'

export async function GET() {
  try {
    const supabase = getServerSupabase()

    console.log(`${LOG_PREFIX} Buscando rankings...`)

    const [sellersResult, teamsResult] = await Promise.all([
      supabase.from('v_seller_rankings').select('*').limit(30),
      supabase.from('v_team_rankings').select('*'),
    ])

    if (sellersResult.error || teamsResult.error) {
      const errorMsg = sellersResult.error?.message || teamsResult.error?.message
      console.error(`${LOG_PREFIX} Erro na consulta:`, errorMsg)
      return NextResponse.json({ 
        error: errorMsg 
      }, { status: 400 })
    }

    console.log(`${LOG_PREFIX} Rankings carregados: ${sellersResult.data?.length || 0} vendedores, ${teamsResult.data?.length || 0} equipes`)

    return NextResponse.json({
      sellers: sellersResult.data,
      teams: teamsResult.data
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido'
    console.error(`${LOG_PREFIX} Erro de conexao:`, message)

    if (message.includes('fetch') || message.includes('ECONNREFUSED') || message.includes('Failed to fetch')) {
      return NextResponse.json({ 
        error: 'Nao foi possivel conectar ao banco de dados. Tente novamente.' 
      }, { status: 503 })
    }

    return NextResponse.json({ error: message }, { status: 500 })
  }
}
