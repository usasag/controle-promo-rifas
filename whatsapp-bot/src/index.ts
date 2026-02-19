import { Client, LocalAuth, Message } from 'whatsapp-web.js'
import qrcode from 'qrcode-terminal'
import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import { handleSaleMessage } from './handlers/sale.handler'
import { handleCommand } from './handlers/command.handler'

const LOG_PREFIX = '[WhatsApp Bot]'

// Load env vars FIRST before any other imports use them
const envPath = path.resolve(__dirname, '../../.env')
console.log(`${LOG_PREFIX} Carregando .env de: ${envPath}`)
dotenv.config({ path: envPath })

// Verify env vars are loaded
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
console.log(`${LOG_PREFIX} Configuracao:`)
console.log(`  SUPABASE_URL: ${supabaseUrl ? 'OK' : 'FALTANDO'}`)
console.log(`  SERVICE_ROLE_KEY: ${supabaseKey ? 'OK' : 'FALTANDO'}`)

const app = express()
app.use(cors())
app.use(express.json())

const client = new Client({
  authStrategy: new LocalAuth({
    dataPath: './.wwebjs_auth'
  }),
  puppeteer: {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--disable-gpu'
    ]
  }
})

client.on('qr', (qr) => {
  console.log(`\n${LOG_PREFIX} ESCANEIE O QR CODE ABAIXO COM SEU WHATSAPP:\n`)
  qrcode.generate(qr, { small: true })
  console.log('\n')
})

client.on('ready', () => {
  console.log(`${LOG_PREFIX} Conectado e pronto!`)
})

client.on('authenticated', () => {
  console.log(`${LOG_PREFIX} Autenticado com sucesso!`)
})

client.on('auth_failure', (msg) => {
  console.error(`${LOG_PREFIX} Falha na autenticacao: ${msg}`)
})

client.on('disconnected', (reason) => {
  console.warn(`${LOG_PREFIX} Desconectado: ${reason}`)
})

const GROUP_ID = process.env.WHATSAPP_GROUP_ID || undefined

client.on('message', async (message: Message) => {
  try {
    const chat = await message.getChat()
    
    // Filter by group ID if configured
    if (GROUP_ID && chat.id._serialized !== GROUP_ID) {
      return
    }
    
    const body = message.body.trim()
    if (!body) return

    if (body.startsWith('!')) {
      console.log(`${LOG_PREFIX} Comando recebido: ${body.split(/\s+/)[0]}`)
      await handleCommand(client, message)
    } else if (isSaleMessage(body)) {
      console.log(`${LOG_PREFIX} Mensagem de venda detectada`)
      await handleSaleMessage(client, message)
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Erro desconhecido'
    console.error(`${LOG_PREFIX} Erro ao processar mensagem: ${errorMsg}`)
    
    if (errorMsg.includes('ECONNREFUSED') || errorMsg.includes('fetch') || errorMsg.includes('Failed to fetch')) {
      console.error(`${LOG_PREFIX} Erro de conexao com o servidor`)
      try {
        await message.reply('Erro de conexao com o servidor. Tente novamente em alguns minutos.')
      } catch {
        // Ignore reply errors
      }
    }
  }
})

// Also handle messages sent by the authenticated user (for testing)
client.on('message_create', async (message: Message) => {
  // Only process if it's from me (the authenticated account)
  if (!message.fromMe) return
  
  // Only process group messages
  const chat = await message.getChat()
  if (!chat.isGroup) return
  
  // Check group ID filter
  if (GROUP_ID && chat.id._serialized !== GROUP_ID) return
  
  const body = message.body.trim()
  if (!body) return

  if (body.startsWith('!')) {
    console.log(`${LOG_PREFIX} Comando proprio: ${body.split(/\s+/)[0]}`)
    await handleCommand(client, message)
  } else if (isSaleMessage(body)) {
    console.log(`${LOG_PREFIX} Venda propria detectada`)
    await handleSaleMessage(client, message)
  }
})

function isSaleMessage(text: string): boolean {
  const saleKeywords = ['venda', 'vendido', 'pix', 'comprovante', 'bilhete']
  const lowerText = text.toLowerCase()
  return saleKeywords.some(keyword => lowerText.includes(keyword))
}

const PORT = process.env.PORT || 3002

app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    connected: client.pupPage !== null,
    timestamp: new Date().toISOString()
  })
})

app.post('/send-message', async (req, res) => {
  const { to, message } = req.body
  
  if (!to || !message) {
    res.status(400).json({ error: 'Campos obrigatorios: to, message' })
    return
  }

  try {
    const chatId = to.includes('@') ? to : `${to}@c.us`
    await client.sendMessage(chatId, message)
    console.log(`${LOG_PREFIX} Mensagem enviada para: ${to}`)
    res.json({ success: true })
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Erro desconhecido'
    console.error(`${LOG_PREFIX} Erro ao enviar mensagem: ${errorMsg}`)
    res.status(500).json({ error: 'Falha ao enviar mensagem' })
  }
})

app.post('/send-group-message', async (req, res) => {
  const { message } = req.body
  
  if (!GROUP_ID) {
    res.status(400).json({ error: 'GROUP_ID nao configurado' })
    return
  }

  if (!message) {
    res.status(400).json({ error: 'Campo obrigatorio: message' })
    return
  }
  
  try {
    await client.sendMessage(GROUP_ID, message)
    console.log(`${LOG_PREFIX} Mensagem enviada para o grupo`)
    res.json({ success: true })
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Erro desconhecido'
    console.error(`${LOG_PREFIX} Erro ao enviar mensagem para grupo: ${errorMsg}`)
    res.status(500).json({ error: 'Falha ao enviar mensagem' })
  }
})

async function start() {
  console.log(`${LOG_PREFIX} Iniciando...`)
  console.log(`${LOG_PREFIX} GROUP_ID: ${GROUP_ID || 'nao configurado (recebera todas as mensagens)'}`)
  
  try {
    await client.initialize()
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Erro desconhecido'
    console.error(`${LOG_PREFIX} Erro ao inicializar cliente: ${errorMsg}`)
    
    if (errorMsg.includes('ECONNREFUSED') || errorMsg.includes('Chromium') || errorMsg.includes('browser')) {
      console.error(`${LOG_PREFIX} Erro de conexao com o navegador. Verifique se o Chromium esta instalado.`)
    }
    
    process.exit(1)
  }
  
  app.listen(PORT, () => {
    console.log(`${LOG_PREFIX} API rodando na porta ${PORT}`)
  })
}

start().catch((err) => {
  console.error(`${LOG_PREFIX} Erro fatal ao iniciar: ${err instanceof Error ? err.message : err}`)
  process.exit(1)
})

export { client }
