import type { Agendamento, Bloqueio, FaixaDeHorario } from '@/api/tipos';
import { montarLinhaDoDia } from './linha-do-dia';

const quinta: FaixaDeHorario = {
  horaInicio: '08:00',
  horaFim: '17:00',
  intervaloInicio: '12:00',
  intervaloFim: '13:00',
};

function agendamento(
  horaInicio: string,
  horaFim: string,
  extra: Partial<Agendamento> = {},
): Agendamento {
  return {
    id: `a-${horaInicio}`,
    clienteId: 'c1',
    data: '2026-12-10',
    horaInicio,
    horaFim,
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

describe('montarLinhaDoDia', () => {
  it('intercala períodos livres, atendimentos, almoço e bloqueios em ordem', () => {
    const bloqueio: Bloqueio = {
      id: 'b1',
      data: '2026-12-10',
      dataFim: '2026-12-10',
      horaInicio: '14:00',
      horaFim: '15:00',
      motivo: 'Dentista',
      diaInteiro: false,
    };
    const linha = montarLinhaDoDia({
      data: '2026-12-10',
      faixas: [quinta],
      bloqueios: [bloqueio],
      agendamentos: [agendamento('09:00', '10:00')],
    });
    expect(linha.map((t) => [t.tipo, t.inicio, t.fim])).toEqual([
      ['livre', '08:00', '09:00'],
      ['agendamento', '09:00', '10:00'],
      ['livre', '10:00', '12:00'],
      ['intervalo', '12:00', '13:00'],
      ['livre', '13:00', '14:00'],
      ['bloqueio', '14:00', '15:00'],
      ['livre', '15:00', '17:00'],
    ]);
  });

  it('não ocupa a agenda com atendimentos cancelados', () => {
    const linha = montarLinhaDoDia({
      data: '2026-12-10',
      faixas: [quinta],
      bloqueios: [],
      agendamentos: [agendamento('09:00', '10:00', { status: 'cancelado' })],
    });
    expect(linha.some((t) => t.tipo === 'agendamento')).toBe(false);
  });

  it('mostra o dia inteiro bloqueado quando há folga', () => {
    const linha = montarLinhaDoDia({
      data: '2026-12-10',
      faixas: [quinta],
      bloqueios: [
        { id: 'b1', data: '2026-12-10', dataFim: '2026-12-10', motivo: 'Folga', diaInteiro: true },
      ],
      agendamentos: [],
    });
    expect(linha).toEqual([
      expect.objectContaining({
        tipo: 'bloqueio',
        inicio: '08:00',
        fim: '17:00',
        motivo: 'Folga',
      }),
    ]);
  });

  it('com duas faixas, mostra os livres de cada uma e nada no buraco entre elas', () => {
    const linha = montarLinhaDoDia({
      data: '2026-12-10',
      faixas: [
        { horaInicio: '14:00', horaFim: '16:00' },
        { horaInicio: '08:00', horaFim: '10:00' },
      ],
      bloqueios: [],
      agendamentos: [agendamento('08:00', '09:00')],
    });
    expect(linha.map((t) => [t.tipo, t.inicio, t.fim])).toEqual([
      ['agendamento', '08:00', '09:00'],
      ['livre', '09:00', '10:00'],
      ['livre', '14:00', '16:00'],
    ]);
  });

  it('mostra o dia bloqueado quando ele está no meio de um período', () => {
    const linha = montarLinhaDoDia({
      data: '2026-12-10',
      faixas: [quinta],
      bloqueios: [
        { id: 'b1', data: '2026-12-08', dataFim: '2026-12-12', motivo: 'Viagem', diaInteiro: true },
      ],
      agendamentos: [],
    });
    expect(linha).toEqual([
      expect.objectContaining({ tipo: 'bloqueio', inicio: '08:00', fim: '17:00', motivo: 'Viagem' }),
    ]);
  });

  it('mantém atendimentos fora do expediente visíveis, sem inventar horário livre', () => {
    const linha = montarLinhaDoDia({
      data: '2026-12-13',
      faixas: [],
      bloqueios: [],
      agendamentos: [agendamento('10:00', '11:00', { data: '2026-12-13' })],
    });
    expect(linha.map((t) => t.tipo)).toEqual(['agendamento']);
  });

  it('não devolve nada num dia sem expediente nem atendimentos', () => {
    expect(
      montarLinhaDoDia({
        data: '2026-12-13',
        faixas: [],
        bloqueios: [],
        agendamentos: [],
      }),
    ).toEqual([]);
  });
});
