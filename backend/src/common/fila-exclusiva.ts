/**
 * Executa tarefas assíncronas uma de cada vez.
 * Protege o "consulta a agenda e grava" contra reservas simultâneas dentro deste
 * processo. Não protege entre dois processos do backend: ver docs/adr/0003.
 */
export class FilaExclusiva {
  private ultima: Promise<unknown> = Promise.resolve();

  executar<T>(tarefa: () => Promise<T>): Promise<T> {
    const resultado = this.ultima.then(tarefa, tarefa);
    // A próxima espera esta terminar, com sucesso ou erro.
    this.ultima = resultado.catch(() => undefined);
    return resultado;
  }
}
