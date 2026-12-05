import type { Agendamento } from '@/api/tipos';

export interface ResumoDoDia {
  hoje: number;
  aguardando: Agendamento[];
  concluidosHoje: number;
  canceladosHoje: number;
  proximos: Agendamento[];
}

const cronologico = (a: Agendamento, b: Agendamento) =>
  a.data.localeCompare(b.data) || a.horaInicio.localeCompare(b.horaInicio);

/**
 * Números do Início. "Hoje" conta o que ainda vale (aguardando, confirmado ou concluído).
 * "Próximos" são os atendimentos que ainda vão acontecer, a partir de agora.
 */
export function resumirDia(
  agendamentos: Agendamento[],
  hoje: string,
  agora: string,
  limiteProximos = 5,
): ResumoDoDia {
  const doDia = agendamentos.filter((a) => a.data === hoje);
  const futuros = agendamentos
    .filter((a) => a.data > hoje || (a.data === hoje && a.horaFim > agora))
    .sort(cronologico);
  return {
    hoje: doDia.filter((a) => a.status !== 'cancelado').length,
    aguardando: futuros.filter((a) => a.status === 'solicitado'),
    concluidosHoje: doDia.filter((a) => a.status === 'concluido').length,
    canceladosHoje: doDia.filter((a) => a.status === 'cancelado').length,
    proximos: futuros
      .filter((a) => a.status === 'confirmado')
      .slice(0, limiteProximos),
  };
}
