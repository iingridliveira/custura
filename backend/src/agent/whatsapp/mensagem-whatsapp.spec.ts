import { interpretar, MensagemDoWhatsApp } from './mensagem-whatsapp';

const doCliente = (
  message: MensagemDoWhatsApp['message'],
  key: Partial<MensagemDoWhatsApp['key']> = {},
): MensagemDoWhatsApp => ({
  key: { id: 'M1', remoteJid: '558599998888@s.whatsapp.net', ...key },
  message,
});

describe('interpretar mensagem do WhatsApp', () => {
  it('lê o texto e o número de uma conversa individual', () => {
    expect(interpretar(doCliente({ conversation: 'Oi' }), 'notify')).toEqual({
      de: 'cliente',
      jid: '558599998888@s.whatsapp.net',
      telefone: '558599998888',
      mensagem: { telefone: '558599998888', texto: 'Oi' },
    });
  });

  it('pega o número do campo alternativo quando a conversa vem por LID', () => {
    const r = interpretar(
      doCliente(
        { extendedTextMessage: { text: 'Bom dia' } },
        {
          remoteJid: '123456789@lid',
          remoteJidAlt: '558599998888@s.whatsapp.net',
        },
      ),
      'notify',
    );
    expect(r).toMatchObject({
      de: 'cliente',
      jid: '123456789@lid',
      telefone: '558599998888',
      mensagem: { texto: 'Bom dia' },
    });
  });

  it('deixa o número em aberto quando só há o LID', () => {
    const r = interpretar(
      doCliente({ conversation: 'Oi' }, { remoteJid: '123456789@lid' }),
      'notify',
    );
    expect(r).toMatchObject({ de: 'cliente', telefone: null });
  });

  it.each([
    ['grupo', '120363000000000000@g.us'],
    ['status', 'status@broadcast'],
    ['lista de transmissão', '1234@broadcast'],
    ['canal', '120363000000000000@newsletter'],
  ])('ignora %s', (_nome, remoteJid) => {
    expect(
      interpretar(doCliente({ conversation: 'Oi' }, { remoteJid }), 'notify'),
    ).toBeNull();
  });

  it('ignora mensagens antigas ou recebidas com o robô fora do ar', () => {
    expect(interpretar(doCliente({ conversation: 'Oi' }), 'append')).toBeNull();
  });

  it('marca foto e usa a legenda como texto', () => {
    expect(
      interpretar(
        doCliente({ imageMessage: { caption: 'Esta calça' } }),
        'notify',
      ),
    ).toMatchObject({
      mensagem: { texto: 'Esta calça', temFoto: true },
    });
  });

  it('marca áudio, sem texto', () => {
    expect(
      interpretar(doCliente({ audioMessage: { ptt: true } }), 'notify'),
    ).toMatchObject({ mensagem: { texto: '', temAudio: true } });
  });

  it('abre mensagens temporárias e de visualização única', () => {
    expect(
      interpretar(
        doCliente({
          ephemeralMessage: { message: { conversation: '1' } },
        }),
        'notify',
      ),
    ).toMatchObject({ mensagem: { texto: '1' } });
    expect(
      interpretar(
        doCliente({
          viewOnceMessageV2: { message: { imageMessage: {} } },
        }),
        'notify',
      ),
    ).toMatchObject({ mensagem: { texto: '', temFoto: true } });
  });

  it.each([
    ['reação', { reactionMessage: { text: '👍' } }],
    ['mensagem apagada ou editada', { protocolMessage: { type: 0 } }],
    ['edição', { editedMessage: { message: { conversation: 'x' } } }],
    ['figurinha', { stickerMessage: {} }],
    ['mensagem vazia', {}],
  ])('ignora %s', (_nome, message) => {
    expect(interpretar(doCliente(message), 'notify')).toBeNull();
  });

  it('reconhece quando o próprio ateliê escreveu na conversa', () => {
    expect(
      interpretar(
        doCliente({ conversation: 'Oi, Ana!' }, { fromMe: true }),
        'notify',
      ),
    ).toEqual({
      de: 'atelie',
      jid: '558599998888@s.whatsapp.net',
      telefone: '558599998888',
    });
  });

  it('não conta reação do ateliê como resposta', () => {
    expect(
      interpretar(
        doCliente({ reactionMessage: { text: '❤️' } }, { fromMe: true }),
        'notify',
      ),
    ).toBeNull();
  });
});
