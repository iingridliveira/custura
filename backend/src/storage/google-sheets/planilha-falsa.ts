import { ClienteSheets } from './cliente-sheets';

/**
 * Planilha em memória para testes. Imita a API do Google: corta células vazias
 * do fim das linhas e não deixa ler aba inexistente.
 */
export class PlanilhaFalsa extends ClienteSheets {
  readonly abas = new Map<string, string[][]>();
  private falhas: Error[] = [];

  /** Faz a próxima operação (de qualquer tipo) falhar com este erro. */
  falharNaProxima(erro: Error): void {
    this.falhas.push(erro);
  }

  private verificarFalha(): void {
    const erro = this.falhas.shift();
    if (erro) throw erro;
  }

  private aba(aba: string): string[][] {
    const linhas = this.abas.get(aba);
    if (!linhas) throw new Error(`Aba inexistente: ${aba}`);
    return linhas;
  }

  listarAbas(): Promise<string[]> {
    this.verificarFalha();
    return Promise.resolve([...this.abas.keys()]);
  }

  criarAba(aba: string): Promise<void> {
    this.verificarFalha();
    if (this.abas.has(aba)) throw new Error(`Aba já existe: ${aba}`);
    this.abas.set(aba, []);
    return Promise.resolve();
  }

  async lerAba(aba: string): Promise<string[][]> {
    this.verificarFalha();
    await Promise.resolve();
    return this.aba(aba).map((linha) => {
      const copia = [...linha];
      while (copia.length && copia[copia.length - 1] === '') copia.pop();
      return copia;
    });
  }

  async atualizarLinha(
    aba: string,
    numeroLinha: number,
    valores: string[],
  ): Promise<void> {
    this.verificarFalha();
    await Promise.resolve();
    const linhas = this.aba(aba);
    while (linhas.length < numeroLinha) linhas.push([]);
    linhas[numeroLinha - 1] = [...valores];
  }

  async acrescentarLinhas(aba: string, novas: string[][]): Promise<void> {
    this.verificarFalha();
    await Promise.resolve();
    const linhas = this.aba(aba);
    // Como a API: acrescenta depois da última linha com conteúdo.
    while (linhas.length && linhas[linhas.length - 1].every((c) => c === ''))
      linhas.pop();
    linhas.push(...novas.map((l) => [...l]));
  }

  async excluirLinha(aba: string, numeroLinha: number): Promise<void> {
    this.verificarFalha();
    await Promise.resolve();
    this.aba(aba).splice(numeroLinha - 1, 1);
  }
}
