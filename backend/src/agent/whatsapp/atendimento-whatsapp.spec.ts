import { ConfiguracoesEmMemoria } from '../../storage/memoria/repositorios-em-memoria';
import type { AgenteService } from '../agente.service';
import { AtendimentoWhatsApp } from './atendimento-whatsapp';
import { CanalWhatsApp } from './canal-whatsapp';
import { AbridorFalso } from './whatsapp-falso';

describe('AtendimentoWhatsApp', () => {
  let whatsapp: AbridorFalso;
  let canal: CanalWhatsApp;
  let configuracoes: ConfiguracoesEmMemoria;
  let agente: { receber: jest.Mock; donaRosaEscreveu: jest.Mock };

  const criar = (ligado: boolean) =>
    new AtendimentoWhatsApp(
      canal,
      agente as unknown as AgenteService,
      configuracoes,
      ligado,
    );

  const chegou = (fromMe = false) =>
    whatsapp.eventos!.aoReceber(
      {
        key: {
          id: 'M1',
          remoteJid: '558599998888@s.whatsapp.net',
          fromMe,
        },
        message: { conversation: 'Oi' },
      },
      'notify',
    );

  beforeEach(() => {
    whatsapp = new AbridorFalso();
    canal = new CanalWhatsApp(whatsapp);
    configuracoes = new ConfiguracoesEmMemoria();
    agente = {
      receber: jest.fn().mockResolvedValue(undefined),
      donaRosaEscreveu: jest.fn(),
    };
  });

  it('não conecta ao WhatsApp quando não está ligado no .env', async () => {
    const atendimento = criar(false);
    await atendimento.onApplicationBootstrap();
    expect(whatsapp.eventos).toBeUndefined();
    expect(await atendimento.status()).toEqual({
      estado: 'desligado',
      roboAtivo: true,
    });
  });

  it('conecta ao iniciar o backend e passa as mensagens ao robô', async () => {
    await criar(true).onApplicationBootstrap();
    await chegou();
    expect(agente.receber).toHaveBeenCalledWith({
      telefone: '558599998888',
      texto: 'Oi',
    });
  });

  it('com o robô pausado no app, deixa a conversa para a Dona Rosa', async () => {
    await criar(true).onApplicationBootstrap();
    await configuracoes.salvar({
      ...(await configuracoes.obter()),
      roboAtivo: false,
    });
    await chegou();
    expect(agente.receber).not.toHaveBeenCalled();
  });

  it('cala o robô na conversa em que a Dona Rosa escreveu', async () => {
    await criar(true).onApplicationBootstrap();
    await chegou(true);
    expect(agente.donaRosaEscreveu).toHaveBeenCalledWith('558599998888');
    expect(agente.receber).not.toHaveBeenCalled();
  });

  it('mostra o estado da conexão e se o robô está atendendo', async () => {
    const atendimento = criar(true);
    await atendimento.onApplicationBootstrap();
    whatsapp.eventos!.aoMudarEstado('conectado');
    expect(await atendimento.status()).toEqual({
      estado: 'conectado',
      roboAtivo: true,
    });
  });

  it('encerra a conexão quando o backend para', async () => {
    const atendimento = criar(true);
    await atendimento.onApplicationBootstrap();
    await atendimento.onApplicationShutdown();
    expect(whatsapp.encerrada).toBe(true);
  });
});
