import { ErroDeArmazenamento } from '../../common/erros';
import { Coluna, Esquema } from './esquemas';

export const DIAS_DA_SEMANA = [
  'domingo',
  'segunda',
  'terca',
  'quarta',
  'quinta',
  'sexta',
  'sabado',
];

const VERDADEIRO = ['sim', 's', 'true', 'verdadeiro', '1'];
const FALSO = ['nao', 'n', 'false', 'falso', '0'];

const normalizar = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();

function erroDeCelula(
  esquema: Esquema,
  linha: number,
  coluna: Coluna,
  esperado: string,
  valor: string,
) {
  return new ErroDeArmazenamento(
    `Planilha, aba ${esquema.aba}, linha ${linha}: "${coluna.nome}" deveria ser ${esperado} (está "${valor}").`,
  );
}

function lerCelula(
  esquema: Esquema,
  linha: number,
  coluna: Coluna,
  bruto: string,
): unknown {
  const valor = bruto.trim();
  switch (coluna.tipo) {
    case 'texto':
      return valor;
    case 'opcional':
      return valor === '' ? undefined : valor;
    case 'inteiro':
      if (!/^-?\d+$/.test(valor))
        throw erroDeCelula(esquema, linha, coluna, 'um número inteiro', valor);
      return Number(valor);
    case 'booleano': {
      const n = normalizar(valor);
      if (n === '' && coluna.padrao !== undefined) return coluna.padrao;
      if (VERDADEIRO.includes(n)) return true;
      if (FALSO.includes(n)) return false;
      throw erroDeCelula(esquema, linha, coluna, '"sim" ou "não"', valor);
    }
    case 'diaSemana': {
      const n = normalizar(valor).replace(/-feira$/, '');
      if (/^[0-6]$/.test(n)) return Number(n);
      const i = DIAS_DA_SEMANA.indexOf(n);
      if (i === -1)
        throw erroDeCelula(esquema, linha, coluna, 'um dia da semana', valor);
      return i;
    }
  }
}

function escreverCelula(coluna: Coluna, valor: unknown): string {
  if (valor === undefined || valor === null) return '';
  switch (coluna.tipo) {
    case 'booleano':
      return valor ? 'sim' : 'não';
    case 'diaSemana':
      return DIAS_DA_SEMANA[valor as number];
    case 'inteiro':
      return Number(valor).toString();
    default:
      return valor as string;
  }
}

/**
 * Converte uma linha da planilha em registro, localizando cada campo pelo nome da coluna.
 * `numeroLinha` é o número que a costureira vê na planilha, usado nas mensagens de erro.
 */
export function linhaParaRegistro<T>(
  esquema: Esquema,
  cabecalho: string[],
  linha: string[],
  numeroLinha: number,
): T {
  const registro: Record<string, unknown> = {};
  for (const coluna of esquema.colunas) {
    const i = cabecalho.indexOf(coluna.nome);
    const valor = lerCelula(
      esquema,
      numeroLinha,
      coluna,
      i === -1 ? '' : (linha[i] ?? ''),
    );
    if (valor !== undefined) registro[coluna.campo] = valor;
  }
  for (const coluna of esquema.colunas) {
    if (coluna.seVaziaCopia && registro[coluna.campo] === undefined) {
      registro[coluna.campo] = registro[coluna.seVaziaCopia];
    }
  }
  return registro as T;
}

/**
 * Converte um registro em linha, na ordem do cabeçalho da planilha.
 * Colunas que o sistema não conhece mantêm o valor de `linhaAtual`.
 */
export function registroParaLinha(
  esquema: Esquema,
  cabecalho: string[],
  registro: object,
  linhaAtual: string[] = [],
): string[] {
  const campos = registro as Record<string, unknown>;
  return cabecalho.map((nome, i) => {
    const coluna = esquema.colunas.find((c) => c.nome === nome);
    return coluna
      ? escreverCelula(coluna, campos[coluna.campo])
      : (linhaAtual[i] ?? '');
  });
}
