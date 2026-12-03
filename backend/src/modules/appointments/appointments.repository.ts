import { Repositorio } from '../../common/repositorio';
import type { TipoVisita } from '../availability/availability.types';

export const STATUS = [
  'solicitado',
  'confirmado',
  'concluido',
  'cancelado',
] as const;
export type StatusAgendamento = (typeof STATUS)[number];

export const ORIGENS = ['whatsapp', 'web', 'mobile'] as const;
export type Origem = (typeof ORIGENS)[number];

/** Linha da aba `Agendamentos`. */
export interface Agendamento {
  id: string;
  clienteId: string;
  data: string;
  horaInicio: string;
  horaFim: string;
  /** Id do serviço no catálogo. */
  servicoId: string;
  /** Nome do serviço no momento da marcação, para o histórico não mudar se o catálogo mudar. */
  servico: string;
  descricao: string;
  tipoVisita: TipoVisita;
  status: StatusAgendamento;
  origem: Origem;
  observacoes: string;
  /** Instante ISO 8601 da criação. */
  criadoEm: string;
}

export abstract class AgendamentosRepository extends Repositorio<Agendamento> {}
