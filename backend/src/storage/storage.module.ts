import { Global, Module } from '@nestjs/common';
import { Relogio, RelogioDoSistema } from '../common/relogio';
import { AgendamentosRepository } from '../modules/appointments/appointments.repository';
import {
  BloqueiosRepository,
  ConfiguracoesRepository,
  ExpedientesRepository,
} from '../modules/availability/availability.repository';
import { ClientesRepository } from '../modules/customers/customers.repository';
import { ServicosRepository } from '../modules/services/services.repository';
import {
  AgendamentosEmMemoria,
  BloqueiosEmMemoria,
  ClientesEmMemoria,
  ConfiguracoesEmMemoria,
  ExpedientesEmMemoria,
  ServicosEmMemoria,
} from './memoria/repositorios-em-memoria';

/**
 * Escolhe onde os dados ficam. Por enquanto só existe o armazenamento em memória;
 * o adaptador do Google Sheets vai entrar aqui fornecendo os mesmos repositórios,
 * sem mudar nenhum módulo de negócio.
 */
const repositorios = [
  { provide: ClientesRepository, useClass: ClientesEmMemoria },
  { provide: ServicosRepository, useClass: ServicosEmMemoria },
  { provide: ExpedientesRepository, useClass: ExpedientesEmMemoria },
  { provide: BloqueiosRepository, useClass: BloqueiosEmMemoria },
  { provide: ConfiguracoesRepository, useClass: ConfiguracoesEmMemoria },
  { provide: AgendamentosRepository, useClass: AgendamentosEmMemoria },
];

@Global()
@Module({
  providers: [
    ...repositorios,
    { provide: Relogio, useClass: RelogioDoSistema },
  ],
  exports: [...repositorios.map((r) => r.provide), Relogio],
})
export class StorageModule {}
