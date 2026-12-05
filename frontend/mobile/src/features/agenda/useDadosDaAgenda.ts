import { api } from '@/api/api';
import type { Agendamento, Bloqueio, Cliente, Expediente } from '@/api/tipos';
import { useCarregar } from '@/hooks/useCarregar';

export interface DadosDaAgenda {
  agendamentos: Agendamento[];
  bloqueios: Bloqueio[];
  expedientes: Expediente[];
  clientes: Map<string, Cliente>;
}

/** Tudo o que a agenda precisa para um período, numa ida só. */
export function useDadosDaAgenda(de: string, ate: string) {
  return useCarregar<DadosDaAgenda>(async () => {
    const [agendamentos, bloqueios, expedientes, clientes] = await Promise.all([
      api.agendamentos.listar({ de, ate }),
      api.agenda.bloqueios(de, ate),
      api.agenda.expedientes(),
      api.clientes.listar(),
    ]);
    return {
      agendamentos,
      bloqueios,
      expedientes,
      clientes: new Map(clientes.map((c) => [c.id, c])),
    };
  }, [de, ate]);
}
