# Sistema de Atendimento e Agendamento para Costureira

## 1. Visão geral

O projeto consiste em um sistema de atendimento automatizado para uma
costureira, com três formas de acesso:

1.  **WhatsApp:** canal utilizado pelos clientes para tirar dúvidas,
    informar o serviço desejado e agendar uma visita.
2.  **Painel Web:** interface administrativa para a costureira
    acompanhar clientes, agenda e serviços.
3.  **Aplicativo Mobile:** versão para Android e iOS, desenvolvida com
    React Native + Expo, para administrar o negócio pelo celular.

Nesta primeira versão, os dados serão armazenados temporariamente em
**planilhas do Google Sheets**, acessadas por uma integração no backend.
A estrutura deve permitir substituir essa forma de armazenamento por um
banco de dados, como PostgreSQL, futuramente, sem precisar reconstruir
as interfaces.

## 2. Objetivos

-   Automatizar o atendimento inicial pelo WhatsApp.
-   Permitir que o cliente consulte horários disponíveis e solicite um
    agendamento sem falar diretamente com a costureira.
-   Identificar clientes antigos e novos.
-   Registrar o serviço que o cliente deseja realizar.
-   Disponibilizar a mesma agenda no WhatsApp, painel Web e aplicativo
    Mobile.
-   Permitir que a costureira gerencie os horários e os atendimentos.
-   Manter os dados organizados em planilhas enquanto o projeto estiver
    em sua fase inicial.

## 3. Arquitetura inicial

``` text
                    CLIENTE
                       |
                  WhatsApp
                       |
                Integração WhatsApp
                       |
                       v
              BACKEND - NestJS
                       |
          Serviço de acesso aos dados
                       |
                       v
               Google Sheets API
                       |
          +------------+------------+
          |                         |
      Planilhas                 Dados
          |
          +-------------------------------+
          |                               |
     Painel Web                      Aplicativo
 React + TypeScript             React Native + Expo
```

O backend será responsável por centralizar as regras de negócio e o
acesso às planilhas. O frontend Web, o aplicativo Mobile e o agente do
WhatsApp não devem acessar a planilha diretamente.

### Tecnologias previstas

  Camada                        Tecnologia
  ----------------------------- ----------------------------------------
  Painel Web                    React + TypeScript + Vite
  Aplicativo                    React Native + Expo
  Backend                       NestJS
  Armazenamento inicial         Google Sheets
  Integração com planilhas      Google Sheets API
  WhatsApp                      WhatsApp Business Platform / Cloud API
  Comunicação                   API REST
  Autenticação administrativa   JWT ou mecanismo equivalente

## 4. Fluxo de atendimento pelo WhatsApp

### 4.1 Início da conversa

Quando o cliente enviar uma mensagem, o agente deve iniciar o
atendimento e perguntar:

> Olá! Seja bem-vindo(a). Você já realizou algum serviço conosco?

Opções: - Sim, já sou cliente. - Não, é a primeira vez.

### 4.2 Identificação do cliente

**Cliente antigo:** - Identificar pelo número de telefone do WhatsApp. -
Consultar a planilha de clientes. - Recuperar o nome e, se necessário, o
histórico de atendimentos. - Confirmar os dados com o cliente.

**Cliente novo:** - Solicitar nome completo. - Utilizar o número do
WhatsApp como telefone de contato. - Registrar o cadastro na planilha de
clientes.

### 4.3 Identificação do serviço

Perguntar o que o cliente precisa fazer.

Exemplos: - Fazer barra de calça. - Ajustar uma roupa. - Trocar zíper. -
Reformar uma peça. - Realizar um conserto. - Outro serviço.

O cliente também poderá explicar o que precisa com suas próprias
palavras e enviar fotos da peça, quando necessário.

O agente não deve inventar preços, prazos ou afirmar que um serviço pode
ser realizado sem confirmação da costureira.

### 4.4 Tipo de visita

Antes de consultar a agenda, identificar a finalidade:

-   **Avaliação:** o cliente precisa levar a peça para a costureira
    avaliar.
-   **Execução de serviço:** o cliente já sabe o que precisa e deseja
    agendar o atendimento.

A costureira poderá definir quais tipos de visita estarão disponíveis.

### 4.5 Consulta e escolha do horário

-   Consultar os horários disponíveis na planilha de disponibilidade e
    agendamentos.
-   Apresentar ao cliente somente opções livres.
-   Permitir que o cliente escolha uma data e um horário.
-   Confirmar os dados antes de registrar o agendamento.
-   Verificar novamente a disponibilidade no momento da confirmação.
-   Registrar o agendamento e enviar uma confirmação pelo WhatsApp.

### 4.6 Depois do agendamento

Enviar uma mensagem contendo: - Nome do cliente. - Data e horário. -
Serviço solicitado. - Tipo de visita. - Endereço ou orientação para
atendimento, se aplicável. - Instruções para cancelar ou solicitar
remarcação.

## 5. Requisitos funcionais

  -----------------------------------------------------------------------
  ID                      Requisito               Descrição
  ----------------------- ----------------------- -----------------------
  RF01                    Atendimento pelo        Receber e responder
                          WhatsApp                mensagens dos clientes.

  RF02                    Identificação           Perguntar se o cliente
                                                  já utilizou os
                                                  serviços.

  RF03                    Cadastro de clientes    Registrar nome e
                                                  telefone de novos
                                                  clientes.

  RF04                    Consulta de clientes    Localizar clientes pelo
                                                  telefone.

  RF05                    Histórico               Consultar atendimentos
                                                  anteriores.

  RF06                    Catálogo de serviços    Apresentar os serviços
                                                  oferecidos.

  RF07                    Descrição do serviço    Permitir que o cliente
                                                  explique o que precisa.

  RF08                    Envio de fotos          Receber imagens da peça
                                                  pelo WhatsApp.

  RF09                    Tipo de visita          Diferenciar avaliação e
                                                  execução de serviço.

  RF10                    Consulta de             Consultar horários
                          disponibilidade         livres.

  RF11                    Agendamento             Permitir escolher data
                                                  e horário pelo
                                                  WhatsApp.

  RF12                    Prevenção de conflito   Evitar agendamentos
                                                  duplicados no mesmo
                                                  horário.

  RF13                    Confirmação             Enviar confirmação
                                                  automática.

  RF14                    Cancelamento            Permitir solicitar o
                                                  cancelamento.

  RF15                    Remarcação              Permitir solicitar
                                                  outra data ou horário.

  RF16                    Lembretes               Enviar lembretes antes
                                                  da visita, conforme
                                                  configuração.

  RF17                    Atendimento humano      Encaminhar conversas
                                                  para a costureira
                                                  quando necessário.

  RF18                    Agenda Web              Visualizar compromissos
                                                  pelo painel
                                                  administrativo.

  RF19                    Agenda Mobile           Visualizar compromissos
                                                  pelo aplicativo.

  RF20                    Cadastro manual         Criar agendamentos pelo
                                                  painel ou aplicativo.

  RF21                    Edição                  Alterar dados de um
                                                  agendamento.

  RF22                    Bloqueio de horários    Bloquear horários,
                                                  folgas e períodos
                                                  indisponíveis.

  RF23                    Status                  Marcar agendamento como
                                                  solicitado, confirmado,
                                                  concluído ou cancelado.

  RF24                    Observações             Adicionar anotações ao
                                                  atendimento.

  RF25                    Notificações            Notificar a costureira
                                                  sobre novos
                                                  agendamentos e
                                                  alterações.
  -----------------------------------------------------------------------

## 6. Requisitos do painel Web e aplicativo Mobile

As duas interfaces devem utilizar os mesmos endpoints do backend e
apresentar os mesmos dados.

### Funcionalidades

-   Dashboard com resumo dos atendimentos.
-   Agenda diária, semanal e mensal.
-   Lista de próximos agendamentos.
-   Cadastro, consulta e edição de clientes.
-   Histórico de serviços por cliente.
-   Cadastro e gerenciamento dos tipos de serviço.
-   Configuração dos dias e horários de atendimento.
-   Bloqueio de horários e folgas.
-   Detalhes do agendamento, incluindo fotos e observações.
-   Alteração do status do atendimento.
-   Cadastro manual de agendamento.
-   Notificações de novos pedidos de agendamento.

### Requisitos de usabilidade

-   Interface simples e adequada para quem não tem familiaridade com
    sistemas.
-   Textos em português do Brasil.
-   Layout responsivo no painel Web.
-   Aplicativo adaptado para telas de celular.
-   Ações importantes, como cancelar ou excluir, devem solicitar
    confirmação.

## 7. Estrutura das planilhas do Google Sheets

Criar uma planilha principal com abas separadas por assunto.

### 7.1 Aba `Clientes`

  Coluna          Descrição
  --------------- ---------------------------------
  id              Identificador único do cliente
  nome            Nome completo
  telefone        Número do WhatsApp
  data_cadastro   Data do cadastro
  observacoes     Observações gerais
  ativo           Indica se o cadastro está ativo

O telefone deve ser armazenado em formato padronizado, incluindo código
do país e DDD.

### 7.2 Aba `Agendamentos`

  Coluna        Descrição
  ------------- ------------------------------------------------
  id            Identificador único do agendamento
  cliente_id    Referência ao cliente
  data          Data da visita
  hora_inicio   Horário inicial
  hora_fim      Horário final, quando aplicável
  servico       Serviço solicitado
  descricao     Detalhes informados pelo cliente
  tipo_visita   Avaliação ou execução
  status        Solicitado, confirmado, concluído ou cancelado
  origem        WhatsApp, Web ou Mobile
  observacoes   Anotações da costureira
  criado_em     Data e hora de criação

### 7.3 Aba `Disponibilidade`

  Coluna             Descrição
  ------------------ -------------------------------------
  id                 Identificador
  dia_semana         Dia da semana
  hora_inicio        Início do expediente
  hora_fim           Fim do expediente
  intervalo_inicio   Início do intervalo, se houver
  intervalo_fim      Fim do intervalo, se houver
  ativo              Indica se o horário está disponível

### 7.4 Aba `Bloqueios`

  Coluna        Descrição
  ------------- ----------------------------------------
  id            Identificador do bloqueio
  data          Data bloqueada
  hora_inicio   Início do bloqueio
  hora_fim      Fim do bloqueio
  motivo        Motivo do bloqueio
  dia_inteiro   Indica se o dia inteiro está bloqueado

### 7.5 Aba `Servicos`

  Coluna             Descrição
  ------------------ -----------------------------
  id                 Identificador do serviço
  nome               Nome do serviço
  descricao          Descrição
  duracao_estimada   Duração estimada em minutos
  ativo              Indica se está disponível

Os preços e prazos só devem ser apresentados ao cliente quando estiverem
cadastrados e confirmados pela costureira.

### 7.6 Aba `Configuracoes`

Guardar configurações gerais, como: - Nome do estabelecimento. -
Endereço. - Telefone de contato. - Antecedência mínima para
agendamento. - Período máximo para agendamento futuro. - Tempo de
intervalo entre atendimentos. - Política de cancelamento e remarcação.

Não armazenar senhas, tokens de acesso, chaves privadas ou credenciais
da API nas planilhas.

## 8. Regras de negócio

1.  O número do WhatsApp será utilizado como principal forma de
    identificação do cliente.
2.  O sistema deve consultar a planilha antes de apresentar horários
    disponíveis.
3.  Um horário bloqueado ou ocupado não poderá ser oferecido.
4.  O agendamento só será confirmado após a escolha do cliente e a
    validação final da disponibilidade.
5.  O sistema deve impedir dois agendamentos incompatíveis no mesmo
    horário.
6.  A costureira poderá cadastrar compromissos manualmente.
7.  Alterações feitas pelo painel ou aplicativo devem refletir no
    atendimento do WhatsApp.
8.  Alterações feitas pelo WhatsApp devem aparecer no painel e no
    aplicativo.
9.  O agente deve encaminhar para atendimento humano quando não
    conseguir resolver uma solicitação.
10. O sistema deve registrar a origem de cada agendamento.
11. Os horários devem utilizar o fuso horário `America/Fortaleza`.
12. Cancelamentos não devem apagar o histórico: devem alterar o status
    do agendamento.

## 9. Integração com Google Sheets

Criar no backend um módulo responsável por toda a comunicação com a
planilha.

Sugestão de organização:

``` text
backend/src/
├── integrations/
│   └── google-sheets/
│       ├── google-sheets.module.ts
│       ├── google-sheets.service.ts
│       └── google-sheets.config.ts
│
├── customers/
├── appointments/
├── availability/
├── services/
├── whatsapp/
├── notifications/
└── auth/
```

Os módulos de negócio não devem depender diretamente dos detalhes da API
do Google Sheets. Devem utilizar serviços ou interfaces de repositório.

Exemplo conceitual:

``` text
AppointmentsService
        |
AppointmentsRepository
        |
GoogleSheetsAppointmentsRepository
        |
Google Sheets API
```

Essa separação facilitará uma migração futura para PostgreSQL:

``` text
AppointmentsService
        |
AppointmentsRepository
        |
PostgresAppointmentsRepository
```

Assim, as regras de negócio e as interfaces Web e Mobile poderão ser
preservadas.

## 10. Cuidados e limitações do armazenamento em planilhas

O Google Sheets será uma solução provisória para o MVP, não um banco de
dados definitivo.

Pontos de atenção:

-   Planilhas não oferecem o mesmo nível de transações e integridade de
    um banco relacional.
-   Duas solicitações simultâneas podem tentar reservar o mesmo horário.
-   A validação de disponibilidade deve ser feita no backend,
    imediatamente antes da gravação.
-   Para reduzir conflitos, implementar uma estratégia de reserva
    temporária e controle de concorrência. A planilha sozinha não
    garante esse bloqueio de forma transacional.
-   Tratar erros, limites de requisições e indisponibilidade da API do
    Google.
-   Criar cópias de segurança periódicas.
-   Restringir o acesso à planilha e à conta de integração.
-   Não expor credenciais no frontend Web ou no aplicativo Mobile.
-   Considerar a migração para PostgreSQL antes de aumentar
    significativamente o volume de agendamentos.

**Importante:** se houver mais de um cliente tentando agendar ao mesmo
tempo, a planilha pode não ser suficiente para garantir reservas sem
conflito. Para um uso real com concorrência, será necessário um
mecanismo de bloqueio confiável no backend ou antecipar a migração para
um banco de dados transacional.

## 11. Segurança e privacidade

-   Solicitar somente os dados necessários para o atendimento.
-   Proteger os dados pessoais dos clientes.
-   Restringir o acesso administrativo.
-   Guardar credenciais em variáveis de ambiente ou gerenciador de
    segredos.
-   Não disponibilizar a planilha publicamente.
-   Registrar alterações importantes nos agendamentos.
-   Definir uma política de retenção e exclusão de dados.
-   Observar os princípios da LGPD.

## 12. Etapas de desenvolvimento

### Etapa 1 --- Preparação

-   Criar a planilha principal e suas abas.
-   Definir as colunas e os identificadores.
-   Configurar o projeto NestJS.
-   Configurar a integração com Google Sheets.

### Etapa 2 --- Backend

-   Implementar cadastro e consulta de clientes.
-   Implementar cadastro de serviços.
-   Implementar disponibilidade e bloqueios.
-   Implementar agendamentos.
-   Implementar validação contra conflitos.
-   Criar API REST para Web e Mobile.

### Etapa 3 --- WhatsApp

-   Integrar a WhatsApp Business Platform.
-   Implementar o fluxo de identificação.
-   Implementar a coleta do serviço desejado.
-   Implementar consulta de horários.
-   Implementar confirmação, cancelamento e remarcação.

### Etapa 4 --- Painel Web

-   Criar dashboard.
-   Criar calendário.
-   Criar gerenciamento de clientes.
-   Criar gerenciamento de serviços.
-   Criar configuração de disponibilidade.

### Etapa 5 --- Aplicativo Mobile

-   Criar projeto com React Native + Expo.
-   Implementar autenticação administrativa.
-   Criar dashboard mobile.
-   Criar agenda.
-   Criar gerenciamento de clientes e agendamentos.
-   Implementar notificações.

### Etapa 6 --- Testes

-   Testar cadastro de clientes novos e antigos.
-   Testar agendamento pelo WhatsApp.
-   Testar agendamento manual pelo Web e Mobile.
-   Testar horários bloqueados.
-   Testar tentativas simultâneas de agendamento.
-   Testar cancelamentos e remarcações.
-   Testar sincronização entre os três canais.
-   Testar falhas na integração com o Google Sheets.

## 13. Critérios de aceite do MVP

O MVP será considerado funcional quando:

-   [ ] Um cliente conseguir iniciar o atendimento pelo WhatsApp.
-   [ ] O agente identificar se o cliente é novo ou antigo.
-   [ ] Um novo cliente puder ser cadastrado na planilha.
-   [ ] O cliente puder informar o serviço desejado.
-   [ ] O agente apresentar horários realmente disponíveis.
-   [ ] O cliente conseguir escolher e confirmar um horário.
-   [ ] O agendamento ficar registrado na planilha.
-   [ ] A costureira conseguir visualizar o agendamento no painel Web.
-   [ ] A costureira conseguir visualizar o mesmo agendamento no
    aplicativo Mobile.
-   [ ] A costureira conseguir bloquear horários.
-   [ ] O agente respeitar os bloqueios e agendamentos existentes.
-   [ ] Cancelamentos e alterações forem refletidos em todos os canais.

## 14. Diretriz de implementação

Desenvolver o sistema de forma incremental, aproveitando o agente de
WhatsApp já existente sempre que possível.

A primeira entrega deve priorizar o fluxo completo de agendamento, desde
a identificação do cliente até a confirmação da visita.

O armazenamento inicial será realizado no Google Sheets por meio do
backend NestJS. A arquitetura deverá manter a camada de acesso aos dados
isolada, permitindo substituir as planilhas por PostgreSQL futuramente,
sem reescrever as regras de negócio, o painel Web ou o aplicativo
Mobile.

## 15. Estrutura do repositório

A organização do projeto deve seguir a estrutura apresentada na
referência visual, adaptada ao sistema de costura. O objetivo é manter
documentação, agentes de desenvolvimento, automações, especificações,
aplicações, testes e integrações separados.

``` text
sistema-costura/
├── AGENTS.md
├── CLAUDE.md
├── .agents/
│   └── skills/
│       └── agents/
├── .husky/
├── .github/
│   └── workflows/
├── specs/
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
├── .env.example
└── README.md
```

### Responsabilidade de cada pasta e arquivo

  -----------------------------------------------------------------------
  Caminho                             Responsabilidade
  ----------------------------------- -----------------------------------
  `AGENTS.md`                         Instruções gerais de
                                      desenvolvimento para agentes de
                                      programação, incluindo arquitetura,
                                      padrões, comandos e regras de
                                      testes.

  `CLAUDE.md`                         Instruções específicas para uso do
                                      Claude Code. Deve complementar
                                      `AGENTS.md`, sem duplicar
                                      desnecessariamente as regras.

  `.agents/skills/`                   Skills reutilizáveis para tarefas
                                      especializadas do projeto, como
                                      implementar funcionalidades,
                                      revisar código e executar testes.

  `.agents/skills/agents/`            Agentes ou definições auxiliares
                                      especializadas, se forem
                                      necessárias.

  `.husky/`                           Hooks do Git, como validação de
                                      testes, lint e formatação antes de
                                      commits.

  `.github/workflows/`                Pipelines de CI para instalar
                                      dependências, executar testes, lint
                                      e verificações de build.

  `specs/`                            Especificações funcionais e
                                      técnicas, requisitos, regras de
                                      negócio e critérios de aceite.

  `docs/adr/`                         Architecture Decision Records:
                                      decisões importantes de
                                      arquitetura, suas justificativas e
                                      consequências.

  `frontend/web/`                     Painel administrativo Web em
                                      React + TypeScript + Vite.

  `frontend/mobile/`                  Aplicativo administrativo em React
                                      Native + Expo.

  `backend/`                          API NestJS, regras de negócio,
                                      autenticação, integrações e acesso
                                      aos dados.

  `backend/agent/`                    Implementação do agente de
                                      atendimento do WhatsApp.

  `backend/agent/loop.ts`             Coordenação do ciclo de
                                      atendimento: receber mensagem,
                                      interpretar intenção, acionar
                                      ferramentas e formular resposta.

  `backend/agent/tools/`              Uma implementação por ferramenta
                                      que o agente pode executar, por
                                      exemplo consultar disponibilidade,
                                      cadastrar cliente e solicitar
                                      agendamento.

  `backend/agent/prompts/`            Instruções e prompts do agente,
                                      separados do código de integração.

  `evals/`                            Avaliações do comportamento do
                                      agente com cenários e resultados
                                      esperados.

  `e2e/`                              Testes ponta a ponta dos fluxos
                                      completos do sistema.

  `.env.example`                      Lista de variáveis de ambiente
                                      necessárias, sem valores secretos.

  `README.md`                         Apresentação do projeto,
                                      pré-requisitos, instalação,
                                      execução e comandos de teste.
  -----------------------------------------------------------------------

**Observação:** a estrutura acima é a estrutura de referência do
repositório. Cada aplicação e módulo deverá manter seus próprios
arquivos de código e testes próximos de sua responsabilidade. Não criar
pastas vazias sem necessidade; adicionar os arquivos conforme cada etapa
for implementada.

### Organização interna sugerida do backend

``` text
backend/
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── modules/
│   │   ├── auth/
│   │   ├── customers/
│   │   ├── services/
│   │   ├── appointments/
│   │   ├── availability/
│   │   ├── notifications/
│   │   └── integrations/
│   │       ├── google-sheets/
│   │       └── whatsapp/
│   └── agent/
│       ├── loop.ts
│       ├── tools/
│       └── prompts/
├── test/
│   └── *.e2e-spec.ts
└── package.json
```

A integração com Google Sheets deve ficar isolada em um
adaptador/repositório. Os módulos de negócio não devem conhecer detalhes
da API do Google.

### Organização interna sugerida do frontend

``` text
frontend/
├── web/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   │   ├── dashboard/
│   │   │   ├── calendar/
│   │   │   ├── customers/
│   │   │   └── appointments/
│   │   ├── services/
│   │   └── test/
│   └── package.json
└── mobile/
    ├── app/
    ├── src/
    │   ├── components/
    │   ├── features/
    │   ├── services/
    │   └── test/
    └── package.json
```

## 16. Desenvolvimento orientado a testes (TDD)

O projeto deve utilizar **Test-Driven Development (TDD)** como abordagem
obrigatória para implementar regras de negócio e funcionalidades
relevantes.

O ciclo de desenvolvimento será:

1.  **Red:** escrever primeiro um teste que descreva o comportamento
    esperado e confirmar que ele falha pelo motivo correto.
2.  **Green:** implementar somente o código necessário para fazer o
    teste passar.
3.  **Refactor:** melhorar a estrutura do código sem alterar o
    comportamento, mantendo todos os testes passando.

``` text
        +-----------------------+
        |  1. RED               |
        |  Escrever o teste     |
        |  e observar falha     |
        +-----------+-----------+
                    |
                    v
        +-----------------------+
        |  2. GREEN             |
        |  Implementar o mínimo |
        |  para passar          |
        +-----------+-----------+
                    |
                    v
        +-----------------------+
        |  3. REFACTOR          |
        |  Melhorar o código    |
        |  mantendo os testes   |
        +-----------+-----------+
                    |
                    +------> Repetir
```

### 16.1 Regras obrigatórias de TDD

-   Não implementar uma regra de negócio antes de existir um teste que
    descreva o comportamento esperado.
-   O teste deve falhar inicialmente; não escrever testes que apenas
    confirmem uma implementação já pronta.
-   Implementar a menor alteração possível para passar no teste.
-   Refatorar somente com a suíte de testes passando.
-   Não remover, ignorar ou enfraquecer testes para fazer o pipeline
    passar.
-   Corrigir a causa da falha, em vez de contornar a validação.
-   Testar cenários positivos, negativos e casos limite.
-   Testes não devem depender de planilhas reais, WhatsApp real ou
    serviços externos durante a execução local/CI.
-   Utilizar mocks, stubs ou fakes nas fronteiras externas.
-   Manter testes determinísticos, independentes e repetíveis.
-   Toda correção de bug deve começar com um teste de regressão que
    reproduza o problema.

### 16.2 Estratégia de testes por camada

  -----------------------------------------------------------------------
  Camada                  Testes esperados        Objetivo
  ----------------------- ----------------------- -----------------------
  Regras de negócio do    Unitários               Validar identificação,
  backend                                         disponibilidade,
                                                  agendamento,
                                                  cancelamento e
                                                  remarcação.

  Serviços e repositórios Integração              Verificar a comunicação
                                                  entre serviços e
                                                  adaptadores, usando
                                                  dependências
                                                  controladas.

  Google Sheets           Testes do adaptador     Validar leitura,
                                                  escrita, conversão de
                                                  dados, erros e limites
                                                  da integração usando
                                                  cliente simulado.

  API NestJS              Integração/API          Validar endpoints,
                                                  DTOs, autenticação,
                                                  autorização e respostas
                                                  HTTP.

  Agente WhatsApp         Unitários e avaliações  Validar classificação
                                                  de intenção, escolha de
                                                  ferramentas, tratamento
                                                  de falhas e respostas
                                                  coerentes com o estado
                                                  do atendimento.

  Painel Web              Componentes e           Validar formulários,
                          integração              agenda, estados de
                                                  carregamento, erros e
                                                  ações administrativas.

  Aplicativo Mobile       Componentes e           Validar navegação,
                          integração              formulários, agenda e
                                                  ações no aplicativo.

  Fluxos completos        E2E                     Validar o percurso do
                                                  cliente desde a
                                                  primeira mensagem até a
                                                  confirmação do
                                                  agendamento.
  -----------------------------------------------------------------------

### 16.3 Casos de teste prioritários

**Clientes** - Deve cadastrar um cliente novo com nome e telefone. -
Deve localizar um cliente existente pelo telefone padronizado. - Não
deve criar cadastros duplicados para o mesmo telefone. - Deve tratar
telefone inválido ou ausente.

**Disponibilidade** - Deve apresentar somente horários dentro do
expediente. - Não deve oferecer horários bloqueados. - Não deve oferecer
horários já ocupados. - Deve respeitar duração estimada e intervalos
configurados. - Deve considerar o fuso horário `America/Fortaleza`.

**Agendamentos** - Deve criar um agendamento após confirmação do
cliente. - Não deve confirmar agendamento sem data, horário e serviço
necessários. - Deve impedir conflito entre reservas. - Deve permitir
cancelamento sem apagar o histórico. - Deve permitir remarcação somente
para horário disponível. - Deve registrar a origem do agendamento:
WhatsApp, Web ou Mobile.

**Sincronização** - Um agendamento criado no WhatsApp deve aparecer no
Web e Mobile. - Um agendamento criado no Web deve aparecer no Mobile e
ser considerado pelo agente. - Um bloqueio criado no Mobile deve ser
respeitado pelo agente do WhatsApp. - Erros de leitura ou gravação no
Google Sheets devem gerar uma resposta segura, sem confirmar uma
operação que não foi persistida.

**Agente** - Deve perguntar se o cliente já realizou serviços
anteriormente. - Deve seguir o fluxo de cadastro ou identificação
adequado. - Deve coletar a descrição do serviço antes de solicitar a
confirmação. - Deve pedir ajuda humana quando não conseguir resolver uma
solicitação. - Não deve inventar preço, prazo, disponibilidade ou
confirmação.

### 16.4 Ferramentas de teste sugeridas

As ferramentas podem ser ajustadas conforme a configuração final dos
projetos.

  Projeto              Ferramentas sugeridas
  -------------------- ------------------------------------
  Backend NestJS       Jest, Supertest
  Web React            Vitest, React Testing Library
  Mobile Expo          Jest, React Native Testing Library
  E2E Web              Playwright
  E2E Mobile           Maestro ou ferramenta equivalente
  Qualidade estática   ESLint e Prettier

A escolha das ferramentas deve ser registrada no `README.md` e nas
instruções de desenvolvimento.

### 16.5 Definition of Done (concluído)

Uma funcionalidade só poderá ser considerada concluída quando:

-   [ ] Existe teste escrito antes da implementação da regra.
-   [ ] O teste foi observado falhando no ciclo Red.
-   [ ] A implementação mínima faz o teste passar.
-   [ ] O código foi refatorado sem quebrar testes.
-   [ ] Os testes unitários e de integração relevantes passam.
-   [ ] Lint e formatação passam.
-   [ ] Não existem credenciais ou dados sensíveis no código.
-   [ ] A documentação foi atualizada quando necessário.
-   [ ] Os critérios de aceite da funcionalidade foram atendidos.

## 17. Integração contínua e qualidade

O pipeline em `.github/workflows/` deve executar, conforme os projetos
forem adicionados:

1.  Instalação das dependências.
2.  Verificação de formatação e lint.
3.  Testes unitários.
4.  Testes de integração.
5.  Build do backend.
6.  Build do painel Web.
7.  Verificações do projeto Mobile compatíveis com o ambiente de CI.
8.  Testes E2E nos fluxos prioritários, quando o ambiente estiver
    configurado.

Os hooks do `.husky/` podem executar verificações rápidas antes dos
commits. A CI deve ser a validação definitiva do repositório.

## 18. Instruções para agentes de programação

Antes de modificar o projeto, qualquer agente de programação deverá:

1.  Ler `AGENTS.md` e `CLAUDE.md`.
2.  Consultar os requisitos em `specs/`.
3.  Verificar decisões existentes em `docs/adr/`.
4.  Identificar a camada responsável pela funcionalidade.
5.  Escrever os testes antes da implementação, seguindo TDD.
6.  Executar os testes relevantes e apresentar os resultados.
7.  Atualizar documentação e critérios de aceite quando necessário.

Não reescrever o agente de WhatsApp ou outras partes existentes sem
antes analisar o código atual. Priorizar alterações pequenas, testáveis
e compatíveis com a arquitetura definida.
