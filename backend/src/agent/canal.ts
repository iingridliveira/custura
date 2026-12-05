/**
 * O que o agente sabe de uma mensagem recebida, sem depender do WhatsApp em si.
 * O adaptador (Baileys hoje, Cloud API no futuro) traduz para isto (ADR 0002).
 */
export interface MensagemRecebida {
  /** Número de quem escreveu, como o WhatsApp entrega (com ou sem o nono dígito). */
  telefone: string;
  /** Texto da mensagem ou a legenda da foto; '' quando não há texto. */
  texto: string;
  temFoto?: boolean;
  temAudio?: boolean;
}

/** Por onde o agente responde. Os testes usam um canal falso. */
export abstract class CanalDeMensagens {
  abstract enviar(telefone: string, texto: string): Promise<void>;
}
