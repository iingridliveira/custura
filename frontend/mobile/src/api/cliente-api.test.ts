import { criarApi, ErroDaApi } from './cliente-api';

function respostaJson(status: number, corpo: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(corpo),
  } as Response;
}

describe('cliente da API', () => {
  it('busca na base configurada e devolve o JSON', async () => {
    const fetch = jest.fn().mockResolvedValue(respostaJson(200, [{ id: 's1' }]));
    const api = criarApi('http://api.local/api', fetch);
    expect(await api.servicos.listar()).toEqual([{ id: 's1' }]);
    expect(fetch).toHaveBeenCalledWith('http://api.local/api/servicos', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
  });

  it('envia JSON nos POST e PATCH e marca a origem como mobile', async () => {
    const fetch = jest.fn().mockResolvedValue(respostaJson(201, { id: 'a1' }));
    const api = criarApi('http://api.local/api', fetch);
    await api.agendamentos.criar({
      clienteId: 'c1',
      servicoId: 's1',
      data: '2026-12-10',
      horaInicio: '09:00',
      tipoVisita: 'execucao',
    });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('http://api.local/api/agendamentos');
    expect(init.method).toBe('POST');
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(init.body)).toMatchObject({ origem: 'mobile' });
  });

  it('codifica parâmetros de busca', async () => {
    const fetch = jest.fn().mockResolvedValue(respostaJson(200, []));
    const api = criarApi('http://api.local/api', fetch);
    await api.agenda.horariosLivres('2026-12-10', 's 1');
    expect(fetch.mock.calls[0][0]).toBe(
      'http://api.local/api/agenda/horarios-livres?data=2026-12-10&servicoId=s%201',
    );
  });

  it('entende resposta 204 sem corpo', async () => {
    const fetch = jest.fn().mockResolvedValue({ ok: true, status: 204 } as Response);
    const api = criarApi('http://api.local/api', fetch);
    await expect(api.agenda.removerBloqueio('b1')).resolves.toBeUndefined();
  });

  it('repassa a mensagem do backend quando ele recusa', async () => {
    const fetch = jest
      .fn()
      .mockResolvedValue(respostaJson(409, { mensagem: 'O horário já está ocupado.' }));
    const api = criarApi('http://api.local/api', fetch);
    const erro = await api.agendamentos.cancelar('a1').catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ErroDaApi);
    expect(erro).toMatchObject({
      status: 409,
      message: 'O horário já está ocupado.',
      semConexao: false,
    });
  });

  it('avisa sem conexão quando o backend não responde', async () => {
    const fetch = jest.fn().mockRejectedValue(new TypeError('Network request failed'));
    const api = criarApi('http://api.local/api', fetch);
    const erro = await api.clientes.listar().catch((e: unknown) => e);
    expect(erro).toMatchObject({
      semConexao: true,
      message:
        'Sem conexão com o sistema do ateliê. Confira a internet e tente de novo.',
    });
  });

  it('cria, altera e remove faixas da semana padrão', async () => {
    const fetch = jest
      .fn()
      .mockResolvedValueOnce(respostaJson(201, { id: 'e1' }))
      .mockResolvedValueOnce(respostaJson(200, { id: 'e1' }))
      .mockResolvedValueOnce(respostaJson(204, undefined));
    const api = criarApi('http://api.local/api', fetch);
    const faixa = { diaSemana: 1, horaInicio: '08:00', horaFim: '12:00' };
    await api.agenda.criarExpediente(faixa);
    await api.agenda.atualizarExpediente('e1', { ...faixa, horaFim: '13:00' });
    await api.agenda.removerExpediente('e1');
    expect(fetch.mock.calls.map(([url, init]) => `${init.method} ${url}`)).toEqual([
      'POST http://api.local/api/agenda/expedientes',
      'PUT http://api.local/api/agenda/expedientes/e1',
      'DELETE http://api.local/api/agenda/expedientes/e1',
    ]);
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ ...faixa, horaFim: '13:00' });
  });

  it('consulta os dias e muda ou desfaz o horário de uma data', async () => {
    const fetch = jest
      .fn()
      .mockResolvedValueOnce(respostaJson(200, []))
      .mockResolvedValueOnce(respostaJson(200, []))
      .mockResolvedValueOnce(respostaJson(204, undefined));
    const api = criarApi('http://api.local/api', fetch);
    const faixas = [{ horaInicio: '09:00', horaFim: '13:00' }];
    await api.agenda.dias('2026-12-01', '2026-12-31');
    await api.agenda.mudarHorariosDoDia('2026-12-12', faixas);
    await api.agenda.voltarAoPadrao('2026-12-12');
    expect(fetch.mock.calls.map(([url, init]) => `${init.method} ${url}`)).toEqual([
      'GET http://api.local/api/agenda/dias?de=2026-12-01&ate=2026-12-31',
      'PUT http://api.local/api/agenda/dias/2026-12-12/horarios',
      'DELETE http://api.local/api/agenda/dias/2026-12-12/horarios',
    ]);
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ faixas });
  });
});
