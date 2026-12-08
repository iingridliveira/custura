# S9: Code Review na era da IA

Evidência da atividade da Semana 9 no custura: um agente de revisão com uma skill de revisão de código,
adicionado ao projeto e usado para revisar um pull request real.

## 1. O agente e a skill

| Peça | Arquivo | Papel |
|---|---|---|
| Subagente `revisor` | [`.agents/agents/revisor.md`](../../.agents/agents/revisor.md) | Revisor somente leitura (sem `Edit`/`Write`), em contexto limpo, que devolve um resumo com veredito |
| Skill `revisar-codigo` | [`.agents/skills/revisar-codigo/SKILL.md`](../../.agents/skills/revisar-codigo/SKILL.md) | O checklist que o revisor carrega (`skills: [revisar-codigo]`) |

O Claude Code lê os dois a partir de `.claude/`, que aponta para `.agents/` por link simbólico:
`.claude/agents → .agents/agents` e `.claude/skills/revisar-codigo → .agents/skills/revisar-codigo`.

O que a skill cobre, e por quê:

- **Leitura em camadas** para diff grande: forma → contratos → regras de negócio → testes → detalhes.
- **Sinais de alerta** de código gerado por IA: abstração sem necessidade, dependência sem motivo, teste
  que testa o mock, teste enfraquecido, erro genérico e duplicação.
- **Regras do custura** que nenhum linter pega: o robô nunca inventa preço, prazo ou confirmação; sucesso
  só depois de gravar; reserva sempre pela `FilaExclusiva`; cancelar muda o status; fuso de Fortaleza
  com `Relogio` injetado; testes sem Google Sheets nem WhatsApp reais.
- **Formato fixo de saída**: BLOQUEANTE / IMPORTANTE / SUGESTÃO / VERIFICAÇÕES / HUMANO DEVE CONFERIR /
  VEREDITO.

**Por que somente leitura:** quem escreveu o código não deve aprovar o próprio código. O revisor não
consegue "consertar" o que achou, só apontar; a decisão fica com a pessoa.

## 2. Como usar

No Claude Code, dentro do repositório:

```text
> use o subagente revisor para revisar o PR 1
```

Ou, antes de abrir um PR, numa branch local:

```text
> use o subagente revisor para revisar a branch atual contra a main
```

## 3. Evidência: revisão do PR #1

PR revisado: https://github.com/iingridliveira/custura/pull/1 (remodelagem do backend, 26 commits).

Resumo publicado como comentário no PR: https://github.com/iingridliveira/custura/pull/1#issuecomment-7515465716

Antes de publicar, conferi no código os achados BLOQUEANTE e IMPORTANTE (fila no `atualizar`, nova tentativa em POST
e caminho do relatório de cobertura).

```text
REVISÃO PR #1 (iingridliveira/custura): `remodelagem-backend` → `main`, commit 895bac8

Escopo lido:
- Robô: `backend/src/agent/` inteiro (`agente.service.ts`, `textos.ts`, `canal.ts`, `whatsapp/*`). Do `agente.service.spec.ts`, a montagem e os testes principais.
- Agenda: `appointments.service.ts`, `availability.service.ts`, `horarios-livres.ts` e `common/` (`fila-exclusiva`, `relogio`, `fuso-horario`).
- Planilha: `storage/google-sheets/` (`google-sheets-api`, `repositorios-sheets`, `conversao`, `esquemas`, `estrutura`) e `storage/memoria/`.
- Testes: só os títulos, mais os de concorrência e de falha.
- `.github/workflows/ci.yml`, ADR 0003, `main.ts` e `configurar-app.ts`.
- App mobile por amostragem: `linha-do-dia.ts` e `api.ts`.

Não lido:
- Controllers e DTOs, `customers` e `services`: prioridade menor.
- `test/api.e2e-spec.ts` e os specs de disponibilidade e da planilha, além dos títulos.
- As specs SPEC-02/03/04 e o documento de requisitos inteiro, os outros ~75 arquivos do mobile, `package-lock` e `api.http`.

BLOQUEANTE
- `backend/src/modules/appointments/appointments.service.ts:204-216`: o `atualizar()` lê o agendamento e grava o objeto inteiro fora da `FilaExclusiva`. Exemplo:
  1. A Dona Rosa edita a observação no app.
  2. Ao mesmo tempo, a cliente cancela pelo WhatsApp.
  3. O `atualizar` grava a cópia antiga, com `status: 'confirmado'`, por cima do cancelamento.

  O horário cancelado volta a valer sem nova checagem de disponibilidade e pode ficar com duas reservas. A janela é de uma leitura mais uma gravação no Sheets, e chega a ~30 s quando o Google recusa por cota (429). Isso fere o ADR 0003 ("ler e depois gravar sem a fila"). → Pôr o `atualizar` dentro de `this.reservas.executar(...)`, com um teste de regressão no molde de "impede que duas reservas simultâneas…" (`appointments.service.spec.ts:151`): `atualizar` e `cancelar` em paralelo, e o status final tem de ser `cancelado`.

IMPORTANTE
- `backend/src/storage/google-sheets/google-sheets-api.ts:72-79`: a nova tentativa vale para qualquer método, inclusive os POST que não podem ser repetidos com segurança: `acrescentarLinhas` (`:155-161`) e `excluirLinha`/`deleteDimension` (`:163-185`). Quando a rede cai ou volta um 5xx depois de o Google já ter gravado, o efeito é duplo:
  - Um agendamento novo fica em duas linhas com o mesmo id. O `salvar` só atualiza a primeira (`repositorios-sheets.ts:247`), então depois de um cancelamento a cópia segue ocupando o horário.
  - No `excluirLinha`, a nova tentativa apaga a linha seguinte, que subiu (outro bloqueio ou outro expediente).

  → Repetir só GET e PUT de valores. Para o append, conferir pelo id antes de repetir. Para a exclusão, reler e localizar a linha pelo id antes de tentar de novo. Cada caso precisa de teste no `google-sheets-api.spec.ts`.
- IMPORTANTE (a confirmar): `backend/src/storage/google-sheets/esquemas.ts:64-66` e `:93-95`, junto com `google-sheets-api.ts:138` (`FORMATTED_VALUE`). As colunas `data`, `hora_inicio` e `hora_fim` são `texto` e não têm validação de formato na leitura. O Sheets em pt-BR costuma converter "2026-12-07" digitado à mão em "07/12/2026". As regras comparam texto (`horarios-livres.ts:43` e `:123`), então:
  - um bloqueio ou agendamento digitado assim é ignorado sem aviso, e o robô oferece um horário fechado ou ocupado;
  - uma hora fora do padrão derruba a consulta com um `Error` genérico (`fuso-horario.ts:55`).

  → Validar `dataValida`/`horaValida` em `linhaParaRegistro` e lançar `ErroDeArmazenamento` com a linha, ou ler com `UNFORMATTED_VALUE` e converter. Antes, confirmar com uma linha digitada à mão numa planilha de teste.
- `.github/workflows/ci.yml:56-62`: `working-directory` só vale para passos `run`. O `upload-artifact` procura `coverage/` na raiz do repositório, mas o Jest grava em `backend/coverage`. Com `if-no-files-found: ignore`, o relatório some sem aviso. O limite mínimo de cobertura continua valendo. → Usar `path: backend/coverage/`.

SUGESTÃO
- `backend/src/agent/agente.service.ts:494-503`: o robô já passa a conversa para `menu` antes de `cancelar()`. Se o cancelamento falhar, a cliente recebe `textos.problema`, que fala em "consultar a agenda", e nenhum teste cobre esse caminho. Vale mudar de etapa só depois de gravar, ter um texto próprio e um teste.
- `backend/src/agent/agente.service.ts:127-128`: o envio fica fora do `try`. Se o WhatsApp cair logo depois de o pedido ser gravado, a cliente não recebe o "Pronto" e as respostas seguintes se perdem. Só aparece no log do canal.
- `backend/src/agent/agente.service.ts:103`: uma única fila para todas as conversas. Com 429 no Sheets (~30 s por chamada), uma cliente segura todas as outras. Uma fila por telefone basta, porque a exclusividade da reserva já está no `AppointmentsService`.
- `backend/src/agent/agente.service.ts:191`, `:196` e `:268-274`: na etapa `nome`, mensagens como "cancelar", "menu" ou "quero marcar uma barra" viram o nome da cliente cadastrada.
- `backend/README.md:1-20`: ainda é o README padrão do NestJS.

VERIFICAÇÕES
- `npm run lint:ci`: passou, sem avisos.
- `npm run typecheck`: passou.
- `npm test -- --silent`: 17 suítes e 248 testes passaram.
- `npm run test:e2e -- --silent`: 1 suíte e 14 testes passaram.
- Não rodados pelo revisor: `format:check`, `test:cov`, `build` e o mobile (rodaram no CI deste PR).

HUMANO DEVE CONFERIR
- O tom dos textos para a cliente (`backend/src/agent/textos.ts`). Nenhum promete preço, prazo ou confirmação. A avaliar: quando não há horário, o robô passa a conversa para a Dona Rosa e fica 12 h calado.
- Se a cliente pode cancelar sozinha um horário já confirmado sem aviso ativo à Dona Rosa (SPEC-04, 4.5).
- A API não tem autenticação (documentado, escutando só em 127.0.0.1). Para o app rodar num celular de verdade, alguém vai mudar `HOST` e expor a API inteira.

VEREDITO: PEDIR MUDANÇAS
```

## 4. O que a revisão mostrou

- **Achou um erro meu da S8:** o caminho do relatório de cobertura no CI estava errado. Corrigido em seguida
  (`path: backend/coverage/`).
- **Achou um problema de concorrência real:** o `atualizar()` fora da `FilaExclusiva`. Os 248 testes e o CI verde
  não pegavam isso. É o tipo de regra do projeto que só uma revisão com contexto (ADR 0003) encontra.
- **Disse o que não leu.** Num diff de 26 commits, saber o que ficou de fora vale tanto quanto os achados.
- **Separou o que é da máquina e o que é humano:** o tom dos textos para a cliente e o risco de expor a API
  ficaram para a pessoa decidir.
