import { fireEvent, render, screen } from '@testing-library/react-native';
import { AcoesDoAgendamento } from './AcoesDoAgendamento';

async function montar(status: 'solicitado' | 'confirmado' | 'concluido' | 'cancelado') {
  const acoes = {
    onConfirmar: jest.fn(),
    onConcluir: jest.fn(),
    onRemarcar: jest.fn(),
    onEditar: jest.fn(),
    onCancelar: jest.fn(),
  };
  await render(<AcoesDoAgendamento status={status} ocupado={false} {...acoes} />);
  return acoes;
}

describe('AcoesDoAgendamento', () => {
  it('mostra Confirmar para pedido aguardando e não mostra Concluir', async () => {
    const acoes = await montar('solicitado');
    expect(screen.queryByRole('button', { name: 'Marcar como concluído' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar agendamento' }));
    expect(acoes.onConfirmar).toHaveBeenCalled();
  });

  it('só cancela depois de confirmar no diálogo', async () => {
    const acoes = await montar('confirmado');
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar agendamento' }));
    expect(acoes.onCancelar).not.toHaveBeenCalled();
    expect(screen.getByText('Cancelar este agendamento?')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Manter agendamento' }));
    expect(acoes.onCancelar).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar agendamento' }));
    const botoes = screen.getAllByRole('button', { name: 'Cancelar agendamento' });
    await fireEvent.press(botoes[botoes.length - 1]);
    expect(acoes.onCancelar).toHaveBeenCalledTimes(1);
  });

  it('pede confirmação antes de marcar como concluído', async () => {
    const acoes = await montar('confirmado');
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como concluído' }));
    expect(acoes.onConcluir).not.toHaveBeenCalled();
    const botoes = screen.getAllByRole('button', { name: 'Marcar como concluído' });
    await fireEvent.press(botoes[botoes.length - 1]);
    expect(acoes.onConcluir).toHaveBeenCalledTimes(1);
  });

  it('em atendimento concluído só deixa editar as anotações', async () => {
    await montar('concluido');
    expect(screen.getByRole('button', { name: 'Editar anotações' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Cancelar agendamento' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Remarcar' })).toBeNull();
  });
});
