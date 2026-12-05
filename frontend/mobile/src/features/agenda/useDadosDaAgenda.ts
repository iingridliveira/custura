import { api } from '@/api/api';
import type { Agendamento, Bloqueio, Cliente, DiaDaAgenda, Expediente } from '@/api/tipos';
import { useCarregar } from '@/hooks/useCarregar';

export interface DadosDaAgenda {
  agendamentos: Agendamento[];
  bloqueios: Bloqueio[];
  expedientes: Expediente[];
  /** Situação de cada data do período, como o backend a calcula. */
  dias: Map<string, DiaDaAgenda>;
  clientes: Map<string, Cliente>;
}

/** Dia ainda não carregado (fora do período pedido): fechado, sem faixas. */
export const diaVazio = (data: string): DiaDaAgenda => ({ data, situacao: 'fechado', faixas: [], bloqueios: [] });

/** Tudo o que a agenda precisa para um período, numa ida só. */
export function useDadosDaAgenda(de: string, ate: string) {
  return useCarregar<DadosDaAgenda>(async () => {
    const [agendamentos, bloqueios, expedientes, dias, clientes] = await Promise.all([
      api.agendamentos.listar({ de, ate }),
      api.agenda.bloqueios(de, ate),
      api.agenda.expedientes(),
      api.agenda.dias(de, ate),
      api.clientes.listar(),
    ]);
    return {
      agendamentos,
      bloqueios,
      expedientes,
      dias: new Map(dias.map((d) => [d.data, d])),
      clientes: new Map(clientes.map((c) => [c.id, c])),
    };
  }, [de, ate]);
}
