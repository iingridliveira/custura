# SPEC-02 --- Redesign visual e experiência do usuário

## Ateliê da Dona Rosa

-   **Projeto:** Sistema de atendimento e agendamento para o Ateliê da
    Dona Rosa
-   **Tipo:** Especificação de UI/UX e identidade visual
-   **Escopo:** Painel Web e aplicativo Mobile
-   **Status:** Proposta inicial para orientar o redesign

------------------------------------------------------------------------

## 1. Objetivo

Remodelar a identidade visual e a experiência de uso do sistema para
refletir a marca **Ateliê da Dona Rosa**, utilizando as rosas como
principal inspiração visual.

O sistema deve transmitir:

-   Acolhimento e proximidade.
-   Delicadeza sem perder profissionalismo.
-   Organização e confiança.
-   Cuidado artesanal com as roupas e com cada cliente.
-   Facilidade de uso para uma pessoa que precisa administrar a agenda
    no dia a dia.

O redesign deve melhorar a apresentação visual e a usabilidade sem
alterar as regras de negócio, integrações ou funcionamento dos
agendamentos definidos na especificação funcional principal.

## 2. Direção criativa da marca

### 2.1 Conceito

A identidade visual deve partir do universo das rosas e do trabalho
artesanal de um ateliê de costura.

A rosa deve aparecer como elemento de identidade, não como decoração
excessiva. Priorizar detalhes elegantes, formas orgânicas discretas e
uma composição visual limpa.

**Personalidade visual:** acolhedora, feminina, artesanal, elegante e
organizada.

### 2.2 Nome da marca

Utilizar o nome:

**Ateliê da Dona Rosa**

Manter a grafia e acentuação consistentes em todas as telas, títulos,
documentos e materiais digitais.

### 2.3 Paleta de cores sugerida

A paleta abaixo é uma proposta inicial. Deve ser aplicada com equilíbrio
e validada em telas reais, verificando contraste e legibilidade.

  Papel              Cor sugerida   Código
  ------------------ -------------- -----------
  Cor principal      Rosa antigo    `#B76E79`
  Cor de destaque    Rosa claro     `#E8B7BE`
  Fundo principal    Creme suave    `#FFF9F5`
  Superfícies        Branco         `#FFFFFF`
  Texto principal    Vinho escuro   `#4A2632`
  Texto secundário   Cinza quente   `#766B6B`
  Cor complementar   Verde sálvia   `#9BAA91`
  Bordas             Bege rosado    `#E9DAD7`

Regras de uso:

-   Rosa antigo para ações principais, elementos de marca e destaques.
-   Rosa claro em fundos suaves, seleções e detalhes.
-   Creme como fundo predominante para dar leveza.
-   Vinho escuro para textos e elementos que precisam de contraste.
-   Verde sálvia apenas como cor complementar, por exemplo em estados
    positivos.
-   Não utilizar rosa em todos os componentes; preservar áreas neutras.
-   Estados de erro e alerta devem continuar distinguíveis e não
    depender apenas da cor.

### 2.4 Tipografia

Utilizar uma combinação de fontes legíveis e com personalidade:

-   **Títulos e elementos de marca:** uma fonte serifada elegante, como
    Lora ou Playfair Display.
-   **Textos, formulários e informações da agenda:** uma fonte sem
    serifa de alta legibilidade, como Inter ou Nunito Sans.

Regras:

-   Não utilizar fontes decorativas em textos longos.
-   Evitar textos pequenos, especialmente em telas Mobile.
-   Manter hierarquia clara entre título, subtítulo, rótulo e informação
    auxiliar.
-   Carregar fontes de forma otimizada e prever fontes alternativas.

### 2.5 Elementos gráficos

-   Utilizar ilustração ou símbolo de rosa de forma discreta.
-   Considerar um ícone de rosa combinado com linha, agulha ou elemento
    de costura para a marca.
-   Utilizar traços leves e formas orgânicas em detalhes de interface.
-   Evitar estampas florais grandes atrás de textos.
-   Não utilizar fotografias genéricas de flores como substitutas da
    identidade da marca.
-   Ícones funcionais devem manter estilo consistente e fácil
    reconhecimento.

A criação de um logotipo definitivo deverá ser tratada como uma entrega
própria de identidade visual. Até essa definição, utilizar um símbolo
tipográfico simples e provisório.

------------------------------------------------------------------------

## 3. Princípios de experiência do usuário

1.  **Simplicidade:** as ações mais frequentes devem estar visíveis e
    exigir poucos passos.
2.  **Legibilidade:** informações de data, horário, nome e serviço devem
    ser fáceis de localizar.
3.  **Consistência:** Web e Mobile devem compartilhar a mesma identidade
    e padrões de interação.
4.  **Previsibilidade:** ações como cancelar, confirmar ou bloquear
    horários devem ter feedback claro.
5.  **Acessibilidade:** cores, textos, botões e controles devem ser
    utilizáveis por pessoas com diferentes necessidades.
6.  **Responsividade:** o painel Web deve funcionar em computadores,
    tablets e celulares.
7.  **Foco na rotina:** a agenda do dia e os próximos atendimentos devem
    ter prioridade na interface inicial.

## 4. Requisitos visuais e funcionais por tela

### 4.1 Tela de acesso

A tela de login deve:

-   Exibir o nome Ateliê da Dona Rosa.
-   Utilizar fundo claro e detalhes discretos inspirados em rosas.
-   Apresentar campos de e-mail ou usuário e senha, conforme o mecanismo
    de autenticação definido.
-   Ter botão principal de entrar com destaque rosa antigo.
-   Exibir mensagens de erro próximas aos campos.
-   Oferecer opção de mostrar/ocultar senha.
-   Evitar elementos decorativos que atrapalhem o acesso.

### 4.2 Dashboard --- Visão geral

O dashboard deve priorizar as informações necessárias para começar o
dia.

Apresentar:

-   Saudação e identificação do ateliê.
-   Data atual.
-   Quantidade de atendimentos do dia.
-   Próximos agendamentos.
-   Solicitações aguardando confirmação.
-   Atendimentos concluídos e cancelados, quando relevante.
-   Ação rápida para adicionar agendamento.
-   Acesso direto à agenda e aos clientes.

Os indicadores devem utilizar cartões simples, sem excesso de cores,
sombras ou elementos decorativos.

### 4.3 Agenda

A agenda é uma das telas mais importantes do sistema.

Deve:

-   Permitir visualizar os compromissos por dia, semana e mês.
-   Destacar visualmente o dia atual.
-   Diferenciar horários livres, ocupados e bloqueados.
-   Apresentar horário, nome do cliente e serviço de forma legível.
-   Permitir abrir os detalhes de um agendamento.
-   Oferecer ação para criar um agendamento manual.
-   Permitir navegar entre datas.
-   Apresentar uma legenda para os estados da agenda.

Não utilizar somente cores para diferenciar estados. Combinar cor com
texto, ícone ou rótulo.

### 4.4 Detalhes do agendamento

Apresentar em uma visualização organizada:

-   Nome e telefone do cliente.
-   Data e horário.
-   Serviço solicitado.
-   Descrição enviada pelo cliente.
-   Fotos recebidas, quando existirem.
-   Tipo de visita: avaliação ou execução.
-   Origem do agendamento: WhatsApp, Web ou Mobile.
-   Status atual.
-   Observações internas.

Disponibilizar ações de acordo com as permissões:

-   Confirmar.
-   Editar.
-   Remarcar.
-   Cancelar.
-   Marcar como concluído.

Ações destrutivas devem solicitar confirmação antes de serem executadas.

### 4.5 Clientes

A tela de clientes deve:

-   Exibir lista organizada e pesquisável.
-   Permitir pesquisar por nome ou telefone.
-   Mostrar nome e telefone sem excesso de informação.
-   Permitir abrir o perfil do cliente.
-   Exibir histórico de atendimentos.
-   Permitir consultar observações.
-   Apresentar ação para cadastrar novo cliente.

### 4.6 Serviços

A tela de serviços deve:

-   Exibir os serviços cadastrados.
-   Mostrar nome, descrição e duração estimada, quando disponíveis.
-   Permitir cadastrar, editar e desativar serviços.
-   Não exibir preços fictícios ou não cadastrados.

### 4.7 Disponibilidade e bloqueios

A interface deve permitir:

-   Configurar dias e horários de atendimento.
-   Definir intervalos.
-   Bloquear períodos ou dias inteiros.
-   Informar o motivo do bloqueio.
-   Visualizar os bloqueios na agenda.
-   Editar ou remover bloqueios, respeitando as permissões.

------------------------------------------------------------------------

## 5. Requisitos específicos do Mobile

O aplicativo será desenvolvido com React Native + Expo.

A experiência Mobile deve ser pensada para uso com uma mão sempre que
possível.

### Navegação principal sugerida

Utilizar navegação inferior com as áreas:

1.  Início.
2.  Agenda.
3.  Clientes.
4.  Serviços.
5.  Perfil/Configurações.

### Regras para telas Mobile

-   Botões com área de toque confortável.
-   Campos e seletores adaptados ao teclado do celular.
-   Agenda com visualização adequada a telas menores.
-   Formulários curtos e divididos em etapas quando necessário.
-   Feedback visual após salvar, editar ou cancelar.
-   Estados de carregamento e erro.
-   Confirmação para ações importantes.
-   Respeitar áreas seguras da tela e diferentes tamanhos de
    dispositivo.

Notificações Push devem manter o padrão visual da marca, mas sua
implementação e regras de envio pertencem à especificação funcional.

------------------------------------------------------------------------

## 6. Requisitos específicos do Web

O painel Web será desenvolvido com React + TypeScript + Vite.

### Layout sugerido

-   Menu lateral com identidade do Ateliê da Dona Rosa.
-   Área principal para conteúdo.
-   Cabeçalho com título da página e ações relevantes.
-   Dashboard com indicadores e próximos atendimentos.
-   Agenda com espaço suficiente para leitura dos horários.
-   Layout responsivo para telas menores.

No desktop, priorizar produtividade e visualização ampla. Em
dispositivos menores, adaptar menu e tabelas sem comprometer as
informações essenciais.

------------------------------------------------------------------------

## 7. Componentes e design system

Criar componentes reutilizáveis para manter consistência entre as telas.

Componentes sugeridos:

-   `Button`
-   `IconButton`
-   `Input`
-   `Select`
-   `Textarea`
-   `Card`
-   `Badge`
-   `Modal`
-   `ConfirmDialog`
-   `Calendar`
-   `AppointmentCard`
-   `CustomerCard`
-   `EmptyState`
-   `LoadingState`
-   `ErrorState`
-   `PageHeader`
-   `Navigation`

Definir tokens compartilhados para:

-   Cores.
-   Tipografia.
-   Espaçamentos.
-   Raios de borda.
-   Sombras.
-   Tamanhos de controles.
-   Estados de interação.

Web e Mobile podem ter implementações específicas dos componentes, mas
devem preservar a mesma linguagem visual.

------------------------------------------------------------------------

## 8. Estados da interface

Todas as telas que carregam dados devem prever:

-   **Carregando:** indicar que os dados estão sendo buscados.
-   **Vazio:** explicar quando ainda não existem registros e orientar a
    próxima ação.
-   **Erro:** informar que não foi possível carregar ou salvar e
    oferecer uma ação segura para tentar novamente.
-   **Sucesso:** confirmar a conclusão da ação.
-   **Sem conexão:** informar quando não for possível comunicar com o
    backend.

Não apresentar dados fictícios como se fossem registros reais. Dados de
demonstração devem ser identificados claramente.

## 9. Acessibilidade e contraste

-   Garantir contraste adequado entre texto e fundo.
-   Não utilizar rosa claro como cor de texto sobre fundo branco.
-   Manter tamanho de fonte confortável.
-   Não depender exclusivamente de cores para indicar status.
-   Utilizar rótulos visíveis nos campos.
-   Fornecer nomes acessíveis para ícones e controles.
-   Garantir foco visível e navegação por teclado no Web.
-   Respeitar configurações de tamanho de texto do dispositivo sempre
    que possível.

## 10. Escopo e limites do redesign

Esta especificação trata da identidade visual, organização das telas,
componentes e experiência de uso.

Não faz parte deste escopo:

-   Alterar regras de agendamento.
-   Alterar estrutura de planilhas ou dados.
-   Modificar a integração com WhatsApp.
-   Modificar autenticação ou permissões.
-   Criar funcionalidades de negócio não previstas na especificação
    principal.
-   Alterar contratos da API sem necessidade aprovada.

Se o redesign revelar uma necessidade funcional nova, registrar a
proposta na especificação funcional principal antes de implementá-la.

## 11. Processo de implementação

O redesign deve ser feito de forma incremental:

1.  Inspecionar as telas e componentes existentes.
2.  Identificar o que pode ser reutilizado.
3.  Definir tokens e componentes visuais.
4.  Remodelar primeiro a estrutura geral e a navegação.
5.  Atualizar o dashboard.
6.  Atualizar agenda e detalhes de agendamento.
7.  Atualizar clientes e serviços.
8.  Aplicar o mesmo design system ao Mobile.
9.  Validar responsividade e acessibilidade.
10. Revisar consistência visual entre Web e Mobile.

Não reescrever toda a aplicação apenas para alterar o visual. Preferir
mudanças graduais e preservar o comportamento existente.

## 12. TDD e testes de interface

Aplicar TDD também nas mudanças que alterarem comportamento ou
interação.

-   Antes de modificar uma interação, criar ou atualizar o teste que
    descreve o comportamento esperado.
-   Validar formulários, navegação, estados de carregamento, erros e
    confirmações.
-   Testar que o redesign não removeu ações existentes.
-   Validar agenda em diferentes tamanhos de tela.
-   Testar navegação por teclado no Web.
-   Testar áreas de toque e navegação no Mobile.
-   Manter testes de regras de negócio existentes passando.

Mudanças puramente visuais devem ser verificadas por revisão visual e,
quando adequado, testes de regressão visual. Não criar testes frágeis
que dependam de detalhes irrelevantes de implementação.

## 13. Critérios de aceite

-   [ ] O nome Ateliê da Dona Rosa aparece corretamente nas áreas de
    identidade da aplicação.
-   [ ] A identidade visual utiliza rosas como inspiração sem excesso de
    elementos florais.
-   [ ] A paleta mantém contraste e legibilidade.
-   [ ] Web e Mobile apresentam identidade visual consistente.
-   [ ] Dashboard prioriza os atendimentos e ações do dia.
-   [ ] Agenda diferencia horários livres, ocupados e bloqueados.
-   [ ] Clientes e serviços possuem telas organizadas e pesquisáveis
    quando aplicável.
-   [ ] Formulários apresentam rótulos e mensagens de validação.
-   [ ] Todas as telas possuem estados de carregamento, vazio e erro
    quando necessário.
-   [ ] O redesign preserva as funcionalidades existentes.
-   [ ] O layout Web funciona em desktop, tablet e celular.
-   [ ] O aplicativo funciona em diferentes dimensões de tela.
-   [ ] Testes relevantes passam.
-   [ ] Não existem dados fictícios apresentados como dados reais.

## 14. Orientação para agentes de programação

Antes de implementar uma mudança visual:

1.  Ler `AGENTS.md`.
2.  Consultar esta especificação.
3.  Inspecionar os componentes e telas existentes.
4.  Identificar se a alteração é visual ou funcional.
5.  Preservar regras de negócio e contratos da API.
6.  Aplicar os tokens e componentes compartilhados.
7.  Seguir TDD quando houver alteração de comportamento.
8.  Validar visualmente em Web e Mobile.
9.  Informar arquivos alterados, testes executados e limitações.

A direção visual deve comunicar que o sistema pertence ao **Ateliê da
Dona Rosa**: um ateliê acolhedor, cuidadoso e profissional, com
inspiração nas rosas e foco em uma experiência simples para administrar
os atendimentos.
