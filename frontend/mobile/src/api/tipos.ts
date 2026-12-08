/**
 * Formatos devolvidos pela API do backend (`backend/src/modules/`).
 * Datas são texto local de America/Fortaleza: `AAAA-MM-DD` e `HH:mm`.
 */

export type StatusAgendamento =
  | 'solicitado'
  | 'confirmado'
  | 'concluido'
  | 'cancelado';
export type Origem = 'whatsapp' | 'web' | 'mobile';
export type TipoVisita = 'avaliacao' | 'execucao';

export interface Cliente {
  id: string;
  nome: string;
  /** E.164, por exemplo +5585999998888. */
  telefone: string;
  dataCadastro: string;
  observacoes: string;
  ativo: boolean;
}

export interface Servico {
  id: string;
  nome: string;
  descricao: string;
  /** Em minutos. */
  duracaoEstimada: number;
  ativo: boolean;
}

export interface Agendamento {
  id: string;
  clienteId: string;
  data: string;
  horaInicio: string;
  horaFim: string;
  servicoId: string;
  /** Nome do serviço no momento da marcação. */
  servico: string;
  descricao: string;
  tipoVisita: TipoVisita;
  status: StatusAgendamento;
  origem: Origem;
  observacoes: string;
  criadoEm: string;
}

export interface Expediente {
  id: string;
  /** 0 = domingo ... 6 = sábado. */
  diaSemana: number;
  horaInicio: string;
  horaFim: string;
  intervaloInicio?: string;
  intervaloFim?: string;
  ativo: boolean;
}

/** Faixa de horário de um dia da semana, como o app envia para criar ou alterar. */
export type DadosDeFaixa = Pick<
  Expediente,
  'diaSemana' | 'horaInicio' | 'horaFim' | 'intervaloInicio' | 'intervaloFim'
>;

/** Faixa de atendimento de um dia, com intervalo opcional dentro dela. */
export interface FaixaDeHorario {
  horaInicio: string;
  horaFim: string;
  intervaloInicio?: string;
  intervaloFim?: string;
}

export type SituacaoDoDia = 'padrao' | 'especial' | 'fechado';

/** Um dia como o backend o vê (`GET /agenda/dias`). */
export interface DiaDaAgenda {
  data: string;
  situacao: SituacaoDoDia;
  /** Faixas que valem no dia; vazia quando ele está fechado. */
  faixas: FaixaDeHorario[];
  /** Bloqueios que tocam o dia, de horas ou de dia inteiro. */
  bloqueios: Bloqueio[];
}

export interface Bloqueio {
  id: string;
  data: string;
  /** Último dia bloqueado; igual a `data` num bloqueio de um dia. */
  dataFim: string;
  horaInicio?: string;
  horaFim?: string;
  motivo: string;
  diaInteiro: boolean;
}

/** Como o app pede um bloqueio. Com `dataFim` diferente de `data`, é um período de dia inteiro. */
export type NovoBloqueio = Omit<Bloqueio, 'id' | 'dataFim'> & { dataFim?: string };

export interface Configuracoes {
  tiposVisitaDisponiveis: TipoVisita[];
  passoMin: number;
  antecedenciaMinimaMin: number;
  diasMaximosFuturo: number;
  intervaloEntreAtendimentosMin: number;
}

export interface NovoAgendamento {
  clienteId: string;
  servicoId: string;
  data: string;
  horaInicio: string;
  tipoVisita: TipoVisita;
  descricao?: string;
  observacoes?: string;
}
