# CLAUDE.md

As regras do projeto estão em `AGENTS.md`; leia-o primeiro. Aqui ficam só complementos práticos
para o Claude Code.

- Responda e escreva textos visíveis ao usuário em português do Brasil.
- Comandos do backend rodam dentro de `backend/`. Antes de dizer que algo está pronto, rode
  `npm test`, `npm run test:e2e`, `npm run typecheck` e `npm run lint`. O `typecheck` é necessário
  porque o ts-jest não acusa erros de tipo.
- No ciclo RED, rode o teste novo e mostre a falha antes de implementar.
- Testes de serviço usam os repositórios de `backend/src/storage/memoria/`. Não chame Google
  Sheets nem WhatsApp reais em testes.
- Use `RelogioFixo` (`backend/src/common/relogio.ts`) nos testes; nunca dependa da data real.
- `mcp/whatsapp/dados/` contém a sessão do WhatsApp e mensagens de clientes: não leia nem copie
  esse conteúdo sem necessidade, e nunca o versione.
- Não faça commit sem a usuária pedir.
