import { DadosInvalidosError } from '../../common/erros';
import { RelogioFixo } from '../../common/relogio';
import {
  AgendamentosEmMemoria,
  BloqueiosEmMemoria,
  ConfiguracoesEmMemoria,
  ExpedientesEmMemoria,
  ServicosEmMemoria,
} from '../../storage/memoria/repositorios-em-memoria';
import { ServicesService } from '../services/services.service';
import { AvailabilityService } from './availability.service';

describe('AvailabilityService — semana padrão', () => {
  let agenda: AvailabilityService;

  beforeEach(() => {
    agenda = new AvailabilityService(
      new ExpedientesEmMemoria(),
      new BloqueiosEmMemoria(),
      new ConfiguracoesEmMemoria(),
      new AgendamentosEmMemoria(),
      new ServicesService(new ServicosEmMemoria()),
      new RelogioFixo('2026-12-03T13:00:00Z'),
    );
  });

  const segunda = (horaInicio: string, horaFim: string) => ({
    diaSemana: 1,
    horaInicio,
    horaFim,
  });

  it('aceita várias faixas no mesmo dia, inclusive encostadas', async () => {
    await agenda.salvarExpediente(segunda('08:00', '12:00'));
    await agenda.salvarExpediente(segunda('12:00', '14:00'));
    await agenda.salvarExpediente(segunda('15:00', '18:00'));
    expect(await agenda.listarExpedientes()).toHaveLength(3);
  });

  it('recusa faixa que se sobrepõe a outra do mesmo dia', async () => {
    await agenda.salvarExpediente(segunda('08:00', '12:00'));
    await expect(
      agenda.salvarExpediente(segunda('11:00', '13:00')),
    ).rejects.toThrow(
      new DadosInvalidosError(
        'Essa faixa se sobrepõe a outra do mesmo dia (08:00–12:00).',
      ),
    );
    await expect(
      agenda.salvarExpediente(segunda('07:00', '18:00')),
    ).rejects.toThrow(DadosInvalidosError);
  });

  it('não confunde dias diferentes', async () => {
    await agenda.salvarExpediente(segunda('08:00', '12:00'));
    await agenda.salvarExpediente({
      ...segunda('08:00', '12:00'),
      diaSemana: 2,
    });
    expect(await agenda.listarExpedientes()).toHaveLength(2);
  });

  it('ao editar uma faixa, não a compara com ela mesma', async () => {
    const faixa = await agenda.salvarExpediente(segunda('08:00', '12:00'));
    await agenda.salvarExpediente({
      ...segunda('08:00', '13:00'),
      id: faixa.id,
    });
    expect(await agenda.listarExpedientes()).toEqual([
      expect.objectContaining({ id: faixa.id, horaFim: '13:00' }),
    ]);
  });

  it('ignora faixas desativadas na checagem', async () => {
    await agenda.salvarExpediente({
      ...segunda('08:00', '12:00'),
      ativo: false,
    });
    await agenda.salvarExpediente(segunda('09:00', '11:00'));
    expect(await agenda.listarExpedientes()).toHaveLength(2);
  });
});

describe('AvailabilityService — bloqueios e períodos', () => {
  let agenda: AvailabilityService;
  let agendamentos: AgendamentosEmMemoria;

  beforeEach(() => {
    agendamentos = new AgendamentosEmMemoria();
    agenda = new AvailabilityService(
      new ExpedientesEmMemoria(),
      new BloqueiosEmMemoria(),
      new ConfiguracoesEmMemoria(),
      agendamentos,
      new ServicesService(new ServicosEmMemoria()),
      new RelogioFixo('2026-12-03T13:00:00Z'),
    );
  });

  const ferias = {
    data: '2026-12-22',
    dataFim: '2027-01-05',
    motivo: 'Férias',
  };

  it('bloqueio sem dataFim continua valendo só para a data', async () => {
    const b = await agenda.criarBloqueio({
      data: '2026-12-07',
      horaInicio: '08:00',
      horaFim: '10:00',
    });
    expect(b).toEqual(
      expect.objectContaining({
        data: '2026-12-07',
        dataFim: '2026-12-07',
        diaInteiro: false,
        horaInicio: '08:00',
        horaFim: '10:00',
      }),
    );
  });

  it('cria período de dia inteiro mesmo sem informar diaInteiro', async () => {
    const b = await agenda.criarBloqueio(ferias);
    expect(b).toEqual(expect.objectContaining({ ...ferias, diaInteiro: true }));
    expect(b.horaInicio).toBeUndefined();
  });

  it('recusa dataFim antes de data', async () => {
    await expect(
      agenda.criarBloqueio({ data: '2026-12-22', dataFim: '2026-12-21' }),
    ).rejects.toThrow(
      new DadosInvalidosError(
        'A data de fim não pode ser antes da data de início.',
      ),
    );
  });

  it('recusa período com horas ou com diaInteiro falso', async () => {
    const erro = new DadosInvalidosError(
      'Um período de vários dias é sempre de dia inteiro.',
    );
    await expect(
      agenda.criarBloqueio({
        ...ferias,
        horaInicio: '08:00',
        horaFim: '10:00',
      }),
    ).rejects.toThrow(erro);
    await expect(
      agenda.criarBloqueio({ ...ferias, diaInteiro: false }),
    ).rejects.toThrow(erro);
  });

  it('aceita período de exatamente 90 dias e recusa 91', async () => {
    // 01/01 a 31/03/2027: 90 dias contando o primeiro e o último.
    await expect(
      agenda.criarBloqueio({ data: '2027-01-01', dataFim: '2027-03-31' }),
    ).resolves.toEqual(expect.objectContaining({ dataFim: '2027-03-31' }));
    await expect(
      agenda.criarBloqueio({ data: '2027-01-01', dataFim: '2027-04-01' }),
    ).rejects.toThrow(
      new DadosInvalidosError('Um período pode ter no máximo 90 dias.'),
    );
  });

  it('recusa dataFim em formato inválido', async () => {
    await expect(
      agenda.criarBloqueio({ data: '2026-12-22', dataFim: '05/01/2027' }),
    ).rejects.toThrow(DadosInvalidosError);
  });

  it('lista os bloqueios que tocam o intervalo pedido', async () => {
    const periodo = await agenda.criarBloqueio(ferias);
    const depois = await agenda.criarBloqueio({
      data: '2027-01-10',
      diaInteiro: true,
    });
    expect(
      await agenda.listarBloqueios({ de: '2027-01-01', ate: '2027-01-31' }),
    ).toEqual([periodo, depois]);
    expect(
      await agenda.listarBloqueios({ de: '2026-12-01', ate: '2026-12-21' }),
    ).toEqual([]);
  });

  it('não muda o status de agendamentos dentro do período', async () => {
    await agendamentos.salvar({
      id: 'a1',
      clienteId: 'c1',
      data: '2026-12-23',
      horaInicio: '09:00',
      horaFim: '10:00',
      servicoId: 's1',
      servico: 'Barra',
      descricao: '',
      tipoVisita: 'execucao',
      status: 'confirmado',
      origem: 'mobile',
      observacoes: '',
      criadoEm: '2026-12-01T12:00:00Z',
    });
    const periodo = await agenda.criarBloqueio(ferias);
    await agenda.removerBloqueio(periodo.id);
    expect(await agendamentos.buscarPorId('a1')).toEqual(
      expect.objectContaining({ status: 'confirmado' }),
    );
  });
});
