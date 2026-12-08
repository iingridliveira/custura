import { ErroDeArmazenamento } from '../../common/erros';
import type { Expediente } from '../../modules/availability/availability.types';
import type { Cliente } from '../../modules/customers/customers.repository';
import { linhaParaRegistro, registroParaLinha } from './conversao';
import { ESQUEMAS } from './esquemas';

const CAB_CLIENTES = [
  'id',
  'nome',
  'telefone',
  'data_cadastro',
  'observacoes',
  'ativo',
];

describe('conversão entre linha da planilha e registro', () => {
  it('lê uma linha de cliente pelos nomes das colunas', () => {
    const cliente = linhaParaRegistro<Cliente>(
      ESQUEMAS.clientes,
      CAB_CLIENTES,
      ['c1', 'Ana', '+5585999998888', '2026-12-03', '', 'sim'],
      2,
    );
    expect(cliente).toEqual({
      id: 'c1',
      nome: 'Ana',
      telefone: '+5585999998888',
      dataCadastro: '2026-12-03',
      observacoes: '',
      ativo: true,
    });
  });

  it('não depende da ordem das colunas', () => {
    const cab = [
      'nome',
      'id',
      'ativo',
      'telefone',
      'data_cadastro',
      'observacoes',
    ];
    const c = linhaParaRegistro<Cliente>(
      ESQUEMAS.clientes,
      cab,
      ['Ana', 'c1', 'não', '+5585999998888', '2026-12-03', 'x'],
      2,
    );
    expect(c).toMatchObject({ id: 'c1', nome: 'Ana', ativo: false });
  });

  it.each([
    ['sim', true],
    ['Sim', true],
    ['TRUE', true],
    ['1', true],
    ['não', false],
    ['nao', false],
    ['FALSE', false],
    ['0', false],
  ])('entende "%s" como %s', (texto, esperado) => {
    const linha = ['c1', 'Ana', '+5585999998888', '2026-12-03', '', texto];
    expect(
      linhaParaRegistro<Cliente>(ESQUEMAS.clientes, CAB_CLIENTES, linha, 2)
        .ativo,
    ).toBe(esperado);
  });

  it('aceita o dia da semana por nome ou por número e grava por nome', () => {
    const cab = [
      'id',
      'dia_semana',
      'hora_inicio',
      'hora_fim',
      'intervalo_inicio',
      'intervalo_fim',
      'ativo',
    ];
    const porNome = linhaParaRegistro<Expediente>(
      ESQUEMAS.expedientes,
      cab,
      ['e1', 'Segunda', '08:00', '12:00', '', '', 'sim'],
      2,
    );
    expect(porNome).toEqual({
      id: 'e1',
      diaSemana: 1,
      horaInicio: '08:00',
      horaFim: '12:00',
      ativo: true,
    });
    const porNumero = linhaParaRegistro<Expediente>(
      ESQUEMAS.expedientes,
      cab,
      ['e2', '6', '08:00', '12:00', '', '', 'sim'],
      3,
    );
    expect(porNumero.diaSemana).toBe(6);
    expect(
      registroParaLinha(ESQUEMAS.expedientes, cab, {
        ...porNome,
        diaSemana: 3,
      }),
    ).toEqual(['e1', 'quarta', '08:00', '12:00', '', '', 'sim']);
  });

  it('grava os campos nas posições do cabeçalho e preserva colunas extras', () => {
    const cab = [...CAB_CLIENTES, 'anotacao_manual'];
    const linha = registroParaLinha(
      ESQUEMAS.clientes,
      cab,
      {
        id: 'c1',
        nome: 'Ana',
        telefone: '+5585999998888',
        dataCadastro: '2026-12-03',
        observacoes: '',
        ativo: false,
      },
      ['c1', 'velho', '', '', '', '', 'cliente desde 2019'],
    );
    expect(linha).toEqual([
      'c1',
      'Ana',
      '+5585999998888',
      '2026-12-03',
      '',
      'não',
      'cliente desde 2019',
    ]);
  });

  it('avisa a aba, a linha e a coluna quando um valor é inválido', () => {
    const cab = ['id', 'nome', 'descricao', 'duracao_estimada', 'ativo'];
    expect(() =>
      linhaParaRegistro(
        ESQUEMAS.servicos,
        cab,
        ['s1', 'Barra', '', 'meia hora', 'sim'],
        7,
      ),
    ).toThrow(
      new ErroDeArmazenamento(
        'Planilha, aba Servicos, linha 7: "duracao_estimada" deveria ser um número inteiro (está "meia hora").',
      ),
    );
    expect(() =>
      linhaParaRegistro(
        ESQUEMAS.clientes,
        CAB_CLIENTES,
        ['c1', 'Ana', '', '', '', 'talvez'],
        4,
      ),
    ).toThrow(/linha 4: "ativo"/);
  });

  it('trata célula ausente no fim da linha como vazia', () => {
    // A API do Sheets corta as células vazias do fim da linha.
    const c = linhaParaRegistro<Cliente>(
      ESQUEMAS.clientes,
      CAB_CLIENTES,
      ['c1', 'Ana', '+5585999998888', '2026-12-03', '', 'sim'].slice(0, 6),
      2,
    );
    expect(c.observacoes).toBe('');
    const bloqueio = linhaParaRegistro(
      ESQUEMAS.bloqueios,
      ['id', 'data', 'hora_inicio', 'hora_fim', 'motivo', 'dia_inteiro'],
      ['b1', '2026-12-07', '', '', 'folga', 'sim'],
      2,
    );
    expect(bloqueio).toEqual({
      id: 'b1',
      data: '2026-12-07',
      dataFim: '2026-12-07',
      motivo: 'folga',
      diaInteiro: true,
    });
  });
});
