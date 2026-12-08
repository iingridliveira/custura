import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { api } from '@/api/api';
import type { Agendamento } from '@/api/tipos';
import NovoBloqueio from '../../../app/bloqueio/novo';

jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ tipo: 'periodo', data: '2026-12-22' }),
}));

jest.mock('@/api/api', () => ({
  api: {
    agenda: { criarBloqueio: jest.fn() },
    agendamentos: { listar: jest.fn() },
    clientes: { listar: jest.fn() },
  },
}));

jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});

const mocks = api as unknown as {
  agenda: { criarBloqueio: jest.Mock };
  agendamentos: { listar: jest.Mock };
  clientes: { listar: jest.Mock };
};

const marcado: Agendamento = {
  id: 'a1',
  clienteId: 'c1',
  data: '2026-12-23',
  horaInicio: '09:00',
  horaFim: '10:00',
  servicoId: 's1',
  servico: 'Barra de calça',
  descricao: '',
  tipoVisita: 'execucao',
  status: 'confirmado',
  origem: 'web',
  observacoes: '',
  criadoEm: '2026-12-01T10:00:00Z',
};

async function preencherFerias() {
  await render(<NovoBloqueio />);
  await fireEvent.changeText(screen.getByLabelText('Último dia'), '05/01/2027');
  await fireEvent.changeText(screen.getByLabelText('Motivo (opcional)'), 'Férias');
  await fireEvent.press(screen.getByRole('button', { name: 'Fechar estes dias' }));
}

describe('Fechar vários dias', () => {
  beforeEach(() => {
    // A data de hoje fica fixa: 03/12/2026, antes do período testado.
    jest.useFakeTimers({ now: new Date('2026-12-03T13:00:00Z'), doNotFake: ['setTimeout', 'setInterval', 'setImmediate', 'queueMicrotask', 'nextTick'] });
    jest.clearAllMocks();
    mocks.clientes.listar.mockResolvedValue([{ id: 'c1', nome: 'Ana' }]);
    mocks.agenda.criarBloqueio.mockResolvedValue({});
  });

  afterEach(() => jest.useRealTimers());

  it('sem agendamentos no período, cria o período de dia inteiro direto', async () => {
    mocks.agendamentos.listar.mockResolvedValue([]);
    await preencherFerias();
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(mocks.agendamentos.listar).toHaveBeenCalledWith({ de: '2026-12-22', ate: '2027-01-05' });
    expect(mocks.agenda.criarBloqueio).toHaveBeenCalledWith({
      data: '2026-12-22',
      dataFim: '2027-01-05',
      diaInteiro: true,
      motivo: 'Férias',
    });
  });

  it('com agendamentos no período, mostra a lista e Voltar não salva nada', async () => {
    mocks.agendamentos.listar.mockResolvedValue([marcado]);
    await preencherFerias();
    expect(await screen.findByText('Salvar mesmo assim?')).toBeOnTheScreen();
    expect(screen.getByText(/Ana: quarta-feira, 23 de dezembro, às 09:00/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    expect(mocks.agenda.criarBloqueio).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Fechar estes dias' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Salvar mesmo assim' }));
    await waitFor(() => expect(mocks.agenda.criarBloqueio).toHaveBeenCalledTimes(1));
  });

  it('recusa período maior que 90 dias antes de chamar a API', async () => {
    await render(<NovoBloqueio />);
    await fireEvent.changeText(screen.getByLabelText('Último dia'), '22/03/2027');
    await fireEvent.press(screen.getByRole('button', { name: 'Fechar estes dias' }));
    expect(await screen.findByText('Um período pode ter no máximo 90 dias.')).toBeOnTheScreen();
    expect(mocks.agendamentos.listar).not.toHaveBeenCalled();
  });
});
