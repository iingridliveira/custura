import type { MensagemDoWhatsApp, TipoDeChegada } from './mensagem-whatsapp';

/**
 * - `desligado`: WHATSAPP_ATIVO não está ligado no .env, ou o backend está parando.
 * - `sem_login`: ainda não há sessão; falta rodar `npm run whatsapp:login`.
 * - `conectando`: abrindo ou reabrindo a conexão.
 * - `conectado`: recebendo e respondendo mensagens.
 * - `desconectado`: a sessão foi encerrada no celular; precisa de login de novo.
 */
export type EstadoDoWhatsApp =
  'desligado' | 'sem_login' | 'conectando' | 'conectado' | 'desconectado';

/** O que a conexão avisa ao canal. */
export interface EventosDaConexao {
  aoMudarEstado(estado: EstadoDoWhatsApp): void;
  aoReceber(m: MensagemDoWhatsApp, tipo: TipoDeChegada): Promise<void>;
}

/** O pouco que o canal usa do WhatsApp; o adaptador Baileys implementa isto. */
export interface ConexaoWhatsApp {
  /** Envia um texto e devolve o id da mensagem enviada. */
  enviarTexto(jid: string, texto: string): Promise<string | undefined>;
  /** O número (JID `...@s.whatsapp.net`) de um contato que aparece só pelo LID. */
  telefoneDoLid(lid: string): Promise<string | null>;
  /** O JID de um número (só dígitos), ou null se o número não tem WhatsApp. */
  jidDoTelefone(digitos: string): Promise<string | null>;
  encerrar(): Promise<void>;
}

/** Abre a conexão com o WhatsApp. Nos testes, um falso toma o lugar do Baileys. */
export abstract class AbridorDeConexao {
  abstract abrir(eventos: EventosDaConexao): Promise<ConexaoWhatsApp>;
}
