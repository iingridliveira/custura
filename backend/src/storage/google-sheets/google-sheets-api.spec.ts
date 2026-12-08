import { ErroDeArmazenamento } from '../../common/erros';
import { GoogleSheetsApi, Requisicao, Resposta } from './google-sheets-api';

const ID = 'planilha123';
const BASE = `https://sheets.googleapis.com/v4/spreadsheets/${ID}`;

function transporteFalso(respostas: Resposta[] = []) {
  const chamadas: Requisicao[] = [];
  const transporte = (req: Requisicao) => {
    chamadas.push(req);
    return Promise.resolve(respostas.shift() ?? { status: 200, data: {} });
  };
  return { chamadas, transporte };
}

const semEspera = () => Promise.resolve();
const semLog = () => {};

describe('GoogleSheetsApi', () => {
  it('lê uma aba como texto formatado, linha por linha', async () => {
    const { chamadas, transporte } = transporteFalso([
      {
        status: 200,
        data: {
          values: [
            ['id', 'nome'],
            ['c1', 'Ana'],
          ],
        },
      },
    ]);
    const api = new GoogleSheetsApi(ID, transporte, semEspera, semLog);
    expect(await api.lerAba('Clientes')).toEqual([
      ['id', 'nome'],
      ['c1', 'Ana'],
    ]);
    expect(chamadas[0]).toEqual({
      method: 'GET',
      url: `${BASE}/values/'Clientes'?valueRenderOption=FORMATTED_VALUE`,
    });
  });

  it('devolve lista vazia para aba sem nenhum valor', async () => {
    const { transporte } = transporteFalso([{ status: 200, data: {} }]);
    expect(
      await new GoogleSheetsApi(ID, transporte, semEspera, semLog).lerAba(
        'Bloqueios',
      ),
    ).toEqual([]);
  });

  it('grava valores como texto puro (RAW), sem o Sheets converter telefone ou hora', async () => {
    const { chamadas, transporte } = transporteFalso();
    const api = new GoogleSheetsApi(ID, transporte, semEspera, semLog);
    await api.atualizarLinha('Clientes', 3, ['c1', '+5585999998888']);
    await api.acrescentarLinhas('Agendamentos', [['a1', '08:00']]);
    expect(chamadas).toEqual([
      {
        method: 'PUT',
        url: `${BASE}/values/'Clientes'!A3?valueInputOption=RAW`,
        body: { values: [['c1', '+5585999998888']] },
      },
      {
        method: 'POST',
        url: `${BASE}/values/'Agendamentos'!A1:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
        body: { values: [['a1', '08:00']] },
      },
    ]);
  });

  it('lista e cria abas', async () => {
    const { chamadas, transporte } = transporteFalso([
      {
        status: 200,
        data: { sheets: [{ properties: { sheetId: 0, title: 'Clientes' } }] },
      },
    ]);
    const api = new GoogleSheetsApi(ID, transporte, semEspera, semLog);
    expect(await api.listarAbas()).toEqual(['Clientes']);
    await api.criarAba('Servicos');
    expect(chamadas[0].url).toBe(
      `${BASE}?fields=sheets.properties(sheetId%2Ctitle)`,
    );
    expect(chamadas[1]).toEqual({
      method: 'POST',
      url: `${BASE}:batchUpdate`,
      body: { requests: [{ addSheet: { properties: { title: 'Servicos' } } }] },
    });
  });

  it('exclui uma linha pelo id interno da aba', async () => {
    const { chamadas, transporte } = transporteFalso([
      {
        status: 200,
        data: { sheets: [{ properties: { sheetId: 77, title: 'Bloqueios' } }] },
      },
    ]);
    await new GoogleSheetsApi(ID, transporte, semEspera, semLog).excluirLinha(
      'Bloqueios',
      5,
    );
    expect(chamadas[1].body).toEqual({
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId: 77,
              dimension: 'ROWS',
              startIndex: 4,
              endIndex: 5,
            },
          },
        },
      ],
    });
  });

  it('coloca aspas simples escapadas no nome da aba', async () => {
    const { chamadas, transporte } = transporteFalso([
      { status: 200, data: {} },
    ]);
    await new GoogleSheetsApi(ID, transporte, semEspera, semLog).lerAba(
      "D'Ana",
    );
    expect(chamadas[0].url).toBe(
      `${BASE}/values/'D''Ana'?valueRenderOption=FORMATTED_VALUE`,
    );
  });

  it('tenta de novo quando o Google limita as requisições', async () => {
    const esperas: number[] = [];
    const { chamadas, transporte } = transporteFalso([
      { status: 429, data: {} },
      { status: 503, data: {} },
      { status: 200, data: { values: [['id']] } },
    ]);
    const api = new GoogleSheetsApi(ID, transporte, (ms) => {
      esperas.push(ms);
      return Promise.resolve();
    });
    expect(await api.lerAba('Clientes')).toEqual([['id']]);
    expect(chamadas).toHaveLength(3);
    expect(esperas).toEqual([2000, 2000]);
  });

  it('espera mais e tenta mais vezes quando o limite de leituras por minuto estoura (429)', async () => {
    const esperas: number[] = [];
    const { chamadas, transporte } = transporteFalso([
      { status: 429, data: {} },
      { status: 429, data: {} },
      { status: 429, data: {} },
      { status: 429, data: {} },
      { status: 200, data: { values: [['id']] } },
    ]);
    const api = new GoogleSheetsApi(ID, transporte, (ms) => {
      esperas.push(ms);
      return Promise.resolve();
    });
    expect(await api.lerAba('Clientes')).toEqual([['id']]);
    expect(chamadas).toHaveLength(5);
    expect(esperas).toEqual([2000, 4000, 8000, 16000]);
  });

  it('avisa que o Google está limitando quando o 429 não passa', async () => {
    const { chamadas, transporte } = transporteFalso(
      Array.from({ length: 6 }, () => ({ status: 429, data: {} })),
    );
    await expect(
      new GoogleSheetsApi(ID, transporte, semEspera, semLog).lerAba('Clientes'),
    ).rejects.toThrow(
      new ErroDeArmazenamento(
        'O Google Sheets está recebendo pedidos demais agora. Tente de novo em um minuto.',
      ),
    );
    expect(chamadas).toHaveLength(5);
  });

  it('registra no log a causa de cada tentativa que falhou', async () => {
    const avisos: string[] = [];
    const { transporte } = transporteFalso([
      { status: 429, data: {} },
      { status: 200, data: {} },
    ]);
    await new GoogleSheetsApi(ID, transporte, semEspera, (m) =>
      avisos.push(m),
    ).lerAba('Clientes');
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toContain('HTTP 429');
    expect(avisos[0]).toContain('GET');
    expect(avisos[0]).toContain('tentativa 1');
  });

  it('registra no log a mensagem da falha de rede', async () => {
    const avisos: string[] = [];
    const api = new GoogleSheetsApi(
      ID,
      () => Promise.reject(new Error('ECONNRESET')),
      semEspera,
      (m) => avisos.push(m),
    );
    await expect(api.lerAba('Clientes')).rejects.toThrow(ErroDeArmazenamento);
    expect(avisos).toHaveLength(3);
    expect(avisos[0]).toContain('ECONNRESET');
  });

  it('desiste depois de três tentativas com uma mensagem amigável', async () => {
    const { transporte } = transporteFalso([
      { status: 503, data: {} },
      { status: 503, data: {} },
      { status: 503, data: {} },
    ]);
    await expect(
      new GoogleSheetsApi(ID, transporte, semEspera, semLog).lerAba('Clientes'),
    ).rejects.toThrow(
      new ErroDeArmazenamento(
        'O Google Sheets não respondeu agora. Tente de novo em instantes.',
      ),
    );
  });

  it('explica o que fazer quando a conta de serviço não tem acesso', async () => {
    const { transporte } = transporteFalso([{ status: 403, data: {} }]);
    await expect(
      new GoogleSheetsApi(ID, transporte, semEspera, semLog).lerAba('Clientes'),
    ).rejects.toThrow(
      /compartilhe a planilha com o e-mail da conta de serviço/i,
    );
  });

  it('avisa quando a planilha não existe', async () => {
    const { transporte } = transporteFalso([{ status: 404, data: {} }]);
    await expect(
      new GoogleSheetsApi(ID, transporte, semEspera, semLog).lerAba('Clientes'),
    ).rejects.toThrow(/GOOGLE_SHEETS_SPREADSHEET_ID/);
  });

  it('transforma falha de rede em erro de armazenamento', async () => {
    const api = new GoogleSheetsApi(
      ID,
      () => Promise.reject(new Error('ECONNRESET')),
      semEspera,
      semLog,
    );
    await expect(api.lerAba('Clientes')).rejects.toThrow(ErroDeArmazenamento);
  });
});
