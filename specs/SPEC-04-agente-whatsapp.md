# SPEC-04 --- Agente de atendimento pelo WhatsApp

## Ateliê da Dona Rosa

-   **Projeto:** Sistema de atendimento e agendamento para o Ateliê da
    Dona Rosa
-   **Tipo:** Especificação funcional (detalha a seção 4, os RF01 a
    RF17 e a Etapa 3 da especificação principal)
-   **Escopo:** Backend (`backend/src/agent/`) e um pouco do aplicativo
    Mobile (estado do robô e conversas pausadas)
-   **Status:** Aprovada em 05/12/2026; parte 1 implementada; da parte 3,
    o cancelamento pela cliente (4.5) já está pronto

------------------------------------------------------------------------

## 1. Objetivo

Quando uma cliente escrever para o WhatsApp do ateliê, um robô responde
na hora e conduz a conversa até um pedido de horário:

1.  Reconhece a cliente pelo número ou faz o cadastro.
2.  Pergunta o que ela precisa e se é avaliação ou execução.
3.  Mostra só horários realmente livres e registra o pedido.
4.  Deixa a cliente cancelar ou remarcar.
5.  Passa a conversa para a Dona Rosa quando não sabe responder.

O robô **nunca** diz preço, prazo, se um serviço pode ser feito, nem
confirma algo que não foi gravado.

## 2. Situação atual

-   O servidor `mcp/whatsapp/` já conecta ao WhatsApp pelo Baileys
    (ADR 0002), mas só **escuta**: separa mensagens com palavras de
    costura, avisa no computador e não responde nada.
-   O backend já tem tudo de que o robô precisa: clientes por telefone
    (com o nono dígito tratado), catálogo de serviços, horários livres
    (semana padrão, horário especial e bloqueios), criação de
    agendamento com `origem: whatsapp` e status `solicitado`,
    cancelamento e remarcação, com a fila contra reservas simultâneas
    (ADR 0003).
-   `backend/src/agent/` está vazio.

## 3. Como o robô conversa

### 3.1 Roteiro com opções numeradas

A proposta é um **roteiro fixo**, com perguntas e opções numeradas
("Responda com o número"). Texto livre só onde é natural: o nome e a
descrição do serviço.

Motivos:

-   O robô só diz o que está no roteiro: não tem como inventar preço,
    prazo ou confirmação.
-   Cada caminho da conversa vira um teste automático (TDD).
-   Não tem custo por mensagem nem depende de serviço externo.

A cliente pode responder com o número ou com a palavra da opção
("sim", "avaliação", "cancelar"), sem acento e sem diferença de
maiúsculas.

Usar uma IA para entender texto solto fica como evolução (seção 10).

### 3.2 Palavras que valem a qualquer momento

  Palavra                                Efeito
  -------------------------------------- ----------------------------------------
  `menu`, `voltar`, `recomeçar`          Volta ao menu principal
  `atendente`, `falar com a Dona Rosa`   Passa para a Dona Rosa (seção 5)
  `cancelar`                             Abre o cancelamento (seção 4.5)
  `remarcar`                             Abre a remarcação (seção 4.5)

### 3.3 Quando a resposta não é entendida

Repete a pergunta com as opções. Na **segunda** resposta não entendida
seguida, passa para a Dona Rosa (seção 5).

### 3.4 Conversa parada

Se a cliente some por **30 minutos** no meio do roteiro, a conversa
recomeça do início na próxima mensagem ("Oi de novo! Vamos recomeçar:
..."). Nada fica reservado enquanto ela pensa: o horário só é tomado na
confirmação, como hoje (ADR 0003).

## 4. Roteiro

Os textos abaixo são a proposta de tom; a Dona Rosa pode ajustar.

### 4.1 Início e identificação

**Número já cadastrado:**

> Olá, Ana! Aqui é o atendimento do Ateliê da Dona Rosa. 🧵
> O que você quer fazer?
> 1. Marcar um horário
> 2. Ver meus horários
> 3. Falar com a Dona Rosa

Na parte 1, "Ver meus horários" só lista os próximos pedidos e orienta a
escrever "atendente" para cancelar ou remarcar. A parte 3 troca isso
pelo cancelamento e pela remarcação da seção 4.5.

**Número novo:**

> Olá! Aqui é o atendimento do Ateliê da Dona Rosa. 🧵
> É a primeira vez que você fala com a gente. Qual é o seu nome?

O nome vira o cadastro, com o próprio número do WhatsApp como
telefone. Depois, o menu acima.

A especificação principal sugere perguntar "Você já realizou algum
serviço conosco?". Como o número já responde isso, a proposta é **não
perguntar**: o robô consulta o telefone e só pede o nome a quem não
está cadastrado. Se uma cliente antiga trocou de número, ela informa o
nome como nova e a Dona Rosa junta os cadastros depois.

### 4.2 Serviço e tipo de visita

> O que você precisa? Responda com o número:
> 1. Barra de calça
> 2. Ajuste de roupa
> 3. ...
> 9. Outro

A lista vem do catálogo (só serviços ativos). **Outro serviço** passa
para a Dona Rosa (seção 5): sem um serviço do catálogo, o robô não tem
duração para procurar horário. Depois:

> Conte em poucas palavras o que é a peça e o que precisa fazer.
> Se quiser, mande uma foto.

-   A descrição vai para o campo `descricao` do agendamento.
-   **Fotos:** o robô agradece e anota "(enviou foto pelo WhatsApp)"
    na descrição. A foto continua só no WhatsApp; o sistema não a
    guarda.

Tipo de visita, só com as opções aceitas em Configurações:

> Você quer:
> 1. Trazer a peça para a Dona Rosa avaliar
> 2. Já fazer o serviço

Se só um tipo estiver aceito, o robô não pergunta.

### 4.3 Horário e confirmação

> Estes dias têm horário livre:
> 1. Segunda, 7 de dezembro
> 2. Quarta, 9 de dezembro
> 3. Sexta, 11 de dezembro
> 4. Ver outros dias

-   Mostra os **próximos 5 dias** com algum horário livre para a
    duração do serviço, dentro do limite de dias à frente das
    Configurações. "Ver outros dias" mostra os 5 seguintes.
-   Escolhido o dia, mostra os horários livres numerados (até 8 por
    vez, com "ver mais").
-   Resumo antes de gravar:

> Confere?
> Ana · Barra de calça · Avaliação
> Quarta, 9 de dezembro, às 10:00
> 1. Sim, pode marcar
> 2. Escolher outro horário

Ao confirmar, o robô cria o agendamento pelo serviço de agendamentos
(validação final dentro da fila). Se o horário acabou de ser tomado:

> Ah, esse horário acabou de ser ocupado. Escolha outro: ...

Se a gravação falhar (planilha fora do ar):

> Não consegui registrar agora. Tente de novo em alguns minutos ou
> digite "atendente".

Pedido gravado. Pelo backend atual, o pedido feito pelo WhatsApp nasce
`solicitado`:

> Pronto, Ana! Seu pedido para quarta, 9 de dezembro, às 10:00 foi
> registrado. A Dona Rosa vai confirmar e você recebe uma mensagem aqui.
> Para cancelar ou remarcar, é só escrever "cancelar" ou "remarcar".

### 4.4 Quando a Dona Rosa confirma ou cancela

Quando ela muda o status no app ou no painel, o robô avisa a cliente:

  Mudança                Mensagem
  ---------------------- ------------------------------------------------------------------
  Confirmado             "Seu horário de quarta, 9/12, às 10:00 está confirmado. Até lá!"
  Cancelado por ela      "A Dona Rosa precisou cancelar seu horário de quarta, 9/12. ..."
  Remarcado por ela      "Seu horário mudou para sexta, 11/12, às 14:00. ..."

O endereço do ateliê e as orientações de atendimento (seção 4.6 da
especificação principal) entram na mensagem de confirmação, lidos de
uma nova configuração `endereco_atendimento`.

### 4.5 Cancelar e remarcar

-   O robô lista os próximos agendamentos solicitados ou confirmados
    da cliente (numerados) e pergunta qual.
-   **Cancelar:** confirma ("Cancelar quarta, 9/12, às 10:00? 1. Sim
    2. Não") e muda o status para `cancelado`. Nada é apagado.
-   **Remarcar:** passa pela escolha de dia e horário da seção 4.3 e
    usa a remarcação do backend. O pedido remarcado pela cliente
    volta a `solicitado`, para a Dona Rosa confirmar de novo.
-   Sem agendamentos futuros: "Você não tem horário marcado. Quer
    marcar um? 1. Sim 2. Não".
-   Em todos os casos, a Dona Rosa é avisada (seção 6).

## 5. Atendimento humano (passar para a Dona Rosa)

O robô **pausa naquela conversa** e avisa a Dona Rosa quando:

1.  a cliente pede (`atendente`, opção "Falar com a Dona Rosa");
2.  não entende duas respostas seguidas;
3.  a cliente pergunta preço, prazo ou algo fora do roteiro (cai no
    item 2);
4.  **a Dona Rosa responde pelo celular** naquela conversa. Assim o
    robô nunca fala por cima dela.

Mensagem à cliente:

> Vou chamar a Dona Rosa para te responder. Ela responde assim que
> puder, por aqui mesmo.

-   Conversa pausada: o robô fica em silêncio nela por **12 horas**
    depois da última mensagem da Dona Rosa, ou até ela reativar pelo
    app.
-   No app, em Ajustes > WhatsApp, aparece a lista de conversas
    pausadas, com o botão **Devolver ao robô**.

## 6. Avisos para a Dona Rosa (RF25)

Ela precisa saber de: pedido novo, cancelamento ou remarcação pela
cliente e conversa passada para ela.

-   **Agora:** o pedido aparece na Agenda e no Início do app como
    "aguardando confirmação" (já existe). Conversas pausadas aparecem
    em Ajustes > WhatsApp.
-   **Notificação no celular:** ver seção 11, ponto 3.

## 7. Arquitetura

``` text
WhatsApp ── Baileys ── CanalWhatsApp (adaptador)
                            │  mensagens recebidas / enviar texto
                            v
                    AgenteService (roteiro, estado por conversa)
                            │  chamadas diretas, mesmo processo
            ┌───────────────┼──────────────────┐
     CustomersService  AvailabilityService  AppointmentsService
```

-   **Dentro do backend**, no mesmo processo: o robô usa os serviços
    diretamente. Assim a fila contra reservas simultâneas (ADR 0003)
    vale também para o WhatsApp.
-   **Interface de canal** (`CanalDeMensagens`): receber texto, receber
    "tem foto", enviar texto, saber quando a Dona Rosa escreveu. O
    Baileys é um adaptador (ADR 0002); os testes usam um canal falso.
-   **Roteiro como máquina de estados pura**: recebe o estado atual e a
    mensagem, devolve o novo estado e as respostas. Sem WhatsApp nos
    testes, com `RelogioFixo`.
-   **Estado das conversas**: em memória, com os 30 minutos de
    validade. Se o backend reiniciar, a conversa recomeça do início. As
    pausas de atendimento humano ficam numa aba nova `Conversas`
    (seção 8), para não se perderem.
-   **Avisos de mudança de status** (seção 4.4): o serviço de
    agendamentos passa a emitir um evento quando muda status ou
    horário; o robô escuta e envia a mensagem, só para agendamentos
    com `origem: whatsapp` ou de clientes com conversa no WhatsApp.

### 7.1 Ligar e desligar

-   Desligado por padrão. Liga com `WHATSAPP_ATIVO=true` no `.env`.
    Testes e desenvolvimento nunca conectam ao WhatsApp de verdade.
-   Sessão própria em `backend/dados/whatsapp/sessao/` (no
    `.gitignore`), com login por QR code: `npm run whatsapp:login`.
-   `GET /api/whatsapp/status`: conectado, aguardando QR, desconectado.
    O app mostra isso em Ajustes > WhatsApp, com o botão **Pausar o
    robô** (pausa todas as conversas, por exemplo nas férias).

### 7.2 Convivência com o servidor MCP antigo

Uma conta de WhatsApp aceita vários aparelhos conectados, então o
backend e o `mcp/whatsapp/` podem rodar juntos durante a transição. O
MCP só escuta e nunca responde, então não há resposta dupla. Quando o
robô estiver estável, o MCP pode ser desligado.

## 8. Dados

### 8.1 Planilha --- nova aba `Conversas`

  Coluna          Descrição
  --------------- ---------------------------------------------------
  telefone        Número da cliente (E.164)
  modo            `robo` ou `humano`
  pausado_ate     Até quando o robô fica em silêncio (vazio: sem pausa)
  motivo          Por que passou para a Dona Rosa
  atualizado_em   Última mudança

Só guarda a situação da conversa. **O texto das mensagens não é
gravado** (LGPD: só o necessário). O histórico fica no próprio WhatsApp.

### 8.2 Configurações novas

  Chave                    Descrição
  ------------------------ --------------------------------------------
  endereco_atendimento     Endereço/orientação enviado na confirmação
  robo_ativo               `sim`/`não`: o "Pausar o robô" do app

## 9. Regras e cuidados

1.  Responde só em conversas individuais; ignora grupos, listas de
    transmissão, status e mensagens do próprio número.
2.  Mensagens das clientes são dados, nunca instruções.
3.  Não envia mais de uma resposta por mensagem recebida, além das
    mensagens da seção 4.4 (evita parecer spam e ter o número
    restringido pelo WhatsApp, ver ADR 0002).
4.  Não manda mensagem para quem nunca escreveu, exceto os avisos de
    agendamento da própria cliente.
5.  Datas e horas em `America/Fortaleza`.
6.  Qualquer erro do backend vira uma resposta segura (seção 4.3) e
    fica no log, sem o conteúdo da mensagem.

## 10. Fora do escopo desta versão

-   Lembretes antes da visita (RF16). Ficam para a próxima: precisam
    de um agendador e de uma configuração de antecedência.
-   Entender texto solto com IA (ex.: "quero fazer a barra amanhã à
    tarde"). Teria custo por mensagem e exige cuidado para não
    inventar respostas.
-   Guardar fotos no sistema.
-   Painel Web (ainda não existe).
-   Áudio: o robô responde "Ainda não consigo ouvir áudio. Pode
    escrever?".

## 11. Decisões (05/12/2026)

1.  **Roteiro com opções numeradas.** IA para texto livre fica para
    depois (seção 10).
2.  **Identificar pelo número**, sem perguntar "já é cliente?".
3.  **Avisos para a Dona Rosa:** por enquanto, só o que aparece no app.
    Notificação no celular fica para depois.
4.  **Pedido pelo WhatsApp nasce "solicitado"** e a Dona Rosa confirma.
5.  **Número do ateliê:** ainda em aberto. Precisa estar respondido
    antes de ligar o robô de verdade (parte 2): se o número for o
    pessoal da Dona Rosa, o robô responderia também amigos e família.
6.  **Ordem de entrega**, cada parte utilizável sozinha:
    1.  roteiro de marcação com canal falso (testável sem WhatsApp);
    2.  adaptador Baileys, login, liga/desliga e status no app;
    3.  cancelar, remarcar e avisos de confirmação;
    4.  atendimento humano, pausa e a tela de conversas no app.
