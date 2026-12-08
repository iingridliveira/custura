import {
  Global,
  Inject,
  Logger,
  Module,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { Relogio, RelogioDoSistema } from '../common/relogio';
import { AgendamentosRepository } from '../modules/appointments/appointments.repository';
import {
  BloqueiosRepository,
  ConfiguracoesRepository,
  ExpedientesRepository,
  HorariosEspeciaisRepository,
} from '../modules/availability/availability.repository';
import { ClientesRepository } from '../modules/customers/customers.repository';
import { ServicosRepository } from '../modules/services/services.repository';
import { lerConfiguracaoDeArmazenamento } from './configuracao-armazenamento';
import { ClienteSheets } from './google-sheets/cliente-sheets';
import { garantirEstrutura } from './google-sheets/estrutura';
import {
  GoogleSheetsApi,
  transporteGoogle,
} from './google-sheets/google-sheets-api';
import {
  AgendamentosSheets,
  BloqueiosSheets,
  ClientesSheets,
  ConfiguracoesSheets,
  ExpedientesSheets,
  HorariosEspeciaisSheets,
  ServicosSheets,
} from './google-sheets/repositorios-sheets';
import {
  AgendamentosEmMemoria,
  BloqueiosEmMemoria,
  ClientesEmMemoria,
  ConfiguracoesEmMemoria,
  ExpedientesEmMemoria,
  HorariosEspeciaisEmMemoria,
  ServicosEmMemoria,
} from './memoria/repositorios-em-memoria';

/** A planilha em uso, ou null quando o armazenamento é em memória. */
const PLANILHA = Symbol('PLANILHA');

/** Cada repositório: versão Google Sheets se houver planilha, senão em memória. */
const repositorios = [
  [ClientesRepository, ClientesSheets, ClientesEmMemoria],
  [ServicosRepository, ServicosSheets, ServicosEmMemoria],
  [ExpedientesRepository, ExpedientesSheets, ExpedientesEmMemoria],
  [
    HorariosEspeciaisRepository,
    HorariosEspeciaisSheets,
    HorariosEspeciaisEmMemoria,
  ],
  [BloqueiosRepository, BloqueiosSheets, BloqueiosEmMemoria],
  [ConfiguracoesRepository, ConfiguracoesSheets, ConfiguracoesEmMemoria],
  [AgendamentosRepository, AgendamentosSheets, AgendamentosEmMemoria],
].map(([provide, Sheets, Memoria]) => ({
  provide,
  inject: [PLANILHA],
  useFactory: (planilha: ClienteSheets | null): unknown =>
    planilha
      ? new (Sheets as new (p: ClienteSheets) => unknown)(planilha)
      : new (Memoria as new () => unknown)(),
}));

@Global()
@Module({
  providers: [
    {
      provide: PLANILHA,
      // Lido na hora de montar o app, depois do .env carregado no main.ts.
      useFactory: (): ClienteSheets | null => {
        const cfg = lerConfiguracaoDeArmazenamento(process.env);
        return cfg.tipo === 'sheets'
          ? new GoogleSheetsApi(
              cfg.planilhaId,
              transporteGoogle(cfg.arquivoCredenciais),
            )
          : null;
      },
    },
    ...repositorios,
    { provide: Relogio, useClass: RelogioDoSistema },
  ],
  exports: [...repositorios.map((r) => r.provide), Relogio],
})
export class StorageModule implements OnModuleInit {
  private readonly logger = new Logger('Armazenamento');

  constructor(
    @Optional()
    @Inject(PLANILHA)
    private readonly planilha: ClienteSheets | null,
  ) {}

  async onModuleInit(): Promise<void> {
    if (!this.planilha) {
      this.logger.warn(
        'Usando armazenamento em memória: os dados somem ao reiniciar.',
      );
      return;
    }
    const { abasCriadas } = await garantirEstrutura(this.planilha);
    this.logger.log(
      abasCriadas.length
        ? `Google Sheets conectado. Abas criadas: ${abasCriadas.join(', ')}.`
        : 'Google Sheets conectado.',
    );
  }
}
