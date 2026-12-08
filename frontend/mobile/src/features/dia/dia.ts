import type { Agendamento, Bloqueio, DiaDaAgenda, FaixaDeHorario } from '@/api/tipos';
import { ehPeriodo, tituloDoBloqueio } from '@/features/bloqueios/bloqueios';
import { cabeNaFaixa } from '@/features/semana/semana-padrao';
import { somarDias } from '@/lib/datas';

/** Maior intervalo que `GET /agenda/dias` aceita de uma vez. */
export const DIAS_POR_CONSULTA = 62;

/** O que a folha "Disponibilidade do dia" oferece (SPEC-03, item 4.2). */
export type AcaoDoDia = 'mudar' | 'voltar' | 'fechar' | 'reabrir' | 'periodo';

const listarFaixas = (faixas: FaixaDeHorario[]) =>
  faixas
    .map((f) => `${f.horaInicio}–${f.horaFim}`)
    .join(', ')
    .replace(/, ([^,]*)$/, ' e $1');

/** Período (bloqueio de vários dias) que cobre o dia, se houver. */
export function periodoDoDia(dia: DiaDaAgenda): Bloqueio | undefined {
  return dia.bloqueios.find((b) => b.diaInteiro && ehPeriodo(b));
}

/** Bloqueios de dia inteiro só desta data: os que "Reabrir o dia" remove. */
export function bloqueiosQueFecham(dia: DiaDaAgenda): Bloqueio[] {
  return dia.bloqueios.filter((b) => b.diaInteiro && !ehPeriodo(b));
}

export function descreverSituacao(dia: DiaDaAgenda): string {
  if (dia.situacao === 'padrao') return `Seguindo o padrão: ${listarFaixas(dia.faixas)}`;
  if (dia.situacao === 'especial') return `Horário especial: ${listarFaixas(dia.faixas)}`;
  const periodo = periodoDoDia(dia);
  if (periodo) return `Faz parte de ${periodo.motivo || 'um período fechado'} (${tituloDoBloqueio(periodo)})`;
  const [folga] = bloqueiosQueFecham(dia);
  if (folga) return folga.motivo ? `Fechado: ${folga.motivo}` : 'Fechado o dia inteiro';
  return 'Fechado: sem horário de atendimento neste dia';
}

/**
 * Ações possíveis para o dia, na ordem em que aparecem. Datas passadas não mudam, e um
 * dia dentro de um período só pode ser reaberto mudando o período inteiro.
 */
export function acoesDoDia(dia: DiaDaAgenda, hoje: string): AcaoDoDia[] {
  if (dia.data < hoje) return [];
  if (periodoDoDia(dia)) return ['periodo'];
  const acoes: AcaoDoDia[] = ['mudar'];
  if (dia.situacao === 'especial') acoes.push('voltar');
  if (dia.situacao !== 'fechado') acoes.push('fechar');
  if (bloqueiosQueFecham(dia).length) acoes.push('reabrir');
  return acoes;
}

/**
 * Agendamentos solicitados ou confirmados da data que não caberiam em nenhuma das
 * faixas. Mudar o horário não cancela nada: a lista serve para avisar antes de salvar.
 */
export function agendamentosForaDasFaixas(
  agendamentos: Agendamento[],
  data: string,
  faixas: FaixaDeHorario[],
): Agendamento[] {
  return agendamentos
    .filter(
      (a) =>
        a.data === data &&
        (a.status === 'solicitado' || a.status === 'confirmado') &&
        !faixas.some((f) => cabeNaFaixa(a, f)),
    )
    .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));
}

/**
 * Datas em que a semana padrão não vale: têm horário especial ou estão fechadas por
 * bloqueio de dia inteiro. Mudar a semana padrão não muda o horário delas.
 */
export function datasQueNaoSeguemOPadrao(dias: DiaDaAgenda[]): Set<string> {
  return new Set(
    dias.filter((d) => d.situacao === 'especial' || d.bloqueios.some((b) => b.diaInteiro)).map((d) => d.data),
  );
}

/** Divide `de`–`ate` em pedaços que cabem numa consulta de `GET /agenda/dias`. */
export function janelasDeConsulta(de: string, ate: string): [string, string][] {
  const janelas: [string, string][] = [];
  for (let inicio = de; inicio <= ate; inicio = somarDias(inicio, DIAS_POR_CONSULTA)) {
    const fim = somarDias(inicio, DIAS_POR_CONSULTA - 1);
    janelas.push([inicio, fim < ate ? fim : ate]);
  }
  return janelas;
}
