import { Repositorio } from '../../common/repositorio';
import {
  AgendamentosRepository,
  Agendamento,
} from '../../modules/appointments/appointments.repository';
import {
  BloqueiosRepository,
  ConfiguracoesRepository,
  ExpedientesRepository,
  HorariosEspeciaisRepository,
} from '../../modules/availability/availability.repository';
import {
  Bloqueio,
  CONFIGURACOES_PADRAO,
  Configuracoes,
  Expediente,
  HorarioEspecial,
} from '../../modules/availability/availability.types';
import {
  Cliente,
  ClientesRepository,
} from '../../modules/customers/customers.repository';
import {
  Servico,
  ServicosRepository,
} from '../../modules/services/services.repository';

/**
 * Armazenamento em memória: usado nos testes e no desenvolvimento local enquanto
 * o adaptador do Google Sheets não estiver configurado. Os dados somem ao reiniciar.
 * Devolve cópias para ninguém alterar o "banco" sem passar por `salvar`.
 */
class RepositorioEmMemoria<T extends { id: string }> extends Repositorio<T> {
  private readonly registros = new Map<string, T>();

  listar(): Promise<T[]> {
    return Promise.resolve(
      [...this.registros.values()].map((r) => structuredClone(r)),
    );
  }

  buscarPorId(id: string): Promise<T | null> {
    const r = this.registros.get(id);
    return Promise.resolve(r ? structuredClone(r) : null);
  }

  salvar(registro: T): Promise<T> {
    this.registros.set(registro.id, structuredClone(registro));
    return Promise.resolve(structuredClone(registro));
  }

  remover(id: string): Promise<void> {
    this.registros.delete(id);
    return Promise.resolve();
  }
}

export class ClientesEmMemoria
  extends RepositorioEmMemoria<Cliente>
  implements ClientesRepository {}
export class ServicosEmMemoria
  extends RepositorioEmMemoria<Servico>
  implements ServicosRepository {}
export class ExpedientesEmMemoria
  extends RepositorioEmMemoria<Expediente>
  implements ExpedientesRepository {}
export class HorariosEspeciaisEmMemoria
  extends RepositorioEmMemoria<HorarioEspecial>
  implements HorariosEspeciaisRepository {}
export class BloqueiosEmMemoria
  extends RepositorioEmMemoria<Bloqueio>
  implements BloqueiosRepository {}
export class AgendamentosEmMemoria
  extends RepositorioEmMemoria<Agendamento>
  implements AgendamentosRepository {}

export class ConfiguracoesEmMemoria implements ConfiguracoesRepository {
  private atual: Configuracoes = { ...CONFIGURACOES_PADRAO };

  obter(): Promise<Configuracoes> {
    return Promise.resolve({ ...this.atual });
  }

  salvar(configuracoes: Configuracoes): Promise<Configuracoes> {
    this.atual = { ...configuracoes };
    return Promise.resolve({ ...this.atual });
  }
}
