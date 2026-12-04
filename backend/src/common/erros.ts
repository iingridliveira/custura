/** Erros de domínio. O filtro HTTP traduz cada um para o status adequado. */
export class ErroDeDominio extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = new.target.name;
  }
}

/** Dados ausentes ou em formato inválido (HTTP 400). */
export class DadosInvalidosError extends ErroDeDominio {}

/** Registro inexistente (HTTP 404). */
export class NaoEncontradoError extends ErroDeDominio {}

/** Operação incompatível com o estado atual, como horário já ocupado (HTTP 409). */
export class ConflitoError extends ErroDeDominio {}

/**
 * O armazenamento (planilha) está fora do ar ou com dados que não dá para ler (HTTP 503).
 * Nada deve ser confirmado ao usuário quando isso acontece.
 */
export class ErroDeArmazenamento extends ErroDeDominio {}
