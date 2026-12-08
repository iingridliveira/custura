import { DadosInvalidosError } from '../../common/erros';
import { RelogioFixo } from '../../common/relogio';
import {
  AgendamentosEmMemoria,
  BloqueiosEmMemoria,
  ConfiguracoesEmMemoria,
  ExpedientesEmMemoria,
  HorariosEspeciaisEmMemoria,
  ServicosEmMemoria,
} from '../../storage/memoria/repositorios-em-memoria';
import { ServicesService } from '../services/services.service';
import { AvailabilityService } from './availability.service';

describe('AvailabilityService — semana padrão', () => {
  let agenda: AvailabilityService;

  beforeEach(() => {
    agenda = new AvailabilityService(
      new ExpedientesEmMemoria(),
      new HorariosEspeciaisEmMemoria(),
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
      new HorariosEspeciaisEmMemoria(),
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

describe('AvailabilityService — horário especial e situação dos dias', () => {
  let agenda: AvailabilityService;

  beforeEach(async () => {
    // Agora: quinta 03/12/2026, 10:00 em Fortaleza.
    agenda = new AvailabilityService(
      new ExpedientesEmMemoria(),
      new HorariosEspeciaisEmMemoria(),
      new BloqueiosEmMemoria(),
      new ConfiguracoesEmMemoria(),
      new AgendamentosEmMemoria(),
      new ServicesService(new ServicosEmMemoria()),
      new RelogioFixo('2026-12-03T13:00:00Z'),
    );
    for (const diaSemana of [1, 2]) {
      await agenda.salvarExpediente({
        diaSemana,
        horaInicio: '08:00',
        horaFim: '12:00',
      });
    }
  });

  it('PUT substitui as faixas especiais anteriores da data', async () => {
    await agenda.substituirHorariosDoDia('2026-12-12', [
      { horaInicio: '09:00', horaFim: '13:00' },
    ]);
    await agenda.substituirHorariosDoDia('2026-12-12', [
      { horaInicio: '14:00', horaFim: '16:00' },
      { horaInicio: '08:00', horaFim: '10:00' },
    ]);
    const [dia] = await agenda.dias('2026-12-12', '2026-12-12');
    expect(dia).toEqual({
      data: '2026-12-12',
      situacao: 'especial',
      faixas: [
        { horaInicio: '08:00', horaFim: '10:00' },
        { horaInicio: '14:00', horaFim: '16:00' },
      ],
      bloqueios: [],
    });
  });

  it('não mexe nas faixas especiais de outras datas', async () => {
    await agenda.substituirHorariosDoDia('2026-12-12', [
      { horaInicio: '09:00', horaFim: '13:00' },
    ]);
    await agenda.substituirHorariosDoDia('2026-12-13', [
      { horaInicio: '09:00', horaFim: '11:00' },
    ]);
    await agenda.removerHorariosDoDia('2026-12-13');
    const dias = await agenda.dias('2026-12-12', '2026-12-13');
    expect(dias.map((d) => d.situacao)).toEqual(['especial', 'fechado']);
  });

  it('DELETE volta a data ao padrão', async () => {
    await agenda.substituirHorariosDoDia('2026-12-07', [
      { horaInicio: '14:00', horaFim: '16:00' },
    ]);
    await agenda.removerHorariosDoDia('2026-12-07');
    const [dia] = await agenda.dias('2026-12-07', '2026-12-07');
    expect(dia).toEqual(
      expect.objectContaining({
        situacao: 'padrao',
        faixas: [{ horaInicio: '08:00', horaFim: '12:00' }],
      }),
    );
  });

  it('recusa lista vazia, faixa invertida, faixas sobrepostas e data passada', async () => {
    await expect(
      agenda.substituirHorariosDoDia('2026-12-12', []),
    ).rejects.toThrow(
      new DadosInvalidosError(
        'Informe ao menos uma faixa. Para fechar o dia, use um bloqueio.',
      ),
    );
    await expect(
      agenda.substituirHorariosDoDia('2026-12-12', [
        { horaInicio: '13:00', horaFim: '09:00' },
      ]),
    ).rejects.toThrow(
      new DadosInvalidosError('O início da faixa precisa ser antes do fim.'),
    );
    await expect(
      agenda.substituirHorariosDoDia('2026-12-12', [
        { horaInicio: '08:00', horaFim: '12:00' },
        { horaInicio: '11:00', horaFim: '13:00' },
      ]),
    ).rejects.toThrow(
      new DadosInvalidosError(
        'Essa faixa se sobrepõe a outra do mesmo dia (08:00–12:00).',
      ),
    );
    await expect(
      agenda.substituirHorariosDoDia('2026-12-02', [
        { horaInicio: '09:00', horaFim: '13:00' },
      ]),
    ).rejects.toThrow(
      new DadosInvalidosError(
        'Não dá para mudar o horário de uma data que já passou.',
      ),
    );
    expect((await agenda.dias('2026-12-12', '2026-12-12'))[0].situacao).toBe(
      'fechado',
    );
  });

  it('aceita mudar o horário de hoje', async () => {
    await expect(
      agenda.substituirHorariosDoDia('2026-12-03', [
        { horaInicio: '14:00', horaFim: '16:00' },
      ]),
    ).resolves.toHaveLength(1);
  });

  it('dá a situação de cada dia: padrão, especial e fechado', async () => {
    const folga = await agenda.criarBloqueio({
      data: '2026-12-08',
      diaInteiro: true,
      motivo: 'Folga',
    });
    const medico = await agenda.criarBloqueio({
      data: '2026-12-07',
      horaInicio: '09:00',
      horaFim: '10:00',
    });
    await agenda.substituirHorariosDoDia('2026-12-12', [
      { horaInicio: '09:00', horaFim: '13:00' },
    ]);
    const dias = await agenda.dias('2026-12-07', '2026-12-13');
    expect(dias.map((d) => [d.data, d.situacao])).toEqual([
      ['2026-12-07', 'padrao'],
      ['2026-12-08', 'fechado'],
      ['2026-12-09', 'fechado'],
      ['2026-12-10', 'fechado'],
      ['2026-12-11', 'fechado'],
      ['2026-12-12', 'especial'],
      ['2026-12-13', 'fechado'],
    ]);
    expect(dias[0]).toEqual({
      data: '2026-12-07',
      situacao: 'padrao',
      faixas: [{ horaInicio: '08:00', horaFim: '12:00' }],
      bloqueios: [medico],
    });
    expect(dias[1]).toEqual({
      data: '2026-12-08',
      situacao: 'fechado',
      faixas: [],
      bloqueios: [folga],
    });
  });

  it('um período deixa todos os seus dias fechados', async () => {
    const ferias = await agenda.criarBloqueio({
      data: '2026-12-14',
      dataFim: '2026-12-15',
    });
    const dias = await agenda.dias('2026-12-14', '2026-12-15');
    expect(dias).toEqual([
      {
        data: '2026-12-14',
        situacao: 'fechado',
        faixas: [],
        bloqueios: [ferias],
      },
      {
        data: '2026-12-15',
        situacao: 'fechado',
        faixas: [],
        bloqueios: [ferias],
      },
    ]);
  });

  it('recusa consulta de mais de 62 dias ou invertida', async () => {
    await expect(agenda.dias('2026-12-01', '2027-01-31')).resolves.toHaveLength(
      62,
    );
    await expect(agenda.dias('2026-12-01', '2027-02-01')).rejects.toThrow(
      new DadosInvalidosError('Consulte no máximo 62 dias de cada vez.'),
    );
    await expect(agenda.dias('2026-12-10', '2026-12-09')).rejects.toThrow(
      new DadosInvalidosError('A data final não pode ser antes da inicial.'),
    );
  });
});

describe('AvailabilityService — dias com horário livre', () => {
  let agenda: AvailabilityService;
  let servicoId: string;
  let expedientes: ExpedientesEmMemoria;

  beforeEach(async () => {
    const servicos = new ServicesService(new ServicosEmMemoria());
    expedientes = new ExpedientesEmMemoria();
    agenda = new AvailabilityService(
      expedientes,
      new HorariosEspeciaisEmMemoria(),
      new BloqueiosEmMemoria(),
      new ConfiguracoesEmMemoria(),
      new AgendamentosEmMemoria(),
      servicos,
      new RelogioFixo('2026-12-03T13:00:00Z'),
    );
    servicoId = (await servicos.criar({ nome: 'Barra', duracaoEstimada: 60 }))
      .id;
    await agenda.atualizarConfiguracoes({ passoMin: 60 });
    await agenda.salvarExpediente({
      diaSemana: 1,
      horaInicio: '08:00',
      horaFim: '10:00',
    });
    await agenda.substituirHorariosDoDia('2026-12-12', [
      { horaInicio: '09:00', horaFim: '10:00' },
    ]);
    await agenda.criarBloqueio({ data: '2026-12-14', diaInteiro: true });
  });

  it('devolve só os dias com algum horário livre, com os horários de cada um', async () => {
    expect(
      await agenda.diasComHorarioLivre('2026-12-03', '2026-12-21', servicoId),
    ).toEqual([
      { data: '2026-12-07', horarios: ['08:00', '09:00'] },
      { data: '2026-12-12', horarios: ['09:00'] },
      { data: '2026-12-21', horarios: ['08:00', '09:00'] },
    ]);
  });

  it('lê os repositórios uma vez só, não uma vez por dia', async () => {
    const listar = jest.spyOn(expedientes, 'listar');
    await agenda.diasComHorarioLivre('2026-12-03', '2026-12-31', servicoId);
    expect(listar).toHaveBeenCalledTimes(1);
  });

  it('recusa intervalo invertido', async () => {
    await expect(
      agenda.diasComHorarioLivre('2026-12-10', '2026-12-09', servicoId),
    ).rejects.toThrow(
      new DadosInvalidosError('A data final não pode ser antes da inicial.'),
    );
  });
});

describe('AvailabilityService — configurações', () => {
  let agenda: AvailabilityService;

  beforeEach(() => {
    agenda = new AvailabilityService(
      new ExpedientesEmMemoria(),
      new HorariosEspeciaisEmMemoria(),
      new BloqueiosEmMemoria(),
      new ConfiguracoesEmMemoria(),
      new AgendamentosEmMemoria(),
      new ServicesService(new ServicosEmMemoria()),
      new RelogioFixo('2026-12-03T13:00:00Z'),
    );
  });

  it('começa com o robô do WhatsApp atendendo e deixa pausar', async () => {
    expect((await agenda.obterConfiguracoes()).roboAtivo).toBe(true);
    await agenda.atualizarConfiguracoes({ roboAtivo: false });
    expect((await agenda.obterConfiguracoes()).roboAtivo).toBe(false);
  });

  it('recusa pausa do robô que não seja verdadeiro ou falso', async () => {
    await expect(
      agenda.atualizarConfiguracoes({ roboAtivo: 'não' as unknown as boolean }),
    ).rejects.toThrow(DadosInvalidosError);
  });
});
