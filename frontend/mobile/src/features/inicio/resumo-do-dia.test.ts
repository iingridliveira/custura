import type { Agendamento, StatusAgendamento } from '@/api/tipos';
import { resumirDia } from './resumo-do-dia';

const a = (
  data: string,
  horaInicio: string,
  status: StatusAgendamento,
): Agendamento => ({
  id: `${data}-${horaInicio}`,
  clienteId: 'c1',
  data,
  horaInicio,
  horaFim: `${String(Number(horaInicio.slice(0, 2)) + 1).padStart(2, '0')}:00`,
  servicoId: 's1',
  servico: 'Barra',
  descricao: '',
  tipoVisita: 'execucao',
  status,
  origem: 'web',
  observacoes: '',
  criadoEm: '',
});

describe('resumirDia', () => {
  const lista = [
    a('2026-12-04', '08:00', 'concluido'),
    a('2026-12-04', '10:00', 'cancelado'),
    a('2026-12-04', '14:00', 'confirmado'),
    a('2026-12-05', '09:00', 'solicitado'),
    a('2026-12-03', '09:00', 'solicitado'),
    a('2026-12-06', '09:00', 'confirmado'),
  ];

  it('conta os atendimentos de hoje sem os cancelados', () => {
    const r = resumirDia(lista, '2026-12-04', '11:00');
    expect(r.hoje).toBe(2);
    expect(r.concluidosHoje).toBe(1);
    expect(r.canceladosHoje).toBe(1);
  });

  it('lista os pedidos aguardando que ainda não passaram', () => {
    const r = resumirDia(lista, '2026-12-04', '11:00');
    expect(r.aguardando.map((x) => x.id)).toEqual(['2026-12-05-09:00']);
  });

  it('mostra os próximos confirmados em ordem, a partir de agora', () => {
    const r = resumirDia(lista, '2026-12-04', '11:00');
    expect(r.proximos.map((x) => x.id)).toEqual(['2026-12-04-14:00', '2026-12-06-09:00']);
  });
});
