import { ErroDeArmazenamento } from '../common/erros';
import { RelogioFixo } from '../common/relogio';
import { AppointmentsService } from '../modules/appointments/appointments.service';
import { AvailabilityService } from '../modules/availability/availability.service';
import { CustomersService } from '../modules/customers/customers.service';
import { ServicesService } from '../modules/services/services.service';
import {
  AgendamentosEmMemoria,
  BloqueiosEmMemoria,
  ClientesEmMemoria,
  ConfiguracoesEmMemoria,
  ExpedientesEmMemoria,
  HorariosEspeciaisEmMemoria,
  ServicosEmMemoria,
} from '../storage/memoria/repositorios-em-memoria';
import { AgenteService } from './agente.service';
import { CanalDeMensagens, MensagemRecebida } from './canal';

class CanalFalso extends CanalDeMensagens {
  enviadas: { telefone: string; texto: string }[] = [];

  enviar(telefone: string, texto: string): Promise<void> {
    this.enviadas.push({ telefone, texto });
    return Promise.resolve();
  }
}

// Agora: quinta 03/12/2026, 10:00 em Fortaleza. Atendimento: segundas, 08:00 às 10:00.
const AGORA = '2026-12-03T13:00:00Z';
// O WhatsApp entrega este celular sem o nono dígito.
const ANA = '558599998888';
const NOVA = '5585977776666';

describe('AgenteService (roteiro do WhatsApp)', () => {
  let relogio: RelogioFixo;
  let canal: CanalFalso;
  let agente: AgenteService;
  let clientes: CustomersService;
  let disponibilidade: AvailabilityService;
  let agendamentos: AppointmentsService;
  let repoAgendamentos: AgendamentosEmMemoria;
  let servicos: ServicesService;

  beforeEach(async () => {
    relogio = new RelogioFixo(AGORA);
    canal = new CanalFalso();
    clientes = new CustomersService(new ClientesEmMemoria(), relogio);
    servicos = new ServicesService(new ServicosEmMemoria());
    repoAgendamentos = new AgendamentosEmMemoria();
    disponibilidade = new AvailabilityService(
      new ExpedientesEmMemoria(),
      new HorariosEspeciaisEmMemoria(),
      new BloqueiosEmMemoria(),
      new ConfiguracoesEmMemoria(),
      repoAgendamentos,
      servicos,
      relogio,
    );
    agendamentos = new AppointmentsService(
      repoAgendamentos,
      clientes,
      servicos,
      disponibilidade,
      relogio,
    );
    agente = new AgenteService(
      canal,
      clientes,
      servicos,
      disponibilidade,
      agendamentos,
      relogio,
    );

    await disponibilidade.atualizarConfiguracoes({ passoMin: 60 });
    await disponibilidade.salvarExpediente({
      diaSemana: 1,
      horaInicio: '08:00',
      horaFim: '10:00',
    });
    await servicos.criar({ nome: 'Barra de calça', duracaoEstimada: 60 });
    await servicos.criar({ nome: 'Ajuste de roupa', duracaoEstimada: 60 });
    await clientes.cadastrar({ nome: 'Ana Souza', telefone: '85999998888' });
  });

  /** Envia uma mensagem como a cliente e devolve o que o robô respondeu. */
  async function diz(
    texto: string,
    extra: Partial<MensagemRecebida> = {},
    telefone = ANA,
  ): Promise<string> {
    canal.enviadas = [];
    await agente.receber({ telefone, texto, ...extra });
    return canal.enviadas.map((m) => m.texto).join('\n---\n');
  }

  /** Leva a Ana até a escolha do dia: marcar, barra, descrição, avaliação. */
  async function ateOsDias(): Promise<string> {
    await diz('oi');
    await diz('1');
    await diz('1');
    await diz('Calça jeans, encurtar 3 dedos');
    return diz('1');
  }

  describe('início', () => {
    it('reconhece cliente cadastrada pelo número, mesmo sem o nono dígito', async () => {
      const resposta = await diz('Oi, boa tarde');
      expect(resposta).toContain('Olá, Ana!');
      expect(resposta).toContain('1. Marcar um horário');
      expect(resposta).toContain('2. Ver meus horários');
      expect(resposta).toContain('3. Falar com a Dona Rosa');
      expect(canal.enviadas[0].telefone).toBe(ANA);
    });

    it('pede o nome de quem escreve pela primeira vez e faz o cadastro', async () => {
      expect(await diz('Oi', {}, NOVA)).toContain('Qual é o seu nome?');
      const resposta = await diz('  Bia Lima ', {}, NOVA);
      expect(resposta).toContain('Prazer, Bia!');
      expect(resposta).toContain('1. Marcar um horário');
      expect(await clientes.buscarPorTelefone(NOVA)).toEqual(
        expect.objectContaining({
          nome: 'Bia Lima',
          telefone: '+5585977776666',
        }),
      );
    });

    it('não aceita nome vazio ou só com números', async () => {
      await diz('Oi', {}, NOVA);
      expect(await diz('123', {}, NOVA)).toContain('Qual é o seu nome?');
      expect(await clientes.buscarPorTelefone(NOVA)).toBeNull();
    });
  });

  describe('marcar um horário', () => {
    it('vai do menu até o pedido registrado como solicitado pelo WhatsApp', async () => {
      await diz('oi');
      const listaDeServicos = await diz('1');
      expect(listaDeServicos).toContain('1. Barra de calça');
      expect(listaDeServicos).toContain('2. Ajuste de roupa');
      expect(listaDeServicos).toContain('3. Outro serviço');

      expect(await diz('1')).toContain('Conte em poucas palavras');
      const tipos = await diz('Calça jeans, encurtar 3 dedos');
      expect(tipos).toContain('1. Trazer a peça para a Dona Rosa avaliar');
      expect(tipos).toContain('2. Já fazer o serviço');

      const dias = await diz('1');
      expect(dias).toContain('1. segunda-feira, 7 de dezembro');
      expect(dias).toContain('2. segunda-feira, 14 de dezembro');

      const horarios = await diz('1');
      expect(horarios).toContain('1. 08:00');
      expect(horarios).toContain('2. 09:00');

      const resumo = await diz('2');
      expect(resumo).toContain('Ana Souza · Barra de calça · Avaliação');
      expect(resumo).toContain('segunda-feira, 7 de dezembro, às 09:00');
      expect(resumo).toContain('1. Sim, pode marcar');

      const final = await diz('1');
      expect(final).toContain('Pronto, Ana!');
      expect(final).toContain('A Dona Rosa vai confirmar');

      expect(await repoAgendamentos.listar()).toEqual([
        expect.objectContaining({
          data: '2026-12-07',
          horaInicio: '09:00',
          servico: 'Barra de calça',
          descricao: 'Calça jeans, encurtar 3 dedos',
          tipoVisita: 'avaliacao',
          origem: 'whatsapp',
          status: 'solicitado',
        }),
      ]);
    });

    it('entende a resposta pela palavra da opção, sem acento', async () => {
      await diz('oi');
      expect(await diz('marcar')).toContain('1. Barra de calça');
      expect(await diz('ajuste')).toContain('Conte em poucas palavras');
      await diz('Vestido de festa, apertar a cintura');
      expect(await diz('ja fazer')).toContain('segunda-feira, 7 de dezembro');
    });

    it('com um só tipo de visita aceito, não pergunta o tipo', async () => {
      await disponibilidade.atualizarConfiguracoes({
        tiposVisitaDisponiveis: ['execucao'],
      });
      await diz('oi');
      await diz('1');
      await diz('1');
      expect(await diz('Calça jeans')).toContain('7 de dezembro');
    });

    it('anota na descrição que a cliente mandou foto', async () => {
      await diz('oi');
      await diz('1');
      await diz('1');
      await diz('Essa calça aqui', { temFoto: true });
      await diz('1');
      await diz('1');
      await diz('1');
      await diz('1');
      const [pedido] = await repoAgendamentos.listar();
      expect(pedido.descricao).toBe(
        'Essa calça aqui (enviou foto pelo WhatsApp)',
      );
    });

    it('mostra os dias em páginas de 5, com "ver outros dias"', async () => {
      for (const diaSemana of [2, 3, 4, 5]) {
        await disponibilidade.salvarExpediente({
          diaSemana,
          horaInicio: '14:00',
          horaFim: '15:00',
        });
      }
      // Hoje (quinta) ainda tem 14:00 livre: a antecedência mínima é de 2 horas.
      const dias = await ateOsDias();
      expect(dias).toContain('1. quinta-feira, 3 de dezembro');
      expect(dias).toContain('5. quarta-feira, 9 de dezembro');
      expect(dias).toContain('6. Ver outros dias');
      expect(dias).not.toContain('10 de dezembro');
      expect(await diz('6')).toContain('1. quinta-feira, 10 de dezembro');
    });

    it('voltar para escolher outro horário no resumo mostra os dias de novo', async () => {
      await ateOsDias();
      await diz('1');
      await diz('1');
      expect(await diz('2')).toContain('1. segunda-feira, 7 de dezembro');
      expect(await repoAgendamentos.listar()).toEqual([]);
    });

    it('se o horário foi tomado antes de confirmar, pede outro sem registrar', async () => {
      await ateOsDias();
      await diz('1');
      await diz('1');
      // Enquanto a Ana pensa, a Dona Rosa marca alguém às 08:00.
      const outra = await clientes.cadastrar({
        nome: 'Carla',
        telefone: '85911112222',
      });
      const [barra] = await servicos.listar();
      await agendamentos.criar(
        {
          clienteId: outra.id,
          servicoId: barra.id,
          data: '2026-12-07',
          horaInicio: '08:00',
          tipoVisita: 'avaliacao',
        },
        'mobile',
      );
      const resposta = await diz('1');
      expect(resposta).toContain('esse horário acabou de ser ocupado');
      expect(resposta).toContain('1. segunda-feira, 7 de dezembro');
      expect(await repoAgendamentos.listar()).toHaveLength(1);
    });

    it('sem nenhum horário livre, passa para a Dona Rosa', async () => {
      await disponibilidade.criarBloqueio({
        data: '2026-12-04',
        dataFim: '2027-01-02',
        motivo: 'Férias',
      });
      const resposta = await ateOsDias();
      expect(resposta).toContain('Não encontrei horário livre');
      expect(resposta).toContain('Vou chamar a Dona Rosa');
    });

    it('"Outro serviço" passa para a Dona Rosa', async () => {
      await diz('oi');
      await diz('1');
      expect(await diz('3')).toContain('Vou chamar a Dona Rosa');
    });
  });

  describe('ver meus horários', () => {
    it('lista os próximos pedidos da cliente', async () => {
      await ateOsDias();
      await diz('1');
      await diz('1');
      await diz('1');
      await diz('oi');
      const resposta = await diz('2');
      expect(resposta).toContain(
        'segunda-feira, 7 de dezembro, às 08:00 · Barra de calça (aguardando confirmação)',
      );
    });

    it('avisa quando não há horário marcado', async () => {
      await diz('oi');
      expect(await diz('2')).toContain('Você não tem horário marcado.');
    });
  });

  // Cenários escritos a partir dos critérios de aceite do MVP (spec principal, seção 13).
  describe('Funcionalidade: agendamento pelo WhatsApp respeita a agenda da costureira', () => {
    it('Cenário: horário já ocupado não é oferecido à cliente', async () => {
      // Dado que a Dona Rosa já marcou a Carla na segunda, 7/12, às 08:00
      const carla = await clientes.cadastrar({
        nome: 'Carla',
        telefone: '85911112222',
      });
      const [barra] = await servicos.listar();
      await agendamentos.criar(
        {
          clienteId: carla.id,
          servicoId: barra.id,
          data: '2026-12-07',
          horaInicio: '08:00',
          tipoVisita: 'avaliacao',
        },
        'mobile',
      );

      // Quando a Ana pede os horários de segunda, 7/12, pelo WhatsApp
      await ateOsDias();
      const horarios = await diz('1');

      // Então só o horário das 09:00 é oferecido
      expect(horarios).toContain('1. 09:00');
      expect(horarios).not.toContain('08:00');
    });

    it('Cenário: dia bloqueado não aparece entre os dias livres', async () => {
      // Dado que a Dona Rosa bloqueou a segunda, 7/12
      await disponibilidade.criarBloqueio({
        data: '2026-12-07',
        diaInteiro: true,
        motivo: 'Consulta médica',
      });

      // Quando a Ana chega à escolha do dia pelo WhatsApp
      const dias = await ateOsDias();

      // Então o dia 7/12 não aparece e a próxima segunda é a primeira opção
      expect(dias).not.toContain('7 de dezembro');
      expect(dias).toContain('1. segunda-feira, 14 de dezembro');
    });

    it('Cenário: pedido feito pelo WhatsApp aparece na agenda que o app e o painel usam', async () => {
      // Dado que a Ana confirmou um pedido para segunda, 7/12, às 08:00 pelo WhatsApp
      await ateOsDias();
      await diz('1');
      await diz('1');
      await diz('1');

      // Quando a costureira consulta a agenda do dia 7/12
      const agendaDoDia = await agendamentos.listar({
        de: '2026-12-07',
        ate: '2026-12-07',
      });

      // Então o pedido aparece aguardando confirmação, com origem WhatsApp
      expect(agendaDoDia).toEqual([
        expect.objectContaining({
          horaInicio: '08:00',
          servico: 'Barra de calça',
          status: 'solicitado',
          origem: 'whatsapp',
        }),
      ]);
    });
  });

  describe('cancelar (SPEC-04, 4.5)', () => {
    /** A Ana marca segunda, 7/12, às 08:00 e a conversa volta ao começo. */
    async function marcarUmHorario(): Promise<void> {
      await ateOsDias();
      await diz('1');
      await diz('1');
      await diz('1');
    }

    it('"cancelar" lista os próximos horários e cancela o escolhido sem apagar o registro', async () => {
      await marcarUmHorario();
      const lista = await diz('cancelar');
      expect(lista).toContain('Qual horário você quer cancelar?');
      expect(lista).toContain(
        '1. segunda-feira, 7 de dezembro, às 08:00 · Barra de calça',
      );

      const confirmar = await diz('1');
      expect(confirmar).toContain(
        'Cancelar segunda-feira, 7 de dezembro, às 08:00?',
      );
      expect(confirmar).toContain('1. Sim, cancelar');
      expect(confirmar).toContain('2. Não, manter');

      const final = await diz('1');
      expect(final).toContain(
        'Pronto! Seu horário de segunda-feira, 7 de dezembro, às 08:00 foi cancelado.',
      );
      expect(await repoAgendamentos.listar()).toEqual([
        expect.objectContaining({ horaInicio: '08:00', status: 'cancelado' }),
      ]);
    });

    it('responder "não" na confirmação mantém o horário e volta ao menu', async () => {
      await marcarUmHorario();
      await diz('cancelar');
      await diz('1');
      const resposta = await diz('nao');
      expect(resposta).toContain('Tudo bem, seu horário continua marcado.');
      expect(resposta).toContain('1. Marcar um horário');
      const [pedido] = await repoAgendamentos.listar();
      expect(pedido.status).toBe('solicitado');
    });

    it('sem horário marcado, avisa e mostra o menu', async () => {
      await diz('oi');
      const resposta = await diz('cancelar');
      expect(resposta).toContain('Você não tem horário marcado.');
      expect(resposta).toContain('1. Marcar um horário');
    });

    it('"ver meus horários" ensina a escrever "cancelar"', async () => {
      await marcarUmHorario();
      await diz('oi');
      expect(await diz('2')).toContain('Para cancelar, escreva "cancelar".');
    });
  });

  describe('atendimento humano', () => {
    it('"atendente" a qualquer momento passa para a Dona Rosa e o robô se cala', async () => {
      await diz('oi');
      await diz('1');
      expect(await diz('Atendente')).toContain('Vou chamar a Dona Rosa');
      expect(await diz('quanto custa?')).toBe('');
    });

    it('duas respostas não entendidas seguidas passam para a Dona Rosa', async () => {
      await diz('oi');
      expect(await diz('quanto custa a barra?')).toContain(
        'Não entendi. Responda com o número',
      );
      expect(await diz('e o prazo?')).toContain('Vou chamar a Dona Rosa');
    });

    it('quando a Dona Rosa escreve na conversa, o robô para de responder', async () => {
      await diz('oi');
      agente.donaRosaEscreveu(ANA);
      expect(await diz('1')).toBe('');
    });

    it('volta a responder 12 horas depois', async () => {
      await diz('atendente');
      relogio.ajustar('2026-12-04T00:59:00Z');
      expect(await diz('oi')).toBe('');
      relogio.ajustar('2026-12-04T01:01:00Z');
      expect(await diz('oi')).toContain('Olá, Ana!');
    });
  });

  describe('cuidados', () => {
    it('recomeça a conversa parada por mais de 30 minutos', async () => {
      await diz('oi');
      await diz('1');
      relogio.ajustar('2026-12-03T13:31:00Z');
      const resposta = await diz('1');
      expect(resposta).toContain('Oi de novo! Vamos recomeçar.');
      expect(resposta).toContain('1. Marcar um horário');
    });

    it('"menu" volta ao menu principal', async () => {
      await diz('oi');
      await diz('1');
      expect(await diz('menu')).toContain('1. Marcar um horário');
    });

    it('pede para escrever quando recebe áudio', async () => {
      await diz('oi');
      expect(await diz('', { temAudio: true })).toContain(
        'Ainda não consigo ouvir áudio',
      );
    });

    it('com a planilha fora do ar, responde com segurança e não confirma nada', async () => {
      await ateOsDias();
      await diz('1');
      await diz('1');
      jest
        .spyOn(agendamentos, 'criar')
        .mockRejectedValueOnce(new ErroDeArmazenamento('Planilha fora do ar.'));
      const resposta = await diz('1');
      expect(resposta).toContain('Não consegui registrar agora');
      expect(resposta).not.toContain('Pronto');
      expect(await repoAgendamentos.listar()).toEqual([]);
    });

    it('nunca fala de preço nem de prazo por conta própria', async () => {
      const tudo: string[] = [];
      for (const texto of ['oi', '1', '1', 'Calça', '1', '1', '1', '1']) {
        tudo.push(await diz(texto));
      }
      expect(tudo.join('\n')).not.toMatch(/R\$|preço|valor|prazo|fica pronto/i);
    });
  });
});
