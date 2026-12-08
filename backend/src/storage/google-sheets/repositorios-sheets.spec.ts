import { ErroDeArmazenamento } from '../../common/erros';
import type { Cliente } from '../../modules/customers/customers.repository';
import { CONFIGURACOES_PADRAO } from '../../modules/availability/availability.types';
import { garantirEstrutura } from './estrutura';
import { PlanilhaFalsa } from './planilha-falsa';
import {
  BloqueiosSheets,
  ClientesSheets,
  ConfiguracoesSheets,
} from './repositorios-sheets';

const ana: Cliente = {
  id: 'c1',
  nome: 'Ana',
  telefone: '+5585999998888',
  dataCadastro: '2026-12-03',
  observacoes: '',
  ativo: true,
};

describe('repositórios no Google Sheets', () => {
  let planilha: PlanilhaFalsa;

  beforeEach(async () => {
    planilha = new PlanilhaFalsa();
    await garantirEstrutura(planilha);
  });

  describe('garantirEstrutura', () => {
    it('cria as sete abas com cabeçalho e as configurações padrão', () => {
      expect([...planilha.abas.keys()].sort()).toEqual([
        'Agendamentos',
        'Bloqueios',
        'Clientes',
        'Configuracoes',
        'Disponibilidade',
        'HorariosEspeciais',
        'Servicos',
      ]);
      expect(planilha.abas.get('HorariosEspeciais')).toEqual([
        [
          'id',
          'data',
          'hora_inicio',
          'hora_fim',
          'intervalo_inicio',
          'intervalo_fim',
        ],
      ]);
      expect(planilha.abas.get('Clientes')).toEqual([
        ['id', 'nome', 'telefone', 'data_cadastro', 'observacoes', 'ativo'],
      ]);
      expect(planilha.abas.get('Configuracoes')).toContainEqual([
        'antecedencia_minima_min',
        '120',
        expect.any(String),
      ]);
    });

    it('não mexe em abas que já existem com os dados da costureira', async () => {
      await new ClientesSheets(planilha).salvar(ana);
      const resultado = await garantirEstrutura(planilha);
      expect(resultado.abasCriadas).toEqual([]);
      expect(planilha.abas.get('Clientes')).toHaveLength(2);
    });

    it('preenche o cabeçalho de uma aba que existe mas está vazia', async () => {
      planilha.abas.set('Servicos', []);
      await garantirEstrutura(planilha);
      expect(planilha.abas.get('Servicos')?.[0]).toEqual([
        'id',
        'nome',
        'descricao',
        'duracao_estimada',
        'ativo',
      ]);
    });

    it('acrescenta data_fim em Bloqueios antigos, sem mexer nas linhas', async () => {
      planilha.abas.set('Bloqueios', [
        ['id', 'data', 'hora_inicio', 'hora_fim', 'motivo', 'dia_inteiro'],
        ['b1', '2026-12-07', '', '', 'folga', 'sim'],
      ]);
      await garantirEstrutura(planilha);
      expect(planilha.abas.get('Bloqueios')).toEqual([
        [
          'id',
          'data',
          'hora_inicio',
          'hora_fim',
          'motivo',
          'dia_inteiro',
          'data_fim',
        ],
        ['b1', '2026-12-07', '', '', 'folga', 'sim'],
      ]);
      expect(await new BloqueiosSheets(planilha).listar()).toEqual([
        {
          id: 'b1',
          data: '2026-12-07',
          dataFim: '2026-12-07',
          motivo: 'folga',
          diaInteiro: true,
        },
      ]);
    });

    it('recusa iniciar se faltar coluna obrigatória, dizendo qual', async () => {
      planilha.abas.set('Clientes', [['id', 'nome', 'ativo']]);
      await expect(garantirEstrutura(planilha)).rejects.toThrow(
        new ErroDeArmazenamento(
          'Planilha, aba Clientes: faltam as colunas telefone, data_cadastro, observacoes.',
        ),
      );
    });
  });

  describe('RepositorioSheets', () => {
    it('acrescenta um registro novo no fim da aba', async () => {
      const repo = new ClientesSheets(planilha);
      await repo.salvar(ana);
      expect(planilha.abas.get('Clientes')?.[1]).toEqual([
        'c1',
        'Ana',
        '+5585999998888',
        '2026-12-03',
        '',
        'sim',
      ]);
    });

    it('atualiza a linha certa ao salvar um registro existente', async () => {
      const repo = new ClientesSheets(planilha);
      await repo.salvar(ana);
      await repo.salvar({
        ...ana,
        id: 'c2',
        nome: 'Bia',
        telefone: '+5585988887777',
      });
      await repo.salvar({ ...ana, nome: 'Ana Lima' });
      const linhas = planilha.abas.get('Clientes') ?? [];
      expect(linhas).toHaveLength(3);
      expect(linhas[1][1]).toBe('Ana Lima');
      expect(linhas[2][1]).toBe('Bia');
    });

    it('preserva colunas que a costureira acrescentou por conta própria', async () => {
      planilha.abas.get('Clientes')?.[0].push('anotacao');
      planilha.abas
        .get('Clientes')
        ?.push([
          'c1',
          'Ana',
          '+5585999998888',
          '2026-12-03',
          '',
          'sim',
          'cliente antiga',
        ]);
      await new ClientesSheets(planilha).salvar({
        ...ana,
        observacoes: 'novo',
      });
      expect(planilha.abas.get('Clientes')?.[1]).toEqual([
        'c1',
        'Ana',
        '+5585999998888',
        '2026-12-03',
        'novo',
        'sim',
        'cliente antiga',
      ]);
    });

    it('ignora linhas totalmente vazias no meio da aba', async () => {
      planilha.abas
        .get('Clientes')
        ?.push(
          [],
          ['', '', ''],
          ['c1', 'Ana', '+5585999998888', '2026-12-03', '', 'sim'],
        );
      expect(await new ClientesSheets(planilha).listar()).toEqual([ana]);
    });

    it('dá um id a linhas digitadas à mão sem id e grava esse id na planilha', async () => {
      planilha.abas
        .get('Bloqueios')
        ?.push(['', '2026-12-24', '', '', 'Natal', 'sim']);
      const [bloqueio] = await new BloqueiosSheets(planilha).listar();
      expect(bloqueio.id).toMatch(/[0-9a-f-]{36}/);
      expect(planilha.abas.get('Bloqueios')?.[1][0]).toBe(bloqueio.id);
    });

    it('remove a linha do registro', async () => {
      const repo = new ClientesSheets(planilha);
      await repo.salvar(ana);
      await repo.salvar({ ...ana, id: 'c2' });
      await repo.remover('c1');
      expect((await repo.listar()).map((c) => c.id)).toEqual(['c2']);
    });

    it('propaga a falha da planilha sem fingir que gravou', async () => {
      const repo = new ClientesSheets(planilha);
      planilha.falharNaProxima(new ErroDeArmazenamento('Planilha fora do ar'));
      await expect(repo.salvar(ana)).rejects.toThrow('Planilha fora do ar');
      expect(planilha.abas.get('Clientes')).toHaveLength(1);
    });

    it('não perde gravações quando duas chegam ao mesmo tempo', async () => {
      const repo = new ClientesSheets(planilha);
      await Promise.all([
        repo.salvar(ana),
        repo.salvar({ ...ana, id: 'c2' }),
        repo.salvar({ ...ana, id: 'c3' }),
      ]);
      expect(await repo.listar()).toHaveLength(3);
    });
  });

  describe('ConfiguracoesSheets', () => {
    it('lê as configurações padrão criadas com a estrutura', async () => {
      expect(await new ConfiguracoesSheets(planilha).obter()).toEqual(
        CONFIGURACOES_PADRAO,
      );
    });

    it('lê valores alterados pela costureira na planilha', async () => {
      const linhas = planilha.abas.get('Configuracoes') ?? [];
      linhas.find((l) => l[0] === 'passo_min')![1] = '45';
      linhas.find((l) => l[0] === 'tipos_visita_disponiveis')![1] = 'avaliacao';
      const cfg = await new ConfiguracoesSheets(planilha).obter();
      expect(cfg.passoMin).toBe(45);
      expect(cfg.tiposVisitaDisponiveis).toEqual(['avaliacao']);
    });

    it('usa o padrão quando a configuração foi apagada da planilha', async () => {
      planilha.abas.set('Configuracoes', [['chave', 'valor', 'descricao']]);
      expect(await new ConfiguracoesSheets(planilha).obter()).toEqual(
        CONFIGURACOES_PADRAO,
      );
    });

    it('avisa a linha quando um valor está errado', async () => {
      const linhas = planilha.abas.get('Configuracoes') ?? [];
      const i = linhas.findIndex((l) => l[0] === 'passo_min');
      linhas[i][1] = 'meia hora';
      await expect(new ConfiguracoesSheets(planilha).obter()).rejects.toThrow(
        `aba Configuracoes, linha ${i + 1}: "passo_min"`,
      );
    });

    it('lê "não" em robo_ativo como robô pausado', async () => {
      const linhas = planilha.abas.get('Configuracoes') ?? [];
      linhas.find((l) => l[0] === 'robo_ativo')![1] = 'Não';
      expect((await new ConfiguracoesSheets(planilha).obter()).roboAtivo).toBe(
        false,
      );
    });

    it('grava a pausa do robô como sim/não', async () => {
      const repo = new ConfiguracoesSheets(planilha);
      await repo.salvar({ ...CONFIGURACOES_PADRAO, roboAtivo: false });
      const linhas = planilha.abas.get('Configuracoes') ?? [];
      expect(linhas.find((l) => l[0] === 'robo_ativo')?.[1]).toBe('não');
      expect((await repo.obter()).roboAtivo).toBe(false);
    });

    it('grava só o valor, mantendo descrição e outras configurações', async () => {
      const repo = new ConfiguracoesSheets(planilha);
      await repo.salvar({ ...CONFIGURACOES_PADRAO, diasMaximosFuturo: 60 });
      const linhas = planilha.abas.get('Configuracoes') ?? [];
      const linha = linhas.find((l) => l[0] === 'dias_maximos_futuro');
      expect(linha?.[1]).toBe('60');
      expect(linha?.[2]).toBeTruthy();
      expect(linhas.find((l) => l[0] === 'nome_estabelecimento')).toBeDefined();
      expect((await repo.obter()).diasMaximosFuturo).toBe(60);
    });
  });
});
