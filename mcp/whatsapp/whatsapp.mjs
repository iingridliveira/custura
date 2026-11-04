// Conexão com o WhatsApp via Baileys (protocolo do WhatsApp Web, não oficial).
// A sessão fica salva em dados/sessao depois do login por QR code (npm run login).
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import pino from "pino";
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  Browsers
} from "baileys";

export const PASTA_DADOS = join(dirname(fileURLToPath(import.meta.url)), "dados");
const PASTA_SESSAO = join(PASTA_DADOS, "sessao");

// stdout é o canal do MCP: nada da Baileys pode ser escrito lá.
const logger = pino({ level: "silent" });

/**
 * Abre a conexão e reconecta sozinha quando cai (exceto se a sessão foi desconectada no celular).
 * @param {{ aoMudarEstado?: (estado: string, extra?: any) => void, aoReceber?: (msg: any) => void }} eventos
 */
export async function conectar({ aoMudarEstado = () => {}, aoReceber = () => {} } = {}) {
  const { state, saveCreds } = await useMultiFileAuthState(PASTA_SESSAO);
  let version;
  try { ({ version } = await fetchLatestBaileysVersion()); } catch { /* usa a versão embutida */ }

  const sock = makeWASocket({
    version,
    auth: state,
    logger,
    browser: Browsers.ubuntu("Custura"),
    markOnlineOnConnect: false, // mantém as notificações normais no celular
    syncFullHistory: false
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", ({ connection, lastDisconnect, qr }) => {
    if (qr) aoMudarEstado("aguardando_qr", qr);
    if (connection === "open") aoMudarEstado("conectado");
    if (connection === "close") {
      const codigo = lastDisconnect?.error?.output?.statusCode;
      if (codigo === DisconnectReason.loggedOut) {
        aoMudarEstado("desconectado", "Sessão encerrada no celular. Rode `npm run login` de novo.");
      } else {
        aoMudarEstado("reconectando", codigo);
        setTimeout(() => conectar({ aoMudarEstado, aoReceber }), 3000);
      }
    }
  });

  sock.ev.on("messages.upsert", ({ messages, type }) => {
    if (type !== "notify") return; // ignora histórico, só mensagens novas
    for (const m of messages) aoReceber(m);
  });

  return sock;
}
