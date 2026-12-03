# Custura — atendimento e agendamento para costureira

Sistema para uma costureira atender clientes pelo WhatsApp e administrar a agenda por um painel
Web e um aplicativo. Requisitos completos em
[`specs/requisitos-sistema-costura-TDD.md`](specs/requisitos-sistema-costura-TDD.md).

## Situação atual

| Parte | Pasta | Situação |
|---|---|---|
| API (NestJS) | `backend/` | Clientes, serviços, expediente, bloqueios e agendamentos com testes. Dados **em memória**. |
| Google Sheets | — | Ainda não implementado ([ADR 0001](docs/adr/0001-armazenamento-atras-de-repositorios.md)). |
| Agente WhatsApp | `backend/src/agent/` | Ainda não implementado. Usará Baileys ([ADR 0002](docs/adr/0002-whatsapp-via-baileys.md)). |
| Aviso de pedidos (legado) | `mcp/whatsapp/` | Servidor MCP que lê o WhatsApp e avisa sobre pedidos. Continua funcionando. |
| Painel Web | `frontend/web/` | Ainda não criado. A página estática `index.html` é o protótipo visual. |
| App Mobile | `frontend/mobile/` | Ainda não criado. |
| Autenticação | — | Ainda não implementada: **não exponha a API fora da sua máquina**. |

## Pré-requisitos

- Node.js 22 ou mais recente e npm.

## Backend

```bash
cd backend
npm install
npm run start:dev        # API em http://localhost:3000/api
```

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
| `GET/POST /agenda/bloqueios`, `DELETE /agenda/bloqueios/:id` | Folgas e bloqueios |
| `GET/PATCH /agenda/configuracoes` | Passo da agenda, antecedência, prazo máximo, tipos de visita |
| `GET /agenda/horarios-livres?data=&servicoId=` | Horários disponíveis |
| `GET /agendamentos?de=&ate=&status=` | Agenda do período |
| `POST /agendamentos` | Agendamento manual (`origem`: `web` ou `mobile`) |
| `PATCH /agendamentos/:id`, `PATCH /agendamentos/:id/status` | Observações, tipo de visita, status |
| `POST /agendamentos/:id/cancelar`, `POST /agendamentos/:id/remarcar` | Cancela (sem apagar) / remarca |

## Ferramentas de teste

| Projeto | Ferramentas |
|---|---|
| Backend | Jest, Supertest |
| Web (previsto) | Vitest, React Testing Library |
| Mobile (previsto) | Jest, React Native Testing Library |
| E2E (previsto) | Playwright |

## Para quem for contribuir

Leia [`AGENTS.md`](AGENTS.md) (TDD obrigatório e padrão de commits) e as decisões em
[`docs/adr/`](docs/adr/).
