import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/configurar-app';
import { Relogio, RelogioFixo } from '../src/common/relogio';
import { ErroDeArmazenamento } from '../src/common/erros';
import { ClientesRepository } from '../src/modules/customers/customers.repository';
import { AbridorDeConexao } from '../src/agent/whatsapp/conexao';
import { AbridorFalso } from '../src/agent/whatsapp/whatsapp-falso';

/** O corpo das respostas vem como `any`; aqui ele é lido como um registro de texto. */
const corpo = (r: { body: unknown }) => r.body as Record<string, string>;

// Agora: quinta 2026-12-03, 10:00 em Fortaleza.
const SEGUNDA = '2026-12-07';

describe('API REST (e2e)', () => {
  let app: INestApplication<App>;
  let http: ReturnType<typeof request>;

  beforeEach(async () => {
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Relogio)
      .useValue(new RelogioFixo('2026-12-03T13:00:00Z'))
      // Nunca o WhatsApp de verdade nos testes, mesmo com WHATSAPP_ATIVO no ambiente.
      .overrideProvider(AbridorDeConexao)
      .useValue(new AbridorFalso())
      .compile();
    app = modulo.createNestApplication();
    configurarApp(app);
    await app.init();
    http = request(app.getHttpServer());
  });

  afterEach(() => app.close());

  async function prepararAgenda() {
    await http
      .post('/api/agenda/expedientes')
      .send({ diaSemana: 1, horaInicio: '08:00', horaFim: '12:00' })
      .expect(201);
    await http
      .patch('/api/agenda/configuracoes')
      .send({ passoMin: 60 })
      .expect(200);
    const cliente = await http
      .post('/api/clientes')
      .send({ nome: 'Ana', telefone: '(85) 99999-8888' })
      .expect(201);
    const servico = await http
      .post('/api/servicos')
      .send({ nome: 'Barra de calça', duracaoEstimada: 60 })
      .expect(201);
    return {
      clienteId: corpo(cliente).id,
      servicoId: corpo(servico).id,
    };
  }

  it('cadastra e encontra um cliente pelo telefone', async () => {
    await http
      .post('/api/clientes')
      .send({ nome: 'Ana', telefone: '85999998888' })
      .expect(201);
    const res = await http
      .get('/api/clientes')
      .query({ telefone: '+55 85 99999-8888' })
      .expect(200);
    expect(res.body).toMatchObject([
      { nome: 'Ana', telefone: '+5585999998888' },
    ]);
  });

  it('responde 400 para dados inválidos e 409 para telefone repetido', async () => {
    const invalido = await http
      .post('/api/clientes')
      .send({ nome: 'Ana', telefone: '12' })
      .expect(400);
    expect(corpo(invalido).mensagem).toMatch(/telefone/i);
    await http
      .post('/api/clientes')
      .send({ nome: 'Ana', telefone: '85999998888' })
      .expect(201);
    await http
      .post('/api/clientes')
      .send({ nome: 'Bia', telefone: '85999998888' })
      .expect(409);
  });

  it('responde 503 sem confirmar nada quando a planilha está fora do ar', async () => {
    const clientes = app.get(ClientesRepository);
    jest
      .spyOn(clientes, 'listar')
      .mockRejectedValueOnce(
        new ErroDeArmazenamento(
          'O Google Sheets não respondeu agora. Tente de novo em instantes.',
        ),
      );
    const res = await http
      .post('/api/clientes')
      .send({ nome: 'Ana', telefone: '85999998888' })
      .expect(503);
    expect(corpo(res).mensagem).toMatch(/Tente de novo/);
    expect(await clientes.listar()).toEqual([]);
  });

  it('responde 404 para registro inexistente', async () => {
    await http.get('/api/clientes/nao-existe').expect(404);
    await http.get('/api/agendamentos/nao-existe').expect(404);
  });

  it('percorre o fluxo de agendamento: horários livres, reserva, conflito e cancelamento', async () => {
    const { clienteId, servicoId } = await prepararAgenda();

    const livres = await http
      .get('/api/agenda/horarios-livres')
      .query({ data: SEGUNDA, servicoId })
      .expect(200);
    expect(livres.body).toEqual(['08:00', '09:00', '10:00', '11:00']);

    const criado = await http
      .post('/api/agendamentos')
      .send({
        clienteId,
        servicoId,
        data: SEGUNDA,
        horaInicio: '09:00',
        tipoVisita: 'avaliacao',
        origem: 'web',
      })
      .expect(201);
    expect(criado.body).toMatchObject({
      status: 'confirmado',
      origem: 'web',
      horaFim: '10:00',
    });

    await http
      .post('/api/agendamentos')
      .send({
        clienteId,
        servicoId,
        data: SEGUNDA,
        horaInicio: '09:00',
        tipoVisita: 'avaliacao',
        origem: 'mobile',
      })
      .expect(409);

    // O que um canal grava aparece para os outros.
    const agenda = await http
      .get('/api/agendamentos')
      .query({ de: SEGUNDA, ate: SEGUNDA })
      .expect(200);
    expect(agenda.body).toHaveLength(1);

    const cancelado = await http
      .post(`/api/agendamentos/${corpo(criado).id}/cancelar`)
      .expect(201);
    expect(corpo(cancelado).status).toBe('cancelado');
    const historico = await http
      .get(`/api/clientes/${clienteId}/agendamentos`)
      .expect(200);
    expect(historico.body).toMatchObject([{ status: 'cancelado' }]);
  });

  it('não aceita agendamento com origem WhatsApp pela API administrativa', async () => {
    const { clienteId, servicoId } = await prepararAgenda();
    await http
      .post('/api/agendamentos')
      .send({
        clienteId,
        servicoId,
        data: SEGUNDA,
        horaInicio: '09:00',
        tipoVisita: 'avaliacao',
        origem: 'whatsapp',
      })
      .expect(400);
  });

  it('um bloqueio criado pelo painel tira o horário da lista de livres', async () => {
    const { servicoId } = await prepararAgenda();
    const bloqueio = await http
      .post('/api/agenda/bloqueios')
      .send({
        data: SEGUNDA,
        horaInicio: '08:00',
        horaFim: '10:00',
        motivo: 'médico',
      })
      .expect(201);
    const livres = await http
      .get('/api/agenda/horarios-livres')
      .query({ data: SEGUNDA, servicoId });
    expect(livres.body).toEqual(['10:00', '11:00']);

    await http
      .delete(`/api/agenda/bloqueios/${corpo(bloqueio).id}`)
      .expect(204);
    const depois = await http
      .get('/api/agenda/horarios-livres')
      .query({ data: SEGUNDA, servicoId });
    expect(depois.body).toHaveLength(4);
  });

  it('um período fecha todos os dias dele, do primeiro ao último', async () => {
    const { servicoId } = await prepararAgenda();
    const periodo = await http
      .post('/api/agenda/bloqueios')
      .send({ data: SEGUNDA, dataFim: '2026-12-14', motivo: 'Viagem' })
      .expect(201);
    expect(periodo.body).toEqual(
      expect.objectContaining({
        data: SEGUNDA,
        dataFim: '2026-12-14',
        diaInteiro: true,
      }),
    );

    const livres = (data: string) =>
      http.get('/api/agenda/horarios-livres').query({ data, servicoId });
    expect((await livres(SEGUNDA)).body).toEqual([]);
    expect((await livres('2026-12-14')).body).toEqual([]);
    expect((await livres('2026-12-21')).body).toHaveLength(4);

    const noMeio = await http
      .get('/api/agenda/bloqueios')
      .query({ de: '2026-12-10', ate: '2026-12-11' })
      .expect(200);
    expect(noMeio.body).toEqual([periodo.body]);
  });

  it('recusa períodos inválidos com 400 e a mensagem', async () => {
    const recusa = async (dados: object, mensagem: string) => {
      const r = await http
        .post('/api/agenda/bloqueios')
        .send(dados)
        .expect(400);
      expect(r.body).toEqual({ mensagem });
    };
    await recusa(
      { data: '2026-12-22', dataFim: '2026-12-21' },
      'A data de fim não pode ser antes da data de início.',
    );
    await recusa(
      {
        data: '2026-12-22',
        dataFim: '2026-12-23',
        horaInicio: '08:00',
        horaFim: '10:00',
      },
      'Um período de vários dias é sempre de dia inteiro.',
    );
    await recusa(
      { data: '2027-01-01', dataFim: '2027-04-01' },
      'Um período pode ter no máximo 90 dias.',
    );
  });

  it('muda o horário de um dia só e depois volta ao padrão', async () => {
    const { clienteId, servicoId } = await prepararAgenda();
    const livres = () =>
      http
        .get('/api/agenda/horarios-livres')
        .query({ data: SEGUNDA, servicoId });

    const especial = await http
      .put(`/api/agenda/dias/${SEGUNDA}/horarios`)
      .send({ faixas: [{ horaInicio: '14:00', horaFim: '16:00' }] })
      .expect(200);
    expect(especial.body).toEqual([
      expect.objectContaining({
        data: SEGUNDA,
        horaInicio: '14:00',
        horaFim: '16:00',
      }),
    ]);
    expect((await livres()).body).toEqual(['14:00', '15:00']);

    const dias = await http
      .get('/api/agenda/dias')
      .query({ de: SEGUNDA, ate: '2026-12-08' })
      .expect(200);
    expect(dias.body).toEqual([
      {
        data: SEGUNDA,
        situacao: 'especial',
        faixas: [{ horaInicio: '14:00', horaFim: '16:00' }],
        bloqueios: [],
      },
      { data: '2026-12-08', situacao: 'fechado', faixas: [], bloqueios: [] },
    ]);

    // A reserva também segue o horário do dia, não o padrão.
    await http
      .post('/api/agendamentos')
      .send({
        clienteId,
        servicoId,
        data: SEGUNDA,
        horaInicio: '09:00',
        tipoVisita: 'avaliacao',
        origem: 'mobile',
      })
      .expect(409);

    await http.delete(`/api/agenda/dias/${SEGUNDA}/horarios`).expect(204);
    expect((await livres()).body).toEqual(['08:00', '09:00', '10:00', '11:00']);
  });

  it('recusa horário especial e consulta de dias inválidos com 400', async () => {
    const recusa = async (
      pedido: ReturnType<typeof http.put>,
      mensagem: string,
    ) => {
      const r = await pedido.expect(400);
      expect(r.body).toEqual({ mensagem });
    };
    await recusa(
      http.put(`/api/agenda/dias/${SEGUNDA}/horarios`).send({ faixas: [] }),
      'Informe ao menos uma faixa. Para fechar o dia, use um bloqueio.',
    );
    await recusa(
      http
        .put('/api/agenda/dias/2026-12-01/horarios')
        .send({ faixas: [{ horaInicio: '09:00', horaFim: '12:00' }] }),
      'Não dá para mudar o horário de uma data que já passou.',
    );
    await recusa(
      http
        .get('/api/agenda/dias')
        .query({ de: '2026-12-01', ate: '2027-02-01' }),
      'Consulte no máximo 62 dias de cada vez.',
    );
  });

  it('remarca e muda o status de um agendamento', async () => {
    const { clienteId, servicoId } = await prepararAgenda();
    const a = await http.post('/api/agendamentos').send({
      clienteId,
      servicoId,
      data: SEGUNDA,
      horaInicio: '09:00',
      tipoVisita: 'execucao',
      origem: 'mobile',
    });
    await http
      .post(`/api/agendamentos/${corpo(a).id}/remarcar`)
      .send({ data: SEGUNDA, horaInicio: '11:00' })
      .expect(201)
      .expect((r) => expect(corpo(r).horaInicio).toBe('11:00'));
    await http
      .patch(`/api/agendamentos/${corpo(a).id}/status`)
      .send({ status: 'concluido' })
      .expect(200)
      .expect((r) => expect(corpo(r).status).toBe('concluido'));
  });

  it('libera CORS só para páginas abertas neste computador', async () => {
    await http
      .get('/api/clientes')
      .set('Origin', 'http://localhost:8081')
      .expect(200)
      .expect('Access-Control-Allow-Origin', 'http://localhost:8081');
    await http
      .options('/api/clientes')
      .set('Origin', 'http://127.0.0.1:19006')
      .set('Access-Control-Request-Method', 'PATCH')
      .expect(204)
      .expect('Access-Control-Allow-Origin', 'http://127.0.0.1:19006');
    await http
      .get('/api/clientes')
      .set('Origin', 'http://site-qualquer.com')
      .expect(200)
      .expect((r) =>
        expect(r.headers['access-control-allow-origin']).toBeUndefined(),
      );
  });

  it('mostra o estado do WhatsApp e deixa pausar o robô', async () => {
    await http
      .get('/api/whatsapp/status')
      .expect(200)
      .expect((r) =>
        expect(r.body).toEqual({ estado: 'desligado', roboAtivo: true }),
      );
    await http
      .patch('/api/agenda/configuracoes')
      .send({ roboAtivo: false })
      .expect(200);
    await http
      .get('/api/whatsapp/status')
      .expect((r) => expect(corpo(r).roboAtivo).toBe(false));
  });
});
