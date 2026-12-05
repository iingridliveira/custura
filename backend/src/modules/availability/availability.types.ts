/** Linha da aba `Disponibilidade`: o expediente de um dia da semana. */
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

/** Linha da aba `Bloqueios`: folga, compromisso ou período indisponível. */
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

export const TIPOS_DE_VISITA = ['avaliacao', 'execucao'] as const;
export type TipoVisita = (typeof TIPOS_DE_VISITA)[number];

/** Valores da aba `Configuracoes` usados pelas regras de agenda. */
export interface Configuracoes {
  /** Tipos de visita que a costureira está aceitando. */
  tiposVisitaDisponiveis: TipoVisita[];
  /** De quantos em quantos minutos os horários são oferecidos. */
  passoMin: number;
  /** Quanto tempo antes, no mínimo, um horário pode ser marcado. */
  antecedenciaMinimaMin: number;
  /** Até quantos dias no futuro a agenda aceita marcações. */
  diasMaximosFuturo: number;
  /** Folga obrigatória entre dois atendimentos. */
  intervaloEntreAtendimentosMin: number;
}

export const CONFIGURACOES_PADRAO: Configuracoes = {
  tiposVisitaDisponiveis: ['avaliacao', 'execucao'],
  passoMin: 30,
  antecedenciaMinimaMin: 120,
  diasMaximosFuturo: 30,
  intervaloEntreAtendimentosMin: 0,
};
