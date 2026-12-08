import {
  diaDaSemana,
  paraHora,
  paraMinutos,
  somarDias,
} from '../../common/fuso-horario';
import {
  Bloqueio,
  Configuracoes,
  Expediente,
  FaixaDeHorario,
  HorarioEspecial,
} from './availability.types';

/** O mínimo de um agendamento que a agenda precisa saber para achar conflitos. */
export interface Ocupacao {
  id: string;
  data: string;
  horaInicio: string;
  horaFim?: string;
  status: string;
}

export interface ContextoDeAgenda {
  data: string;
  duracaoMin: number;
  expedientes: Expediente[];
  /** Horários especiais; os da data, se houver, substituem a semana padrão. */
  especiais: HorarioEspecial[];
  bloqueios: Bloqueio[];
  agendamentos: Ocupacao[];
  configuracoes: Configuracoes;
  /** Data e hora atuais em America/Fortaleza. */
  agora: { data: string; hora: string };
  /** Ao remarcar, o próprio agendamento não conta como ocupação. */
  ignorarAgendamentoId?: string;
}

type Faixa = [inicio: number, fim: number];

/** Diz se o bloqueio vale para a data: do primeiro ao último dia, inclusive. */
export const bloqueioCobre = (b: Bloqueio, data: string) =>
  b.data <= data && data <= (b.dataFim || b.data);

const sobrepoe = (a: Faixa, b: Faixa) => a[0] < b[1] && b[0] < a[1];

/**
 * Faixas de atendimento da data, antes dos bloqueios: as do horário especial, se a data
 * tiver, senão as ativas da semana padrão para aquele dia da semana.
 */
export function faixasDaData(
  data: string,
  expedientes: Expediente[],
  especiais: HorarioEspecial[],
): FaixaDeHorario[] {
  const doDia = especiais.filter((h) => h.data === data);
  const faixas: FaixaDeHorario[] = doDia.length
    ? doDia
    : expedientes.filter((e) => e.ativo && e.diaSemana === diaDaSemana(data));
  return faixas
    .map(({ horaInicio, horaFim, intervaloInicio, intervaloFim }) => ({
      horaInicio,
      horaFim,
      ...(intervaloInicio && intervaloFim
        ? { intervaloInicio, intervaloFim }
        : {}),
    }))
    .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));
}

/**
 * Diz por que um horário não pode ser marcado, ou `null` se ele estiver livre.
 * É a mesma regra usada para listar horários e para validar a reserva na hora de gravar.
 */
export function motivoIndisponivel(
  ctx: ContextoDeAgenda,
  horaInicio: string,
): string | null {
  const { data, configuracoes: cfg, agora } = ctx;
  const inicio = paraMinutos(horaInicio);
  const faixa: Faixa = [inicio, inicio + ctx.duracaoMin];

  if (data < agora.data) return 'A data já passou.';
  if (data > somarDias(agora.data, cfg.diasMaximosFuturo)) {
    return `A agenda só aceita marcações até ${cfg.diasMaximosFuturo} dias à frente.`;
  }
  if (
    data === agora.data &&
    inicio < paraMinutos(agora.hora) + cfg.antecedenciaMinimaMin
  ) {
    return 'O horário não respeita a antecedência mínima.';
  }

  const expediente = faixasDaData(data, ctx.expedientes, ctx.especiais).find(
    (e) =>
      paraMinutos(e.horaInicio) <= faixa[0] &&
      faixa[1] <= paraMinutos(e.horaFim),
  );
  if (!expediente) return 'O horário está fora do expediente.';
  if (
    expediente.intervaloInicio &&
    expediente.intervaloFim &&
    sobrepoe(faixa, [
      paraMinutos(expediente.intervaloInicio),
      paraMinutos(expediente.intervaloFim),
    ])
  ) {
    return 'O horário cai no intervalo do expediente.';
  }

  for (const b of ctx.bloqueios) {
    if (!bloqueioCobre(b, data)) continue;
    if (b.diaInteiro || !b.horaInicio || !b.horaFim)
      return 'O dia está bloqueado.';
    if (sobrepoe(faixa, [paraMinutos(b.horaInicio), paraMinutos(b.horaFim)])) {
      return 'O horário está bloqueado.';
    }
  }

  const folga = cfg.intervaloEntreAtendimentosMin;
  for (const a of ctx.agendamentos) {
    if (
      a.data !== data ||
      a.status === 'cancelado' ||
      a.id === ctx.ignorarAgendamentoId
    )
      continue;
    const aInicio = paraMinutos(a.horaInicio);
    const aFim = a.horaFim ? paraMinutos(a.horaFim) : aInicio + cfg.passoMin;
    if (sobrepoe(faixa, [aInicio - folga, aFim + folga]))
      return 'O horário já está ocupado.';
  }

  return null;
}

/** Lista os horários livres da data, de `passoMin` em `passoMin` minutos dentro do expediente. */
export function calcularHorariosLivres(ctx: ContextoDeAgenda): string[] {
  const candidatos = new Set<number>();
  for (const e of faixasDaData(ctx.data, ctx.expedientes, ctx.especiais)) {
    const fim = paraMinutos(e.horaFim);
    for (
      let t = paraMinutos(e.horaInicio);
      t + ctx.duracaoMin <= fim;
      t += ctx.configuracoes.passoMin
    ) {
      candidatos.add(t);
    }
  }
  return [...candidatos]
    .sort((a, b) => a - b)
    .map(paraHora)
    .filter((hora) => motivoIndisponivel(ctx, hora) === null);
}
