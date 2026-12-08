---
name: revisar-codigo
description: Checklist de revisão de código do custura. Use ao revisar um diff, uma branch ou um pull request do projeto (backend NestJS, app Expo, robô do WhatsApp), antes de abrir um PR ou quando pedirem "revise", "code review" ou "o que está errado neste diff". Não use para escrever código novo.
---

# Revisar código no custura

Revisão é para achar o que está errado, não para elogiar. Leia o diff em camadas, confira as regras do
projeto e escreva só o que alguém precisa fazer algo a respeito.

## 1. Montar o contexto

1. Diff: `git diff origin/main...HEAD` (ou `gh pr diff <n>`). Comece com `--stat` para ver o tamanho.
2. Spec da mudança: o corpo do PR e os arquivos em `specs/` citados. Sem critério de aceite, compare com
   `specs/requisitos-sistema-costura-TDD.md`.
3. Decisões já tomadas: `docs/adr/`. Não peça para desfazer uma decisão registrada; aponte se o diff a
   contraria.

## 2. Ler em camadas (diff grande)

Não leia de cima para baixo. Nesta ordem:

1. **Forma:** quais pastas e módulos mudaram? Algo fora do escopo do PR?
2. **Contratos:** tipos, interfaces de repositório, rotas, DTOs e textos que a cliente lê.
3. **Regras de negócio:** serviços em `backend/src/modules/` e o roteiro em `backend/src/agent/`.
4. **Testes:** eles falhariam se o comportamento quebrasse?
5. **Detalhes:** nomes, duplicação, formatação. Só se sobrar algo relevante.

## 3. Sinais de alerta

| Sinal | Como reconhecer |
|---|---|
| Abstração sem necessidade | Interface, fábrica ou camada com uma única implementação e nenhum motivo na spec ou num ADR |
| Dependência sem motivo | Pacote novo no `package.json` sem justificativa, ou que faz o que uma função de 5 linhas faria |
| Teste que testa o mock | A asserção confere o que o próprio mock devolveu; `toHaveBeenCalled` no lugar de verificar o resultado |
| Teste enfraquecido | Asserção removida ou afrouxada, `skip`/`only`, snapshot sem conferência |
| Erro genérico | `catch` que engole a falha, devolve valor padrão ou mostra sucesso sem ter gravado |
| Duplicação | Função nova que já existe: procure com `grep -rn` antes de aceitar |

## 4. Regras do custura que a máquina não pode deixar passar

- **O robô nunca inventa preço, prazo, disponibilidade nem confirmação.** Qualquer texto novo em
  `backend/src/agent/textos.ts` precisa respeitar isso.
- **Sucesso só depois de persistir:** nada de "Pronto!" antes de o backend confirmar a gravação.
- **Reserva passa pela fila** (`FilaExclusiva`, ADR 0003); ler e depois gravar sem a fila é bloqueante.
- **Cancelamento muda o status**, nunca apaga a linha.
- **Fuso `America/Fortaleza`** e `Relogio` injetado; `new Date()` solto em regra de agenda é bloqueante.
- **Testes sem mundo real:** repositórios de `storage/memoria/`, `PlanilhaFalsa`, `AbridorFalso` e
  `RelogioFixo`. Nada de Google Sheets ou WhatsApp de verdade.
- **Segredos e dados pessoais:** nenhuma chave no código; nenhum conteúdo de mensagem de cliente em log;
  `mcp/whatsapp/dados/` e `backend/dados/` fora do git.
- **Regra de negócio só no backend:** o app e o robô consomem a API e os serviços, sem duplicar a regra.

## 5. Conferir o que dá para conferir

Rode, dentro de `backend/`: `npm run lint:ci`, `npm run typecheck`, `npm test` e `npm run test:e2e`.
Se não puder rodar, diga isso no resumo; nunca afirme que passou.

## 6. Saída

```text
REVISÃO <PR ou branch>
Escopo lido: <arquivos/módulos>; não lido: <o que ficou de fora e por quê>

BLOQUEANTE
- <arquivo:linha> <problema> → <o que fazer>

IMPORTANTE
- <arquivo:linha> <problema> → <o que fazer>

SUGESTÃO
- <arquivo:linha> <observação curta>

VERIFICAÇÕES
- <comando>: <resultado>

HUMANO DEVE CONFERIR
- <1 a 3 coisas que a máquina não julga: tom do texto para a cliente, UX, risco de negócio>

VEREDITO: APROVAR | PEDIR MUDANÇAS
```

Seja específico: cada item com arquivo e linha. Se não achar nada bloqueante, diga claramente. Um achado
duvidoso vai como "IMPORTANTE (a confirmar)", não como certeza.
