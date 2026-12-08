import type { Agendamento, Expediente } from '@/api/tipos';
import { diaDaSemana, paraMinutos } from '@/lib/datas';

/** Ordem em que a semana aparece para a Dona Rosa: de segunda a domingo. */
const ORDEM = [1, 2, 3, 4, 5, 6, 0];
export const NOMES_DOS_DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export interface DiaDaSemanaPadrao {
  diaSemana: number;
  nome: string;
  faixas: Expediente[];
}

export type Faixa = Pick<Expediente, 'horaInicio' | 'horaFim' | 'intervaloInicio' | 'intervaloFim'>;

/** Os sete dias com as faixas ativas de cada um, em ordem de horário. */
export function montarSemana(expedientes: Expediente[]): DiaDaSemanaPadrao[] {
  return ORDEM.map((diaSemana) => ({
    diaSemana,
    nome: NOMES_DOS_DIAS[diaSemana],
    faixas: expedientes
      .filter((e) => e.ativo && e.diaSemana === diaSemana)
      .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio)),
  }));
}

export function descreverFaixa(f: Faixa): string {
  const base = `${f.horaInicio} às ${f.horaFim}`;
  return f.intervaloInicio && f.intervaloFim
    ? `${base} · intervalo ${f.intervaloInicio}–${f.intervaloFim}`
    : base;
}

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const FORMATO = 'Use HH:mm, por exemplo 08:00.';

export type CamposDaFaixa = Record<'horaInicio' | 'horaFim' | 'intervaloInicio' | 'intervaloFim', string>;

/**
 * Confere a faixa antes de enviar, com a mensagem ao lado do campo certo. O backend
 * também valida (inclusive a sobreposição com outras faixas do dia).
 */
export function validarFaixa(c: CamposDaFaixa): Partial<CamposDaFaixa> {
  const erros: Partial<CamposDaFaixa> = {};
  if (!HORA.test(c.horaInicio)) erros.horaInicio = FORMATO;
  if (!HORA.test(c.horaFim)) erros.horaFim = FORMATO;
  else if (!erros.horaInicio && c.horaFim <= c.horaInicio)
    erros.horaFim = 'O fim precisa ser depois do início.';

  const comIntervalo = c.intervaloInicio !== '' || c.intervaloFim !== '';
  if (!comIntervalo) return erros;
  if (c.intervaloInicio === '') erros.intervaloInicio = 'Informe o início do intervalo.';
  else if (!HORA.test(c.intervaloInicio)) erros.intervaloInicio = FORMATO;
  if (c.intervaloFim === '') erros.intervaloFim = 'Informe o fim do intervalo.';
  else if (!HORA.test(c.intervaloFim)) erros.intervaloFim = FORMATO;
  if (erros.intervaloInicio || erros.intervaloFim || erros.horaInicio || erros.horaFim) return erros;

  if (c.intervaloFim <= c.intervaloInicio) erros.intervaloFim = 'O fim do intervalo precisa ser depois do início.';
  else if (c.intervaloInicio < c.horaInicio || c.intervaloFim > c.horaFim)
    erros.intervaloFim = 'O intervalo precisa ficar dentro da faixa.';
  return erros;
}

/** Diz se o agendamento cabe inteiro na faixa, sem tocar o intervalo dela. */
export function cabeNaFaixa(a: Agendamento, f: Faixa): boolean {
  const inicio = paraMinutos(a.horaInicio);
  const fim = paraMinutos(a.horaFim);
  if (inicio < paraMinutos(f.horaInicio) || fim > paraMinutos(f.horaFim)) return false;
  if (f.intervaloInicio && f.intervaloFim) {
    const tocaIntervalo = inicio < paraMinutos(f.intervaloFim) && paraMinutos(f.intervaloInicio) < fim;
    if (tocaIntervalo) return false;
  }
  return true;
}

/**
 * Agendamentos ainda ativos, de `hoje` em diante, que ficariam fora do horário se o
 * dia da semana passasse a ter só estas faixas. Mudar o horário não cancela nada:
 * a lista serve para avisar a Dona Rosa antes de salvar. Datas em `ignorar` (com
 * horário especial ou fechadas por bloqueio) não seguem a semana padrão e ficam de fora.
 */
export function agendamentosForaDoHorario(
  agendamentos: Agendamento[],
  diaSemana: number,
  faixas: Faixa[],
  hoje: string,
  ignorar: ReadonlySet<string> = new Set(),
): Agendamento[] {
  return agendamentos
    .filter(
      (a) =>
        (a.status === 'solicitado' || a.status === 'confirmado') &&
        a.data >= hoje &&
        !ignorar.has(a.data) &&
        diaDaSemana(a.data) === diaSemana &&
        !faixas.some((f) => cabeNaFaixa(a, f)),
    )
    .sort((a, b) => (a.data + a.horaInicio).localeCompare(b.data + b.horaInicio));
}
