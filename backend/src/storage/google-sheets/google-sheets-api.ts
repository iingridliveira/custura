import { GoogleAuth } from 'google-auth-library';
import { ErroDeArmazenamento } from '../../common/erros';
import { ClienteSheets } from './cliente-sheets';

export interface Requisicao {
  method: 'GET' | 'POST' | 'PUT';
  url: string;
  body?: unknown;
}

export interface Resposta {
  status: number;
  data: unknown;
}

/** Envia uma requisição já autenticada. Injetado para os testes não usarem a rede. */
export type Transporte = (req: Requisicao) => Promise<Resposta>;

const BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const TENTATIVAS = 3;
const TEMPORARIOS = [429, 500, 502, 503, 504];

const esperarDeVerdade = (ms: number) =>
  new Promise<void>((r) => setTimeout(r, ms));

/** `'Aba'!A1` com aspas escapadas, pronto para ir na URL. */
const intervalo = (aba: string, celula = '') =>
  encodeURIComponent(
    `'${aba.replace(/'/g, "''")}'${celula ? `!${celula}` : ''}`,
  );

/** Cliente da API REST do Google Sheets v4. */
export class GoogleSheetsApi extends ClienteSheets {
  private idsDasAbas: Map<string, number> | null = null;

  constructor(
    private readonly planilhaId: string,
    private readonly transporte: Transporte,
    private readonly esperar: (ms: number) => Promise<void> = esperarDeVerdade,
  ) {
    super();
  }

  private async enviar(req: Requisicao): Promise<unknown> {
    let status = 0;
    for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
      if (tentativa > 1) await this.esperar(1000 * 2 ** (tentativa - 2));
      try {
        const resposta = await this.transporte(req);
        status = resposta.status;
        if (status >= 200 && status < 300) return resposta.data;
        if (!TEMPORARIOS.includes(status)) break;
      } catch {
        status = 0; // falha de rede: também vale tentar de novo
      }
    }
    if (status === 403) {
      throw new ErroDeArmazenamento(
        'Sem acesso à planilha. Compartilhe a planilha com o e-mail da conta de serviço, como Editor.',
      );
    }
    if (status === 404) {
      throw new ErroDeArmazenamento(
        'Planilha não encontrada. Confira GOOGLE_SHEETS_SPREADSHEET_ID.',
      );
    }
    if (status === 0 || TEMPORARIOS.includes(status)) {
      throw new ErroDeArmazenamento(
        'O Google Sheets não respondeu agora. Tente de novo em instantes.',
      );
    }
    throw new ErroDeArmazenamento(
      `Erro ao acessar a planilha (HTTP ${status}).`,
    );
  }

  private async carregarAbas(): Promise<Map<string, number>> {
    if (!this.idsDasAbas) {
      const data = (await this.enviar({
        method: 'GET',
        url: `${BASE}/${this.planilhaId}?fields=${encodeURIComponent('sheets.properties(sheetId,title)')}`,
      })) as { sheets?: { properties: { sheetId: number; title: string } }[] };
      this.idsDasAbas = new Map(
        (data.sheets ?? []).map((s) => [
          s.properties.title,
          s.properties.sheetId,
        ]),
      );
    }
    return this.idsDasAbas;
  }

  async listarAbas(): Promise<string[]> {
    return [...(await this.carregarAbas()).keys()];
  }

  async criarAba(aba: string): Promise<void> {
    await this.enviar({
      method: 'POST',
      url: `${BASE}/${this.planilhaId}:batchUpdate`,
      body: { requests: [{ addSheet: { properties: { title: aba } } }] },
    });
    this.idsDasAbas = null;
  }

  async lerAba(aba: string): Promise<string[][]> {
    const data = (await this.enviar({
      method: 'GET',
      url: `${BASE}/${this.planilhaId}/values/${intervalo(aba)}?valueRenderOption=FORMATTED_VALUE`,
    })) as { values?: (string | number | boolean)[][] };
    return (data.values ?? []).map((linha) => linha.map((c) => String(c)));
  }

  async atualizarLinha(
    aba: string,
    numeroLinha: number,
    valores: string[],
  ): Promise<void> {
    await this.enviar({
      method: 'PUT',
      url: `${BASE}/${this.planilhaId}/values/${intervalo(aba, `A${numeroLinha}`)}?valueInputOption=RAW`,
      body: { values: [valores] },
    });
  }

  async acrescentarLinhas(aba: string, linhas: string[][]): Promise<void> {
    await this.enviar({
      method: 'POST',
      url: `${BASE}/${this.planilhaId}/values/${intervalo(aba, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      body: { values: linhas },
    });
  }

  async excluirLinha(aba: string, numeroLinha: number): Promise<void> {
    const sheetId = (await this.carregarAbas()).get(aba);
    if (sheetId === undefined)
      throw new ErroDeArmazenamento(`Planilha sem a aba ${aba}.`);
    await this.enviar({
      method: 'POST',
      url: `${BASE}/${this.planilhaId}:batchUpdate`,
      body: {
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: numeroLinha - 1,
                endIndex: numeroLinha,
              },
            },
          },
        ],
      },
    });
  }
}

/** Transporte real: autentica com o JSON da conta de serviço. */
export function transporteGoogle(arquivoCredenciais: string): Transporte {
  const auth = new GoogleAuth({
    keyFile: arquivoCredenciais,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  return async ({ method, url, body }) => {
    const cliente = await auth.getClient();
    const resposta = await cliente.request({
      method,
      url,
      data: body,
      validateStatus: () => true,
    });
    return { status: resposta.status, data: resposta.data };
  };
}
