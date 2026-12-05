import type { Agendamento, Bloqueio, Expediente } from '@/api/tipos';
import { bloqueioCobre } from '@/features/bloqueios/bloqueios';
import { diaDaSemana } from '@/lib/datas';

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
  expedientes: Expediente[];
  bloqueios: Bloqueio[];
  agendamentos: Agendamento[];
}

const porInicio = (a: TrechoDoDia, b: TrechoDoDia) =>
  a.inicio.localeCompare(b.inicio) || a.fim.localeCompare(b.fim);

export function montarLinhaDoDia({
  data,
  expedientes,
  bloqueios,
  agendamentos,
}: Entrada): TrechoDoDia[] {
  const expediente = expedientes.find(
    (e) => e.ativo && e.diaSemana === diaDaSemana(data),
  );
  const ocupados: TrechoDoDia[] = agendamentos
    .filter((a) => a.data === data && a.status !== 'cancelado')
    .map((a) => ({
      tipo: 'agendamento',
      inicio: a.horaInicio,
      fim: a.horaFim,
      agendamento: a,
    }));

  for (const b of bloqueios.filter((b) => bloqueioCobre(b, data))) {
    const inicio = b.diaInteiro ? expediente?.horaInicio : b.horaInicio;
    const fim = b.diaInteiro ? expediente?.horaFim : b.horaFim;
    if (inicio && fim)
      ocupados.push({ tipo: 'bloqueio', inicio, fim, motivo: b.motivo, bloqueio: b });
  }

  if (expediente?.intervaloInicio && expediente.intervaloFim) {
    ocupados.push({
      tipo: 'intervalo',
      inicio: expediente.intervaloInicio,
      fim: expediente.intervaloFim,
    });
  }

  // Dia inteiro bloqueado cobre o almoço: não precisa mostrar os dois.
  const folga = ocupados.find(
    (t) => t.tipo === 'bloqueio' && t.bloqueio.diaInteiro,
  );
  const visiveis = folga
    ? ocupados.filter((t) => t.tipo !== 'intervalo')
    : ocupados;
  visiveis.sort(porInicio);

  if (!expediente) return visiveis.filter((t) => t.tipo === 'agendamento');

  const linha: TrechoDoDia[] = [];
  let cursor = expediente.horaInicio;
  for (const trecho of visiveis) {
    if (trecho.inicio > cursor && cursor < expediente.horaFim) {
      const fim = trecho.inicio < expediente.horaFim ? trecho.inicio : expediente.horaFim;
      linha.push({ tipo: 'livre', inicio: cursor, fim });
    }
    linha.push(trecho);
    if (trecho.fim > cursor) cursor = trecho.fim;
  }
  if (cursor < expediente.horaFim) {
    linha.push({ tipo: 'livre', inicio: cursor, fim: expediente.horaFim });
  }
  return linha;
}
