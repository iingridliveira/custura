import { DadosInvalidosError } from '../../common/erros';
import { RelogioFixo } from '../../common/relogio';
import {
  AgendamentosEmMemoria,
  BloqueiosEmMemoria,
  ConfiguracoesEmMemoria,
  ExpedientesEmMemoria,
  ServicosEmMemoria,
} from '../../storage/memoria/repositorios-em-memoria';
import { ServicesService } from '../services/services.service';
import { AvailabilityService } from './availability.service';

describe('AvailabilityService — semana padrão', () => {
  let agenda: AvailabilityService;

  beforeEach(() => {
    agenda = new AvailabilityService(
      new ExpedientesEmMemoria(),
      new BloqueiosEmMemoria(),
      new ConfiguracoesEmMemoria(),
      new AgendamentosEmMemoria(),
      new ServicesService(new ServicosEmMemoria()),
      new RelogioFixo('2026-12-03T13:00:00Z'),
    );
  });

  const segunda = (horaInicio: string, horaFim: string) => ({
    diaSemana: 1,
    horaInicio,
    horaFim,
  });

  it('aceita várias faixas no mesmo dia, inclusive encostadas', async () => {
    await agenda.salvarExpediente(segunda('08:00', '12:00'));
    await agenda.salvarExpediente(segunda('12:00', '14:00'));
    await agenda.salvarExpediente(segunda('15:00', '18:00'));
    expect(await agenda.listarExpedientes()).toHaveLength(3);
  });

  it('recusa faixa que se sobrepõe a outra do mesmo dia', async () => {
    await agenda.salvarExpediente(segunda('08:00', '12:00'));
    await expect(
      agenda.salvarExpediente(segunda('11:00', '13:00')),
    ).rejects.toThrow(
      new DadosInvalidosError(
        'Essa faixa se sobrepõe a outra do mesmo dia (08:00–12:00).',
      ),
    );
    await expect(
      agenda.salvarExpediente(segunda('07:00', '18:00')),
    ).rejects.toThrow(DadosInvalidosError);
  });

  it('não confunde dias diferentes', async () => {
    await agenda.salvarExpediente(segunda('08:00', '12:00'));
    await agenda.salvarExpediente({
      ...segunda('08:00', '12:00'),
      diaSemana: 2,
    });
    expect(await agenda.listarExpedientes()).toHaveLength(2);
  });

  it('ao editar uma faixa, não a compara com ela mesma', async () => {
    const faixa = await agenda.salvarExpediente(segunda('08:00', '12:00'));
    await agenda.salvarExpediente({
      ...segunda('08:00', '13:00'),
      id: faixa.id,
    });
    expect(await agenda.listarExpedientes()).toEqual([
      expect.objectContaining({ id: faixa.id, horaFim: '13:00' }),
    ]);
  });

  it('ignora faixas desativadas na checagem', async () => {
    await agenda.salvarExpediente({
      ...segunda('08:00', '12:00'),
      ativo: false,
    });
    await agenda.salvarExpediente(segunda('09:00', '11:00'));
    expect(await agenda.listarExpedientes()).toHaveLength(2);
  });
});
