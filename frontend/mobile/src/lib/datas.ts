/**
 * Datas como o backend as usa: texto `AAAA-MM-DD` e `HH:mm` no horário de Fortaleza.
 * Fortaleza fica em UTC-3 o ano todo (sem horário de verão), então não depende do fuso do
 * aparelho nem do suporte a Intl do motor JavaScript.
 */

const DESLOCAMENTO_FORTALEZA_MS = -3 * 60 * 60 * 1000;

const DIAS = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];
export const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

const emFortaleza = (agora: Date) =>
  new Date(agora.getTime() + DESLOCAMENTO_FORTALEZA_MS).toISOString();

export function hojeEmFortaleza(agora: Date = new Date()): string {
  return emFortaleza(agora).slice(0, 10);
}

export function horaEmFortaleza(agora: Date = new Date()): string {
  return emFortaleza(agora).slice(11, 16);
}

/** Meio-dia UTC: evita qualquer virada de dia ao fazer contas com a data. */
const paraDate = (data: string) => new Date(`${data}T12:00:00Z`);
const paraTexto = (d: Date) => d.toISOString().slice(0, 10);

export function somarDias(data: string, dias: number): string {
  const d = paraDate(data);
  d.setUTCDate(d.getUTCDate() + dias);
  return paraTexto(d);
}

/** 0 = domingo ... 6 = sábado, como no expediente do backend. */
export function diaDaSemana(data: string): number {
  return paraDate(data).getUTCDay();
}

export function dataPorExtenso(
  data: string,
  opcoes: { comAno?: boolean; semDiaDaSemana?: boolean } = {},
): string {
  const d = paraDate(data);
  const dia = `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
  const comAno = opcoes.comAno ? `${dia} de ${d.getUTCFullYear()}` : dia;
  return opcoes.semDiaDaSemana ? comAno : `${DIAS[d.getUTCDay()]}, ${comAno}`;
}

export function nomeDoMes(data: string): string {
  const d = paraDate(data);
  return `${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
}

export function diaDoMes(data: string): number {
  return paraDate(data).getUTCDate();
}

/** Domingo a sábado da semana que contém a data. */
export function diasDaSemanaDe(data: string): string[] {
  const domingo = somarDias(data, -diaDaSemana(data));
  return Array.from({ length: 7 }, (_, i) => somarDias(domingo, i));
}

/** Semanas (domingo a sábado) que cobrem o mês da data, com dias vizinhos nas pontas. */
export function diasDoMes(data: string): string[][] {
  const primeiro = `${data.slice(0, 8)}01`;
  const mes = data.slice(0, 7);
  const semanas: string[][] = [];
  let inicio = somarDias(primeiro, -diaDaSemana(primeiro));
  while (semanas.length === 0 || inicio.slice(0, 7) === mes) {
    semanas.push(diasDaSemanaDe(inicio));
    inicio = somarDias(inicio, 7);
  }
  return semanas;
}

export function saudacao(hora: string): string {
  if (hora < '12:00') return 'Bom dia';
  if (hora < '18:00') return 'Boa tarde';
  return 'Boa noite';
}

export const paraMinutos = (hora: string) => {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
};

/** "1 h 30 min", "45 min", "2 h". */
export function duracaoPorExtenso(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** Converte "10/12/2026" ou "2026-12-10", como a Dona Rosa digita, para AAAA-MM-DD. */
export function lerData(texto: string): string | null {
  const t = texto.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
}

/** "05/01", para listas onde o ano é evidente. */
export function dataCurta(data: string): string {
  return `${data.slice(8, 10)}/${data.slice(5, 7)}`;
}
