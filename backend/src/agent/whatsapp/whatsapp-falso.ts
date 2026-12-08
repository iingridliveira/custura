import { AbridorDeConexao, ConexaoWhatsApp, EventosDaConexao } from './conexao';
import type { MensagemDoWhatsApp } from './mensagem-whatsapp';

/** Faz o papel do WhatsApp: guarda o que foi enviado e deixa simular o que chega. */
export class AbridorFalso extends AbridorDeConexao {
  eventos?: EventosDaConexao;
  enviadas: { jid: string; texto: string; id: string }[] = [];
  lids = new Map<string, string>();
  encerrada = false;

  abrir(eventos: EventosDaConexao): Promise<ConexaoWhatsApp> {
    this.eventos = eventos;
    return Promise.resolve({
      enviarTexto: (jid, texto) => {
        const id = `R${this.enviadas.length + 1}`;
        this.enviadas.push({ jid, texto, id });
        return Promise.resolve(id);
      },
      telefoneDoLid: (lid) => Promise.resolve(this.lids.get(lid) ?? null),
      jidDoTelefone: (digitos) =>
        Promise.resolve(
          digitos.endsWith('0000') ? null : `${digitos}@s.whatsapp.net`,
        ),
      encerrar: () => {
        this.encerrada = true;
        return Promise.resolve();
      },
    });
  }

  chegou(m: MensagemDoWhatsApp) {
    return this.eventos!.aoReceber(m, 'notify');
  }
}
