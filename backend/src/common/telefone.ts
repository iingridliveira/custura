import { DadosInvalidosError } from './erros';

/**
 * Padroniza um telefone brasileiro no formato E.164 (+55 DDD número).
 * O telefone é a chave de identificação do cliente, então dois jeitos de escrever
 * o mesmo número precisam resultar no mesmo texto.
 */
export function normalizarTelefone(entrada: string): string {
  if (typeof entrada !== 'string' || !entrada.trim()) {
    throw new DadosInvalidosError('Informe o telefone.');
  }
  let digitos = entrada.replace(/\D/g, '');
  if (digitos.length === 10 || digitos.length === 11) digitos = '55' + digitos;
  if (
    !digitos.startsWith('55') ||
    (digitos.length !== 12 && digitos.length !== 13)
  ) {
    throw new DadosInvalidosError(`Telefone inválido: ${entrada}`);
  }

  const ddd = digitos.slice(2, 4);
  let numero = digitos.slice(4);
  // O WhatsApp ainda entrega alguns celulares antigos sem o nono dígito.
  // Celulares começam com 6 a 9; fixos (2 a 5) continuam com 8 dígitos.
  if (numero.length === 8 && /^[6-9]/.test(numero)) numero = '9' + numero;
  if (numero.length === 9 && !numero.startsWith('9')) {
    throw new DadosInvalidosError(`Telefone inválido: ${entrada}`);
  }
  return `+55${ddd}${numero}`;
}
