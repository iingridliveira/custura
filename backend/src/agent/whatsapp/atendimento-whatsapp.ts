import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ConfiguracoesRepository } from '../../modules/availability/availability.repository';
import { AgenteService } from '../agente.service';
import { CanalWhatsApp, EventoDoWhatsApp } from './canal-whatsapp';
import type { EstadoDoWhatsApp } from './conexao';

/** Token do "WHATSAPP_ATIVO=true" no .env: sem ele, o backend não conecta ao WhatsApp. */
export const WHATSAPP_ATIVO = Symbol('WHATSAPP_ATIVO');

export interface StatusDoWhatsApp {
  estado: EstadoDoWhatsApp;
  /** false quando a Dona Rosa pausou o robô no app. */
  roboAtivo: boolean;
}

/**
 * Liga o WhatsApp do ateliê ao robô quando o backend sobe (SPEC-04, 7.1) e decide
 * quem cuida de cada mensagem: o robô, ou ninguém se ele estiver pausado no app.
 */
@Injectable()
export class AtendimentoWhatsApp
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger('WhatsApp');

  constructor(
    private readonly canal: CanalWhatsApp,
    private readonly agente: AgenteService,
    private readonly configuracoes: ConfiguracoesRepository,
    @Inject(WHATSAPP_ATIVO) private readonly ligado: boolean,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    this.canal.ouvir((e) => this.tratar(e));
    if (!this.ligado) return;
    try {
      await this.canal.ligar();
    } catch (erro) {
      this.logger.error(
        `Não deu para conectar ao WhatsApp: ${(erro as Error).message}`,
      );
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.canal.desligar();
  }

  async status(): Promise<StatusDoWhatsApp> {
    const { roboAtivo } = await this.configuracoes.obter();
    return { estado: this.canal.estado, roboAtivo };
  }

  private async tratar(evento: EventoDoWhatsApp): Promise<void> {
    if (evento.tipo === 'atelie') {
      this.agente.donaRosaEscreveu(evento.telefone);
      return;
    }
    const { roboAtivo } = await this.configuracoes.obter();
    if (!roboAtivo) return;
    await this.agente.receber(evento.mensagem);
  }
}
