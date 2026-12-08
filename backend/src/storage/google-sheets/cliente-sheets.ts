/**
 * Operações que os repositórios precisam da planilha. Linhas são numeradas como a
 * costureira vê na tela: a linha 1 é o cabeçalho.
 * A implementação real fala com a API do Google; nos testes entra a PlanilhaFalsa.
 */
export abstract class ClienteSheets {
  abstract listarAbas(): Promise<string[]>;
  abstract criarAba(aba: string): Promise<void>;
  /** Todas as linhas da aba, cabeçalho incluído. Células vazias no fim da linha podem faltar. */
  abstract lerAba(aba: string): Promise<string[][]>;
  abstract atualizarLinha(
    aba: string,
    numeroLinha: number,
    valores: string[],
  ): Promise<void>;
  abstract acrescentarLinhas(aba: string, linhas: string[][]): Promise<void>;
  abstract excluirLinha(aba: string, numeroLinha: number): Promise<void>;
}
