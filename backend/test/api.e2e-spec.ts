import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/configurar-app';
import { Relogio, RelogioFixo } from '../src/common/relogio';
import { ErroDeArmazenamento } from '../src/common/erros';
import { ClientesRepository } from '../src/modules/customers/customers.repository';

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
});
