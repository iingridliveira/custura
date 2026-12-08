import type { Agendamento, Expediente, StatusAgendamento } from '@/api/tipos';
import {
  agendamentosForaDoHorario,
  descreverFaixa,
  montarSemana,
  validarFaixa,
} from './semana-padrao';

const faixa = (diaSemana: number, horaInicio: string, horaFim: string, extra: Partial<Expediente> = {}): Expediente => ({
  id: `${diaSemana}-${horaInicio}`,
  diaSemana,
  horaInicio,
  horaFim,
  ativo: true,
  ...extra,
});

const agendamento = (data: string, horaInicio: string, horaFim: string, status: StatusAgendamento = 'confirmado'): Agendamento => ({
  id: `${data}-${horaInicio}`,
  clienteId: 'c1',
  data,
  horaInicio,
  horaFim,
  servicoId: 's1',
  servico: 'Barra',
  descricao: '',
  tipoVisita: 'execucao',
  status,
  origem: 'web',
  observacoes: '',
  criadoEm: '',
});

describe('montarSemana', () => {
  it('devolve os sete dias de segunda a domingo, com as faixas ativas em ordem', () => {
    const semana = montarSemana([
      faixa(1, '14:00', '18:00'),
      faixa(1, '08:00', '12:00'),
      faixa(0, '08:00', '10:00'),
      faixa(3, '08:00', '12:00', { ativo: false }),
    ]);
    expect(semana.map((d) => d.nome)).toEqual([
      'Segunda',
      'Terça',
      'Quarta',
      'Quinta',
      'Sexta',
      'Sábado',
      'Domingo',
    ]);
    expect(semana[0].faixas.map((f) => f.horaInicio)).toEqual(['08:00', '14:00']);
    expect(semana[2].faixas).toEqual([]);
    expect(semana[6]).toMatchObject({ diaSemana: 0, faixas: [{ horaInicio: '08:00' }] });
  });
});

describe('descreverFaixa', () => {
  it('mostra o horário e o intervalo, se houver', () => {
    expect(descreverFaixa(faixa(1, '08:00', '12:00'))).toBe('08:00 às 12:00');
    expect(
      descreverFaixa(faixa(1, '08:00', '12:00', { intervaloInicio: '10:00', intervaloFim: '10:15' })),
    ).toBe('08:00 às 12:00 · intervalo 10:00–10:15');
  });
});

describe('validarFaixa', () => {
  const ok = { horaInicio: '08:00', horaFim: '12:00', intervaloInicio: '', intervaloFim: '' };

  it('aceita uma faixa válida, com ou sem intervalo', () => {
    expect(validarFaixa(ok)).toEqual({});
    expect(validarFaixa({ ...ok, intervaloInicio: '10:00', intervaloFim: '10:15' })).toEqual({});
  });

  it('aponta hora em formato errado e fim antes do início', () => {
    expect(validarFaixa({ ...ok, horaInicio: '8h' })).toEqual({ horaInicio: 'Use HH:mm, por exemplo 08:00.' });
    expect(validarFaixa({ ...ok, horaFim: '07:00' })).toEqual({ horaFim: 'O fim precisa ser depois do início.' });
  });

  it('exige o intervalo completo e dentro da faixa', () => {
    expect(validarFaixa({ ...ok, intervaloInicio: '10:00' })).toEqual({
      intervaloFim: 'Informe o fim do intervalo.',
    });
    expect(validarFaixa({ ...ok, intervaloInicio: '11:30', intervaloFim: '12:30' })).toEqual({
      intervaloFim: 'O intervalo precisa ficar dentro da faixa.',
    });
  });
});

describe('agendamentosForaDoHorario', () => {
  // 2026-12-07 e 2026-12-14 são segundas; 2026-12-08 é terça.
  const lista = [
    agendamento('2026-12-07', '09:00', '10:00'),
    agendamento('2026-12-14', '15:00', '16:00'),
    agendamento('2026-12-14', '11:00', '13:00', 'solicitado'),
    agendamento('2026-12-08', '15:00', '16:00'),
    agendamento('2026-12-14', '16:00', '17:00', 'cancelado'),
    agendamento('2026-11-30', '15:00', '16:00'),
  ];

  it('lista os agendamentos ativos, de hoje em diante, que ficam fora das faixas novas do dia', () => {
    const fora = agendamentosForaDoHorario(lista, 1, [{ horaInicio: '08:00', horaFim: '12:00' }], '2026-12-03');
    expect(fora.map((a) => a.id)).toEqual(['2026-12-14-11:00', '2026-12-14-15:00']);
  });

  it('com o dia fechado, todos os ativos daquele dia da semana ficam de fora', () => {
    const fora = agendamentosForaDoHorario(lista, 1, [], '2026-12-03');
    expect(fora).toHaveLength(3);
  });

  it('agendamento que cai no intervalo fica de fora', () => {
    const fora = agendamentosForaDoHorario(
      lista,
      1,
      [{ horaInicio: '08:00', horaFim: '18:00', intervaloInicio: '09:30', intervaloFim: '10:00' }],
      '2026-12-03',
    );
    expect(fora.map((a) => a.id)).toEqual(['2026-12-07-09:00']);
  });

  it('ignora datas que não seguem a semana padrão (horário especial ou dia bloqueado)', () => {
    const lista = [agendamento('2026-12-07', '09:00', '10:00'), agendamento('2026-12-14', '09:00', '10:00')];
    const fora = agendamentosForaDoHorario(lista, 1, [], '2026-12-03', new Set(['2026-12-07']));
    expect(fora.map((a) => a.data)).toEqual(['2026-12-14']);
  });
});
