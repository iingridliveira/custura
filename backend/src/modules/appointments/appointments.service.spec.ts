import {
  ConflitoError,
  DadosInvalidosError,
  NaoEncontradoError,
} from '../../common/erros';
import { RelogioFixo } from '../../common/relogio';
import {
  AgendamentosEmMemoria,
  BloqueiosEmMemoria,
  ClientesEmMemoria,
  ConfiguracoesEmMemoria,
  ExpedientesEmMemoria,
  HorariosEspeciaisEmMemoria,
  ServicosEmMemoria,
} from '../../storage/memoria/repositorios-em-memoria';
import { AvailabilityService } from '../availability/availability.service';
import { CustomersService } from '../customers/customers.service';
import { ServicesService } from '../services/services.service';
import { AppointmentsService, NovoAgendamento } from './appointments.service';

// Agora: quinta 2026-12-03, 10:00 em Fortaleza. Expediente: segundas 08:00–12:00.
const SEGUNDA = '2026-12-07';

describe('AppointmentsService', () => {
  let agendamentos: AppointmentsService;
  let disponibilidade: AvailabilityService;
  let repo: AgendamentosEmMemoria;
  let clienteId: string;
  let barraId: string;

  beforeEach(async () => {
    const relogio = new RelogioFixo('2026-12-03T13:00:00Z');
    const clientes = new CustomersService(new ClientesEmMemoria(), relogio);
    const servicos = new ServicesService(new ServicosEmMemoria());
    repo = new AgendamentosEmMemoria();
    disponibilidade = new AvailabilityService(
      new ExpedientesEmMemoria(),
      new HorariosEspeciaisEmMemoria(),
      new BloqueiosEmMemoria(),
      new ConfiguracoesEmMemoria(),
      repo,
      servicos,
      relogio,
    );
    agendamentos = new AppointmentsService(
      repo,
      clientes,
      servicos,
      disponibilidade,
      relogio,
    );

    await disponibilidade.salvarExpediente({
      diaSemana: 1,
      horaInicio: '08:00',
      horaFim: '12:00',
    });
    await disponibilidade.atualizarConfiguracoes({ passoMin: 60 });
    clienteId = (
      await clientes.cadastrar({ nome: 'Ana', telefone: '85999998888' })
    ).id;
    barraId = (
      await servicos.criar({ nome: 'Barra de calça', duracaoEstimada: 60 })
    ).id;
  });

  const pedido = (extra: Partial<NovoAgendamento> = {}): NovoAgendamento => ({
    clienteId,
    data: SEGUNDA,
    horaInicio: '09:00',
    servicoId: barraId,
    descricao: 'calça jeans, subir 3 cm',
    tipoVisita: 'execucao',
    ...extra,
  });

  describe('criar', () => {
    it('registra o agendamento com hora final pela duração do serviço e a origem', async () => {
      const a = await agendamentos.criar(pedido(), 'whatsapp');
      expect(a).toMatchObject({
        clienteId,
        data: SEGUNDA,
        horaInicio: '09:00',
        horaFim: '10:00',
        servicoId: barraId,
        servico: 'Barra de calça',
        tipoVisita: 'execucao',
        origem: 'whatsapp',
        status: 'solicitado',
        criadoEm: '2026-12-03T13:00:00.000Z',
      });
      expect(await repo.buscarPorId(a.id)).toEqual(a);
    });

    it('agendamento manual da costureira (Web ou Mobile) já nasce confirmado', async () => {
      expect((await agendamentos.criar(pedido(), 'web')).status).toBe(
        'confirmado',
      );
      expect(
        (await agendamentos.criar(pedido({ horaInicio: '10:00' }), 'mobile'))
          .status,
      ).toBe('confirmado');
    });

    it.each([
      ['data', { data: undefined }],
      ['horário', { horaInicio: undefined }],
      ['serviço', { servicoId: undefined }],
      ['tipo de visita', { tipoVisita: 'consulta' }],
      ['data em formato errado', { data: '07/12/2026' }],
    ])('não registra sem %s válido', async (_campo, extra) => {
      await expect(
        agendamentos.criar(pedido(extra as Partial<NovoAgendamento>), 'web'),
      ).rejects.toThrow(DadosInvalidosError);
      expect(await repo.listar()).toHaveLength(0);
    });

    it('rejeita origem desconhecida', async () => {
      await expect(
        agendamentos.criar(pedido(), 'telefone' as never),
      ).rejects.toThrow(DadosInvalidosError);
    });

    it('rejeita cliente ou serviço inexistente', async () => {
      await expect(
        agendamentos.criar(pedido({ clienteId: 'x' }), 'web'),
      ).rejects.toThrow(NaoEncontradoError);
      await expect(
        agendamentos.criar(pedido({ servicoId: 'x' }), 'web'),
      ).rejects.toThrow(NaoEncontradoError);
    });

    it('impede conflito com outro agendamento', async () => {
      await agendamentos.criar(pedido(), 'web');
      await expect(
        agendamentos.criar(pedido({ horaInicio: '09:30' }), 'whatsapp'),
      ).rejects.toThrow(ConflitoError);
    });

    it('respeita bloqueios criados pela costureira', async () => {
      await disponibilidade.criarBloqueio({
        data: SEGUNDA,
        motivo: 'folga',
        diaInteiro: true,
      });
      await expect(agendamentos.criar(pedido(), 'whatsapp')).rejects.toThrow(
        ConflitoError,
      );
    });

    it('impede que duas reservas simultâneas peguem o mesmo horário', async () => {
      const resultados = await Promise.allSettled([
        agendamentos.criar(pedido(), 'whatsapp'),
        agendamentos.criar(pedido(), 'web'),
      ]);
      expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(
        1,
      );
      expect(resultados.filter((r) => r.status === 'rejected')).toHaveLength(1);
      expect(await repo.listar()).toHaveLength(1);
    });

    it('respeita os tipos de visita que a costureira deixou disponíveis', async () => {
      await disponibilidade.atualizarConfiguracoes({
        tiposVisitaDisponiveis: ['avaliacao'],
      });
      await expect(agendamentos.criar(pedido(), 'whatsapp')).rejects.toThrow(
        DadosInvalidosError,
      );
    });

    it('não confirma a operação se a gravação falhar', async () => {
      jest
        .spyOn(repo, 'salvar')
        .mockRejectedValueOnce(new Error('Sheets fora do ar'));
      await expect(agendamentos.criar(pedido(), 'whatsapp')).rejects.toThrow(
        'Sheets fora do ar',
      );
    });
  });

  describe('cancelar', () => {
    it('muda o status para cancelado sem apagar o histórico e libera o horário', async () => {
      const a = await agendamentos.criar(pedido(), 'whatsapp');
      const cancelado = await agendamentos.cancelar(a.id);
      expect(cancelado.status).toBe('cancelado');
      expect(await repo.buscarPorId(a.id)).toMatchObject({
        status: 'cancelado',
      });
      expect(await disponibilidade.horariosLivres(SEGUNDA, barraId)).toContain(
        '09:00',
      );
    });

    it('não cancela atendimento concluído', async () => {
      const a = await agendamentos.criar(pedido(), 'web');
      await agendamentos.alterarStatus(a.id, 'concluido');
      await expect(agendamentos.cancelar(a.id)).rejects.toThrow(ConflitoError);
    });
  });

  describe('remarcar', () => {
    it('move para um horário disponível', async () => {
      const a = await agendamentos.criar(pedido(), 'whatsapp');
      const r = await agendamentos.remarcar(a.id, {
        data: SEGUNDA,
        horaInicio: '09:30',
      });
      expect(r).toMatchObject({ horaInicio: '09:30', horaFim: '10:30' });
    });

    it('não move para horário ocupado', async () => {
      const a = await agendamentos.criar(pedido(), 'whatsapp');
      await agendamentos.criar(pedido({ horaInicio: '11:00' }), 'web');
      await expect(
        agendamentos.remarcar(a.id, { data: SEGUNDA, horaInicio: '10:30' }),
      ).rejects.toThrow(ConflitoError);
      expect((await repo.buscarPorId(a.id))?.horaInicio).toBe('09:00');
    });

    it('não remarca agendamento cancelado', async () => {
      const a = await agendamentos.criar(pedido(), 'whatsapp');
      await agendamentos.cancelar(a.id);
      await expect(
        agendamentos.remarcar(a.id, { data: SEGUNDA, horaInicio: '10:00' }),
      ).rejects.toThrow(ConflitoError);
    });
  });

  describe('status, observações e consultas', () => {
    it('reativar um cancelado exige que o horário ainda esteja livre', async () => {
      const a = await agendamentos.criar(pedido(), 'whatsapp');
      await agendamentos.cancelar(a.id);
      await agendamentos.criar(pedido(), 'web');
      await expect(
        agendamentos.alterarStatus(a.id, 'confirmado'),
      ).rejects.toThrow(ConflitoError);
    });

    it('rejeita status desconhecido', async () => {
      const a = await agendamentos.criar(pedido(), 'web');
      await expect(
        agendamentos.alterarStatus(a.id, 'pago' as never),
      ).rejects.toThrow(DadosInvalidosError);
    });

    it('guarda observações da costureira', async () => {
      const a = await agendamentos.criar(pedido(), 'web');
      const r = await agendamentos.atualizar(a.id, {
        observacoes: 'trazer linha azul',
      });
      expect(r.observacoes).toBe('trazer linha azul');
    });

    it('lista a agenda de um período em ordem cronológica', async () => {
      await agendamentos.criar(pedido({ horaInicio: '11:00' }), 'web');
      await agendamentos.criar(pedido({ horaInicio: '08:00' }), 'web');
      const lista = await agendamentos.listar({ de: SEGUNDA, ate: SEGUNDA });
      expect(lista.map((a) => a.horaInicio)).toEqual(['08:00', '11:00']);
      expect(
        await agendamentos.listar({ de: '2026-12-08', ate: '2026-12-31' }),
      ).toEqual([]);
    });

    it('mostra o histórico do cliente, inclusive cancelados', async () => {
      const a = await agendamentos.criar(pedido(), 'whatsapp');
      await agendamentos.cancelar(a.id);
      await agendamentos.criar(pedido({ horaInicio: '10:00' }), 'whatsapp');
      expect(await agendamentos.historicoDoCliente(clienteId)).toHaveLength(2);
    });
  });
});
