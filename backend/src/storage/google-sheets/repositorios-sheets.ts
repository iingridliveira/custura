import { randomUUID } from 'node:crypto';
import { ErroDeArmazenamento } from '../../common/erros';
import { FilaExclusiva } from '../../common/fila-exclusiva';
import { Repositorio } from '../../common/repositorio';
import type {
  Agendamento,
  AgendamentosRepository,
} from '../../modules/appointments/appointments.repository';
import type {
  BloqueiosRepository,
  ConfiguracoesRepository,
  ExpedientesRepository,
  HorariosEspeciaisRepository,
} from '../../modules/availability/availability.repository';
import {
  Bloqueio,
  CONFIGURACOES_PADRAO,
  Configuracoes,
  Expediente,
  HorarioEspecial,
  TIPOS_DE_VISITA,
  TipoVisita,
} from '../../modules/availability/availability.types';
import type {
  Cliente,
  ClientesRepository,
} from '../../modules/customers/customers.repository';
import type {
  Servico,
  ServicosRepository,
} from '../../modules/services/services.repository';
import { ClienteSheets } from './cliente-sheets';
import { linhaParaRegistro, registroParaLinha } from './conversao';
import { ABA_CONFIGURACOES, Esquema, ESQUEMAS } from './esquemas';

interface LinhaLida {
  /** Número da linha na planilha (o cabeçalho é a 1). */
  numero: number;
  valores: string[];
}

const vazia = (linha: string[]) => linha.every((c) => c.trim() === '');

/**
 * Repositório genérico sobre uma aba. Toda operação passa por uma fila própria da aba:
 * os números de linha lidos continuam válidos até a gravação, dentro deste processo.
 */
class RepositorioSheets<T extends { id: string }> extends Repositorio<T> {
  private readonly fila = new FilaExclusiva();

  constructor(
    private readonly planilha: ClienteSheets,
    private readonly esquema: Esquema,
  ) {
    super();
  }

  private async ler(): Promise<{ cabecalho: string[]; linhas: LinhaLida[] }> {
    const [cabecalho = [], ...resto] = await this.planilha.lerAba(
      this.esquema.aba,
    );
    const nomes = cabecalho.map((c) => c.trim());
    const faltando = this.esquema.colunas
      .map((c) => c.nome)
      .filter((n) => !nomes.includes(n));
    if (faltando.length) {
      throw new ErroDeArmazenamento(
        `Planilha, aba ${this.esquema.aba}: faltam as colunas ${faltando.join(', ')}.`,
      );
    }
    const linhas = resto
      .map((valores, i) => ({ numero: i + 2, valores }))
      .filter((l) => !vazia(l.valores));
    return { cabecalho: nomes, linhas };
  }

  private async lerRegistros(): Promise<{
    cabecalho: string[];
    linhas: (LinhaLida & { registro: T })[];
  }> {
    const { cabecalho, linhas } = await this.ler();
    const iId = cabecalho.indexOf('id');
    const resultado: (LinhaLida & { registro: T })[] = [];
    for (const linha of linhas) {
      if (!linha.valores[iId]?.trim()) {
        // Linha digitada à mão: ganha um id, gravado na planilha para não mudar a cada leitura.
        const valores = [...linha.valores];
        while (valores.length < cabecalho.length) valores.push('');
        valores[iId] = randomUUID();
        await this.planilha.atualizarLinha(
          this.esquema.aba,
          linha.numero,
          valores,
        );
        linha.valores = valores;
      }
      const registro = linhaParaRegistro<T>(
        this.esquema,
        cabecalho,
        linha.valores,
        linha.numero,
      );
      resultado.push({ ...linha, registro });
    }
    return { cabecalho, linhas: resultado };
  }

  listar(): Promise<T[]> {
    return this.fila.executar(async () =>
      (await this.lerRegistros()).linhas.map((l) => l.registro),
    );
  }

  async buscarPorId(id: string): Promise<T | null> {
    return (await this.listar()).find((r) => r.id === id) ?? null;
  }

  salvar(registro: T): Promise<T> {
    return this.fila.executar(async () => {
      const { cabecalho, linhas } = await this.lerRegistros();
      const existente = linhas.find((l) => l.registro.id === registro.id);
      if (existente) {
        await this.planilha.atualizarLinha(
          this.esquema.aba,
          existente.numero,
          registroParaLinha(
            this.esquema,
            cabecalho,
            registro,
            existente.valores,
          ),
        );
      } else {
        await this.planilha.acrescentarLinhas(this.esquema.aba, [
          registroParaLinha(this.esquema, cabecalho, registro),
        ]);
      }
      return structuredClone(registro);
    });
  }

  remover(id: string): Promise<void> {
    return this.fila.executar(async () => {
      const { linhas } = await this.lerRegistros();
      const existente = linhas.find((l) => l.registro.id === id);
      if (existente)
        await this.planilha.excluirLinha(this.esquema.aba, existente.numero);
    });
  }
}

export class ClientesSheets
  extends RepositorioSheets<Cliente>
  implements ClientesRepository
{
  constructor(planilha: ClienteSheets) {
    super(planilha, ESQUEMAS.clientes);
  }
}

export class ServicosSheets
  extends RepositorioSheets<Servico>
  implements ServicosRepository
{
  constructor(planilha: ClienteSheets) {
    super(planilha, ESQUEMAS.servicos);
  }
}

export class ExpedientesSheets
  extends RepositorioSheets<Expediente>
  implements ExpedientesRepository
{
  constructor(planilha: ClienteSheets) {
    super(planilha, ESQUEMAS.expedientes);
  }
}

export class HorariosEspeciaisSheets
  extends RepositorioSheets<HorarioEspecial>
  implements HorariosEspeciaisRepository
{
  constructor(planilha: ClienteSheets) {
    super(planilha, ESQUEMAS.horariosEspeciais);
  }
}

export class BloqueiosSheets
  extends RepositorioSheets<Bloqueio>
  implements BloqueiosRepository
{
  constructor(planilha: ClienteSheets) {
    super(planilha, ESQUEMAS.bloqueios);
  }
}

export class AgendamentosSheets
  extends RepositorioSheets<Agendamento>
  implements AgendamentosRepository
{
  constructor(planilha: ClienteSheets) {
    super(planilha, ESQUEMAS.agendamentos);
  }
}

// ---- Configurações (aba chave/valor) ----

type CampoNumerico = Exclude<
  keyof Configuracoes,
  'tiposVisitaDisponiveis' | 'roboAtivo'
>;

const CHAVES_NUMERICAS: Record<string, CampoNumerico> = {
  passo_min: 'passoMin',
  antecedencia_minima_min: 'antecedenciaMinimaMin',
  dias_maximos_futuro: 'diasMaximosFuturo',
  intervalo_entre_atendimentos_min: 'intervaloEntreAtendimentosMin',
};
const CHAVE_TIPOS = 'tipos_visita_disponiveis';
const CHAVE_ROBO = 'robo_ativo';
const SIM_NAO: Record<string, boolean> = { sim: true, nao: false, não: false };

/** Linhas criadas numa planilha nova. As sem valor são para a costureira preencher. */
export const LINHAS_PADRAO_CONFIGURACOES: string[][] = [
  ['nome_estabelecimento', '', 'Nome do ateliê mostrado aos clientes'],
  ['endereco', '', 'Endereço ou orientação para chegar'],
  ['telefone_contato', '', 'Telefone com DDD'],
  [
    'antecedencia_minima_min',
    String(CONFIGURACOES_PADRAO.antecedenciaMinimaMin),
    'Minutos mínimos entre agora e o horário marcado',
  ],
  [
    'dias_maximos_futuro',
    String(CONFIGURACOES_PADRAO.diasMaximosFuturo),
    'Até quantos dias à frente aceita marcação',
  ],
  [
    'intervalo_entre_atendimentos_min',
    String(CONFIGURACOES_PADRAO.intervaloEntreAtendimentosMin),
    'Folga em minutos entre dois atendimentos',
  ],
  [
    'passo_min',
    String(CONFIGURACOES_PADRAO.passoMin),
    'De quantos em quantos minutos os horários são oferecidos',
  ],
  [
    CHAVE_TIPOS,
    CONFIGURACOES_PADRAO.tiposVisitaDisponiveis.join(','),
    'Tipos de visita aceitos, separados por vírgula',
  ],
  [
    CHAVE_ROBO,
    'sim',
    'O robô do WhatsApp responde as clientes (sim/não). "não" pausa o robô',
  ],
  [
    'politica_cancelamento',
    '',
    'Texto enviado ao cliente sobre cancelar ou remarcar',
  ],
];

export class ConfiguracoesSheets implements ConfiguracoesRepository {
  private readonly fila = new FilaExclusiva();

  constructor(private readonly planilha: ClienteSheets) {}

  private async ler(): Promise<
    { chave: string; valor: string; numero: number; valores: string[] }[]
  > {
    const [, ...linhas] = await this.planilha.lerAba(ABA_CONFIGURACOES);
    return linhas
      .map((valores, i) => ({
        chave: (valores[0] ?? '').trim(),
        valor: (valores[1] ?? '').trim(),
        numero: i + 2,
        valores,
      }))
      .filter((l) => l.chave !== '');
  }

  obter(): Promise<Configuracoes> {
    return this.fila.executar(async () => {
      const cfg: Configuracoes = structuredClone(CONFIGURACOES_PADRAO);
      for (const { chave, valor, numero } of await this.ler()) {
        if (valor === '') continue;
        const erro = (esperado: string) =>
          new ErroDeArmazenamento(
            `Planilha, aba ${ABA_CONFIGURACOES}, linha ${numero}: "${chave}" deveria ser ${esperado} (está "${valor}").`,
          );
        if (chave in CHAVES_NUMERICAS) {
          if (!/^\d+$/.test(valor)) throw erro('um número inteiro');
          cfg[CHAVES_NUMERICAS[chave]] = Number(valor);
        } else if (chave === CHAVE_TIPOS) {
          const tipos = valor
            .split(',')
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean);
          if (
            !tipos.length ||
            !tipos.every((t) => TIPOS_DE_VISITA.includes(t as TipoVisita))
          ) {
            throw erro(`uma lista com ${TIPOS_DE_VISITA.join(' e/ou ')}`);
          }
          cfg.tiposVisitaDisponiveis = tipos as TipoVisita[];
        } else if (chave === CHAVE_ROBO) {
          const ativo = SIM_NAO[valor.toLowerCase()];
          if (ativo === undefined) throw erro('sim ou não');
          cfg.roboAtivo = ativo;
        }
      }
      return cfg;
    });
  }

  salvar(configuracoes: Configuracoes): Promise<Configuracoes> {
    return this.fila.executar(async () => {
      const linhas = await this.ler();
      const valores: [string, string][] = [
        ...Object.entries(CHAVES_NUMERICAS).map(
          ([chave, campo]) =>
            [chave, String(configuracoes[campo])] as [string, string],
        ),
        [CHAVE_TIPOS, configuracoes.tiposVisitaDisponiveis.join(',')],
        [CHAVE_ROBO, configuracoes.roboAtivo ? 'sim' : 'não'],
      ];
      const novas: string[][] = [];
      for (const [chave, valor] of valores) {
        const linha = linhas.find((l) => l.chave === chave);
        if (!linha) {
          novas.push(
            LINHAS_PADRAO_CONFIGURACOES.find((l) => l[0] === chave)!.with(
              1,
              valor,
            ),
          );
        } else if (linha.valor !== valor) {
          const atualizada = [...linha.valores];
          while (atualizada.length < 2) atualizada.push('');
          atualizada[1] = valor;
          await this.planilha.atualizarLinha(
            ABA_CONFIGURACOES,
            linha.numero,
            atualizada,
          );
        }
      }
      if (novas.length)
        await this.planilha.acrescentarLinhas(ABA_CONFIGURACOES, novas);
      return structuredClone(configuracoes);
    });
  }
}
