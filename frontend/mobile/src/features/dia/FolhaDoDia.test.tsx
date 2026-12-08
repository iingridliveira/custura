import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { api } from '@/api/api';
import type { Agendamento, Bloqueio, DiaDaAgenda, Expediente } from '@/api/tipos';
import { FolhaDoDia } from './FolhaDoDia';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

jest.mock('@/api/api', () => ({
  api: { agenda: { voltarAoPadrao: jest.fn(), removerBloqueio: jest.fn() } },
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const mocks = api as unknown as { agenda: { voltarAoPadrao: jest.Mock; removerBloqueio: jest.Mock } };

const HOJE = '2026-12-03';
const segunda: Expediente = { id: 'e1', diaSemana: 1, horaInicio: '08:00', horaFim: '12:00', ativo: true };
const marcado: Agendamento = {
  id: 'a1',
  clienteId: 'c1',
  data: '2026-12-07',
  horaInicio: '14:00',
  horaFim: '15:00',
  servicoId: 's1',
  servico: 'Barra de calça',
  descricao: '',
  tipoVisita: 'execucao',
  status: 'confirmado',
  origem: 'web',
  observacoes: '',
  criadoEm: '2026-12-01T10:00:00Z',
};
const folga: Bloqueio = { id: 'b1', data: '2026-12-07', dataFim: '2026-12-07', motivo: 'Folga', diaInteiro: true };
const ferias: Bloqueio = { id: 'b2', data: '2026-12-05', dataFim: '2026-12-15', motivo: 'Férias', diaInteiro: true };

async function abrir(dia: Partial<DiaDaAgenda>, agendamentos: Agendamento[] = []) {
  const aoMudar = jest.fn();
  const aoFechar = jest.fn();
  await render(
    <FolhaDoDia
      dia={{ data: '2026-12-07', situacao: 'padrao', faixas: [{ horaInicio: '08:00', horaFim: '12:00' }], bloqueios: [], ...dia }}
      hoje={HOJE}
      agendamentos={agendamentos}
      expedientes={[segunda]}
      nomeDaCliente={() => 'Ana'}
      onFechar={aoFechar}
      onMudou={aoMudar}
    />,
  );
  return { aoMudar, aoFechar };
}

describe('FolhaDoDia', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mocks.agenda.voltarAoPadrao.mockResolvedValue(undefined);
    mocks.agenda.removerBloqueio.mockResolvedValue(undefined);
  });

  it('num dia padrão, leva para mudar só este dia e para fechar o dia', async () => {
    await abrir({});
    expect(screen.getByText('Seguindo o padrão: 08:00–12:00')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Voltar ao padrão' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Mudar só este dia' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/dia/[data]', params: { data: '2026-12-07' } });
    await fireEvent.press(screen.getByRole('button', { name: 'Fechar o dia' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/bloqueio/novo', params: { data: '2026-12-07' } });
  });

  it('voltar ao padrão avisa sobre quem fica fora e só desfaz depois de confirmar', async () => {
    const { aoMudar } = await abrir(
      { situacao: 'especial', faixas: [{ horaInicio: '14:00', horaFim: '16:00' }] },
      [marcado],
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Voltar ao padrão' }));
    expect(screen.getByText(/Ana: às 14:00/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    expect(mocks.agenda.voltarAoPadrao).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Voltar ao padrão' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar mesmo assim' }));
    await waitFor(() => expect(aoMudar).toHaveBeenCalled());
    expect(mocks.agenda.voltarAoPadrao).toHaveBeenCalledWith('2026-12-07');
  });

  it('reabre um dia fechado por bloqueio dele', async () => {
    const { aoMudar } = await abrir({ situacao: 'fechado', faixas: [], bloqueios: [folga] });
    expect(screen.getByText('Fechado: Folga')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Reabrir o dia' }));
    const botoes = screen.getAllByRole('button', { name: 'Reabrir o dia' });
    await fireEvent.press(botoes[botoes.length - 1]);
    await waitFor(() => expect(aoMudar).toHaveBeenCalled());
    expect(mocks.agenda.removerBloqueio).toHaveBeenCalledWith('b1');
  });

  it('num dia dentro de um período, mostra o período e não oferece reabrir', async () => {
    await abrir({ situacao: 'fechado', faixas: [], bloqueios: [ferias] });
    expect(screen.getByText('Faz parte de Férias (05/12 a 15/12)')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Reabrir o dia' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Mudar só este dia' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Ver o período' }));
    expect(router.push).toHaveBeenCalledWith('/ajustes');
  });
});
