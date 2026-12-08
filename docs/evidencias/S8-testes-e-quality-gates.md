# S8: Testes e quality gates

Evidência da atividade da Semana 8 no custura: CI com gates obrigatórios e cobertura mínima,
3 cenários BDD virando testes automatizados e um ciclo TDD completo (Red → Green → Refactor).

## 1. Gates no CI

Workflow: [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), que roda em todo pull request e em
todo push na `main`.

| Job | Gate | Comando |
|---|---|---|
| backend | Formatação | `npm run format:check` |
| backend | Lint sem `--fix` e sem avisos | `npm run lint:ci` |
| backend | Type check (o ts-jest não acusa erro de tipo) | `npm run typecheck` |
| backend | Testes unitários + **cobertura mínima** | `npm run test:cov -- --ci` |
| backend | Testes de integração da API | `npm run test:e2e -- --ci` |
| backend | Build | `npm run build` |
| mobile | Lint, type check e testes | `npm run lint`, `npm run typecheck`, `npm test -- --ci` |

**Cobertura mínima** (`backend/package.json`, `jest.coverageThreshold`): 80% das linhas e das instruções,
75% dos ramos e das funções. Ficam de fora só o código que não roda sem o mundo real: `main.ts`, os
`*.module.ts`, o login do WhatsApp e a conexão Baileys.

Cobertura atual: linhas 86,27% · instruções 85,54% · ramos 79,04% · funções 83,38%.

Prova de que o gate barra. Com um limite de 99% forçado, o Jest falha mesmo com todos os testes verdes:

```text
$ npx jest --coverage --coverageThreshold='{"global":{"lines":99}}'
Jest: Coverage for lines (86.27%) does not meet "global" threshold (99%)
Tests:       248 passed, 248 total
```

**Bloquear o merge:** em GitHub › Settings › Branches, a regra da `main` precisa exigir os checks
`backend` e `mobile` ("Require status checks to pass before merging").

## 2. Cenários BDD como testes

Os cenários saíram dos critérios de aceite do MVP (spec principal, seção 13) e estão em
[`backend/src/agent/agente.service.spec.ts`](../../backend/src/agent/agente.service.spec.ts), no bloco
`Funcionalidade: agendamento pelo WhatsApp respeita a agenda da costureira`.

```gherkin
Funcionalidade: agendamento pelo WhatsApp respeita a agenda da costureira

  Cenário: horário já ocupado não é oferecido à cliente
    Dado que a Dona Rosa já marcou a Carla na segunda, 7/12, às 08:00
    Quando a Ana pede os horários de segunda, 7/12, pelo WhatsApp
    Então só o horário das 09:00 é oferecido

  Cenário: dia bloqueado não aparece entre os dias livres
    Dado que a Dona Rosa bloqueou a segunda, 7/12
    Quando a Ana chega à escolha do dia pelo WhatsApp
    Então o dia 7/12 não aparece e a próxima segunda é a primeira opção

  Cenário: pedido feito pelo WhatsApp aparece na agenda que o app e o painel usam
    Dado que a Ana confirmou um pedido para segunda, 7/12, às 08:00 pelo WhatsApp
    Quando a costureira consulta a agenda do dia 7/12
    Então o pedido aparece aguardando confirmação, com origem WhatsApp
```

Cada teste traz os comentários `// Dado`, `// Quando` e `// Então`. Eles usam os serviços reais com os
repositórios em memória e o `RelogioFixo`, sem Google Sheets e sem WhatsApp de verdade.

## 3. Ciclo TDD completo: "cancelar" pelo WhatsApp (SPEC-04, 4.5)

Funcionalidade nova: a cliente escreve `cancelar`, escolhe o horário e confirma. O status vira
`cancelado` e o registro não é apagado.

### RED: 4 testes novos, todos falhando pelo motivo certo

```text
$ npx jest src/agent/agente.service.spec.ts -t "cancelar \(SPEC-04"
● cancelar (SPEC-04, 4.5) › "cancelar" lista os próximos horários e cancela o escolhido sem apagar o registro
    Expected substring: "Qual horário você quer cancelar?"
    Received string:    "Olá, Ana! Aqui é o atendimento do Ateliê da Dona Rosa. 🧵
● cancelar (SPEC-04, 4.5) › responder "não" na confirmação mantém o horário e volta ao menu
    Expected substring: "Tudo bem, seu horário continua marcado."
    Received string:    "Não entendi. Responda com o número de uma das opções:
● cancelar (SPEC-04, 4.5) › sem horário marcado, avisa e mostra o menu
    Expected substring: "Você não tem horário marcado."
    Received string:    "Não entendi. Responda com o número de uma das opções:
● cancelar (SPEC-04, 4.5) › "ver meus horários" ensina a escrever "cancelar"
    Expected substring: "Para cancelar, escreva \"cancelar\"."
    Received string:    "Seus próximos horários:
Tests:       4 failed, 23 skipped, 27 total
```

### GREEN: implementação mínima

- Palavra `cancelar` no meio da conversa e duas etapas novas (`cancelarQual` e `cancelarConfirmar`) em
  `backend/src/agent/agente.service.ts`; textos novos em `backend/src/agent/textos.ts`.
- Na primeira tentativa, 2 testes continuaram vermelhos: depois de registrar um pedido a conversa termina,
  e o `cancelar` seguinte caía na saudação. O teste encontrou um caso real (a cliente marca e logo em
  seguida quer desmarcar). A correção fez o `cancelar` funcionar também no começo de uma conversa.

```text
$ npx jest src/agent/agente.service.spec.ts
Tests:       27 passed, 27 total
```

### REFACTOR: sem mudar o comportamento

`mostrarMeusHorarios` repetia o filtro dos próximos horários e a formatação da linha. Passou a usar os
mesmos `proximosHorarios()` e `linhaDoHorario()` criados para o cancelamento.

```text
$ npx jest src/agent
Tests:       63 passed, 63 total
```

## 4. Resultado final local (os mesmos passos do CI)

```text
format:check  ok
lint:ci       ok
typecheck     ok
test:cov      248 passed · cobertura acima do mínimo
test:e2e      14 passed
build         ok
```
