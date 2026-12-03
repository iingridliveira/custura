import { DadosInvalidosError } from './erros';

/** Texto obrigatório, sem espaços nas pontas. */
export function textoObrigatorio(valor: unknown, campo: string): string {
  if (typeof valor !== 'string' || !valor.trim()) {
    throw new DadosInvalidosError(`Informe ${campo}.`);
  }
  return valor.trim();
}

/** Texto opcional: ausente vira '', qualquer outro tipo é erro. */
export function textoOpcional(valor: unknown, campo: string): string {
  if (valor === undefined || valor === null) return '';
  if (typeof valor !== 'string')
    throw new DadosInvalidosError(`${campo} deve ser texto.`);
  return valor.trim();
}

export function inteiroPositivo(valor: unknown, campo: string): number {
  if (typeof valor !== 'number' || !Number.isInteger(valor) || valor <= 0) {
    throw new DadosInvalidosError(
      `${campo} deve ser um número inteiro maior que zero.`,
    );
  }
  return valor;
}

export function booleano(valor: unknown, campo: string): boolean {
  if (typeof valor !== 'boolean')
    throw new DadosInvalidosError(`${campo} deve ser verdadeiro ou falso.`);
  return valor;
}

export function umDe<T extends string>(
  valor: unknown,
  opcoes: readonly T[],
  campo: string,
): T {
  if (typeof valor !== 'string' || !opcoes.includes(valor as T)) {
    throw new DadosInvalidosError(
      `${campo} deve ser um de: ${opcoes.join(', ')}.`,
    );
  }
  return valor as T;
}
