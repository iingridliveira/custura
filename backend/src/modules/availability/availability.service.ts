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
} from './availability.repository';
import {
  Bloqueio,
  Configuracoes,
  Expediente,
  TIPOS_DE_VISITA,
} from './availability.types';
import {
  bloqueioCobre,
  calcularHorariosLivres,
  ContextoDeAgenda,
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
    const horaInicio = exigirHora(dados.horaInicio, 'o início do expediente');
    const horaFim = exigirHora(dados.horaFim, 'o fim do expediente');
    exigirFaixa(horaInicio, horaFim, 'do expediente');

    const expediente: Expediente = {
      id: dados.id ?? randomUUID(),
      diaSemana: dados.diaSemana,
      horaInicio,
      horaFim,
      ativo: dados.ativo === undefined ? true : booleano(dados.ativo, 'ativo'),
    };
    if (dados.intervaloInicio || dados.intervaloFim) {
      const ii = exigirHora(dados.intervaloInicio, 'o início do intervalo');
      const fi = exigirHora(dados.intervaloFim, 'o fim do intervalo');
      exigirFaixa(ii, fi, 'do intervalo');
      if (
        paraMinutos(ii) < paraMinutos(horaInicio) ||
        paraMinutos(fi) > paraMinutos(horaFim)
      ) {
        throw new DadosInvalidosError(
          'O intervalo precisa ficar dentro do expediente.',
        );
      }
      expediente.intervaloInicio = ii;
      expediente.intervaloFim = fi;
    }
    if (dados.id && !(await this.expedientes.buscarPorId(dados.id))) {
      throw new NaoEncontradoError('Expediente não encontrado.');
    }
    if (expediente.ativo) {
      const outras = await this.expedientes.listar();
      const sobreposta = outras.find(
        (e) =>
          e.id !== expediente.id &&
          e.ativo &&
          e.diaSemana === expediente.diaSemana &&
          paraMinutos(e.horaInicio) < paraMinutos(horaFim) &&
          paraMinutos(horaInicio) < paraMinutos(e.horaFim),
      );
      if (sobreposta) {
        throw new DadosInvalidosError(
          `Essa faixa se sobrepõe a outra do mesmo dia (${sobreposta.horaInicio}–${sobreposta.horaFim}).`,
        );
      }
    }
    return this.expedientes.salvar(expediente);
  }

  async removerExpediente(id: string): Promise<void> {
    if (!(await this.expedientes.buscarPorId(id))) {
      throw new NaoEncontradoError('Expediente não encontrado.');
    }
    await this.expedientes.remover(id);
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
    return this.configuracoes.salvar(c);
  }

  // ---- Consulta de horários ----

  /** Junta tudo o que as regras de agenda precisam saber sobre uma data. */
  async contexto(
    data: string,
    duracaoMin: number,
    ignorarAgendamentoId?: string,
  ): Promise<ContextoDeAgenda> {
    const [expedientes, bloqueios, agendamentos, configuracoes] =
      await Promise.all([
        this.expedientes.listar(),
        this.bloqueios.listar(),
        this.agendamentos.listar(),
        this.configuracoes.obter(),
      ]);
    return {
      data,
      duracaoMin,
      expedientes,
      bloqueios: bloqueios.filter((b) => bloqueioCobre(b, data)),
      agendamentos: agendamentos.filter((a) => a.data === data),
      configuracoes,
      agora: this.relogio.agoraEmFortaleza(),
      ignorarAgendamentoId,
    };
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
