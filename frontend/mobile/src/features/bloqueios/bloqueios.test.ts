import type { Agendamento, Bloqueio } from '@/api/tipos';
import {
  agendamentosAfetados,
  bloqueioCobre,
  detalheDoBloqueio,
  diasDoPeriodo,
  tituloDoBloqueio,
  validarPeriodo,
} from './bloqueios';

const ferias: Bloqueio = {
  id: 'b1',
  data: '2026-12-22',
  dataFim: '2027-01-05',
  motivo: 'Férias',
  diaInteiro: true,
};

const dentista: Bloqueio = {
  id: 'b2',
  data: '2026-12-10',
  dataFim: '2026-12-10',
  horaInicio: '14:00',
  horaFim: '15:00',
  motivo: 'Dentista',
  diaInteiro: false,
};

function agendamento(data: string, horaInicio: string, extra: Partial<Agendamento> = {}): Agendamento {
  return {
    id: `${data}-${horaInicio}`,
    clienteId: 'c1',
    data,
    horaInicio,
    horaFim: `${String(Number(horaInicio.slice(0, 2)) + 1).padStart(2, '0')}:00`,
    servicoId: 's1',
    servico: 'Barra de calça',
    descricao: '',
    tipoVisita: 'execucao',
    status: 'confirmado',
    origem: 'web',
    observacoes: '',
    criadoEm: '2026-12-04T10:00:00Z',
    ...extra,
  };
}

describe('bloqueios', () => {
  it('um período cobre do primeiro ao último dia, inclusive', () => {
    expect(bloqueioCobre(ferias, '2026-12-21')).toBe(false);
    expect(bloqueioCobre(ferias, '2026-12-22')).toBe(true);
    expect(bloqueioCobre(ferias, '2026-12-31')).toBe(true);
    expect(bloqueioCobre(ferias, '2027-01-05')).toBe(true);
    expect(bloqueioCobre(ferias, '2027-01-06')).toBe(false);
    expect(bloqueioCobre(dentista, '2026-12-10')).toBe(true);
  });

  it('conta os dias do período incluindo as duas pontas', () => {
    expect(diasDoPeriodo('2026-12-22', '2027-01-05')).toBe(15);
    expect(diasDoPeriodo('2026-12-10', '2026-12-10')).toBe(1);
  });

  it('descreve o período como um item só', () => {
    expect(tituloDoBloqueio(ferias)).toBe('22/12 a 05/01');
    expect(detalheDoBloqueio(ferias)).toBe('15 dias · Férias');
    expect(detalheDoBloqueio({ ...ferias, motivo: '' })).toBe('15 dias');
  });

  it('descreve bloqueios de um dia como antes', () => {
    expect(tituloDoBloqueio(dentista)).toBe('quinta-feira, 10 de dezembro');
    expect(detalheDoBloqueio(dentista)).toBe('Das 14:00 às 15:00 · Dentista');
    expect(detalheDoBloqueio({ ...dentista, diaInteiro: true, motivo: '' })).toBe('Dia inteiro');
  });

  it('valida o período como o backend: fim não antes do início e até 90 dias', () => {
    expect(validarPeriodo('2026-12-22', '2026-12-21')).toBe(
      'A data de fim não pode ser antes da data de início.',
    );
    expect(validarPeriodo('2027-01-01', '2027-03-31')).toBeNull();
    expect(validarPeriodo('2027-01-01', '2027-04-01')).toBe('Um período pode ter no máximo 90 dias.');
  });

  it('acha os agendamentos ativos que ficariam dentro do bloqueio', () => {
    const lista = [
      agendamento('2026-12-21', '09:00'),
      agendamento('2026-12-23', '10:00', { status: 'solicitado' }),
      agendamento('2026-12-22', '09:00'),
      agendamento('2026-12-24', '09:00', { status: 'cancelado' }),
      agendamento('2026-12-26', '09:00', { status: 'concluido' }),
      agendamento('2027-01-06', '09:00'),
    ];
    expect(agendamentosAfetados(lista, ferias).map((a) => a.id)).toEqual([
      '2026-12-22-09:00',
      '2026-12-23-10:00',
    ]);
  });

  it('num bloqueio de horas, só conta quem cruza aquelas horas', () => {
    const lista = [
      agendamento('2026-12-10', '13:00'),
      agendamento('2026-12-10', '14:00'),
      agendamento('2026-12-10', '15:00'),
    ];
    expect(agendamentosAfetados(lista, dentista).map((a) => a.id)).toEqual(['2026-12-10-14:00']);
  });
});
