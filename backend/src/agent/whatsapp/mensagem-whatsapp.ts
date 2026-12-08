import type { MensagemRecebida } from '../canal';

/** Como o Baileys entrega a mensagem: `notify` é nova; `append` é histórico ou chegou offline. */
export type TipoDeChegada = 'notify' | 'append';

/** O conteúdo de uma mensagem, só com os campos que o robô olha. */
export interface ConteudoDoWhatsApp {
  conversation?: string | null;
  extendedTextMessage?: { text?: string | null } | null;
  imageMessage?: { caption?: string | null } | null;
  videoMessage?: { caption?: string | null } | null;
  documentMessage?: { caption?: string | null } | null;
  audioMessage?: object | null;
  ephemeralMessage?: { message?: ConteudoDoWhatsApp | null } | null;
  viewOnceMessage?: { message?: ConteudoDoWhatsApp | null } | null;
  viewOnceMessageV2?: { message?: ConteudoDoWhatsApp | null } | null;
  documentWithCaptionMessage?: { message?: ConteudoDoWhatsApp | null } | null;
  [outro: string]: unknown;
}

/** Uma mensagem como o Baileys entrega, só com os campos que o robô olha. */
export interface MensagemDoWhatsApp {
  key: {
    id?: string | null;
    remoteJid?: string | null;
    /** Em conversas por LID, o número de verdade (`...@s.whatsapp.net`). */
    remoteJidAlt?: string | null;
    fromMe?: boolean | null;
  };
  message?: ConteudoDoWhatsApp | null;
}

export type Interpretacao =
  | {
      de: 'cliente';
      /** Por onde responder. */
      jid: string;
      /** Só dígitos; null quando a conversa só traz o LID. */
      telefone: string | null;
      mensagem: MensagemRecebida;
    }
  | { de: 'atelie'; jid: string; telefone: string | null };

const CONVERSA_POR_NUMERO = '@s.whatsapp.net';
const CONVERSA_POR_LID = '@lid';

/** Só os dígitos de um JID de número (`5585...@s.whatsapp.net` ou `5585...:3@s...`). */
export function digitosDoJid(jid: string | null | undefined): string | null {
  if (!jid?.endsWith(CONVERSA_POR_NUMERO)) return null;
  return jid.slice(0, -CONVERSA_POR_NUMERO.length).split(':')[0] || null;
}

/** Tira as embalagens (temporária, visualização única) até o conteúdo de verdade. */
function abrir(c: ConteudoDoWhatsApp | null | undefined) {
  let atual = c;
  for (let i = 0; i < 3 && atual; i++) {
    const dentro =
      atual.ephemeralMessage?.message ??
      atual.viewOnceMessage?.message ??
      atual.viewOnceMessageV2?.message ??
      atual.documentWithCaptionMessage?.message;
    if (!dentro) break;
    atual = dentro;
  }
  return atual;
}

/** O que a cliente mandou; null para o que não pede resposta (reação, figurinha, edição...). */
function lerConteudo(
  c: ConteudoDoWhatsApp | null | undefined,
): Omit<MensagemRecebida, 'telefone'> | null {
  const conteudo = abrir(c);
  if (!conteudo) return null;
  const texto =
    conteudo.conversation ??
    conteudo.extendedTextMessage?.text ??
    conteudo.imageMessage?.caption ??
    conteudo.videoMessage?.caption ??
    conteudo.documentMessage?.caption;
  const temFoto = !!conteudo.imageMessage;
  const temAudio = !!conteudo.audioMessage;
  if (typeof texto !== 'string' && !temFoto && !temAudio) return null;
  return {
    texto: texto ?? '',
    ...(temFoto && { temFoto }),
    ...(temAudio && { temAudio }),
  };
}

/**
 * Traduz uma mensagem do WhatsApp para o que o robô entende. Devolve null para tudo
 * que ele não deve responder: grupos, status, listas de transmissão, canais, histórico
 * e mensagens que chegaram com o robô fora do ar (SPEC-04, seção 9).
 */
export function interpretar(
  m: MensagemDoWhatsApp,
  tipo: TipoDeChegada,
): Interpretacao | null {
  if (tipo !== 'notify') return null;
  const jid = m.key.remoteJid ?? '';
  if (!jid.endsWith(CONVERSA_POR_NUMERO) && !jid.endsWith(CONVERSA_POR_LID))
    return null;
  const conteudo = lerConteudo(m.message);
  if (!conteudo) return null;
  const telefone = digitosDoJid(jid) ?? digitosDoJid(m.key.remoteJidAlt);
  if (m.key.fromMe) return { de: 'atelie', jid, telefone };
  return {
    de: 'cliente',
    jid,
    telefone,
    mensagem: { telefone: telefone ?? '', ...conteudo },
  };
}
