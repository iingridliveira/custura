import { Repositorio } from '../../common/repositorio';

/**
 * Linha da aba `Servicos`. Não há preço nem prazo de propósito: o agente
 * não pode informar valores que a costureira não confirmou.
 */
export interface Servico {
  id: string;
  nome: string;
  descricao: string;
  /** Em minutos; define quanto tempo o atendimento ocupa na agenda. */
  duracaoEstimada: number;
  ativo: boolean;
}

export abstract class ServicosRepository extends Repositorio<Servico> {}
