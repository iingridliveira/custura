import { CanalWhatsApp, EventoDoWhatsApp } from './canal-whatsapp';
import type { MensagemDoWhatsApp } from './mensagem-whatsapp';
import { AbridorFalso } from './whatsapp-falso';

const texto = (
  conversation: string,
  key: Partial<MensagemDoWhatsApp['key']> = {},
): MensagemDoWhatsApp => ({
  key: { id: 'C1', remoteJid: '558599998888@s.whatsapp.net', ...key },
  message: { conversation },
});

describe('CanalWhatsApp', () => {
  let whatsapp: AbridorFalso;
  let canal: CanalWhatsApp;
  let eventos: EventoDoWhatsApp[];

  beforeEach(async () => {
    whatsapp = new AbridorFalso();
    canal = new CanalWhatsApp(whatsapp);
    eventos = [];
    canal.ouvir((e) => {
      eventos.push(e);
      return Promise.resolve();
    });
    await canal.ligar();
    whatsapp.eventos!.aoMudarEstado('conectado');
  });

  it('começa desligado e acompanha o estado da conexão', async () => {
    const outro = new CanalWhatsApp(new AbridorFalso());
    expect(outro.estado).toBe('desligado');
    await outro.ligar();
    expect(outro.estado).toBe('conectando');
    expect(canal.estado).toBe('conectado');
    whatsapp.eventos!.aoMudarEstado('desconectado');
    expect(canal.estado).toBe('desconectado');
  });

  it('entrega ao agente a mensagem da cliente', async () => {
    await whatsapp.chegou(texto('Oi'));
    expect(eventos).toEqual([
      {
        tipo: 'cliente',
        mensagem: { telefone: '558599998888', texto: 'Oi' },
      },
    ]);
  });

  it('responde na mesma conversa por onde a cliente escreveu', async () => {
    await whatsapp.chegou(
      texto('Oi', {
        remoteJid: '123@lid',
        remoteJidAlt: '558599998888@s.whatsapp.net',
      }),
    );
    await canal.enviar('558599998888', 'Olá!');
    expect(whatsapp.enviadas).toEqual([
      { jid: '123@lid', texto: 'Olá!', id: 'R1' },
    ]);
  });

  it('acha o número pelo LID quando a mensagem não traz o número', async () => {
    whatsapp.lids.set('123@lid', '558599998888@s.whatsapp.net');
    await whatsapp.chegou(texto('Oi', { remoteJid: '123@lid' }));
    expect(eventos).toMatchObject([
      { tipo: 'cliente', mensagem: { telefone: '558599998888' } },
    ]);
  });

  it('não responde quando não dá para saber o número', async () => {
    await whatsapp.chegou(texto('Oi', { remoteJid: '999@lid' }));
    expect(eventos).toEqual([]);
  });

  it('escreve para o número quando a cliente ainda não mandou nada', async () => {
    await canal.enviar('85999998888', 'Seu horário foi confirmado.');
    expect(whatsapp.enviadas[0].jid).toBe('5585999998888@s.whatsapp.net');
  });

  it('avisa quando o número não tem WhatsApp', async () => {
    await expect(canal.enviar('85999990000', 'Oi')).rejects.toThrow(
      'não tem WhatsApp',
    );
  });

  it('não confunde as próprias respostas com a Dona Rosa escrevendo', async () => {
    await canal.enviar('558599998888', 'Olá!');
    await whatsapp.chegou(texto('Olá!', { id: 'R1', fromMe: true }));
    expect(eventos).toEqual([]);
  });

  it('avisa quando a Dona Rosa escreve pelo celular', async () => {
    await whatsapp.chegou(texto('Oi, Ana!', { id: 'D1', fromMe: true }));
    expect(eventos).toEqual([{ tipo: 'atelie', telefone: '558599998888' }]);
  });

  it('não engole erro do agente nem derruba o canal', async () => {
    canal.ouvir(() => Promise.reject(new Error('falhou')));
    await expect(whatsapp.chegou(texto('Oi'))).resolves.toBeUndefined();
  });

  it('recusa enviar sem estar conectado', async () => {
    whatsapp.eventos!.aoMudarEstado('desconectado');
    await expect(canal.enviar('558599998888', 'Oi')).rejects.toThrow(
      'WhatsApp não está conectado',
    );
  });

  it('encerra a conexão ao desligar', async () => {
    await canal.desligar();
    expect(whatsapp.encerrada).toBe(true);
    expect(canal.estado).toBe('desligado');
  });
});
