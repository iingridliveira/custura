import type { Agendamento, Bloqueio, FaixaDeHorario } from '@/api/tipos';
import { bloqueioCobre } from '@/features/bloqueios/bloqueios';

/**
 * Trechos do dia para desenhar a agenda. É só apresentação dos dados que o backend já
 * devolve: quem decide se um horário pode ser marcado continua sendo o backend
 * (`/agenda/horarios-livres`). "Livre" aqui é o espaço vazio do expediente.
 */
export type TrechoDoDia =
  | { tipo: 'agendamento'; inicio: string; fim: string; agendamento: Agendamento }
  | { tipo: 'bloqueio'; inicio: string; fim: string; motivo: string; bloqueio: Bloqueio }
  | { tipo: 'intervalo'; inicio: string; fim: string }
  | { tipo: 'livre'; inicio: string; fim: string };

interface Entrada {
  data: string;
  /** Faixas de atendimento do dia (especial ou padrão), como `GET /agenda/dias` devolve. */
  faixas: FaixaDeHorario[];
  bloqueios: Bloqueio[];
  agendamentos: Agendamento[];
}

const porInicio = (a: TrechoDoDia, b: TrechoDoDia) =>
  a.inicio.localeCompare(b.inicio) || a.fim.localeCompare(b.fim);

export function montarLinhaDoDia({
  data,
  faixas,
  bloqueios,
  agendamentos,
}: Entrada): TrechoDoDia[] {
  const ordenadas = [...faixas].sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));
  const ocupados: TrechoDoDia[] = agendamentos
    .filter((a) => a.data === data && a.status !== 'cancelado')
    .map((a) => ({
      tipo: 'agendamento',
      inicio: a.horaInicio,
      fim: a.horaFim,
      agendamento: a,
    }));
  if (!ordenadas.length) return ocupados.sort(porInicio);

  const doDia = bloqueios.filter((b) => bloqueioCobre(b, data));
  const folga = doDia.find((b) => b.diaInteiro);
  if (folga) {
    // Dia inteiro bloqueado cobre também os intervalos: não precisa mostrar os dois.
    ocupados.push({
      tipo: 'bloqueio',
      inicio: ordenadas[0].horaInicio,
      fim: ordenadas.reduce((fim, f) => (f.horaFim > fim ? f.horaFim : fim), ordenadas[0].horaFim),
      motivo: folga.motivo,
      bloqueio: folga,
    });
  } else {
    for (const b of doDia) {
      if (b.horaInicio && b.horaFim)
        ocupados.push({ tipo: 'bloqueio', inicio: b.horaInicio, fim: b.horaFim, motivo: b.motivo, bloqueio: b });
    }
    for (const f of ordenadas) {
      if (f.intervaloInicio && f.intervaloFim)
        ocupados.push({ tipo: 'intervalo', inicio: f.intervaloInicio, fim: f.intervaloFim });
    }
  }
  ocupados.sort(porInicio);

  // O que sobra de cada faixa é livre. Entre uma faixa e outra não há nada.
  const livres: TrechoDoDia[] = [];
  for (const f of ordenadas) {
    let cursor = f.horaInicio;
    for (const t of ocupados) {
      if (t.fim <= cursor || t.inicio >= f.horaFim) continue;
      if (t.inicio > cursor) livres.push({ tipo: 'livre', inicio: cursor, fim: t.inicio });
      if (t.fim > cursor) cursor = t.fim;
    }
    if (cursor < f.horaFim) livres.push({ tipo: 'livre', inicio: cursor, fim: f.horaFim });
  }
  return [...ocupados, ...livres].sort(porInicio);
}
