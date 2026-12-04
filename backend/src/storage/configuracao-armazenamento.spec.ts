import { homedir } from 'node:os';
import { join } from 'node:path';
import { lerConfiguracaoDeArmazenamento } from './configuracao-armazenamento';

describe('lerConfiguracaoDeArmazenamento', () => {
  const existe = (caminhos: string[]) => (p: string) => caminhos.includes(p);

  it('usa memória quando a planilha não está configurada', () => {
    expect(lerConfiguracaoDeArmazenamento({}, existe([]))).toEqual({
      tipo: 'memoria',
    });
  });

  it('usa o Google Sheets quando id e credenciais estão configurados', () => {
    const env = {
      GOOGLE_SHEETS_SPREADSHEET_ID: ' abc123 ',
      GOOGLE_APPLICATION_CREDENTIALS: '/seguro/google.json',
    };
    expect(
      lerConfiguracaoDeArmazenamento(env, existe(['/seguro/google.json'])),
    ).toEqual({
      tipo: 'sheets',
      planilhaId: 'abc123',
      arquivoCredenciais: '/seguro/google.json',
    });
  });

  it('expande ~ para a pasta pessoal', () => {
    const caminho = join(homedir(), '.config/custura/google.json');
    const env = {
      GOOGLE_SHEETS_SPREADSHEET_ID: 'abc',
      GOOGLE_APPLICATION_CREDENTIALS: '~/.config/custura/google.json',
    };
    expect(
      lerConfiguracaoDeArmazenamento(env, existe([caminho])),
    ).toMatchObject({
      arquivoCredenciais: caminho,
    });
  });

  it('recusa iniciar com a planilha configurada pela metade, em vez de cair para memória', () => {
    expect(() =>
      lerConfiguracaoDeArmazenamento(
        { GOOGLE_SHEETS_SPREADSHEET_ID: 'abc' },
        existe([]),
      ),
    ).toThrow(/GOOGLE_APPLICATION_CREDENTIALS/);
  });

  it('recusa iniciar se o arquivo de credenciais não existe', () => {
    expect(() =>
      lerConfiguracaoDeArmazenamento(
        {
          GOOGLE_SHEETS_SPREADSHEET_ID: 'abc',
          GOOGLE_APPLICATION_CREDENTIALS: '/nao/existe.json',
        },
        existe([]),
      ),
    ).toThrow('/nao/existe.json');
  });
});
