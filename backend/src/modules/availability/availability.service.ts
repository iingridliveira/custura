import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DadosInvalidosError, NaoEncontradoError } from '../../common/erros';
import {
  dataValida,
  horaValida,
  paraMinutos,
  somarDias,
} from '../../common/fuso-horario';
import { Relogio } from '../../common/relogio';
import { booleano, textoOpcional } from '../../common/validacao';
import { AgendamentosRepository } from '../appointments/appointments.repository';
import { ServicesService } from '../services/services.service';
import {
  BloqueiosRepository,
  ConfiguracoesRepository,
  ExpedientesRepository,
  HorariosEspeciaisRepository,
} from './availability.repository';
import {
  Bloqueio,
  Configuracoes,
  DiaDaAgenda,
  Expediente,
  FaixaDeHorario,
  HorarioEspecial,
  TIPOS_DE_VISITA,
} from './availability.types';
import {
  bloqueioCobre,
  calcularHorariosLivres,
  ContextoDeAgenda,
  faixasDaData,
} from './horarios-livres';

export type DadosDeExpediente = Omit<Expediente, 'id' | 'ativo'> & {
  id?: string;
  ativo?: boolean;
};
export type NovoBloqueio = Omit<
  Bloqueio,
  'id' | 'dataFim' | 'motivo' | 'diaInteiro'
> & {
  /** Último dia de um período; ausente, o bloqueio vale só para `data`. */
  dataFim?: string;
  motivo?: string;
  diaInteiro?: boolean;
};

/** Maior período que se fecha de uma vez, contando o primeiro e o último dia. */
export const DIAS_MAXIMOS_DO_PERIODO = 90;

function exigirData(data: unknown): string {
  if (!dataValida(data))
    throw new DadosInvalidosError('Informe a data no formato AAAA-MM-DD.');
  return data;
}

function exigirHora(hora: unknown, campo: string): string {
  if (!horaValida(hora))
    throw new DadosInvalidosError(`Informe ${campo} no formato HH:mm.`);
  return hora;
}

function exigirFaixa(inicio: string, fim: string, oQue: string): void {
  if (paraMinutos(inicio) >= paraMinutos(fim)) {
    throw new DadosInvalidosError(`O início ${oQue} precisa ser antes do fim.`);
  }
}

/**
 * Confere uma faixa de atendimento (da semana padrão ou de uma data) e devolve só os
 * campos dela. `nome` entra nas mensagens: "do expediente", "da faixa".
 */
function validarFaixa(dados: Partial<FaixaDeHorario>, nome: string) {
  const horaInicio = exigirHora(dados.horaInicio, `o início ${nome}`);
  const horaFim = exigirHora(dados.horaFim, `o fim ${nome}`);
  exigirFaixa(horaInicio, horaFim, nome);
  const faixa: FaixaDeHorario = { horaInicio, horaFim };
  if (dados.intervaloInicio || dados.intervaloFim) {
    const ii = exigirHora(dados.intervaloInicio, 'o início do intervalo');
    const fi = exigirHora(dados.intervaloFim, 'o fim do intervalo');
    exigirFaixa(ii, fi, 'do intervalo');
    if (
      paraMinutos(ii) < paraMinutos(horaInicio) ||
      paraMinutos(fi) > paraMinutos(horaFim)
    ) {
      throw new DadosInvalidosError(
        `O intervalo precisa ficar dentro ${nome}.`,
      );
    }
    faixa.intervaloInicio = ii;
    faixa.intervaloFim = fi;
  }
  return faixa;
}

/** Recusa a faixa se ela cruzar alguma das outras faixas do mesmo dia. */
function recusarSobreposicao(faixa: FaixaDeHorario, outras: FaixaDeHorario[]) {
  const sobreposta = outras.find(
    (e) =>
      paraMinutos(e.horaInicio) < paraMinutos(faixa.horaFim) &&
      paraMinutos(faixa.horaInicio) < paraMinutos(e.horaFim),
  );
  if (sobreposta) {
    throw new DadosInvalidosError(
      `Essa faixa se sobrepõe a outra do mesmo dia (${sobreposta.horaInicio}–${sobreposta.horaFim}).`,
    );
  }
}

/** Maior intervalo de `dias()`: cobre a visão de mês do calendário com folga. */
export const DIAS_MAXIMOS_DA_CONSULTA = 62;

function inteiroNaoNegativo(valor: unknown, campo: string, minimo = 0): number {
  if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < minimo) {
    throw new DadosInvalidosError(
      `${campo} deve ser um número inteiro a partir de ${minimo}.`,
    );
  }
  return valor;
}

@Injectable()
export class AvailabilityService {
  constructor(
    private readonly expedientes: ExpedientesRepository,
    private readonly especiais: HorariosEspeciaisRepository,
    private readonly bloqueios: BloqueiosRepository,
    private readonly configuracoes: ConfiguracoesRepository,
    private readonly agendamentos: AgendamentosRepository,
    private readonly servicos: ServicesService,
    private readonly relogio: Relogio,
  ) {}

  // ---- Expediente (aba Disponibilidade) ----

  async listarExpedientes(): Promise<Expediente[]> {
    const todos = await this.expedientes.listar();
    return todos.sort(
      (a, b) =>
        a.diaSemana - b.diaSemana || a.horaInicio.localeCompare(b.horaInicio),
    );
  }

  async salvarExpediente(dados: DadosDeExpediente): Promise<Expediente> {
    if (
      typeof dados.diaSemana !== 'number' ||
      !Number.isInteger(dados.diaSemana) ||
      dados.diaSemana < 0 ||
      dados.diaSemana > 6
    ) {
      throw new DadosInvalidosError(
        'diaSemana deve ser de 0 (domingo) a 6 (sábado).',
      );
    }
    const expediente: Expediente = {
      id: dados.id ?? randomUUID(),
      diaSemana: dados.diaSemana,
      ...validarFaixa(dados, 'do expediente'),
      ativo: dados.ativo === undefined ? true : booleano(dados.ativo, 'ativo'),
    };
    if (dados.id && !(await this.expedientes.buscarPorId(dados.id))) {
      throw new NaoEncontradoError('Expediente não encontrado.');
    }
    if (expediente.ativo) {
      const outras = await this.expedientes.listar();
      recusarSobreposicao(
        expediente,
        outras.filter(
          (e) =>
            e.id !== expediente.id &&
            e.ativo &&
            e.diaSemana === expediente.diaSemana,
        ),
      );
    }
    return this.expedientes.salvar(expediente);
  }

  async removerExpediente(id: string): Promise<void> {
    if (!(await this.expedientes.buscarPorId(id))) {
      throw new NaoEncontradoError('Expediente não encontrado.');
    }
    await this.expedientes.remover(id);
  }

  // ---- Horário especial de uma data (aba HorariosEspeciais) ----

  /** Troca todas as faixas especiais da data pelas enviadas. */
  async substituirHorariosDoDia(
    data: string,
    faixas: Partial<FaixaDeHorario>[],
  ): Promise<HorarioEspecial[]> {
    exigirData(data);
    if (data < this.relogio.agoraEmFortaleza().data) {
      throw new DadosInvalidosError(
        'Não dá para mudar o horário de uma data que já passou.',
      );
    }
    if (!Array.isArray(faixas) || faixas.length === 0) {
      throw new DadosInvalidosError(
        'Informe ao menos uma faixa. Para fechar o dia, use um bloqueio.',
      );
    }
    const novas: HorarioEspecial[] = [];
    for (const dados of faixas) {
      const faixa = validarFaixa(dados ?? {}, 'da faixa');
      recusarSobreposicao(faixa, novas);
      novas.push({ id: randomUUID(), data, ...faixa });
    }
    await this.removerHorariosDoDia(data);
    for (const h of novas) await this.especiais.salvar(h);
    return novas.sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));
  }

  /** Apaga o horário especial da data: ela volta a seguir a semana padrão. */
  async removerHorariosDoDia(data: string): Promise<void> {
    exigirData(data);
    for (const h of await this.especiais.listar()) {
      if (h.data === data) await this.especiais.remover(h.id);
    }
  }

  /** Situação de cada dia do intervalo, para o calendário (SPEC-03, seção 3). */
  async dias(de: string, ate: string): Promise<DiaDaAgenda[]> {
    exigirData(de);
    exigirData(ate);
    if (ate < de) {
      throw new DadosInvalidosError(
        'A data final não pode ser antes da inicial.',
      );
    }
    if (ate > somarDias(de, DIAS_MAXIMOS_DA_CONSULTA - 1)) {
      throw new DadosInvalidosError(
        `Consulte no máximo ${DIAS_MAXIMOS_DA_CONSULTA} dias de cada vez.`,
      );
    }
    const [expedientes, especiais, bloqueios] = await Promise.all([
      this.expedientes.listar(),
      this.especiais.listar(),
      this.listarBloqueios({ de, ate }),
    ]);
    const dias: DiaDaAgenda[] = [];
    for (let data = de; data <= ate; data = somarDias(data, 1)) {
      const doDia = bloqueios.filter((b) => bloqueioCobre(b, data));
      const faixas = faixasDaData(data, expedientes, especiais);
      const fechado = !faixas.length || doDia.some((b) => b.diaInteiro);
      dias.push({
        data,
        situacao: fechado
          ? 'fechado'
          : especiais.some((h) => h.data === data)
            ? 'especial'
            : 'padrao',
        faixas: fechado ? [] : faixas,
        bloqueios: doDia,
      });
    }
    return dias;
  }

  // ---- Bloqueios ----

  async listarBloqueios(
    periodo: { de?: string; ate?: string } = {},
  ): Promise<Bloqueio[]> {
    const todos = await this.bloqueios.listar();
    return todos
      .filter(
        (b) =>
          (!periodo.de || b.dataFim >= periodo.de) &&
          (!periodo.ate || b.data <= periodo.ate),
      )
      .sort(
        (a, b) =>
          a.data.localeCompare(b.data) ||
          (a.horaInicio ?? '').localeCompare(b.horaInicio ?? ''),
      );
  }

  async criarBloqueio(dados: NovoBloqueio): Promise<Bloqueio> {
    const data = exigirData(dados.data);
    const dataFim =
      dados.dataFim === undefined || dados.dataFim === null
        ? data
        : exigirData(dados.dataFim);
    if (dataFim < data) {
      throw new DadosInvalidosError(
        'A data de fim não pode ser antes da data de início.',
      );
    }
    const periodo = dataFim !== data;
    if (dataFim > somarDias(data, DIAS_MAXIMOS_DO_PERIODO - 1)) {
      throw new DadosInvalidosError(
        `Um período pode ter no máximo ${DIAS_MAXIMOS_DO_PERIODO} dias.`,
      );
    }
    const diaInteiro =
      dados.diaInteiro === undefined
        ? periodo
        : booleano(dados.diaInteiro, 'diaInteiro');
    if (periodo && (!diaInteiro || dados.horaInicio || dados.horaFim)) {
      throw new DadosInvalidosError(
        'Um período de vários dias é sempre de dia inteiro.',
      );
    }
    const bloqueio: Bloqueio = {
      id: randomUUID(),
      data,
      dataFim,
      motivo: textoOpcional(dados.motivo, 'motivo'),
      diaInteiro,
    };
    if (!diaInteiro) {
      bloqueio.horaInicio = exigirHora(
        dados.horaInicio,
        'o início do bloqueio',
      );
      bloqueio.horaFim = exigirHora(dados.horaFim, 'o fim do bloqueio');
      exigirFaixa(bloqueio.horaInicio, bloqueio.horaFim, 'do bloqueio');
    }
    return this.bloqueios.salvar(bloqueio);
  }

  async removerBloqueio(id: string): Promise<void> {
    if (!(await this.bloqueios.buscarPorId(id))) {
      throw new NaoEncontradoError('Bloqueio não encontrado.');
    }
    await this.bloqueios.remover(id);
  }

  // ---- Configurações ----

  obterConfiguracoes(): Promise<Configuracoes> {
    return this.configuracoes.obter();
  }

  async atualizarConfiguracoes(
    alteracao: Partial<Configuracoes>,
  ): Promise<Configuracoes> {
    const c = await this.configuracoes.obter();
    if (alteracao.passoMin !== undefined)
      c.passoMin = inteiroNaoNegativo(alteracao.passoMin, 'passoMin', 5);
    if (alteracao.antecedenciaMinimaMin !== undefined) {
      c.antecedenciaMinimaMin = inteiroNaoNegativo(
        alteracao.antecedenciaMinimaMin,
        'antecedenciaMinimaMin',
      );
    }
    if (alteracao.diasMaximosFuturo !== undefined) {
      c.diasMaximosFuturo = inteiroNaoNegativo(
        alteracao.diasMaximosFuturo,
        'diasMaximosFuturo',
        1,
      );
    }
    if (alteracao.intervaloEntreAtendimentosMin !== undefined) {
      c.intervaloEntreAtendimentosMin = inteiroNaoNegativo(
        alteracao.intervaloEntreAtendimentosMin,
        'intervaloEntreAtendimentosMin',
      );
    }
    if (alteracao.tiposVisitaDisponiveis !== undefined) {
      const tipos = alteracao.tiposVisitaDisponiveis;
      if (
        !Array.isArray(tipos) ||
        !tipos.length ||
        !tipos.every((t) => TIPOS_DE_VISITA.includes(t))
      ) {
        throw new DadosInvalidosError(
          `tiposVisitaDisponiveis deve listar ao menos um de: ${TIPOS_DE_VISITA.join(', ')}.`,
        );
      }
      c.tiposVisitaDisponiveis = [...new Set(tipos)];
    }
    if (alteracao.roboAtivo !== undefined) {
      if (typeof alteracao.roboAtivo !== 'boolean')
        throw new DadosInvalidosError('roboAtivo deve ser true ou false.');
      c.roboAtivo = alteracao.roboAtivo;
    }
    return this.configuracoes.salvar(c);
  }

  // ---- Consulta de horários ----

  /** Lê de uma vez tudo o que as regras de agenda usam. */
  private async carregarAgenda() {
    const [expedientes, especiais, bloqueios, agendamentos, configuracoes] =
      await Promise.all([
        this.expedientes.listar(),
        this.especiais.listar(),
        this.bloqueios.listar(),
        this.agendamentos.listar(),
        this.configuracoes.obter(),
      ]);
    return { expedientes, especiais, bloqueios, agendamentos, configuracoes };
  }

  private contextoDaData(
    agenda: Awaited<ReturnType<AvailabilityService['carregarAgenda']>>,
    data: string,
    duracaoMin: number,
    ignorarAgendamentoId?: string,
  ): ContextoDeAgenda {
    return {
      data,
      duracaoMin,
      expedientes: agenda.expedientes,
      especiais: agenda.especiais.filter((h) => h.data === data),
      bloqueios: agenda.bloqueios.filter((b) => bloqueioCobre(b, data)),
      agendamentos: agenda.agendamentos.filter((a) => a.data === data),
      configuracoes: agenda.configuracoes,
      agora: this.relogio.agoraEmFortaleza(),
      ignorarAgendamentoId,
    };
  }

  /** Junta tudo o que as regras de agenda precisam saber sobre uma data. */
  async contexto(
    data: string,
    duracaoMin: number,
    ignorarAgendamentoId?: string,
  ): Promise<ContextoDeAgenda> {
    return this.contextoDaData(
      await this.carregarAgenda(),
      data,
      duracaoMin,
      ignorarAgendamentoId,
    );
  }

  /**
   * Dias do intervalo que têm algum horário livre para o serviço, com os horários.
   * Lê a planilha uma vez só, para não estourar a cota do Google ao procurar dias.
   */
  async diasComHorarioLivre(
    de: string,
    ate: string,
    servicoId: string,
  ): Promise<{ data: string; horarios: string[] }[]> {
    exigirData(de);
    exigirData(ate);
    if (ate < de) {
      throw new DadosInvalidosError(
        'A data final não pode ser antes da inicial.',
      );
    }
    const servico = await this.servicos.obter(servicoId);
    if (!servico.ativo)
      throw new DadosInvalidosError('Esse serviço não está disponível.');
    const agenda = await this.carregarAgenda();
    const dias: { data: string; horarios: string[] }[] = [];
    for (let data = de; data <= ate; data = somarDias(data, 1)) {
      const horarios = calcularHorariosLivres(
        this.contextoDaData(agenda, data, servico.duracaoEstimada),
      );
      if (horarios.length) dias.push({ data, horarios });
    }
    return dias;
  }

  async horariosLivres(data: string, servicoId: string): Promise<string[]> {
    exigirData(data);
    const servico = await this.servicos.obter(servicoId);
    if (!servico.ativo)
      throw new DadosInvalidosError('Esse serviço não está disponível.');
    return calcularHorariosLivres(
      await this.contexto(data, servico.duracaoEstimada),
    );
  }
}
