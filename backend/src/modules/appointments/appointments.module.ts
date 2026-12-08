import { Module } from '@nestjs/common';
import { AvailabilityModule } from '../availability/availability.module';
import { CustomersModule } from '../customers/customers.module';
import { ServicesModule } from '../services/services.module';
import {
  AppointmentsController,
  HistoricoDoClienteController,
} from './appointments.controller';
import { AppointmentsService } from './appointments.service';

@Module({
  imports: [CustomersModule, ServicesModule, AvailabilityModule],
  controllers: [AppointmentsController, HistoricoDoClienteController],
  providers: [AppointmentsService],
  exports: [AppointmentsService],
})
export class AppointmentsModule {}
