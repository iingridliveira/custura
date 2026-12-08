import type { Agendamento, Bloqueio, DiaDaAgenda } from '@/api/tipos';
import {
  acoesDoDia,
  agendamentosForaDasFaixas,
  datasQueNaoSeguemOPadrao,
  descreverSituacao,
  janelasDeConsulta,
  periodoDoDia,
} from './dia';

const HOJE = '2026-12-03';

const ferias: Bloqueio = {
  id: 'b1',
  data: '2026-12-22',
  dataFim: '2027-01-05',
  motivo: 'Férias',
  diaInteiro: true,
};
const folga: Bloqueio = { id: 'b2', data: '2026-12-08', dataFim: '2026-12-08', motivo: 'Folga', diaInteiro: true };
const medico: Bloqueio = {
  id: 'b3',
  data: '2026-12-07',
  dataFim: '2026-12-07',
  horaInicio: '09:00',
  horaFim: '10:00',
  motivo: '',
  diaInteiro: false,
};

const dia = (extra: Partial<DiaDaAgenda>): DiaDaAgenda => ({
  data: '2026-12-07',
  situacao: 'padrao',
  faixas: [{ horaInicio: '08:00', horaFim: '12:00' }],
  bloqueios: [],
  ...extra,
});

function agendamento(horaInicio: string, horaFim: string, extra: Partial<Agendamento> = {}): Agendamento {
  return {
    id: horaInicio,
    clienteId: 'c1',
    data: '2026-12-07',
    horaInicio,
    horaFim,
    servicoId: 's1',
    servico: 'Barra de calça',
    descricao: '',
    tipoVisita: 'execucao',
    status: 'confirmado',
    origem: 'web',
    observacoes: '',
    criadoEm: '2026-12-01T10:00:00Z',
    ...extra,
  };
}

describe('situação do dia', () => {
  it('descreve padrão, especial e os jeitos de estar fechado', () => {
    expect(
      descreverSituacao(
        dia({
          faixas: [
            { horaInicio: '08:00', horaFim: '12:00' },
            { horaInicio: '14:00', horaFim: '18:00' },
          ],
        }),
      ),
    ).toBe('Seguindo o padrão: 08:00–12:00 e 14:00–18:00');
    expect(descreverSituacao(dia({ situacao: 'especial' }))).toBe('Horário especial: 08:00–12:00');
    expect(descreverSituacao(dia({ situacao: 'fechado', faixas: [], bloqueios: [ferias] }))).toBe(
      'Faz parte de Férias (22/12 a 05/01)',
    );
    expect(descreverSituacao(dia({ situacao: 'fechado', faixas: [], bloqueios: [folga] }))).toBe(
      'Fechado: Folga',
    );
    expect(descreverSituacao(dia({ situacao: 'fechado', faixas: [] }))).toBe(
      'Fechado: sem horário de atendimento neste dia',
    );
  });

  it('acha o período que cobre o dia', () => {
    expect(periodoDoDia(dia({ bloqueios: [medico, ferias] }))).toBe(ferias);
    expect(periodoDoDia(dia({ bloqueios: [folga] }))).toBeUndefined();
  });

  it('num dia padrão futuro, oferece mudar só este dia e fechar', () => {
    expect(acoesDoDia(dia({}), HOJE)).toEqual(['mudar', 'fechar']);
  });

  it('num dia especial, oferece também voltar ao padrão', () => {
    expect(acoesDoDia(dia({ situacao: 'especial' }), HOJE)).toEqual(['mudar', 'voltar', 'fechar']);
  });

  it('num dia sem horário, oferece abrir (mudar só este dia)', () => {
    expect(acoesDoDia(dia({ situacao: 'fechado', faixas: [] }), HOJE)).toEqual(['mudar']);
  });

  it('num dia fechado só por bloqueio dele, oferece reabrir', () => {
    expect(acoesDoDia(dia({ situacao: 'fechado', faixas: [], bloqueios: [folga] }), HOJE)).toEqual([
      'mudar',
      'reabrir',
    ]);
  });

  it('num dia dentro de um período, só oferece ver o período', () => {
    expect(acoesDoDia(dia({ situacao: 'fechado', faixas: [], bloqueios: [ferias] }), HOJE)).toEqual(['periodo']);
  });

  it('num dia que já passou, não oferece nada', () => {
    expect(acoesDoDia(dia({ data: '2026-12-01' }), HOJE)).toEqual([]);
  });
});

describe('agendamentosForaDasFaixas', () => {
  it('lista os ativos da data que não cabem em nenhuma faixa nova', () => {
    const lista = [
      agendamento('08:00', '09:00'),
      agendamento('11:00', '12:00', { status: 'solicitado' }),
      agendamento('14:00', '15:00'),
      agendamento('10:00', '11:00', { status: 'cancelado' }),
      agendamento('09:00', '10:00', { data: '2026-12-14' }),
    ];
    const fora = agendamentosForaDasFaixas(lista, '2026-12-07', [
      { horaInicio: '08:00', horaFim: '10:00' },
      { horaInicio: '14:00', horaFim: '16:00' },
    ]);
    expect(fora.map((a) => a.id)).toEqual(['11:00']);
  });
});

describe('datasQueNaoSeguemOPadrao', () => {
  it('junta as datas com horário especial e as fechadas por bloqueio de dia inteiro', () => {
    const datas = datasQueNaoSeguemOPadrao([
      dia({ data: '2026-12-07' }),
      dia({ data: '2026-12-08', situacao: 'especial' }),
      dia({ data: '2026-12-09', situacao: 'fechado', faixas: [], bloqueios: [folga] }),
      dia({ data: '2026-12-10', situacao: 'fechado', faixas: [] }),
      dia({ data: '2026-12-11', bloqueios: [medico] }),
    ]);
    expect([...datas].sort()).toEqual(['2026-12-08', '2026-12-09']);
  });
});

describe('janelasDeConsulta', () => {
  it('divide um intervalo longo em pedaços de até 62 dias', () => {
    expect(janelasDeConsulta('2026-12-01', '2026-12-31')).toEqual([['2026-12-01', '2026-12-31']]);
    expect(janelasDeConsulta('2026-12-01', '2027-03-15')).toEqual([
      ['2026-12-01', '2027-01-31'],
      ['2027-02-01', '2027-03-15'],
    ]);
    expect(janelasDeConsulta('2026-12-10', '2026-12-09')).toEqual([]);
  });
});
