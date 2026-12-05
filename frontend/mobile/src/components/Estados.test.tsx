import { fireEvent, render, screen } from '@testing-library/react-native';
import { ErroDaApi } from '@/api/cliente-api';
import { EstadoErro } from './Estados';
import { SeloDeStatus } from './SeloDeStatus';

describe('EstadoErro', () => {
  it('diferencia falta de conexão e oferece tentar de novo', async () => {
    const tentar = jest.fn();
    await render(
      <EstadoErro
        erro={new ErroDaApi('Sem conexão com o sistema do ateliê.', 0, true)}
        onTentarDeNovo={tentar}
      />,
    );
    expect(screen.getByText('Sem conexão')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(tentar).toHaveBeenCalled();
  });
});

describe('SeloDeStatus', () => {
  it('escreve o status por extenso, sem depender só da cor', async () => {
    await render(<SeloDeStatus status="solicitado" />);
    expect(screen.getByText('Aguardando confirmação')).toBeOnTheScreen();
  });
});
