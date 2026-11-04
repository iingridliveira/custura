// Faz o login uma vez: mostra o QR code no terminal e salva a sessão em dados/sessao.
// No celular: WhatsApp > Dispositivos conectados > Conectar um dispositivo.
import qrcode from "qrcode-terminal";
import { conectar } from "./whatsapp.mjs";

await conectar({
  aoMudarEstado(estado, extra) {
    if (estado === "aguardando_qr") {
      console.clear();
      console.log("Escaneie com o WhatsApp do celular:\n");
      qrcode.generate(extra, { small: true });
    } else if (estado === "conectado") {
      console.log("\nConectado. Sessão salva; já pode fechar e usar o MCP no Claude Code.");
      setTimeout(() => process.exit(0), 2000);
    } else if (estado === "desconectado") {
      console.log(extra);
      process.exit(1);
    }
  }
});
