# UDV Promoção Rifa

Sistema de controle de promoção de rifas para núcleos da UDV, desenvolvido para substituir a planilha Excel utilizada atualmente.

## Arquitetura

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (Next.js)                        │
├─────────────┬─────────────┬──────────────┬──────────────────────┤
│   Admin     │   Seller    │   Treasury   │   Public Dashboard   │
│   Portal    │   Portal    │   Portal     │   (Rankings/Stats)   │
└─────────────┴─────────────┴──────────────┴──────────────────────┘
                              │
┌─────────────────────────────▼───────────────────────────────────┐
│                    SUPABASE (PostgreSQL)                         │
│  Auth │ RLS │ Realtime │ Storage                                │
└─────────────────────────────┬───────────────────────────────────┘
                              │
┌─────────────────────────────▼───────────────────────────────────┐
│                  WHATSAPP BOT SERVICE                            │
│  whatsapp-web.js + Express                                       │
└─────────────────────────────────────────────────────────────────┘
```

## Tecnologias

- **Frontend**: Next.js 14 + TypeScript + Tailwind CSS
- **Backend/Database**: Supabase (PostgreSQL + Auth + RLS)
- **WhatsApp Bot**: whatsapp-web.js
- **Deploy**: Docker

## Configuração

### 1. Supabase

1. Crie um projeto no [Supabase](https://supabase.com)
2. Copie `.env.example` para `.env` e preencha as variáveis:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```
3. Execute a migration no SQL Editor do Supabase:
   ```sql
   -- Cole o conteúdo de supabase/migrations/20240318_initial_schema.sql
   ```
4. Execute o seed para criar as equipes:
   ```sql
   -- Cole o conteúdo de supabase/seed.sql
   ```

### 2. Desenvolvimento Local

```bash
# Instalar dependências
npm install

# Rodar em desenvolvimento
npm run dev
```

Acesse http://localhost:3001

### 3. WhatsApp Bot

```bash
cd whatsapp-bot
npm install
npm run dev
```

Na primeira execução, escaneie o QR Code com seu WhatsApp. O bot salvará a sessão para futuras execuções.

### 4. Docker

```bash
# Build e run
docker-compose up --build

# Background
docker-compose up -d
```

## Funcionalidades

### Papéis de Usuário

| Papel | Permissões |
|-------|------------|
| **Admin** | Tudo + gerenciar promoções/equipes/membros |
| **Tesoureiro** | Confirmar PIX + relatórios financeiros |
| **Líder** | Ver vendas da equipe + dashboard da equipe |
| **Vendedor** | Registrar vendas + ver próprias vendas |
| **Público** | Rankings + informações da promoção |

### Comandos do WhatsApp Bot

Envie no grupo configurado:

- `!ajuda` - Lista de comandos
- `!ranking` - Top 5 vendedores
- `!equipe [nome]` - Estatísticas da equipe
- `!saldo` - Suas vendas
- `!bilhete 00123` - Consulta bilhete

### Registro de Vendas via WhatsApp

Envie no formato:
```
Venda
Comprador: Nome do comprador
Telefone: 85 99999-9999
Qtde: 5
```

## Estrutura do Projeto

```
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (admin)/            # Rotas do admin
│   │   ├── (seller)/           # Rotas do vendedor
│   │   ├── api/                # API routes
│   │   ├── dashboard/          # Dashboard principal
│   │   ├── login/              # Autenticação
│   │   ├── rankings/           # Rankings públicos
│   │   └── vendas/             # Registro de vendas
│   ├── components/             # Componentes React
│   └── lib/                    # Utilitários e tipos
├── supabase/
│   ├── migrations/             # SQL migrations
│   ├── seed.sql                # Dados iniciais
│   └── config.toml             # Config do Supabase CLI
├── whatsapp-bot/               # Serviço do bot WhatsApp
│   ├── src/
│   │   ├── handlers/           # Handlers de mensagens
│   │   └── index.ts            # Entry point
│   └── Dockerfile
├── docker-compose.yml
└── Dockerfile
```

## Próximos Passos (Phase 2+)

- [ ] Dashboard do tesoureiro (confirmação PIX)
- [ ] Gestão de cotas (parcelamentos)
- [ ] Relatórios financeiros
- [ ] Dashboard do líder de equipe
- [ ] Integração com sorteador.com.br
- [ ] Notificações automáticas
- [ ] Upload de comprovantes PIX

## Licença

ISC

---

Desenvolvido para o Núcleo Nova Luz do Treviso - UDV
