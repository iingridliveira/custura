import { ErroDeArmazenamento } from '../../common/erros';
import { ClienteSheets } from './cliente-sheets';
import {
  ABA_CONFIGURACOES,
  CABECALHO_CONFIGURACOES,
  ESQUEMAS,
} from './esquemas';
import { LINHAS_PADRAO_CONFIGURACOES } from './repositorios-sheets';

/**
 * Prepara a planilha ao iniciar o backend: cria abas que faltam, escreve cabeçalhos
 * em abas vazias e acrescenta no fim as colunas novas marcadas como `acrescentavel`.
 * Nunca apaga nem reordena o que a costureira já tem. Se uma aba existente não tiver
 * as demais colunas necessárias, para tudo com uma mensagem clara.
 */
export async function garantirEstrutura(
  planilha: ClienteSheets,
): Promise<{ abasCriadas: string[] }> {
  const abas = [
    ...Object.values(ESQUEMAS).map((e) => ({
      aba: e.aba,
      cabecalho: e.colunas.map((c) => c.nome),
      acrescentaveis: e.colunas
        .filter((c) => c.acrescentavel)
        .map((c) => c.nome),
      linhasIniciais: [] as string[][],
    })),
    {
      aba: ABA_CONFIGURACOES,
      cabecalho: CABECALHO_CONFIGURACOES,
      acrescentaveis: [] as string[],
      linhasIniciais: LINHAS_PADRAO_CONFIGURACOES,
    },
  ];
  const existentes = await planilha.listarAbas();
  const abasCriadas: string[] = [];

  for (const { aba, cabecalho, acrescentaveis, linhasIniciais } of abas) {
    if (!existentes.includes(aba)) {
      await planilha.criarAba(aba);
      abasCriadas.push(aba);
    }
    const [primeira = []] = await planilha.lerAba(aba);
    const nomes = primeira.map((c) => c.trim());
    if (nomes.every((n) => n === '')) {
      await planilha.atualizarLinha(aba, 1, cabecalho);
      if (linhasIniciais.length)
        await planilha.acrescentarLinhas(aba, linhasIniciais);
      continue;
    }
    const obrigatorias =
      aba === ABA_CONFIGURACOES ? ['chave', 'valor'] : cabecalho;
    const faltando = obrigatorias.filter((n) => !nomes.includes(n));
    const novas = faltando.filter((n) => acrescentaveis.includes(n));
    if (novas.length && novas.length === faltando.length) {
      const atual = [...primeira];
      while (atual.length && !atual[atual.length - 1].trim()) atual.pop();
      await planilha.atualizarLinha(aba, 1, [...atual, ...novas]);
      continue;
    }
    if (faltando.length) {
      throw new ErroDeArmazenamento(
        `Planilha, aba ${aba}: faltam as colunas ${faltando.join(', ')}.`,
      );
    }
  }
  return { abasCriadas };
}
