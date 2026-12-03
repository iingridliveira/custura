/**
 * A agenda trabalha com data ('AAAA-MM-DD') e hora ('HH:mm') locais de Fortaleza,
 * sem instantes UTC, para o que a costureira vê ser exatamente o que está gravado.
 */
export const FUSO_HORARIO = 'America/Fortaleza';

const formatador = new Intl.DateTimeFormat('en-CA', {
  timeZone: FUSO_HORARIO,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function dataHoraEmFortaleza(instante: Date): {
  data: string;
  hora: string;
} {
  const p = Object.fromEntries(
    formatador.formatToParts(instante).map((x) => [x.type, x.value]),
  );
  return {
    data: `${p.year}-${p.month}-${p.day}`,
    hora: `${p.hour}:${p.minute}`,
  };
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export function dataValida(data: unknown): data is string {
  if (typeof data !== 'string' || !DATA.test(data)) return false;
  const d = new Date(`${data}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(data);
}

export function horaValida(hora: unknown): hora is string {
  return typeof hora === 'string' && HORA.test(hora);
}

/** 0 = domingo ... 6 = sábado. Não depende do fuso: a data já é local. */
export function diaDaSemana(data: string): number {
  return new Date(`${data}T00:00:00Z`).getUTCDay();
}

export function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function paraMinutos(hora: string): number {
  if (!HORA.test(hora)) throw new Error(`Hora inválida: ${hora}`);
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export function paraHora(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
