import { fireEvent, render, screen } from '@testing-library/react-native';
import { FormularioDeFaixa } from './FormularioDeFaixa';

describe('FormularioDeFaixa', () => {
  it('não salva com erro e mostra a mensagem no campo', async () => {
    const onSalvar = jest.fn();
    await render(<FormularioDeFaixa onSalvar={onSalvar} onCancelar={jest.fn()} />);
    await fireEvent.changeText(screen.getByLabelText('Início'), '12:00');
    await fireEvent.changeText(screen.getByLabelText('Fim'), '08:00');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar faixa' }));
    expect(onSalvar).not.toHaveBeenCalled();
    expect(screen.getByText('O fim precisa ser depois do início.')).toBeOnTheScreen();
  });

  it('salva só com início e fim quando não há intervalo', async () => {
    const onSalvar = jest.fn();
    await render(<FormularioDeFaixa onSalvar={onSalvar} onCancelar={jest.fn()} />);
    await fireEvent.changeText(screen.getByLabelText('Início'), '08:00');
    await fireEvent.changeText(screen.getByLabelText('Fim'), '12:00');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar faixa' }));
    expect(onSalvar).toHaveBeenCalledWith({ horaInicio: '08:00', horaFim: '12:00' });
  });

  it('ao editar, começa com os valores da faixa e envia o intervalo', async () => {
    const onSalvar = jest.fn();
    await render(
      <FormularioDeFaixa
        inicial={{ horaInicio: '08:00', horaFim: '12:00', intervaloInicio: '10:00', intervaloFim: '10:15' }}
        onSalvar={onSalvar}
        onCancelar={jest.fn()}
      />,
    );
    expect(screen.getByLabelText('Início').props.value).toBe('08:00');
    await fireEvent.changeText(screen.getByLabelText('Fim'), '13:00');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar faixa' }));
    expect(onSalvar).toHaveBeenCalledWith({
      horaInicio: '08:00',
      horaFim: '13:00',
      intervaloInicio: '10:00',
      intervaloFim: '10:15',
    });
  });
});
