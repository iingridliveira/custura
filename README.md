# Custura — atendimento e agendamento para costureira

Sistema para uma costureira atender clientes pelo WhatsApp e administrar a agenda por um painel
Web e um aplicativo. Requisitos completos em
[`specs/requisitos-sistema-costura-TDD.md`](specs/requisitos-sistema-costura-TDD.md).

## Situação atual

| Parte | Pasta | Situação |
|---|---|---|
| API (NestJS) | `backend/` | Clientes, serviços, expediente, bloqueios e agendamentos com testes. |
| Google Sheets | `backend/src/storage/google-sheets/` | Implementado. Sem configuração, o backend usa memória ([ADR 0001](docs/adr/0001-armazenamento-atras-de-repositorios.md)). |
| Agente WhatsApp | `backend/src/agent/` | Parte 1 da [SPEC-04](specs/SPEC-04-agente-whatsapp.md): roteiro de marcação, testado com um canal falso. Ainda não conecta ao WhatsApp; usará Baileys ([ADR 0002](docs/adr/0002-whatsapp-via-baileys.md)). |
| Aviso de pedidos (legado) | `mcp/whatsapp/` | Servidor MCP que lê o WhatsApp e avisa sobre pedidos. Continua funcionando. |
| Painel Web | `frontend/web/` | Ainda não criado. A página estática `index.html` é o protótipo visual. |
| App Mobile | `frontend/mobile/` | Primeira etapa: Início, Agenda (dia, semana e mês), agendamentos, clientes, serviços, bloqueios (de horas, de um dia ou de vários dias seguidos), semana padrão (horários de atendimento) e horário especial por data, pela Disponibilidade do dia na Agenda. Sem login, pois o backend ainda não tem autenticação. |
| Autenticação | — | Ainda não implementada: **não exponha a API fora da sua máquina**. |

## Pré-requisitos

- Node.js 22 ou mais recente e npm.

## Backend

```bash
cd backend
npm install
cp ../.env.example .env  # e preencha (ver abaixo)
npm run start:dev        # API em http://localhost:3000/api
```

### Planilha do Google Sheets

1. Crie uma planilha em branco e deixe o acesso como **Restrito**.
2. No Google Cloud Console, ative a Google Sheets API, crie uma conta de serviço e baixe a chave JSON.
   Guarde o JSON **fora do repositório** (por exemplo `~/.config/custura/google.json`).
3. Compartilhe a planilha com o e-mail da conta de serviço, como **Editor**.
4. Em `backend/.env`, preencha `GOOGLE_SHEETS_SPREADSHEET_ID` e `GOOGLE_APPLICATION_CREDENTIALS`.

Ao iniciar, o backend cria as abas e cabeçalhos que faltarem, sem mexer no que já existe. Na
planilha, `ativo` e `dia_inteiro` usam "sim"/"não" e `dia_semana` usa "segunda", "terca"...
Linhas digitadas à mão sem `id` ganham um automaticamente. Se a planilha estiver fora do ar, a API
responde 503 e nada é confirmado.

Comandos de verificação:

```bash
npm test                 # testes unitários (Jest)
npm run test:e2e         # testes da API (Jest + Supertest)
npm run typecheck        # tipos (o ts-jest não verifica tipos)
npm run lint             # ESLint + Prettier
npm run build
```

### Rotas principais

Todas com prefixo `/api`. Erros voltam como `{ "mensagem": "..." }` com status 400, 404 ou 409.

| Método e rota | O que faz |
|---|---|
| `GET /clientes`, `GET /clientes?telefone=` | Lista clientes ou busca pelo telefone |
| `POST /clientes`, `PATCH /clientes/:id` | Cadastra / edita cliente |
| `GET /clientes/:id/agendamentos` | Histórico do cliente |
| `GET/POST /servicos`, `PATCH /servicos/:id` | Catálogo de serviços |
| `GET/POST /agenda/expedientes`, `PUT/DELETE /agenda/expedientes/:id` | Dias e horários de atendimento |
| `GET/POST /agenda/bloqueios`, `DELETE /agenda/bloqueios/:id` | Folgas e bloqueios; com `dataFim`, fecha vários dias (até 90) |
| `GET /agenda/dias?de=&ate=` | Situação de cada dia: padrão, especial ou fechado (até 62 dias) |
| `PUT/DELETE /agenda/dias/:data/horarios` | Horário especial de uma data / volta ao padrão |
| `GET/PATCH /agenda/configuracoes` | Passo da agenda, antecedência, prazo máximo, tipos de visita |
| `GET /agenda/horarios-livres?data=&servicoId=` | Horários disponíveis |
| `GET /agendamentos?de=&ate=&status=` | Agenda do período |
| `POST /agendamentos` | Agendamento manual (`origem`: `web` ou `mobile`) |
| `PATCH /agendamentos/:id`, `PATCH /agendamentos/:id/status` | Observações, tipo de visita, status |
| `POST /agendamentos/:id/cancelar`, `POST /agendamentos/:id/remarcar` | Cancela (sem apagar) / remarca |

## App Mobile

React Native + Expo (SDK 58), com a identidade de
[`specs/SPEC-02-design-atelie-da-dona-rosa.md`](specs/SPEC-02-design-atelie-da-dona-rosa.md).
Precisa do backend rodando.

```bash
cd frontend/mobile
npm install
npm start                # abre o Expo; tecle "a" para o emulador Android ou "w" para o navegador
```

Endereço da API: no emulador Android o app usa `http://10.0.2.2:3000/api` (o computador visto de
dentro do emulador); no iOS e na web, `http://127.0.0.1:3000/api`. Para outro endereço, crie
`frontend/mobile/.env` com `EXPO_PUBLIC_API_URL=...`.

- **Celular de verdade (Expo Go):** o backend só aceita conexões do próprio computador. Para o
  celular alcançar, seria preciso rodar o backend com `HOST=0.0.0.0` e apontar
  `EXPO_PUBLIC_API_URL` para o IP do computador. Enquanto a API não tiver login, isso deixa os dados
  das clientes abertos para qualquer aparelho na mesma rede Wi-Fi: faça só em rede de confiança.
- **Navegador:** `npm run web`. O backend libera CORS só para páginas em `localhost`/`127.0.0.1`.

Comandos de verificação:

```bash
npm test                 # testes (Jest + React Native Testing Library)
npm run typecheck
npm run lint
```

## Ferramentas de teste

| Projeto | Ferramentas |
|---|---|
| Backend | Jest, Supertest |
| Web (previsto) | Vitest, React Testing Library |
| Mobile | Jest (jest-expo), React Native Testing Library |
| E2E (previsto) | Playwright |

## Para quem for contribuir

Leia [`AGENTS.md`](AGENTS.md) (TDD obrigatório e padrão de commits) e as decisões em
[`docs/adr/`](docs/adr/).
