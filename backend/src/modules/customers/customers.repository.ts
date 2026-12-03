import { Repositorio } from '../../common/repositorio';

/** Linha da aba `Clientes`. */
export interface Cliente {
  id: string;
  nome: string;
  /** Formato E.164, por exemplo +5585999998888. */
  telefone: string;
  dataCadastro: string;
  observacoes: string;
  ativo: boolean;
}

export abstract class ClientesRepository extends Repositorio<Cliente> {}
