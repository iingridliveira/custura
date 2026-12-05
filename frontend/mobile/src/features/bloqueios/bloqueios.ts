import type { Agendamento, Bloqueio } from '@/api/tipos';
import { dataCurta, dataPorExtenso, paraMinutos, somarDias } from '@/lib/datas';

/** O mesmo limite do backend: maior período que se fecha de uma vez, contando as pontas. */
export const DIAS_MAXIMOS_DO_PERIODO = 90;

/** O que um bloqueio precisa ter para decidir quais datas e horas ele tira. */
export type AlcanceDoBloqueio = Pick<Bloqueio, 'data' | 'dataFim' | 'diaInteiro' | 'horaInicio' | 'horaFim'>;

export const ehPeriodo = (b: Pick<Bloqueio, 'data' | 'dataFim'>) => b.dataFim !== b.data;

/** Diz se o bloqueio vale para a data: do primeiro ao último dia, inclusive. */
export function bloqueioCobre(b: Pick<Bloqueio, 'data' | 'dataFim'>, data: string): boolean {
  return b.data <= data && data <= (b.dataFim || b.data);
}

export function diasDoPeriodo(data: string, dataFim: string): number {
  const ms = new Date(`${dataFim}T12:00:00Z`).getTime() - new Date(`${data}T12:00:00Z`).getTime();
  return Math.round(ms / 86_400_000) + 1;
}

/** Mesmas regras e mensagens do backend, para avisar antes de enviar. */
export function validarPeriodo(data: string, dataFim: string): string | null {
  if (dataFim < data) return 'A data de fim não pode ser antes da data de início.';
  if (dataFim > somarDias(data, DIAS_MAXIMOS_DO_PERIODO - 1))
    return `Um período pode ter no máximo ${DIAS_MAXIMOS_DO_PERIODO} dias.`;
  return null;
}

export function tituloDoBloqueio(b: Bloqueio): string {
  return ehPeriodo(b) ? `${dataCurta(b.data)} a ${dataCurta(b.dataFim)}` : dataPorExtenso(b.data);
}

export function detalheDoBloqueio(b: Bloqueio): string {
  const quando = ehPeriodo(b)
    ? `${diasDoPeriodo(b.data, b.dataFim)} dias`
    : b.diaInteiro
      ? 'Dia inteiro'
      : `Das ${b.horaInicio} às ${b.horaFim}`;
  return b.motivo ? `${quando} · ${b.motivo}` : quando;
}

/**
 * Agendamentos solicitados ou confirmados que ficariam dentro do bloqueio. Bloquear não
 * cancela nada: a lista serve para avisar a Dona Rosa antes de salvar.
 */
export function agendamentosAfetados(agendamentos: Agendamento[], b: AlcanceDoBloqueio): Agendamento[] {
  return agendamentos
    .filter((a) => {
      if (a.status !== 'solicitado' && a.status !== 'confirmado') return false;
      if (!bloqueioCobre(b, a.data)) return false;
      if (b.diaInteiro || !b.horaInicio || !b.horaFim) return true;
      return paraMinutos(a.horaInicio) < paraMinutos(b.horaFim) && paraMinutos(b.horaInicio) < paraMinutos(a.horaFim);
    })
    .sort((a, b) => (a.data + a.horaInicio).localeCompare(b.data + b.horaInicio));
}
