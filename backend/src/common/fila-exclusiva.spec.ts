import { FilaExclusiva } from './fila-exclusiva';

describe('FilaExclusiva', () => {
  it('executa uma tarefa por vez, na ordem de chegada', async () => {
    const fila = new FilaExclusiva();
    const eventos: string[] = [];
    const tarefa = (nome: string) => async () => {
      eventos.push(`início ${nome}`);
      await new Promise((r) => setTimeout(r, 5));
      eventos.push(`fim ${nome}`);
      return nome;
    };
    const resultados = await Promise.all([
      fila.executar(tarefa('A')),
      fila.executar(tarefa('B')),
    ]);
    expect(resultados).toEqual(['A', 'B']);
    expect(eventos).toEqual(['início A', 'fim A', 'início B', 'fim B']);
  });

  it('continua funcionando depois de uma tarefa com erro', async () => {
    const fila = new FilaExclusiva();
    await expect(
      fila.executar(() => Promise.reject(new Error('falhou'))),
    ).rejects.toThrow('falhou');
    await expect(fila.executar(() => Promise.resolve(42))).resolves.toBe(42);
  });
});
