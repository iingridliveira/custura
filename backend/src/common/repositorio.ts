/**
 * Contrato mínimo de armazenamento de uma aba/tabela.
 * As regras de negócio dependem só disto; Google Sheets, memória ou PostgreSQL
 * entram como implementações (ver docs/adr/0001).
 */
export abstract class Repositorio<T extends { id: string }> {
  abstract listar(): Promise<T[]>;
  abstract buscarPorId(id: string): Promise<T | null>;
  /** Insere ou substitui o registro com o mesmo id. */
  abstract salvar(registro: T): Promise<T>;
  abstract remover(id: string): Promise<void>;
}
