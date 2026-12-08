import type {
  Agendamento,
  Bloqueio,
  Cliente,
  Configuracoes,
  DadosDeFaixa,
  DiaDaAgenda,
  Expediente,
  FaixaDeHorario,
  NovoAgendamento,
  NovoBloqueio,
  Servico,
  StatusAgendamento,
  TipoVisita,
} from './tipos';

/** Erro de uma chamada à API, com a mensagem em português que o backend devolveu. */
export class ErroDaApi extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly semConexao = false,
  ) {
    super(message);
    this.name = 'ErroDaApi';
  }
}

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

const SEM_CONEXAO =
  'Sem conexão com o sistema do ateliê. Confira a internet e tente de novo.';

/** Monta `?a=1&b=2` só com os parâmetros preenchidos. */
function consulta(params: Record<string, string | undefined>): string {
  const partes = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(v as string)}`);
  return partes.length ? `?${partes.join('&')}` : '';
}

export function criarApi(base: string, fetchFn: Fetch = fetch) {
  async function pedir<T>(
    metodo: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    caminho: string,
    corpo?: unknown,
  ): Promise<T> {
    const init: RequestInit = {
      method: metodo,
      headers:
        corpo === undefined
          ? { Accept: 'application/json' }
          : { Accept: 'application/json', 'Content-Type': 'application/json' },
    };
    if (corpo !== undefined) init.body = JSON.stringify(corpo);

    let resposta: Response;
    try {
      resposta = await fetchFn(`${base}${caminho}`, init);
    } catch {
      throw new ErroDaApi(SEM_CONEXAO, 0, true);
    }
    if (resposta.status === 204) return undefined as T;
    const dados: unknown = await resposta.json().catch(() => undefined);
    if (!resposta.ok) {
      const mensagem =
        (dados as { mensagem?: string } | undefined)?.mensagem ??
        `Não foi possível concluir (erro ${resposta.status}).`;
      throw new ErroDaApi(mensagem, resposta.status);
    }
    return dados as T;
  }

  return {
    clientes: {
      listar: () => pedir<Cliente[]>('GET', '/clientes'),
      obter: (id: string) => pedir<Cliente>('GET', `/clientes/${id}`),
      cadastrar: (dados: { nome: string; telefone: string; observacoes?: string }) =>
        pedir<Cliente>('POST', '/clientes', dados),
      atualizar: (
        id: string,
        dados: Partial<Pick<Cliente, 'nome' | 'telefone' | 'observacoes' | 'ativo'>>,
      ) => pedir<Cliente>('PATCH', `/clientes/${id}`, dados),
      historico: (id: string) =>
        pedir<Agendamento[]>('GET', `/clientes/${id}/agendamentos`),
    },
    servicos: {
      listar: () => pedir<Servico[]>('GET', '/servicos'),
      obter: (id: string) => pedir<Servico>('GET', `/servicos/${id}`),
      criar: (dados: { nome: string; descricao?: string; duracaoEstimada: number }) =>
        pedir<Servico>('POST', '/servicos', dados),
      atualizar: (id: string, dados: Partial<Omit<Servico, 'id'>>) =>
        pedir<Servico>('PATCH', `/servicos/${id}`, dados),
    },
    agenda: {
      horariosLivres: (data: string, servicoId: string) =>
        pedir<string[]>('GET', `/agenda/horarios-livres${consulta({ data, servicoId })}`),
      expedientes: () => pedir<Expediente[]>('GET', '/agenda/expedientes'),
      criarExpediente: (dados: DadosDeFaixa) =>
        pedir<Expediente>('POST', '/agenda/expedientes', dados),
      atualizarExpediente: (id: string, dados: DadosDeFaixa) =>
        pedir<Expediente>('PUT', `/agenda/expedientes/${id}`, dados),
      removerExpediente: (id: string) => pedir<void>('DELETE', `/agenda/expedientes/${id}`),
      bloqueios: (de?: string, ate?: string) =>
        pedir<Bloqueio[]>('GET', `/agenda/bloqueios${consulta({ de, ate })}`),
      criarBloqueio: (dados: NovoBloqueio) =>
        pedir<Bloqueio>('POST', '/agenda/bloqueios', dados),
      removerBloqueio: (id: string) => pedir<void>('DELETE', `/agenda/bloqueios/${id}`),
      dias: (de: string, ate: string) => pedir<DiaDaAgenda[]>('GET', `/agenda/dias${consulta({ de, ate })}`),
      mudarHorariosDoDia: (data: string, faixas: FaixaDeHorario[]) =>
        pedir<unknown>('PUT', `/agenda/dias/${data}/horarios`, { faixas }),
      voltarAoPadrao: (data: string) => pedir<void>('DELETE', `/agenda/dias/${data}/horarios`),
      configuracoes: () => pedir<Configuracoes>('GET', '/agenda/configuracoes'),
    },
    agendamentos: {
      listar: (filtro: { de?: string; ate?: string; status?: StatusAgendamento } = {}) =>
        pedir<Agendamento[]>('GET', `/agendamentos${consulta(filtro)}`),
      obter: (id: string) => pedir<Agendamento>('GET', `/agendamentos/${id}`),
      criar: (dados: NovoAgendamento) =>
        pedir<Agendamento>('POST', '/agendamentos', { ...dados, origem: 'mobile' }),
      atualizar: (
        id: string,
        dados: { descricao?: string; observacoes?: string; tipoVisita?: TipoVisita },
      ) => pedir<Agendamento>('PATCH', `/agendamentos/${id}`, dados),
      alterarStatus: (id: string, status: StatusAgendamento) =>
        pedir<Agendamento>('PATCH', `/agendamentos/${id}/status`, { status }),
      cancelar: (id: string) => pedir<Agendamento>('POST', `/agendamentos/${id}/cancelar`),
      remarcar: (id: string, novo: { data: string; horaInicio: string }) =>
        pedir<Agendamento>('POST', `/agendamentos/${id}/remarcar`, novo),
    },
  };
}

export type Api = ReturnType<typeof criarApi>;
