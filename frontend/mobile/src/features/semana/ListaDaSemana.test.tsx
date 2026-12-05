import { fireEvent, render, screen } from '@testing-library/react-native';
import { montarSemana } from './semana-padrao';
import { ListaDaSemana } from './ListaDaSemana';

describe('ListaDaSemana', () => {
  const semana = montarSemana([
    { id: 'e1', diaSemana: 1, horaInicio: '08:00', horaFim: '12:00', ativo: true },
    { id: 'e2', diaSemana: 1, horaInicio: '14:00', horaFim: '18:00', ativo: true },
  ]);

  it('mostra os sete dias, com as faixas ou Fechado', async () => {
    await render(<ListaDaSemana semana={semana} onAbrir={jest.fn()} />);
    expect(screen.getAllByRole('button')).toHaveLength(7);
    expect(screen.getByText('08:00 às 12:00')).toBeOnTheScreen();
    expect(screen.getByText('14:00 às 18:00')).toBeOnTheScreen();
    expect(screen.getAllByText('Fechado')).toHaveLength(6);
  });

  it('tocar num dia abre a edição daquele dia da semana', async () => {
    const onAbrir = jest.fn();
    await render(<ListaDaSemana semana={semana} onAbrir={onAbrir} />);
    await fireEvent.press(screen.getByRole('button', { name: /Domingo/ }));
    expect(onAbrir).toHaveBeenCalledWith(0);
  });
});
