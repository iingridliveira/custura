/**
 * Como cada aba da planilha corresponde a um registro do sistema.
 * Os nomes das colunas seguem a seção 7 dos requisitos.
 */
export type TipoColuna =
  /** Texto livre; célula vazia vira ''. */
  | 'texto'
  /** Texto que pode faltar; célula vazia deixa o campo de fora do registro. */
  | 'opcional'
  | 'inteiro'
  /** Gravado como "sim"/"não". Célula vazia é erro, salvo se houver `padrao`. */
  | 'booleano'
  /** Gravado como "segunda", "terca"...; aceita também 0 a 6. */
  | 'diaSemana';

export interface Coluna {
  nome: string;
  campo: string;
  tipo: TipoColuna;
  padrao?: boolean;
  /** Célula vazia recebe o valor deste outro campo do registro. */
  seVaziaCopia?: string;
  /**
   * Coluna criada depois que a planilha já estava em uso: se faltar, o backend
   * acrescenta o cabeçalho no fim da aba ao iniciar, em vez de recusar.
   */
  acrescentavel?: boolean;
}

export interface Esquema {
  aba: string;
  colunas: Coluna[];
}

const c = (
  nome: string,
  campo: string,
  tipo: TipoColuna = 'texto',
  padrao?: boolean,
): Coluna => ({
  nome,
  campo,
  tipo,
  padrao,
});

export const ESQUEMAS = {
  clientes: {
    aba: 'Clientes',
    colunas: [
      c('id', 'id'),
      c('nome', 'nome'),
      c('telefone', 'telefone'),
      c('data_cadastro', 'dataCadastro'),
      c('observacoes', 'observacoes'),
      c('ativo', 'ativo', 'booleano'),
    ],
  },
  agendamentos: {
    aba: 'Agendamentos',
    colunas: [
      c('id', 'id'),
      c('cliente_id', 'clienteId'),
      c('data', 'data'),
      c('hora_inicio', 'horaInicio'),
      c('hora_fim', 'horaFim'),
      c('servico_id', 'servicoId'),
      c('servico', 'servico'),
      c('descricao', 'descricao'),
      c('tipo_visita', 'tipoVisita'),
      c('status', 'status'),
      c('origem', 'origem'),
      c('observacoes', 'observacoes'),
      c('criado_em', 'criadoEm'),
    ],
  },
  expedientes: {
    aba: 'Disponibilidade',
    colunas: [
      c('id', 'id'),
      c('dia_semana', 'diaSemana', 'diaSemana'),
      c('hora_inicio', 'horaInicio'),
      c('hora_fim', 'horaFim'),
      c('intervalo_inicio', 'intervaloInicio', 'opcional'),
      c('intervalo_fim', 'intervaloFim', 'opcional'),
      c('ativo', 'ativo', 'booleano'),
    ],
  },
  horariosEspeciais: {
    aba: 'HorariosEspeciais',
    colunas: [
      c('id', 'id'),
      c('data', 'data'),
      c('hora_inicio', 'horaInicio'),
      c('hora_fim', 'horaFim'),
      c('intervalo_inicio', 'intervaloInicio', 'opcional'),
      c('intervalo_fim', 'intervaloFim', 'opcional'),
    ],
  },
  bloqueios: {
    aba: 'Bloqueios',
    colunas: [
      c('id', 'id'),
      c('data', 'data'),
      c('hora_inicio', 'horaInicio', 'opcional'),
      c('hora_fim', 'horaFim', 'opcional'),
      c('motivo', 'motivo'),
      c('dia_inteiro', 'diaInteiro', 'booleano', false),
      {
        ...c('data_fim', 'dataFim', 'opcional'),
        seVaziaCopia: 'data',
        acrescentavel: true,
      },
    ],
  },
  servicos: {
    aba: 'Servicos',
    colunas: [
      c('id', 'id'),
      c('nome', 'nome'),
      c('descricao', 'descricao'),
      c('duracao_estimada', 'duracaoEstimada', 'inteiro'),
      c('ativo', 'ativo', 'booleano'),
    ],
  },
} satisfies Record<string, Esquema>;

/** A aba `Configuracoes` é chave/valor, uma configuração por linha. */
export const ABA_CONFIGURACOES = 'Configuracoes';
export const CABECALHO_CONFIGURACOES = ['chave', 'valor', 'descricao'];
