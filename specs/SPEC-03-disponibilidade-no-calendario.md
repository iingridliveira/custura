# SPEC-03 --- Disponibilidade no calendário

## Ateliê da Dona Rosa

-   **Projeto:** Sistema de atendimento e agendamento para o Ateliê da
    Dona Rosa
-   **Tipo:** Especificação funcional (amplia os RF22 e a seção 7.3 da
    especificação principal)
-   **Escopo:** Backend e aplicativo Mobile; o painel Web e o agente do
    WhatsApp passam a respeitar as mesmas regras
-   **Status:** Implementada (as três partes)

------------------------------------------------------------------------

## 1. Objetivo

Deixar a Dona Rosa controlar **quando atende** direto pelo app, sem
mexer na planilha:

1.  **Semana padrão:** os horários de cada dia da semana (ex.: toda
    segunda das 8h às 12h).
2.  **Dia a dia no calendário:** tocar numa data e mudar os horários só
    daquele dia, fechar o dia ou abrir um dia que normalmente é fechado.
3.  **Período não livre:** marcar vários dias seguidos como fechados de
    uma vez (férias, viagem, recesso).

## 2. Situação atual

-   A semana padrão existe no backend (aba `Disponibilidade`, rotas
    `/api/agenda/expedientes`), mas o app só **mostra** os dias de
    atendimento em Ajustes; não deixa criar, editar nem remover.
-   Não existe horário diferente para uma data específica.
-   Fechar um dia já é possível (bloqueio de dia inteiro, em Ajustes >
    Folgas e bloqueios), mas cada bloqueio vale para uma única data.
-   Criar um bloqueio não verifica agendamentos já marcados.

## 3. Como o horário de um dia é decidido

Para uma data, nesta ordem:

1.  Se a data tem **horário especial**, valem as faixas dele.
2.  Senão, valem as faixas da **semana padrão** para aquele dia da
    semana.
3.  Sobre o resultado, os **bloqueios** tiram horários: um bloqueio de
    dia inteiro ou um período que inclui a data fecham o dia todo; um
    bloqueio de horas tira só aquelas horas.
4.  Agendamentos solicitados ou confirmados ocupam seus horários, como
    hoje.

Assim, cada dia do calendário fica numa destas situações:

  Situação          Quando                                   Como aparece
  ----------------- ---------------------------------------- --------------------------------
  Padrão            Segue a semana padrão                    Horários do padrão
  Horário especial  Tem horário especial                     Horários do dia + marca "especial"
  Fechado           Sem faixas, ou bloqueado o dia inteiro   "Fechado" (e o motivo, se houver)

## 4. Comportamento esperado

### 4.1 Semana padrão (Ajustes)

1.  Em **Ajustes > Semana padrão**, aparecem os sete dias, de segunda a
    domingo. Dia sem faixa aparece como **Fechado**.
2.  Tocando num dia, ela vê as faixas daquele dia da semana e pode:
    adicionar faixa (início e fim, com intervalo opcional), editar,
    remover, ou marcar o dia como fechado (remove todas as faixas).
3.  A mudança vale para todas as semanas, **exceto** datas com horário
    especial ou bloqueio.

### 4.2 Um dia no calendário (Agenda)

1.  Na Agenda (dia, semana ou mês), cada data mostra a sua situação
    (seção 3). Dias fechados ficam visivelmente diferentes dos abertos.
2.  Tocando em **Disponibilidade do dia** (na visão de dia, ou
    segurando uma data na visão de mês), abre uma folha com:
    -   a situação atual ("Seguindo o padrão: 08:00--12:00");
    -   **Mudar só este dia:** edita as faixas daquela data. Salvar cria
        ou substitui o horário especial.
    -   **Voltar ao padrão:** aparece quando a data tem horário especial;
        apaga o horário especial.
    -   **Fechar o dia:** cria um bloqueio de dia inteiro, com motivo
        opcional.
    -   **Reabrir o dia:** aparece quando a data tem bloqueio de dia
        inteiro só para ela; remove o bloqueio.
3.  **Abrir um dia normalmente fechado** (ex.: um sábado) é o mesmo que
    "Mudar só este dia" com uma ou mais faixas.
4.  Se a data está dentro de um **período**, a folha mostra "Faz parte
    de Férias (22/12 a 05/01)" e oferece abrir o período. Nesta versão
    não dá para reabrir só um dia de um período.

### 4.3 Período não livre

1.  Em **Fechar vários dias** (na Agenda e em Ajustes > Folgas e
    bloqueios), ela informa data de início, data de fim e motivo
    opcional. O período inclui o primeiro e o último dia.
2.  Um período é sempre de **dia inteiro**. Bloquear só algumas horas
    continua valendo apenas para um dia.
3.  Em Folgas e bloqueios, o período aparece como **um item só**
    ("22/12 a 05/01 · Férias"). Remover apaga o período inteiro, com uma
    única confirmação.

### 4.4 Agendamentos já marcados

Vale para fechar o dia, criar um período, reduzir as faixas de um dia ou
mudar a semana padrão:

1.  Antes de salvar, o app procura agendamentos **solicitados** ou
    **confirmados** que ficariam fora do horário de atendimento.
2.  Se houver algum, mostra a lista (cliente, dia e hora) e avisa que a
    mudança **não cancela** esses agendamentos.
3.  Ela escolhe **Salvar mesmo assim** ou **Voltar**.
4.  O backend nunca cancela nem altera agendamentos por causa de uma
    mudança de disponibilidade.

## 5. Regras de negócio

1.  Uma faixa tem início antes do fim; o intervalo, se houver, fica
    dentro da faixa.
2.  Faixas do mesmo dia (padrão ou especial) não podem se sobrepor.
3.  Um horário especial substitui **todas** as faixas do padrão naquela
    data; ele não soma com elas.
4.  Não se cria horário especial para data passada.
5.  Período: data de fim não anterior à de início, no máximo **90 dias**.
    Início igual ao fim é um bloqueio de um dia comum.
6.  Bloqueios podem se sobrepor; o horário fica bloqueado enquanto houver
    algum bloqueio nele.
7.  Datas e horas seguem `America/Fortaleza`.
8.  Uma mudança de disponibilidade feita pelo app vale imediatamente
    para o agente do WhatsApp e para o painel, porque todos consultam o
    mesmo backend.

## 6. Dados

### 6.1 Planilha --- nova aba `HorariosEspeciais`

  Coluna             Descrição
  ------------------ ----------------------------------------
  id                 Identificador da faixa
  data               Data a que a faixa se aplica
  hora_inicio        Início da faixa
  hora_fim           Fim da faixa
  intervalo_inicio   Início do intervalo, se houver
  intervalo_fim      Fim do intervalo, se houver

Uma data pode ter várias linhas (uma por faixa). O backend já cria abas
que faltam ao iniciar; esta entra na mesma rotina.

### 6.2 Planilha --- aba `Bloqueios`

Nova coluna, no fim da aba:

  Coluna     Descrição
  ---------- ------------------------------------------------------
  data_fim   Último dia bloqueado. Vazia: o bloqueio vale só para `data`.

-   Linhas antigas, sem `data_fim`, continuam valendo como bloqueio de
    um dia. Não é preciso migrar dados.
-   Hoje o backend se recusa a iniciar quando falta uma coluna. Para
    esta coluna, ele deve **acrescentar o cabeçalho sozinho** ao
    iniciar.

### 6.3 API

Semana padrão: as rotas `/api/agenda/expedientes` (GET, POST, PUT,
DELETE) já existem e passam a validar a sobreposição de faixas (regra
5.2).

Horário especial de uma data:

  Rota                                         Efeito
  -------------------------------------------- -----------------------------------------------
  `PUT /api/agenda/dias/:data/horarios`        Substitui todas as faixas especiais da data
  `DELETE /api/agenda/dias/:data/horarios`     Apaga o horário especial (volta ao padrão)

``` json
PUT /api/agenda/dias/2026-12-20/horarios
{ "faixas": [ { "horaInicio": "09:00", "horaFim": "13:00" } ] }
```

Lista vazia em `faixas` é recusada com 400: para fechar o dia, usa-se
bloqueio.

Situação dos dias, para o calendário:

```
GET /api/agenda/dias?de=2026-12-01&ate=2026-12-31
```

``` json
[
  { "data": "2026-12-15", "situacao": "padrao",   "faixas": [ { "horaInicio": "08:00", "horaFim": "12:00" } ], "bloqueios": [] },
  { "data": "2026-12-20", "situacao": "especial", "faixas": [ { "horaInicio": "09:00", "horaFim": "13:00" } ], "bloqueios": [] },
  { "data": "2026-12-22", "situacao": "fechado",  "faixas": [], "bloqueios": [ { "id": "...", "data": "2026-12-22", "dataFim": "2027-01-05", "diaInteiro": true, "motivo": "Férias" } ] }
]
```

Intervalo máximo da consulta: 62 dias (cobre a visão de mês com folga).

Bloqueios:

-   `POST /api/agenda/bloqueios` aceita o campo opcional `dataFim`. Com
    `dataFim` diferente de `data`, `diaInteiro` precisa ser `true` (ou
    ficar em branco, e o backend assume `true`); horas são recusadas.
-   As respostas trazem `dataFim` sempre preenchido (igual a `data` nos
    bloqueios de um dia).
-   O filtro `GET /api/agenda/bloqueios?de=...&ate=...` passa a devolver
    os bloqueios que **tocam** o intervalo.

Agendamentos afetados (item 4.4): o app usa a rota que já existe,
`GET /api/agendamentos?de=...&ate=...`, e compara com as faixas novas.

Erros de validação voltam com status 400 e `{ "mensagem": "..." }`,
como nas demais rotas.

## 7. Critérios de aceite (casos de teste)

Backend --- cálculo de horários livres:

-   [ ] Data sem horário especial usa a semana padrão (como hoje).
-   [ ] Data com horário especial usa só as faixas especiais, mesmo
    quando o padrão do dia tem outras faixas.
-   [ ] Sábado sem padrão com horário especial 09:00--13:00 oferece
    horários.
-   [ ] Bloqueio de dia inteiro fecha uma data com horário especial.
-   [ ] Período de 22/12 a 05/01 deixa vazios 22/12, 31/12 e 05/01; 21/12
    e 06/01 não mudam.

Backend --- serviço de agenda:

-   [ ] `PUT` de horário especial substitui as faixas anteriores da data.
-   [ ] `DELETE` de horário especial volta a data ao padrão.
-   [ ] Recusa faixas sobrepostas (no padrão e no especial), faixa com
    fim antes do início, lista de faixas vazia e data passada.
-   [ ] Recusa `dataFim` anterior a `data`, período com horas e período
    maior que 90 dias; aceita exatamente 90.
-   [ ] Bloqueio sem `dataFim` continua funcionando como antes.
-   [ ] `listarBloqueios({ de, ate })` devolve período que começa antes
    de `de` e termina dentro do intervalo.
-   [ ] `dias(de, ate)` devolve a situação certa para padrão, especial e
    fechado, e recusa intervalo maior que 62 dias.
-   [ ] Nenhuma dessas operações muda o status de agendamentos.

Backend --- planilha:

-   [ ] A aba `HorariosEspeciais` é criada ao iniciar, se faltar.
-   [ ] Linha antiga de `Bloqueios` com `data_fim` vazia vira bloqueio
    de um dia.
-   [ ] Aba `Bloqueios` sem `data_fim` ganha o cabeçalho e o backend
    sobe normalmente.

Backend --- API (e2e):

-   [ ] Fluxo: cria padrão, muda um dia, consulta horários livres, volta
    ao padrão.
-   [ ] Fluxo: cria período e consulta horários livres no meio dele.
-   [ ] Respostas 400 para as validações acima.

Mobile:

-   [ ] Ajustes > Semana padrão lista os sete dias e permite adicionar,
    editar e remover faixas.
-   [ ] Na Agenda, dias fechados, especiais e padrão aparecem diferentes.
-   [ ] "Mudar só este dia" salva e a data passa a mostrar "especial";
    "Voltar ao padrão" desfaz.
-   [ ] "Fechar o dia" e "Reabrir o dia" funcionam a partir do
    calendário.
-   [ ] Data dentro de período mostra o período e não oferece reabrir.
-   [ ] Com agendamentos afetados, aparece a confirmação com a lista;
    "Voltar" não salva nada.
-   [ ] Período aparece como um item só em Folgas e bloqueios.

## 8. Fora do escopo

-   Bloqueios que se repetem (ex.: "todo primeiro sábado do mês").
-   Bloquear as mesmas horas em vários dias.
-   Reabrir ou editar um único dia de um período.
-   Copiar o horário de um dia para outros.
-   Cancelar ou avisar clientes automaticamente pelo WhatsApp.

## 9. Pontos para decidir

1.  **Limite do período:** decidido em 05/12/2026: 90 dias, contando o
    primeiro e o último dia.
2.  **Agendamentos afetados:** a proposta é avisar e a Dona Rosa
    resolver um a um. "Cancelar todos" exige avisar as clientes e fica
    para depois.
3.  **Ordem de entrega:** sugestão em três partes, cada uma utilizável
    sozinha: (1) semana padrão editável no app; (2) período não livre;
    (3) horário especial por data e a folha do dia no calendário.
