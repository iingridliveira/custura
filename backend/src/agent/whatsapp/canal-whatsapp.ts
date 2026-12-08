import { Injectable, Logger } from '@nestjs/common';
import { normalizarTelefone } from '../../common/telefone';
import { CanalDeMensagens, MensagemRecebida } from '../canal';
import { AbridorDeConexao, ConexaoWhatsApp, EstadoDoWhatsApp } from './conexao';
import {
  digitosDoJid,
  interpretar,
  MensagemDoWhatsApp,
  TipoDeChegada,
} from './mensagem-whatsapp';

export type EventoDoWhatsApp =
  | { tipo: 'cliente'; mensagem: MensagemRecebida }
  | { tipo: 'atelie'; telefone: string };

/** Quantos ids de respostas do robô guardar para reconhecer o eco delas. */
const RESPOSTAS_LEMBRADAS = 500;

/**
 * O WhatsApp do ateliê como canal do robô (ADR 0002): traduz o que chega, separa
 * cliente de Dona Rosa e responde na mesma conversa por onde a cliente escreveu.
 */
@Injectable()
export class CanalWhatsApp extends CanalDeMensagens {
  private readonly logger = new Logger('WhatsApp');
  estado: EstadoDoWhatsApp = 'desligado';
  private conexao?: ConexaoWhatsApp;
  private ouvinte: (e: EventoDoWhatsApp) => Promise<void> = () =>
    Promise.resolve();
  /** Telefone normalizado → conversa (JID) por onde a cliente escreveu por último. */
  private readonly conversas = new Map<string, string>();
  /** Ids das mensagens que o próprio robô enviou. */
  private readonly enviadas = new Set<string>();

  constructor(private readonly abridor: AbridorDeConexao) {
    super();
  }

  ouvir(ouvinte: (e: EventoDoWhatsApp) => Promise<void>): void {
    this.ouvinte = ouvinte;
  }

  async ligar(): Promise<void> {
    this.estado = 'conectando';
    this.conexao = await this.abridor.abrir({
      aoMudarEstado: (estado) => {
        if (estado !== this.estado)
          this.logger.log(`Conexão com o WhatsApp: ${estado}`);
        this.estado = estado;
      },
      aoReceber: (m, tipo) => this.receber(m, tipo),
    });
  }

  async desligar(): Promise<void> {
    const conexao = this.conexao;
    this.conexao = undefined;
    this.estado = 'desligado';
    await conexao?.encerrar();
  }

  async enviar(telefone: string, texto: string): Promise<void> {
    if (!this.conexao || this.estado !== 'conectado')
      throw new Error('O WhatsApp não está conectado.');
    const normalizado = normalizarTelefone(telefone);
    const jid =
      this.conversas.get(normalizado) ??
      (await this.conexao.jidDoTelefone(normalizado.slice(1)));
    if (!jid) throw new Error('Este número não tem WhatsApp.');
    const id = await this.conexao.enviarTexto(jid, texto);
    if (id) this.lembrar(id);
  }

  private lembrar(id: string) {
    this.enviadas.add(id);
    const maisAntiga = this.enviadas.values().next();
    if (this.enviadas.size > RESPOSTAS_LEMBRADAS && !maisAntiga.done)
      this.enviadas.delete(maisAntiga.value);
  }

  private async receber(
    m: MensagemDoWhatsApp,
    tipo: TipoDeChegada,
  ): Promise<void> {
    try {
      if (m.key.fromMe && m.key.id && this.enviadas.has(m.key.id)) return;
      const lida = interpretar(m, tipo);
      if (!lida) return;
      const digitos =
        lida.telefone ??
        digitosDoJid(await this.conexao?.telefoneDoLid(lida.jid));
      if (!digitos) {
        this.logger.warn(
          'Mensagem sem número de telefone conhecido; ficou sem resposta.',
        );
        return;
      }
      const telefone = normalizarTelefone(digitos);
      if (lida.de === 'atelie') {
        await this.ouvinte({ tipo: 'atelie', telefone: digitos });
        return;
      }
      this.conversas.set(telefone, lida.jid);
      await this.ouvinte({
        tipo: 'cliente',
        mensagem: { ...lida.mensagem, telefone: digitos },
      });
    } catch (erro) {
      // Sem o conteúdo da mensagem no log (SPEC-04, seção 9).
      this.logger.error(
        `Falha ao tratar mensagem recebida: ${(erro as Error).message}`,
      );
    }
  }
}
