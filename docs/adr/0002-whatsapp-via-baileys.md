# ADR 0002 — WhatsApp via Baileys em vez da Cloud API

- **Status:** aceito
- **Data:** 2026-12-03

## Contexto

Os requisitos citam a WhatsApp Business Platform / Cloud API. Ela é cobrada por conversa e exige
conta Meta Business verificada. O repositório já tem uma integração com Baileys
(`mcp/whatsapp/`), que usa o protocolo do WhatsApp Web com login por QR code.

## Decisão

Manter o **Baileys** nesta fase, por decisão da dona do projeto: não há orçamento para a Cloud API.

O agente de atendimento (`backend/src/agent/`, a implementar) deve depender de uma interface de
envio/recebimento de mensagens, com o Baileys como adaptador. Assim, a troca para a Cloud API
fica restrita ao adaptador.

## Consequências

- Sem custo por mensagem.
- Baileys não é oficial: o WhatsApp pode mudar o protocolo ou restringir o número. Usar um número
  dedicado ao ateliê e acompanhar atualizações da biblioteca.
- A sessão (`mcp/whatsapp/dados/sessao/`) dá acesso total à conta e nunca deve ser versionada
  (já está no `.gitignore`).
- O servidor MCP atual continua funcionando enquanto o agente novo não o substituir.
