import { Module } from '@nestjs/common';
import { AppointmentsModule } from '../modules/appointments/appointments.module';
import { AvailabilityModule } from '../modules/availability/availability.module';
import { CustomersModule } from '../modules/customers/customers.module';
import { ServicesModule } from '../modules/services/services.module';
import { AgenteService } from './agente.service';
import { CanalDeMensagens } from './canal';
import { WhatsappController } from './whatsapp.controller';
import {
  AtendimentoWhatsApp,
  WHATSAPP_ATIVO,
} from './whatsapp/atendimento-whatsapp';
import { CanalWhatsApp } from './whatsapp/canal-whatsapp';
import { AbridorDeConexao } from './whatsapp/conexao';
import { AbridorBaileys } from './whatsapp/conexao-baileys';

/** O robô de atendimento pelo WhatsApp (SPEC-04), no mesmo processo da API. */
@Module({
  imports: [
    CustomersModule,
    ServicesModule,
    AvailabilityModule,
    AppointmentsModule,
  ],
  controllers: [WhatsappController],
  providers: [
    AgenteService,
    CanalWhatsApp,
    { provide: CanalDeMensagens, useExisting: CanalWhatsApp },
    { provide: AbridorDeConexao, useClass: AbridorBaileys },
    {
      provide: WHATSAPP_ATIVO,
      useFactory: () => process.env.WHATSAPP_ATIVO === 'true',
    },
    AtendimentoWhatsApp,
  ],
})
export class AgentModule {}
