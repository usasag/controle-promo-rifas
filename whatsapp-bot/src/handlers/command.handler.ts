import { Client, Message } from 'whatsapp-web.js'
import { createClient, SupabaseClient } from '@supabase/supabase-js'

const LOG_PREFIX = '[Bot Comandos]'

let supabase: SupabaseClient | null = null

function getSupabase(): SupabaseClient | null {
  if (supabase) return supabase
  
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  
  if (!url || !key) {
    console.error(`${LOG_PREFIX} Configuracao do Supabase faltando`)
    return null
  }
  
  supabase = createClient(url, key)
  return supabase
}

const COMMANDS = {
  ajuda: {
    description: 'Mostra esta mensagem de ajuda',
    usage: '!ajuda'
  },
  ranking: {
    description: 'Mostra o top 5 vendedores',
    usage: '!ranking'
  },
  equipe: {
    description: 'Mostra estatisticas da equipe',
    usage: '!equipe [nome da equipe]'
  },
  saldo: {
    description: 'Mostra suas vendas',
    usage: '!saldo'
  },
  bilhete: {
    description: 'Consulta bilhete por numero',
    usage: '!bilhete 00123'
  }
}

export async function handleCommand(client: Client, message: Message) {
  const body = message.body.trim().toLowerCase()
  const [command, ...args] = body.split(/\s+/)

  switch (command) {
    case '!ajuda':
    case '!help':
      await handleHelp(message)
      break
    
    case '!ranking':
    case '!top':
      await handleRanking(message)
      break
    
    case '!equipe':
    case '!team':
      await handleTeam(message, args.join(' '))
      break
    
    case '!saldo':
    case '!vendas':
      await handleBalance(client, message)
      break
    
    case '!bilhete':
    case '!ticket':
      await handleTicket(message, args[0])
      break
    
    default:
      await message.reply(
        'Comando nao reconhecido.\n\n' +
        'Use *!ajuda* para ver os comandos disponiveis.'
      )
  }
}

async function handleHelp(message: Message) {
  let helpText = '*Comandos Disponiveis*\n\n'
  
  for (const [cmd, info] of Object.entries(COMMANDS)) {
    helpText += `*${info.usage}*\n_${info.description}_\n\n`
  }
  
  await message.reply(helpText)
}

async function handleRanking(message: Message) {
  const db = getSupabase()
  if (!db) {
    await message.reply('Erro de configuracao do sistema. Contate o administrador.')
    return
  }

  try {
    const { data: rankings, error } = await db
      .from('v_seller_rankings')
      .select('*')
      .limit(5)

    if (error) {
      console.error(`${LOG_PREFIX} Erro ao buscar rankings:`, error.message)
      if (error.message?.includes('fetch') || error.message?.includes('ECONNREFUSED')) {
        await message.reply('Erro de conexao com o servidor. Tente novamente em alguns minutos.')
        return
      }
      await message.reply('Erro ao buscar rankings.')
      return
    }

    if (!rankings || rankings.length === 0) {
      await message.reply('Nenhuma venda registrada ainda.')
      return
    }

    let text = '*Top 5 Vendedores*\n\n'
    
    rankings.forEach((seller: any, idx: number) => {
      const medal = idx === 0 ? '1.' : idx === 1 ? '2.' : idx === 2 ? '3.' : `${idx + 1}.`
      text += `${medal} *${seller.seller_name}*\n`
      text += `   ${seller.total_tickets} bilhetes\n`
      text += `   R$ ${seller.total_value?.toFixed(2).replace('.', ',')}\n\n`
    })

    await message.reply(text)
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Erro desconhecido'
    console.error(`${LOG_PREFIX} Erro no comando ranking:`, errorMsg)
    if (errorMsg.includes('ECONNREFUSED') || errorMsg.includes('fetch') || errorMsg.includes('Failed to fetch')) {
      await message.reply('Erro de conexao com o servidor. Tente novamente em alguns minutos.')
    } else {
      await message.reply('Erro ao processar comando. Tente novamente.')
    }
  }
}

async function handleTeam(message: Message, teamName: string) {
  const db = getSupabase()
  if (!db) {
    await message.reply('Erro de configuracao do sistema. Contate o administrador.')
    return
  }

  try {
    let query = db.from('v_team_rankings').select('*')
    
    if (teamName) {
      query = query.ilike('team_name', `%${teamName}%`)
    }

    const { data: teams, error } = await query

    if (error) {
      console.error(`${LOG_PREFIX} Erro ao buscar equipes:`, error.message)
      if (error.message?.includes('fetch') || error.message?.includes('ECONNREFUSED')) {
        await message.reply('Erro de conexao com o servidor. Tente novamente em alguns minutos.')
        return
      }
      await message.reply('Erro ao buscar equipes.')
      return
    }

    if (!teams || teams.length === 0) {
      await message.reply('Equipe nao encontrada.')
      return
    }

    let text = '*Ranking de Equipes*\n\n'
    
    teams.forEach((team: any, idx: number) => {
      text += `${idx + 1}. *${team.team_name}*\n`
      text += `   ${team.active_sellers} vendedores ativos\n`
      text += `   ${team.total_tickets} bilhetes\n`
      text += `   R$ ${team.total_value?.toFixed(2).replace('.', ',')}\n\n`
    })

    await message.reply(text)
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Erro desconhecido'
    console.error(`${LOG_PREFIX} Erro no comando equipe:`, errorMsg)
    if (errorMsg.includes('ECONNREFUSED') || errorMsg.includes('fetch') || errorMsg.includes('Failed to fetch')) {
      await message.reply('Erro de conexao com o servidor. Tente novamente em alguns minutos.')
    } else {
      await message.reply('Erro ao processar comando. Tente novamente.')
    }
  }
}

async function handleBalance(client: Client, message: Message) {
  const db = getSupabase()
  if (!db) {
    await message.reply('Erro de configuracao do sistema. Contate o administrador.')
    return
  }

  try {
    const contact = await message.getContact()
    const phone = contact.number?.replace(/\D/g, '')

    if (!phone) {
      await message.reply('Nao foi possivel identificar seu numero.')
      return
    }

    const { data: profile, error: profileError } = await db
      .from('profiles')
      .select('id, name')
      .eq('phone', phone)
      .single()

    if (profileError || !profile) {
      await message.reply('Seu numero nao esta cadastrado no sistema.')
      return
    }

    const { data: sales, error: salesError } = await db
      .from('sales')
      .select('quantity, total_value, status')
      .eq('seller_id', profile.id)

    if (salesError) {
      console.error(`${LOG_PREFIX} Erro ao buscar vendas:`, salesError.message)
      if (salesError.message?.includes('fetch') || salesError.message?.includes('ECONNREFUSED')) {
        await message.reply('Erro de conexao com o servidor. Tente novamente em alguns minutos.')
        return
      }
      await message.reply('Erro ao buscar vendas.')
      return
    }

    if (!sales || sales.length === 0) {
      await message.reply(`*${profile.name}*\n\nNenhuma venda registrada.`)
      return
    }

    const total = sales.reduce((acc: number, s: any) => acc + (s.quantity || 0), 0)
    const totalValue = sales.reduce((acc: number, s: any) => acc + (s.total_value || 0), 0)
    const confirmed = sales.filter((s: any) => s.status === 'confirmed').length
    const pending = sales.filter((s: any) => s.status === 'pending').length

    const text = `*Suas Vendas - ${profile.name}*

Total de vendas: ${sales.length}
Bilhetes vendidos: ${total}
Valor total: R$ ${totalValue.toFixed(2).replace('.', ',')}
Confirmadas: ${confirmed}
Pendentes: ${pending}`

    await message.reply(text)
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Erro desconhecido'
    console.error(`${LOG_PREFIX} Erro no comando saldo:`, errorMsg)
    if (errorMsg.includes('ECONNREFUSED') || errorMsg.includes('fetch') || errorMsg.includes('Failed to fetch')) {
      await message.reply('Erro de conexao com o servidor. Tente novamente em alguns minutos.')
    } else {
      await message.reply('Erro ao processar comando. Tente novamente.')
    }
  }
}

async function handleTicket(message: Message, ticketNumber: string) {
  const db = getSupabase()
  if (!db) {
    await message.reply('Erro de configuracao do sistema. Contate o administrador.')
    return
  }

  if (!ticketNumber) {
    await message.reply('Use: !bilhete 00123')
    return
  }

  const num = parseInt(ticketNumber.replace(/\D/g, ''), 10)
  
  if (isNaN(num)) {
    await message.reply('Numero de bilhete invalido.')
    return
  }

  try {
    const { data: sale, error } = await db
      .from('sales')
      .select('buyer_name, ticket_start, ticket_end, status')
      .lte('ticket_start', num)
      .gte('ticket_end', num)
      .single()

    if (error || !sale) {
      await message.reply(`Bilhete *${ticketNumber}* nao encontrado.`)
      return
    }

    const statusText = (sale as any).status === 'confirmed' ? 'Confirmado' : 'Pendente'
    const text = `*Bilhete ${ticketNumber}*

Comprador: ${(sale as any).buyer_name}
Status: ${statusText}`

    await message.reply(text)
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Erro desconhecido'
    console.error(`${LOG_PREFIX} Erro no comando bilhete:`, errorMsg)
    if (errorMsg.includes('ECONNREFUSED') || errorMsg.includes('fetch') || errorMsg.includes('Failed to fetch')) {
      await message.reply('Erro de conexao com o servidor. Tente novamente em alguns minutos.')
    } else {
      await message.reply('Erro ao processar comando. Tente novamente.')
    }
  }
}
