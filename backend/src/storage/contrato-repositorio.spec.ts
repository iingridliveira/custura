import type { Repositorio } from '../common/repositorio';
import type { Agendamento } from '../modules/appointments/appointments.repository';
import type { Cliente } from '../modules/customers/customers.repository';
import { garantirEstrutura } from './google-sheets/estrutura';
import { PlanilhaFalsa } from './google-sheets/planilha-falsa';
import {
  AgendamentosSheets,
  ClientesSheets,
} from './google-sheets/repositorios-sheets';
import {
  AgendamentosEmMemoria,
  ClientesEmMemoria,
} from './memoria/repositorios-em-memoria';

/**
 * Contrato que toda implementação de repositório precisa cumprir.
 * Se Sheets e memória passam nas mesmas verificações, as regras de negócio
 * funcionam igual com qualquer um dos dois (e com PostgreSQL no futuro).
 */
function contrato<T extends { id: string }>(
  nome: string,
  criar: () => Promise<Repositorio<T>>,
  exemplo: (id: string) => T,
  alterar: (r: T) => T,
) {
  describe(`contrato de repositório: ${nome}`, () => {
    let repo: Repositorio<T>;
    beforeEach(async () => {
      repo = await criar();
    });

    it('começa vazio', async () => {
      expect(await repo.listar()).toEqual([]);
    });

    it('devolve exatamente o que foi salvo', async () => {
      const r = exemplo('a');
      expect(await repo.salvar(r)).toEqual(r);
      expect(await repo.buscarPorId('a')).toEqual(r);
      expect(await repo.listar()).toEqual([r]);
    });

    it('substitui o registro de mesmo id', async () => {
      await repo.salvar(exemplo('a'));
      await repo.salvar(exemplo('b'));
      const alterado = alterar(exemplo('a'));
      await repo.salvar(alterado);
      expect(await repo.buscarPorId('a')).toEqual(alterado);
      expect(await repo.listar()).toHaveLength(2);
    });

    it('retorna null para id inexistente', async () => {
      expect(await repo.buscarPorId('x')).toBeNull();
    });

    it('remove pelo id', async () => {
      await repo.salvar(exemplo('a'));
      await repo.remover('a');
      expect(await repo.listar()).toEqual([]);
    });

    it('não deixa alterar o armazenado sem salvar', async () => {
      const r = exemplo('a');
      await repo.salvar(r);
      const lido = await repo.buscarPorId('a');
      (lido as Record<string, unknown>).id = 'mexido';
      (r as Record<string, unknown>).id = 'mexido';
      expect(await repo.buscarPorId('a')).not.toBeNull();
    });
  });
}

const cliente = (id: string): Cliente => ({
  id,
  nome: 'Ana',
  telefone: '+5585999998888',
  dataCadastro: '2026-12-03',
  observacoes: 'prefere à tarde',
  ativo: true,
});

const agendamento = (id: string): Agendamento => ({
  id,
  clienteId: 'c1',
  data: '2026-12-07',
  horaInicio: '09:00',
  horaFim: '10:00',
  servicoId: 's1',
  servico: 'Barra de calça',
  descricao: 'subir 3 cm',
  tipoVisita: 'execucao',
  status: 'solicitado',
  origem: 'whatsapp',
  observacoes: '',
  criadoEm: '2026-12-03T13:00:00.000Z',
});

async function planilhaPronta() {
  const p = new PlanilhaFalsa();
  await garantirEstrutura(p);
  return p;
}

contrato(
  'clientes em memória',
  () => Promise.resolve(new ClientesEmMemoria()),
  cliente,
  (c) => ({
    ...c,
    nome: 'Ana Lima',
    ativo: false,
  }),
);
contrato(
  'clientes no Sheets',
  async () => new ClientesSheets(await planilhaPronta()),
  cliente,
  (c) => ({ ...c, nome: 'Ana Lima', ativo: false }),
);
contrato(
  'agendamentos em memória',
  () => Promise.resolve(new AgendamentosEmMemoria()),
  agendamento,
  (a): Agendamento => ({ ...a, status: 'cancelado' }),
);
contrato(
  'agendamentos no Sheets',
  async () => new AgendamentosSheets(await planilhaPronta()),
  agendamento,
  (a): Agendamento => ({ ...a, status: 'cancelado' }),
);
