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

/** Uma faixa de atendimento de um dia, com intervalo opcional dentro dela. */
export interface FaixaDeHorario {
  horaInicio: string;
  horaFim: string;
  intervaloInicio?: string;
  intervaloFim?: string;
}

/**
 * Linha da aba `HorariosEspeciais`: faixa que vale só para uma data. Quando a data
 * tem alguma, elas substituem todas as faixas da semana padrão naquele dia.
 */
export interface HorarioEspecial extends FaixaDeHorario {
  id: string;
  data: string;
}

/** Como um dia aparece no calendário (SPEC-03, seção 3). */
export type SituacaoDoDia = 'padrao' | 'especial' | 'fechado';

export interface DiaDaAgenda {
  data: string;
  situacao: SituacaoDoDia;
  /** Faixas que valem no dia; vazia quando ele está fechado. */
  faixas: FaixaDeHorario[];
  /** Bloqueios que tocam o dia, de horas ou de dia inteiro. */
  bloqueios: Bloqueio[];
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
  /** "Pausar o robô" do app: false deixa todas as conversas do WhatsApp para a Dona Rosa. */
  roboAtivo: boolean;
}

export const CONFIGURACOES_PADRAO: Configuracoes = {
  tiposVisitaDisponiveis: ['avaliacao', 'execucao'],
  passoMin: 30,
  antecedenciaMinimaMin: 120,
  diasMaximosFuturo: 30,
  intervaloEntreAtendimentosMin: 0,
  roboAtivo: true,
};
