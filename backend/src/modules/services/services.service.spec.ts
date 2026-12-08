import { DadosInvalidosError, NaoEncontradoError } from '../../common/erros';
import { ServicosEmMemoria } from '../../storage/memoria/repositorios-em-memoria';
import { ServicesService } from './services.service';

describe('ServicesService (catálogo de serviços)', () => {
  let service: ServicesService;

  beforeEach(() => {
    service = new ServicesService(new ServicosEmMemoria());
  });

  it('cadastra um serviço com duração estimada', async () => {
    const s = await service.criar({
      nome: 'Barra de calça',
      duracaoEstimada: 30,
    });
    expect(s).toMatchObject({
      nome: 'Barra de calça',
      descricao: '',
      duracaoEstimada: 30,
      ativo: true,
    });
  });

  it('rejeita nome vazio e duração que não seja um número positivo', async () => {
    await expect(
      service.criar({ nome: '', duracaoEstimada: 30 }),
    ).rejects.toThrow(DadosInvalidosError);
    await expect(
      service.criar({ nome: 'Zíper', duracaoEstimada: 0 }),
    ).rejects.toThrow(DadosInvalidosError);
    await expect(
      service.criar({
        nome: 'Zíper',
        duracaoEstimada: 'trinta' as unknown as number,
      }),
    ).rejects.toThrow(DadosInvalidosError);
  });

  it('lista apenas os serviços ativos para o atendimento', async () => {
    await service.criar({ nome: 'Barra', duracaoEstimada: 30 });
    const zip = await service.criar({ nome: 'Zíper', duracaoEstimada: 45 });
    await service.atualizar(zip.id, { ativo: false });
    expect(
      (await service.listar({ somenteAtivos: true })).map((s) => s.nome),
    ).toEqual(['Barra']);
    expect(await service.listar()).toHaveLength(2);
  });

  it('avisa quando o serviço não existe', async () => {
    await expect(service.obter('x')).rejects.toThrow(NaoEncontradoError);
  });
});
