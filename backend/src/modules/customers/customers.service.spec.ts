import {
  DadosInvalidosError,
  ConflitoError,
  NaoEncontradoError,
} from '../../common/erros';
import { RelogioFixo } from '../../common/relogio';
import { ClientesEmMemoria } from '../../storage/memoria/repositorios-em-memoria';
import { CustomersService } from './customers.service';

describe('CustomersService', () => {
  let service: CustomersService;
  let repo: ClientesEmMemoria;

  beforeEach(() => {
    repo = new ClientesEmMemoria();
    // 02:00 UTC do dia 4 ainda é dia 3 em Fortaleza.
    service = new CustomersService(
      repo,
      new RelogioFixo('2026-12-04T02:00:00Z'),
    );
  });

  it('cadastra um cliente novo com nome e telefone padronizado', async () => {
    const cliente = await service.cadastrar({
      nome: '  Maria das Graças ',
      telefone: '(85) 99999-8888',
    });
    expect(cliente).toMatchObject({
      nome: 'Maria das Graças',
      telefone: '+5585999998888',
      dataCadastro: '2026-12-03',
      ativo: true,
    });
    expect(cliente.id).toBeTruthy();
    expect(await repo.listar()).toHaveLength(1);
  });

  it('localiza um cliente existente pelo telefone em qualquer formato', async () => {
    const criado = await service.cadastrar({
      nome: 'Ana',
      telefone: '85 99999-8888',
    });
    expect(await service.buscarPorTelefone('5585999998888')).toEqual(criado);
  });

  it('retorna null quando o telefone não está cadastrado', async () => {
    expect(await service.buscarPorTelefone('85 98888-7777')).toBeNull();
  });

  it('não cria cadastro duplicado para o mesmo telefone', async () => {
    await service.cadastrar({ nome: 'Ana', telefone: '85 99999-8888' });
    await expect(
      service.cadastrar({ nome: 'Ana Paula', telefone: '+55 85 99999-8888' }),
    ).rejects.toThrow(ConflitoError);
    expect(await repo.listar()).toHaveLength(1);
  });

  it('rejeita telefone inválido ou ausente', async () => {
    await expect(
      service.cadastrar({ nome: 'Ana', telefone: '123' }),
    ).rejects.toThrow(DadosInvalidosError);
    await expect(
      service.cadastrar({
        nome: 'Ana',
        telefone: undefined as unknown as string,
      }),
    ).rejects.toThrow(DadosInvalidosError);
  });

  it('rejeita nome vazio', async () => {
    await expect(
      service.cadastrar({ nome: '  ', telefone: '85999998888' }),
    ).rejects.toThrow(DadosInvalidosError);
  });

  it('edita nome, observações e situação do cadastro', async () => {
    const c = await service.cadastrar({ nome: 'Ana', telefone: '85999998888' });
    const editado = await service.atualizar(c.id, {
      nome: 'Ana Lima',
      observacoes: 'prefere à tarde',
      ativo: false,
    });
    expect(editado).toMatchObject({
      nome: 'Ana Lima',
      observacoes: 'prefere à tarde',
      ativo: false,
    });
    expect(editado.telefone).toBe('+5585999998888');
  });

  it('não permite mudar o telefone para um já usado por outro cliente', async () => {
    await service.cadastrar({ nome: 'Ana', telefone: '85999998888' });
    const bia = await service.cadastrar({
      nome: 'Bia',
      telefone: '85988887777',
    });
    await expect(
      service.atualizar(bia.id, { telefone: '85999998888' }),
    ).rejects.toThrow(ConflitoError);
  });

  it('avisa quando o cliente não existe', async () => {
    await expect(service.obter('nao-existe')).rejects.toThrow(
      NaoEncontradoError,
    );
  });
});
