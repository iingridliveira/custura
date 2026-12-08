import { existsSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import { AbridorDeConexao, ConexaoWhatsApp, EventosDaConexao } from './conexao';
import type { MensagemDoWhatsApp } from './mensagem-whatsapp';

/** Sessão do WhatsApp do backend, separada da do `mcp/whatsapp/`. Fora do git. */
export const PASTA_DA_SESSAO =
  process.env.WHATSAPP_PASTA_SESSAO ??
  join(__dirname, '..', '..', '..', 'dados', 'whatsapp', 'sessao');

const ESPERA_PARA_RECONECTAR = 5_000;

/** Já houve login (`npm run whatsapp:login`) neste computador? */
export const temSessao = (pasta = PASTA_DA_SESSAO) =>
  existsSync(join(pasta, 'creds.json'));

/** Apaga a sessão encerrada no celular, para o próximo login começar do zero. */
export const apagarSessao = (pasta = PASTA_DA_SESSAO) =>
  rm(pasta, { recursive: true, force: true });

export interface OpcoesDaConexao {
  pasta?: string;
  /** Recebe o QR code (texto) para mostrar; só o login usa. */
  aoReceberQr?: (qr: string) => void;
}

/**
 * Conexão com o WhatsApp do ateliê pelo Baileys (protocolo do WhatsApp Web, não
 * oficial; ver ADR 0002). Reabre sozinha quando cai, menos quando a sessão foi
 * encerrada no celular. O Baileys é ESM: só é carregado aqui, quando o WhatsApp
 * está ligado, e nunca nos testes.
 */
export async function abrirConexaoBaileys(
  eventos: EventosDaConexao,
  { pasta = PASTA_DA_SESSAO, aoReceberQr }: OpcoesDaConexao = {},
): Promise<ConexaoWhatsApp> {
  if (!aoReceberQr && !temSessao(pasta)) {
    // Sem login, o Baileys ficaria gerando QR code no log para sempre.
    eventos.aoMudarEstado('sem_login');
    new Logger('WhatsApp').warn(
      'WhatsApp sem login. Pare o backend e rode `npm run whatsapp:login`.',
    );
    return {
      enviarTexto: () => Promise.reject(new Error('WhatsApp sem login.')),
      telefoneDoLid: () => Promise.resolve(null),
      jidDoTelefone: () => Promise.resolve(null),
      encerrar: () => Promise.resolve(),
    };
  }

  const baileys = await import('baileys');
  const makeWASocket = baileys.default;
  const { DisconnectReason, Browsers, useMultiFileAuthState } = baileys;
  const { default: pino } = await import('pino');
  // Silencioso: os logs do Baileys podem trazer conteúdo de mensagens (LGPD).
  const logger = pino({ level: 'silent' });
  const log = new Logger('WhatsApp');

  let versao: [number, number, number] | undefined;
  try {
    ({ version: versao } = await baileys.fetchLatestBaileysVersion());
  } catch {
    // Usa a versão que vem com o Baileys.
  }

  let encerrada = false;
  let socket: ReturnType<typeof makeWASocket>;

  async function abrir() {
    const { state, saveCreds } = await useMultiFileAuthState(pasta);
    eventos.aoMudarEstado('conectando');
    socket = makeWASocket({
      version: versao,
      auth: state,
      logger,
      browser: Browsers.ubuntu('Custura'),
      // Mantém as notificações do celular da Dona Rosa funcionando normalmente.
      markOnlineOnConnect: false,
      syncFullHistory: false,
    });
    socket.ev.on('creds.update', () => void saveCreds());
    socket.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
      if (qr) {
        if (aoReceberQr) aoReceberQr(qr);
        else {
          // A sessão salva não vale mais: em vez de gerar QR no log, para e pede login.
          eventos.aoMudarEstado('sem_login');
          encerrada = true;
          void socket.end(undefined);
        }
      }
      if (connection === 'open') eventos.aoMudarEstado('conectado');
      if (connection !== 'close' || encerrada) return;
      const codigo = (
        lastDisconnect?.error as { output?: { statusCode?: number } }
      )?.output?.statusCode;
      if (codigo === DisconnectReason.loggedOut) {
        eventos.aoMudarEstado('desconectado');
        return;
      }
      eventos.aoMudarEstado('conectando');
      setTimeout(() => {
        if (!encerrada)
          abrir().catch((e: Error) =>
            log.error(`Falha ao reconectar: ${e.message}`),
          );
      }, ESPERA_PARA_RECONECTAR);
    });
    socket.ev.on('messages.upsert', ({ messages, type }) => {
      for (const m of messages)
        void eventos.aoReceber(m as MensagemDoWhatsApp, type);
    });
  }

  await abrir();
  return {
    async enviarTexto(jid, texto) {
      const enviada = await socket.sendMessage(jid, { text: texto });
      return enviada?.key.id ?? undefined;
    },
    telefoneDoLid: (lid) => socket.signalRepository.lidMapping.getPNForLID(lid),
    async jidDoTelefone(digitos) {
      const [achado] = (await socket.onWhatsApp(digitos)) ?? [];
      return achado?.exists ? achado.jid : null;
    },
    async encerrar() {
      encerrada = true;
      await socket.end(undefined);
    },
  };
}

@Injectable()
export class AbridorBaileys extends AbridorDeConexao {
  abrir(eventos: EventosDaConexao): Promise<ConexaoWhatsApp> {
    return abrirConexaoBaileys(eventos);
  }
}
