import { Repositorio } from '../../common/repositorio';
import {
  Bloqueio,
  Configuracoes,
  Expediente,
  HorarioEspecial,
} from './availability.types';

export abstract class ExpedientesRepository extends Repositorio<Expediente> {}

export abstract class HorariosEspeciaisRepository extends Repositorio<HorarioEspecial> {}

export abstract class BloqueiosRepository extends Repositorio<Bloqueio> {}

export abstract class ConfiguracoesRepository {
  abstract obter(): Promise<Configuracoes>;
  abstract salvar(configuracoes: Configuracoes): Promise<Configuracoes>;
}
