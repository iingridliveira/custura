# AGENTS.md --- Instruções para agentes de desenvolvimento

## 1. Objetivo

Este arquivo define as instruções gerais para agentes de programação que
atuarem neste repositório, incluindo Claude Code e outros assistentes
compatíveis.

Use estas orientações como regras de trabalho do projeto. Antes de
implementar qualquer funcionalidade, consulte também a documentação
específica indicada abaixo.

## 2. Documentação obrigatória

Antes de iniciar uma tarefa:

1.  Leia este `AGENTS.md`.
2.  Leia `CLAUDE.md`, caso esteja trabalhando com Claude Code.
3.  Consulte `specs/requisitos-sistema-costura-TDD.md` para entender os
    requisitos, fluxos, regras de negócio e critérios de aceite.
4.  Consulte os documentos em `docs/adr/` quando a tarefa envolver uma
    decisão de arquitetura já registrada.
5.  Inspecione o código existente antes de propor alterações. Não
    presuma que a implementação está vazia ou que deve ser reescrita.

Em caso de conflito entre uma implementação existente e os requisitos
documentados, não faça uma alteração ampla por conta própria.
Identifique o conflito, explique o impacto e proponha a menor mudança
coerente.

## 3. Contexto e arquitetura do projeto

O sistema atende uma costureira e possui três canais principais:

-   **WhatsApp:** atendimento automatizado, identificação de clientes,
    coleta do serviço desejado e agendamento.
-   **Web:** painel administrativo para gerenciar agenda, clientes,
    serviços e disponibilidade.
-   **Mobile:** aplicativo administrativo para Android e iOS.

Arquitetura prevista:

  -----------------------------------------------------------------------
  Camada                              Tecnologia / responsabilidade
  ----------------------------------- -----------------------------------
  Web                                 React + TypeScript + Vite

  Mobile                              React Native + Expo

  Backend                             NestJS

  Armazenamento inicial               Google Sheets, acessado
                                      exclusivamente pelo backend

  Integração de planilhas             Google Sheets API

  WhatsApp                            WhatsApp Business Platform / Cloud
                                      API

  Especificações                      `specs/`

  Decisões de arquitetura             `docs/adr/`

  Testes e avaliações                 `evals/` e `e2e/`
  -----------------------------------------------------------------------

O Google Sheets é uma solução temporária para o MVP. A camada de acesso
aos dados deve ficar isolada por interfaces e adaptadores, para permitir
uma futura migração para PostgreSQL sem reescrever as regras de negócio
e as interfaces.

O frontend Web, o aplicativo Mobile e o agente do WhatsApp devem
consumir a API do backend. Não acessar Google Sheets diretamente pelo
navegador ou aplicativo.

## 4. Regras de arquitetura e organização

-   Mantenha responsabilidades separadas entre apresentação, regras de
    negócio e acesso a dados.
-   Centralize no backend as regras de disponibilidade, agendamento,
    cancelamento e remarcação.
-   Não duplique regras de negócio no Web, Mobile e agente do WhatsApp.
-   Prefira módulos pequenos, coesos e com responsabilidades claras.
-   Mantenha testes próximos ao código correspondente, respeitando a
    organização de cada aplicação.
-   Não crie abstrações, dependências ou pastas sem necessidade
    concreta.
-   Reutilize padrões e componentes existentes antes de introduzir
    novos.
-   Evite alterações fora do escopo solicitado.
-   Preserve compatibilidade com funcionalidades existentes, salvo
    quando a tarefa pedir explicitamente uma mudança incompatível.

### Estrutura de referência

``` text
sistema-costura/
├── AGENTS.md
├── CLAUDE.md
├── README.md
├── .agents/
│   └── skills/
├── .husky/
├── .github/
│   └── workflows/
├── specs/
│   └── requisitos-sistema-costura-TDD.md
├── docs/
│   └── adr/
├── frontend/
│   ├── web/
│   └── mobile/
├── backend/
│   └── agent/
│       ├── loop.ts
│       ├── tools/
│       └── prompts/
├── evals/
├── e2e/
└── .env.example
```

Esta é uma estrutura de referência, não uma exigência para criar todas
as pastas imediatamente. Crie diretórios e arquivos conforme as
funcionalidades forem implementadas.

## 5. TDD obrigatório

O projeto utiliza **Test-Driven Development (TDD)** para desenvolver
regras de negócio e funcionalidades relevantes.

Siga sempre o ciclo:

1.  **RED:** escreva um teste que descreva o comportamento esperado e
    confirme que ele falha pelo motivo correto.
2.  **GREEN:** implemente somente o necessário para fazer o teste
    passar.
3.  **REFACTOR:** melhore o código sem alterar o comportamento e
    mantenha os testes passando.

### Regras de TDD

-   Não implemente uma regra de negócio antes de escrever o teste
    correspondente.
-   Não considere TDD atendido por escrever testes somente depois da
    implementação.
-   Não remova, desative ou enfraqueça testes para obter uma execução
    bem-sucedida.
-   Não use mocks para testar a própria lógica que deveria estar sendo
    validada.
-   Isole dependências externas, como Google Sheets e WhatsApp, usando
    mocks, stubs ou fakes nos testes automatizados.
-   Cubra cenários positivos, negativos e casos limite relevantes.
-   Toda correção de bug deve incluir um teste de regressão que
    reproduza o problema.
-   Execute os testes relevantes após cada alteração.
-   Refatore somente com os testes passando.
-   Se não for possível executar algum teste, informe claramente o
    motivo; não afirme que passou.

### Estratégia de testes

Use as ferramentas já configuradas no projeto. Se ainda não houver uma
ferramenta definida, avalie a opção adequada à aplicação e registre a
decisão antes de introduzir dependências.

Cobertura esperada por camada:

-   **Backend:** testes unitários para regras de negócio e testes de
    integração para módulos, repositórios e API.
-   **Google Sheets:** testes do adaptador com dependências simuladas;
    não depender de uma planilha real na suíte comum de CI.
-   **Agente WhatsApp:** testar seleção de ferramentas, transições do
    fluxo, falhas externas e respostas para situações previstas.
-   **Web:** testes de componentes e integração para formulários, agenda
    e ações administrativas.
-   **Mobile:** testes de componentes, navegação e fluxos
    administrativos.
-   **E2E:** validar fluxos completos prioritários, incluindo
    agendamento e sincronização entre canais.

## 6. Regras críticas de negócio

Consulte a especificação completa em
`specs/requisitos-sistema-costura-TDD.md`. Em especial:

-   O cliente deve ser identificado pelo telefone padronizado do
    WhatsApp.
-   O agente deve perguntar se o cliente já realizou serviços
    anteriormente.
-   O cliente deve informar o serviço desejado antes de concluir o
    agendamento.
-   O backend deve consultar a disponibilidade e validar novamente antes
    de confirmar uma reserva.
-   Horários bloqueados ou ocupados não podem ser oferecidos como
    disponíveis.
-   Alterações feitas no Web, Mobile ou WhatsApp devem ser refletidas
    nos demais canais por meio do backend.
-   Cancelamentos devem preservar o histórico, alterando o status em vez
    de apagar o registro.
-   O agente não pode inventar preço, prazo, disponibilidade ou
    confirmação.
-   Quando não puder resolver uma solicitação, deve encaminhar o
    atendimento para a costureira.
-   Utilizar o fuso horário `America/Fortaleza` para as operações de
    agenda.

### Concorrência de agendamentos

O Google Sheets não oferece garantias transacionais equivalentes às de
um banco relacional. Não trate uma simples leitura seguida de escrita
como proteção suficiente contra reservas simultâneas.

Ao implementar agendamentos, considere a estratégia de concorrência
definida na especificação. Se a solução atual não garantir a
exclusividade do horário, informe essa limitação e não prometa uma
reserva segura. Avalie registrar uma decisão em `docs/adr/` antes de
alterar a arquitetura de armazenamento.

## 7. Segurança e configuração

-   Nunca coloque tokens, senhas, chaves privadas ou credenciais no
    código-fonte.
-   Não exponha credenciais do Google Sheets ou WhatsApp no Web ou
    Mobile.
-   Utilize variáveis de ambiente e mantenha `.env.example` sem valores
    secretos.
-   Não torne planilhas públicas para facilitar a integração.
-   Valide e normalize dados recebidos de usuários e serviços externos.
-   Proteja rotas administrativas com autenticação e autorização.
-   Evite registrar conteúdo pessoal ou credenciais em logs.
-   Considere os princípios da LGPD ao manipular dados de clientes.

## 8. Padrões de implementação

-   Utilize TypeScript nos projetos que o suportarem.
-   Prefira nomes claros e consistentes com o domínio do sistema.
-   Mantenha funções e componentes focados em uma responsabilidade.
-   Trate erros de API e de integrações externas explicitamente.
-   Não retorne sucesso ao usuário antes de confirmar que a operação foi
    persistida.
-   Não esconda falhas com valores padrão que possam produzir
    agendamentos incorretos.
-   Atualize a documentação quando uma mudança alterar comportamento,
    configuração ou arquitetura.
-   Não adicione dependências sem necessidade; explique o motivo quando
    introduzir uma nova biblioteca.

## 9. Definition of Done

Uma tarefa só está concluída quando os itens aplicáveis forem atendidos:

-   [ ] Requisitos e critérios de aceite foram consultados.
-   [ ] Testes foram escritos antes da implementação, seguindo Red →
    Green → Refactor.
-   [ ] Testes relevantes foram executados e passaram.
-   [ ] Lint, formatação e verificações disponíveis foram executados.
-   [ ] Não foram introduzidos segredos ou dados sensíveis no código.
-   [ ] A documentação foi atualizada quando necessário.
-   [ ] A alteração respeita a arquitetura e não modifica escopo não
    solicitado.
-   [ ] Limitações ou testes não executados foram informados claramente.

## 10. Padrão de commits

O agente é responsável por escrever mensagens de commit neste
repositório. Um hook (`.husky/commit-msg`) valida a mensagem e bloqueia
o commit se algo estiver fora do padrão. Se isso acontecer, leia a seção
"Como corrigir" da saída, ajuste a mensagem e tente novamente. **Não use
`--no-verify` para pular a validação.**

### Formato

``` text
<tipo>(<escopo>): <descrição>

<corpo opcional>

<rodapé opcional>
```

### Tipos permitidos

  Tipo       Quando usar
  ---------- ----------------------------------------------------------
  feat       Nova funcionalidade para quem usa o sistema
  fix        Correção de bug
  docs       Apenas documentação
  style      Formatação, espaços ou ponto e vírgula, sem mudar lógica
  refactor   Mudança de código que não altera comportamento
  perf       Melhoria de desempenho
  test       Adição ou ajuste de testes
  build      Build, empacotamento ou dependências
  ci         Pipelines e configuração de CI
  chore      Manutenção que não se encaixa acima
  revert     Reversão de um commit anterior

### Regras do cabeçalho

1.  Escopo opcional, em minúsculas, nomeando a área afetada: `auth`,
    `agenda`, `api`, `whatsapp`.
2.  Descrição em português, no imperativo da 3ª pessoa: "adiciona",
    "corrige", "remove". Nunca no passado.
3.  A descrição começa com letra minúscula e não termina com pontuação.
4.  O cabeçalho deve ter no máximo 72 caracteres.
5.  Um commit deve representar uma única mudança lógica. Se precisar de
    "e" para descrever, provavelmente são dois commits.

### Corpo e rodapé

-   Separe o corpo do cabeçalho com uma linha em branco.
-   No corpo, explique o motivo da mudança, não apenas como ela foi
    feita.
-   Mantenha linhas do corpo com até 100 caracteres.
-   Mudanças incompatíveis: adicione `!` após o tipo/escopo e um rodapé
    `BREAKING CHANGE: <o que quebra e como migrar>`.
-   Referências a tarefas vão no rodapé: `Refs: #123` ou `Closes: #123`.

### Antes de commitar

1.  Rode `git diff --staged` e revise o que realmente será commitado.
2.  Escolha o tipo pelo efeito da mudança, não pelos arquivos tocados.
3.  Confira todas as regras do cabeçalho, corpo e rodapé.
4.  Não faça commit sem autorização explícita do usuário, caso a tarefa
    não tenha solicitado essa ação.

### Exemplos

Bons:

``` text
feat(auth): adiciona login com google
fix(agenda): impede reserva de horário ocupado
docs: atualiza instruções de instalação
refactor(api)!: renomeia campo userId para accountId

BREAKING CHANGE: clientes da API devem enviar accountId no lugar de userId.
```

Ruins:

``` text
Adicionado login.
```

Motivo: sem tipo, verbo no passado, inicial maiúscula e ponto final.

``` text
fix: ajustes
```

Motivo: descrição vaga; informe o que foi corrigido.

``` text
feat: adiciona login e corrige bug do carrinho
```

Motivo: mistura duas mudanças lógicas no mesmo commit.

## 11. Comunicação ao concluir uma tarefa

Ao finalizar uma implementação, apresente um resumo objetivo contendo:

1.  O que foi alterado.
2.  Quais arquivos ou módulos foram afetados.
3.  Quais testes foram criados ou modificados.
4.  Quais comandos de validação foram executados e seus resultados.
5.  Limitações, riscos ou etapas pendentes.

Nunca declare que testes, builds, integrações ou commits foram
executados se isso não ocorreu.
