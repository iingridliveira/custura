import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { api } from '@/api/api';
import type { Agendamento } from '@/api/tipos';
import HorarioDoDia from '../../../app/dia/[data]';

jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ data: '2026-12-12' }),
  // Na tela de verdade, recarrega ao voltar para ela; no teste, carrega uma vez ao montar.
  useFocusEffect: (efeito: () => void) => jest.requireActual('react').useEffect(efeito, [efeito]),
}));

jest.mock('@/api/api', () => ({
  api: {
    agenda: { dias: jest.fn(), mudarHorariosDoDia: jest.fn() },
    agendamentos: { listar: jest.fn() },
    clientes: { listar: jest.fn() },
  },
}));

jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});

const mocks = api as unknown as {
  agenda: { dias: jest.Mock; mudarHorariosDoDia: jest.Mock };
  agendamentos: { listar: jest.Mock };
  clientes: { listar: jest.Mock };
};

const marcado: Agendamento = {
  id: 'a1',
  clienteId: 'c1',
  data: '2026-12-12',
  horaInicio: '15:00',
  horaFim: '16:00',
  servicoId: 's1',
  servico: 'Barra de calça',
  descricao: '',
  tipoVisita: 'execucao',
  status: 'solicitado',
  origem: 'whatsapp',
  observacoes: '',
  criadoEm: '2026-12-01T10:00:00Z',
};

async function adicionarFaixa(inicio: string, fim: string) {
  await fireEvent.press(screen.getByRole('button', { name: 'Adicionar faixa' }));
  await fireEvent.changeText(screen.getByLabelText('Início'), inicio);
  await fireEvent.changeText(screen.getByLabelText('Fim'), fim);
  await fireEvent.press(screen.getByRole('button', { name: 'Salvar faixa' }));
}

describe('Mudar só este dia', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-12-03T13:00:00Z'), doNotFake: ['setTimeout', 'setInterval', 'setImmediate', 'queueMicrotask', 'nextTick'] });
    jest.clearAllMocks();
    // Sábado sem semana padrão: o dia começa fechado.
    mocks.agenda.dias.mockResolvedValue([{ data: '2026-12-12', situacao: 'fechado', faixas: [], bloqueios: [] }]);
    mocks.clientes.listar.mockResolvedValue([{ id: 'c1', nome: 'Bia' }]);
    mocks.agenda.mudarHorariosDoDia.mockResolvedValue([]);
  });

  afterEach(() => jest.useRealTimers());

  it('abre um sábado fechado com uma faixa e salva como horário especial', async () => {
    mocks.agendamentos.listar.mockResolvedValue([]);
    await render(<HorarioDoDia />);
    await screen.findByText(/Nenhuma faixa ainda/);

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar este dia' }));
    expect(screen.getByText(/Adicione ao menos uma faixa/)).toBeOnTheScreen();
    expect(mocks.agenda.mudarHorariosDoDia).not.toHaveBeenCalled();

    await adicionarFaixa('09:00', '13:00');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar este dia' }));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(mocks.agenda.mudarHorariosDoDia).toHaveBeenCalledWith('2026-12-12', [
      { horaInicio: '09:00', horaFim: '13:00' },
    ]);
  });

  it('avisa sobre agendamento que fica fora e Voltar não salva', async () => {
    mocks.agendamentos.listar.mockResolvedValue([marcado]);
    await render(<HorarioDoDia />);
    await screen.findByText(/Nenhuma faixa ainda/);
    await adicionarFaixa('09:00', '13:00');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar este dia' }));
    expect(await screen.findByText(/Bia: às 15:00/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    expect(mocks.agenda.mudarHorariosDoDia).not.toHaveBeenCalled();
  });
});
