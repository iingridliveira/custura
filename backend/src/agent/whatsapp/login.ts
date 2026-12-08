/**
 * Login do WhatsApp do ateliê no backend (`npm run whatsapp:login`): mostra o QR code
 * no terminal e salva a sessão em dados/whatsapp/sessao. Rode com o backend parado.
 * No celular do ateliê: WhatsApp > Dispositivos conectados > Conectar um dispositivo.
 */
import qrcode from 'qrcode-terminal';
import {
  abrirConexaoBaileys,
  apagarSessao,
  PASTA_DA_SESSAO,
  temSessao,
} from './conexao-baileys';
import type { ConexaoWhatsApp } from './conexao';

async function entrar(): Promise<void> {
  const jaTinha = temSessao();
  const terminar = (codigo: number) => {
    // Espera o Baileys terminar de gravar a sessão antes de sair.
    setTimeout(() => {
      void conexao.encerrar().finally(() => process.exit(codigo));
    }, 3_000);
  };

  const conexao: ConexaoWhatsApp = await abrirConexaoBaileys(
    {
      aoMudarEstado(estado) {
        if (estado === 'conectado') {
          console.log(
            jaTinha
              ? '\nO WhatsApp já estava conectado. Nada a fazer.'
              : `\nConectado. Sessão salva em ${PASTA_DA_SESSAO}.`,
          );
          console.log(
            'Para o robô atender, coloque WHATSAPP_ATIVO=true no backend/.env e suba o backend.',
          );
          terminar(0);
        } else if (estado === 'desconectado') {
          console.log(
            '\nA sessão anterior foi encerrada no celular. Começando um login novo...',
          );
          void conexao
            .encerrar()
            .then(() => apagarSessao())
            .then(entrar);
        }
      },
      aoReceber: () => Promise.resolve(),
    },
    {
      aoReceberQr(qr) {
        console.clear();
        console.log(
          'No celular do ateliê: WhatsApp > Dispositivos conectados > Conectar um dispositivo.\n',
        );
        qrcode.generate(qr, { small: true });
      },
    },
  );
}

entrar().catch((erro: Error) => {
  console.error(`Não deu para conectar: ${erro.message}`);
  process.exit(1);
});
