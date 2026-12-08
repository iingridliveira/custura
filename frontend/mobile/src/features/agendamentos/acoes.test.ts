import { acoesDisponiveis } from './acoes';

describe('acoesDisponiveis', () => {
  it('pedido aguardando pode ser confirmado, remarcado, editado ou cancelado', () => {
    expect(acoesDisponiveis('solicitado')).toEqual([
      'confirmar',
      'remarcar',
      'editar',
      'cancelar',
    ]);
  });

  it('atendimento confirmado pode ser concluído', () => {
    expect(acoesDisponiveis('confirmado')).toEqual([
      'concluir',
      'remarcar',
      'editar',
      'cancelar',
    ]);
  });

  it('concluído e cancelado só aceitam editar as anotações', () => {
    expect(acoesDisponiveis('concluido')).toEqual(['editar']);
    expect(acoesDisponiveis('cancelado')).toEqual(['editar']);
  });
});
