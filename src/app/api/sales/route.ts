import { NextRequest, NextResponse } from 'next/server'
import { getServerSupabase } from '@/lib/supabase'

const LOG_PREFIX = '[API Sales]'

export async function GET(request: NextRequest) {
  try {
    const supabase = getServerSupabase()
    const { searchParams } = new URL(request.url)
    
    const sellerId = searchParams.get('seller_id')
    const status = searchParams.get('status')
    const limit = parseInt(searchParams.get('limit') || '50')

    console.log(`${LOG_PREFIX} GET vendas - seller: ${sellerId || 'todos'}, status: ${status || 'todos'}, limit: ${limit}`)

    let query = supabase
      .from('sales')
      .select(`
        *,
        seller:profiles!seller_id(name, team_id),
        team:teams(name, color)
      `)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (sellerId) {
      query = query.eq('seller_id', sellerId)
    }

    if (status) {
      query = query.eq('status', status)
    }

    const { data, error } = await query

    if (error) {
      console.error(`${LOG_PREFIX} Erro na consulta:`, error.message)
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    console.log(`${LOG_PREFIX} ${data?.length || 0} vendas retornadas`)
    return NextResponse.json({ data })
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

export async function POST(request: NextRequest) {
  try {
    const supabase = getServerSupabase()
    
    let body: any
    try {
      body = await request.json()
    } catch {
      console.error(`${LOG_PREFIX} Corpo da requisicao invalido`)
      return NextResponse.json({ error: 'Corpo da requisicao invalido' }, { status: 400 })
    }

    if (!body.promotion_id || !body.seller_id || !body.buyer_name || !body.quantity) {
      console.error(`${LOG_PREFIX} Campos obrigatorios faltando`)
      return NextResponse.json({ error: 'Campos obrigatorios: promotion_id, seller_id, buyer_name, quantity' }, { status: 400 })
    }

    console.log(`${LOG_PREFIX} POST nova venda: ${body.buyer_name}, ${body.quantity} bilhete(s)`)

    const { data, error } = await supabase
      .from('sales')
      .insert(body)
      .select()
      .single()

    if (error) {
      console.error(`${LOG_PREFIX} Erro ao criar venda:`, error.message)
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    console.log(`${LOG_PREFIX} Venda criada: ${(data as any).id}`)
    return NextResponse.json({ data })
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
