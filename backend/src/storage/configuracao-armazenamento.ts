import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export type ConfiguracaoDeArmazenamento =
  | { tipo: 'memoria' }
  | { tipo: 'sheets'; planilhaId: string; arquivoCredenciais: string };

/**
 * Decide onde os dados ficam a partir das variáveis de ambiente.
 * Configuração pela metade é erro: cair para memória em silêncio faria dados sumirem.
 */
export function lerConfiguracaoDeArmazenamento(
  env: Record<string, string | undefined>,
  arquivoExiste: (caminho: string) => boolean = existsSync,
): ConfiguracaoDeArmazenamento {
  const planilhaId = env.GOOGLE_SHEETS_SPREADSHEET_ID?.trim();
  let credenciais = env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (!planilhaId) return { tipo: 'memoria' };

  if (!credenciais) {
    throw new Error(
      'GOOGLE_SHEETS_SPREADSHEET_ID está definido, mas falta GOOGLE_APPLICATION_CREDENTIALS ' +
        '(caminho do JSON da conta de serviço).',
    );
  }
  if (credenciais.startsWith('~/'))
    credenciais = join(homedir(), credenciais.slice(2));
  if (!arquivoExiste(credenciais)) {
    throw new Error(
      `Arquivo de credenciais do Google não encontrado: ${credenciais}`,
    );
  }
  return { tipo: 'sheets', planilhaId, arquivoCredenciais: credenciais };
}
