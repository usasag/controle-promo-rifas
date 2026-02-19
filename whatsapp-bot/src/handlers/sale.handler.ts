import { Client, Message } from 'whatsapp-web.js'
import { createClient, SupabaseClient } from '@supabase/supabase-js'

const LOG_PREFIX = '[Bot Vendas]'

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
  console.log(`${LOG_PREFIX} Cliente Supabase inicializado`)
  return supabase
}

interface ParsedSale {
  buyerName: string
  buyerPhone: string
  quantity: number
  sellerPhone: string
}

function parseSaleMessage(text: string, senderPhone: string): ParsedSale | null {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
  
  let buyerName = ''
  let buyerPhone = ''
  let quantity = 1

  for (const line of lines) {
    const lowerLine = line.toLowerCase()
    
    if (lowerLine.includes('comprador') || lowerLine.includes('nome')) {
      buyerName = line.split(/[:\s]+/).slice(1).join(' ').trim()
    } else if (lowerLine.includes('telefone') || lowerLine.includes('tel') || lowerLine.includes('fone')) {
      const phoneMatch = line.match(/\d{10,11}|\d{2}\s*\d{8,9}|\(\d{2}\)\s*\d{8,9}/)
      if (phoneMatch) {
        buyerPhone = phoneMatch[0].replace(/\D/g, '')
      }
    } else if (lowerLine.includes('qtde') || lowerLine.includes('quantidade') || lowerLine.includes('qtd')) {
      const numMatch = line.match(/\d+/)
      if (numMatch) {
        quantity = parseInt(numMatch[0], 10)
      }
    }
  }

  if (!buyerName) {
    const words = text.split(/\s+/)
    if (words.length >= 2) {
      const nameIdx = words.findIndex(w => 
        w.toLowerCase().includes('comprador') || 
        w.toLowerCase().includes('venda')
      )
      if (nameIdx >= 0) {
        buyerName = words.slice(nameIdx + 1, nameIdx + 4).join(' ')
      }
    }
  }

  if (!buyerPhone) {
    const phoneMatch = text.match(/(?:85|88|61)?\s*\d{4,5}[-\s]?\d{4}/)
    if (phoneMatch) {
      buyerPhone = phoneMatch[0].replace(/\D/g, '')
    }
  }

  if (!buyerName || !buyerPhone) {
    return null
  }

  return {
    buyerName,
    buyerPhone: buyerPhone.replace(/\D/g, ''),
    quantity,
    sellerPhone: senderPhone.replace(/\D/g, '')
  }
}

export async function handleSaleMessage(client: Client, message: Message) {
  const db = getSupabase()
  if (!db) {
    await message.reply('Erro de configuracao do sistema. Contate o administrador.')
    return
  }

  const contact = await message.getContact()
  const senderPhone = contact.number || ''
  
  const parsed = parseSaleMessage(message.body, senderPhone)
  
  if (!parsed) {
    await message.reply(
      'Nao consegui entender a venda. Por favor, use o formato:\n\n' +
      'Venda\n' +
      'Comprador: Nome do comprador\n' +
      'Telefone: 85 99999-9999\n' +
      'Qtde: 5\n' +
      'Pix: [anexe o comprovante]'
    )
    return
  }

  try {
    console.log(`${LOG_PREFIX} Processando venda: ${parsed.buyerName} (${parsed.quantity} bilhete(s))`)
    
    const { data: seller, error: sellerError } = await db
      .from('profiles')
      .select('id, name, team_id')
      .eq('phone', parsed.sellerPhone)
      .single()

    if (sellerError || !seller) {
      console.log(`${LOG_PREFIX} Vendedor nao encontrado: ${parsed.sellerPhone}`)
      await message.reply(
        'Seu numero nao esta cadastrado no sistema. ' +
        'Por favor, faca seu cadastro no portal web primeiro.'
      )
      return
    }

    const { data: activePromotion, error: promoError } = await db
      .from('promotions')
      .select('id, name')
      .eq('is_active', true)
      .single()

    if (promoError || !activePromotion) {
      console.log(`${LOG_PREFIX} Promocao ativa nao encontrada`)
      await message.reply('Nao ha promocao ativa no momento.')
      return
    }

    const { data: sale, error: insertError } = await db
      .from('sales')
      .insert({
        promotion_id: activePromotion.id,
        seller_id: seller.id,
        buyer_name: parsed.buyerName,
        buyer_phone: parsed.buyerPhone,
        quantity: parsed.quantity,
        origin: 'UDV',
        status: 'pending'
      })
      .select('ticket_start, ticket_end, total_value')
      .single()

    if (insertError || !sale) {
      console.error(`${LOG_PREFIX} Erro ao criar venda:`, insertError?.message)
      if (insertError?.message?.includes('fetch') || insertError?.message?.includes('ECONNREFUSED')) {
        await message.reply('Erro de conexao com o servidor. Tente novamente em alguns minutos.')
        return
      }
      await message.reply('Erro ao registrar venda. Tente novamente.')
      return
    }

    const ticketStart = sale.ticket_start?.toString().padStart(5, '0')
    const ticketEnd = sale.ticket_end?.toString().padStart(5, '0')
    const tickets = parsed.quantity === 1 
      ? `*${ticketStart}*`
      : `*${ticketStart} a ${ticketEnd}*`

    console.log(`${LOG_PREFIX} Venda registrada: bilhetes ${ticketStart}-${ticketEnd}`)

    await message.reply(
      `*Venda Registrada com Sucesso!*

*Promocao:* ${activePromotion.name}
*Vendedor:* ${seller.name}
*Comprador:* ${parsed.buyerName}
*Telefone:* ${parsed.buyerPhone}
*Bilhetes:* ${tickets}
*Valor:* R$ ${sale.total_value?.toFixed(2).replace('.', ',')}
*Status:* Aguardando confirmacao PIX

_O comprovante sera validado pela tesouraria._`
    )

    const buyerPhoneFormatted = `+55${parsed.buyerPhone}`
    const buyerMessage = generateBuyerMessage(
      parsed.buyerName,
      tickets,
      sale.total_value || 0,
      seller.name
    )
    
    try {
      await client.sendMessage(`${buyerPhoneFormatted}@c.us`, buyerMessage)
      console.log(`${LOG_PREFIX} Mensagem enviada para comprador: ${buyerPhoneFormatted}`)
    } catch (e) {
      console.warn(`${LOG_PREFIX} Nao foi possivel enviar mensagem para o comprador`)
    }

  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Erro desconhecido'
    console.error(`${LOG_PREFIX} Erro ao processar venda:`, errorMsg)
    
    if (errorMsg.includes('ECONNREFUSED') || errorMsg.includes('fetch') || errorMsg.includes('Failed to fetch')) {
      await message.reply('Erro de conexao com o servidor. Tente novamente em alguns minutos.')
    } else {
      await message.reply('Erro interno. Contate o administrador.')
    }
  }
}

function generateBuyerMessage(
  buyerName: string, 
  tickets: string, 
  value: number, 
  sellerName: string
): string {
  return `*Acao Entre Amigos - UDV*

Ola, *${buyerName}*!

Somos gratos pela sua generosa contribuicao a nossa acao!

Seu numero do bilhete para concorrer aos premios e: ${tickets}

*Valor:* R$ ${value.toFixed(2).replace('.', ',')}
*Vendedor:* ${sellerName}

*Sorteio:* 22/07/2025 as 17h
*Local:* sorteador.com.br
*Resultado:* @nova.virtude

Boa sorte!`
}
