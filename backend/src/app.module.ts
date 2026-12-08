import { Module } from '@nestjs/common';
import { AgentModule } from './agent/agent.module';
import { AppointmentsModule } from './modules/appointments/appointments.module';
import { AvailabilityModule } from './modules/availability/availability.module';
import { CustomersModule } from './modules/customers/customers.module';
import { ServicesModule } from './modules/services/services.module';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [
    StorageModule,
    CustomersModule,
    ServicesModule,
    AvailabilityModule,
    AppointmentsModule,
    AgentModule,
  ],
})
export class AppModule {}
