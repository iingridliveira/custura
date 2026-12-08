import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  ConflitoError,
  DadosInvalidosError,
  NaoEncontradoError,
} from '../../common/erros';
import { FilaExclusiva } from '../../common/fila-exclusiva';
import {
  dataValida,
  horaValida,
  paraHora,
  paraMinutos,
} from '../../common/fuso-horario';
import { Relogio } from '../../common/relogio';
import { textoObrigatorio, textoOpcional, umDe } from '../../common/validacao';
import { AvailabilityService } from '../availability/availability.service';
import {
  TIPOS_DE_VISITA,
  TipoVisita,
} from '../availability/availability.types';
import { motivoIndisponivel } from '../availability/horarios-livres';
import { CustomersService } from '../customers/customers.service';
import { ServicesService } from '../services/services.service';
import {
  Agendamento,
  AgendamentosRepository,
  ORIGENS,
  Origem,
  STATUS,
  StatusAgendamento,
} from './appointments.repository';

export interface NovoAgendamento {
  clienteId: string;
  data: string;
  horaInicio: string;
  servicoId: string;
  descricao?: string;
  tipoVisita: TipoVisita;
  observacoes?: string;
}

export type AlteracaoDeAgendamento = Partial<
  Pick<Agendamento, 'descricao' | 'observacoes' | 'tipoVisita'>
>;

function exigirDataEHora(
  data: unknown,
  horaInicio: unknown,
): { data: string; horaInicio: string } {
  if (!dataValida(data))
    throw new DadosInvalidosError('Informe a data no formato AAAA-MM-DD.');
  if (!horaValida(horaInicio))
    throw new DadosInvalidosError('Informe o horário no formato HH:mm.');
  return { data, horaInicio };
}

@Injectable()
export class AppointmentsService {
  /** Tudo o que verifica a agenda e grava passa por aqui, um de cada vez. */
  private readonly reservas = new FilaExclusiva();

  constructor(
    private readonly agendamentos: AgendamentosRepository,
    private readonly clientes: CustomersService,
    private readonly servicos: ServicesService,
    private readonly disponibilidade: AvailabilityService,
    private readonly relogio: Relogio,
  ) {}

  async obter(id: string): Promise<Agendamento> {
    const a = await this.agendamentos.buscarPorId(id);
    if (!a) throw new NaoEncontradoError('Agendamento não encontrado.');
    return a;
  }

  async listar(
    filtro: { de?: string; ate?: string; status?: StatusAgendamento } = {},
  ): Promise<Agendamento[]> {
    const todos = await this.agendamentos.listar();
    return todos
      .filter(
        (a) =>
          (!filtro.de || a.data >= filtro.de) &&
          (!filtro.ate || a.data <= filtro.ate) &&
          (!filtro.status || a.status === filtro.status),
      )
      .sort(cronologico);
  }

  async historicoDoCliente(clienteId: string): Promise<Agendamento[]> {
    await this.clientes.obter(clienteId);
    return (await this.agendamentos.listar())
      .filter((a) => a.clienteId === clienteId)
      .sort(cronologico);
  }

  async criar(dados: NovoAgendamento, origem: Origem): Promise<Agendamento> {
    umDe(origem, ORIGENS, 'origem');
    const { data, horaInicio } = exigirDataEHora(dados.data, dados.horaInicio);
    const tipoVisita = umDe(dados.tipoVisita, TIPOS_DE_VISITA, 'tipoVisita');
    const servicoId = textoObrigatorio(dados.servicoId, 'o serviço');
    const descricao = textoOpcional(dados.descricao, 'descricao');
    const observacoes = textoOpcional(dados.observacoes, 'observacoes');

    const configuracoes = await this.disponibilidade.obterConfiguracoes();
    if (!configuracoes.tiposVisitaDisponiveis.includes(tipoVisita)) {
      throw new DadosInvalidosError(
        'Esse tipo de visita não está disponível no momento.',
      );
    }
    const cliente = await this.clientes.obter(
      textoObrigatorio(dados.clienteId, 'o cliente'),
    );
    const servico = await this.servicos.obter(servicoId);
    if (!servico.ativo)
      throw new DadosInvalidosError('Esse serviço não está disponível.');

    return this.reservas.executar(async () => {
      await this.garantirHorarioLivre(
        data,
        horaInicio,
        servico.duracaoEstimada,
      );
      return this.agendamentos.salvar({
        id: randomUUID(),
        clienteId: cliente.id,
        data,
        horaInicio,
        horaFim: paraHora(paraMinutos(horaInicio) + servico.duracaoEstimada),
        servicoId: servico.id,
        servico: servico.nome,
        descricao,
        tipoVisita,
        // Pedido do cliente espera a costureira; o que ela mesma marca já está confirmado.
        status: origem === 'whatsapp' ? 'solicitado' : 'confirmado',
        origem,
        observacoes,
        criadoEm: this.relogio.agora().toISOString(),
      });
    });
  }

  cancelar(id: string): Promise<Agendamento> {
    return this.reservas.executar(async () => {
      const a = await this.obter(id);
      if (a.status === 'cancelado') return a;
      if (a.status === 'concluido') {
        throw new ConflitoError(
          'Atendimento concluído não pode ser cancelado.',
        );
      }
      // Cancelar não apaga: o histórico do cliente continua com o registro.
      a.status = 'cancelado';
      return this.agendamentos.salvar(a);
    });
  }

  async remarcar(
    id: string,
    novo: { data: string; horaInicio: string },
  ): Promise<Agendamento> {
    const { data, horaInicio } = exigirDataEHora(novo.data, novo.horaInicio);
    return this.reservas.executar(async () => {
      const a = await this.obter(id);
      if (a.status === 'cancelado' || a.status === 'concluido') {
        throw new ConflitoError(
          `Agendamento ${a.status} não pode ser remarcado.`,
        );
      }
      const duracao = paraMinutos(a.horaFim) - paraMinutos(a.horaInicio);
      await this.garantirHorarioLivre(data, horaInicio, duracao, a.id);
      return this.agendamentos.salvar({
        ...a,
        data,
        horaInicio,
        horaFim: paraHora(paraMinutos(horaInicio) + duracao),
      });
    });
  }

  async alterarStatus(
    id: string,
    status: StatusAgendamento,
  ): Promise<Agendamento> {
    umDe(status, STATUS, 'status');
    // Fora da fila: cancelar já entra nela sozinho (entrar duas vezes travaria).
    if (status === 'cancelado') return this.cancelar(id);
    return this.reservas.executar(async () => {
      const a = await this.obter(id);
      if (a.status === 'cancelado') {
        // Voltar a valer só se ninguém ocupou o horário nesse meio-tempo.
        const duracao = paraMinutos(a.horaFim) - paraMinutos(a.horaInicio);
        await this.garantirHorarioLivre(a.data, a.horaInicio, duracao, a.id, {
          ignorarPrazo: true,
        });
      }
      a.status = status;
      return this.agendamentos.salvar(a);
    });
  }

  async atualizar(
    id: string,
    alteracao: AlteracaoDeAgendamento,
  ): Promise<Agendamento> {
    const a = await this.obter(id);
    if (alteracao.descricao !== undefined)
      a.descricao = textoOpcional(alteracao.descricao, 'descricao');
    if (alteracao.observacoes !== undefined)
      a.observacoes = textoOpcional(alteracao.observacoes, 'observacoes');
    if (alteracao.tipoVisita !== undefined)
      a.tipoVisita = umDe(alteracao.tipoVisita, TIPOS_DE_VISITA, 'tipoVisita');
    return this.agendamentos.salvar(a);
  }

  /** Validação final da disponibilidade, feita imediatamente antes de gravar. */
  private async garantirHorarioLivre(
    data: string,
    horaInicio: string,
    duracaoMin: number,
    ignorarAgendamentoId?: string,
    opcoes: { ignorarPrazo?: boolean } = {},
  ): Promise<void> {
    const ctx = await this.disponibilidade.contexto(
      data,
      duracaoMin,
      ignorarAgendamentoId,
    );
    if (opcoes.ignorarPrazo) {
      ctx.agora = { data, hora: '00:00' };
      ctx.configuracoes = { ...ctx.configuracoes, antecedenciaMinimaMin: 0 };
    }
    const motivo = motivoIndisponivel(ctx, horaInicio);
    if (motivo) throw new ConflitoError(motivo);
  }
}

function cronologico(a: Agendamento, b: Agendamento): number {
  return (
    a.data.localeCompare(b.data) || a.horaInicio.localeCompare(b.horaInicio)
  );
}
