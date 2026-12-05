import { fireEvent, render, screen } from '@testing-library/react-native';
import { api } from '@/api/api';
import type { Agendamento } from '@/api/tipos';
import DiaDaSemanaPadrao from '../../../app/semana/[dia]';

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ dia: '1' }),
  useFocusEffect: (efeito: () => void) => jest.requireActual('react').useEffect(efeito, [efeito]),
}));

jest.mock('@/api/api', () => ({
  api: {
    agenda: { expedientes: jest.fn(), dias: jest.fn(), removerExpediente: jest.fn() },
    agendamentos: { listar: jest.fn() },
    clientes: { listar: jest.fn() },
  },
}));

jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});

const mocks = api as unknown as {
  agenda: { expedientes: jest.Mock; dias: jest.Mock; removerExpediente: jest.Mock };
  agendamentos: { listar: jest.Mock };
  clientes: { listar: jest.Mock };
};

const agendamento = (id: string, clienteId: string, data: string): Agendamento => ({
  id,
  clienteId,
  data,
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
});

describe('Semana padrão: aviso de agendamentos', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-12-03T13:00:00Z'), doNotFake: ['setTimeout', 'setInterval', 'setImmediate', 'queueMicrotask', 'nextTick'] });
    mocks.agenda.expedientes.mockResolvedValue([
      { id: 'e1', diaSemana: 1, horaInicio: '08:00', horaFim: '12:00', ativo: true },
    ]);
    // Segundas: 07/12 tem horário especial, 14/12 segue o padrão.
    mocks.agendamentos.listar.mockResolvedValue([
      agendamento('a1', 'c1', '2026-12-07'),
      agendamento('a2', 'c2', '2026-12-14'),
    ]);
    mocks.clientes.listar.mockResolvedValue([
      { id: 'c1', nome: 'Ana' },
      { id: 'c2', nome: 'Bia' },
    ]);
    mocks.agenda.dias.mockResolvedValue([
      { data: '2026-12-07', situacao: 'especial', faixas: [{ horaInicio: '08:00', horaFim: '12:00' }], bloqueios: [] },
      { data: '2026-12-14', situacao: 'padrao', faixas: [{ horaInicio: '08:00', horaFim: '12:00' }], bloqueios: [] },
    ]);
  });

  afterEach(() => jest.useRealTimers());

  it('ao remover a faixa, não lista agendamento de data com horário especial', async () => {
    await render(<DiaDaSemanaPadrao />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Remover' }));
    expect(screen.getByText(/Bia: segunda-feira, 14 de dezembro/)).toBeOnTheScreen();
    expect(screen.queryByText(/Ana:/)).toBeNull();
    expect(mocks.agenda.dias).toHaveBeenCalledWith('2026-12-03', '2026-12-14');
  });
});
