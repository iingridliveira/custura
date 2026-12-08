import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { umDe } from '../../common/validacao';
import { AppointmentsService } from './appointments.service';
import type {
  AlteracaoDeAgendamento,
  NovoAgendamento,
} from './appointments.service';
import type { StatusAgendamento } from './appointments.repository';

/** Origens aceitas pela API administrativa. O WhatsApp grava pelo agente, não por aqui. */
const ORIGENS_ADMIN = ['web', 'mobile'] as const;

@Controller('agendamentos')
export class AppointmentsController {
  constructor(private readonly agendamentos: AppointmentsService) {}

  @Get()
  listar(
    @Query('de') de?: string,
    @Query('ate') ate?: string,
    @Query('status') status?: StatusAgendamento,
  ) {
    return this.agendamentos.listar({ de, ate, status });
  }

  @Get(':id')
  obter(@Param('id') id: string) {
    return this.agendamentos.obter(id);
  }

  @Post()
  criar(@Body() corpo: NovoAgendamento & { origem: string }) {
    const { origem, ...dados } = corpo;
    return this.agendamentos.criar(
      dados,
      umDe(origem, ORIGENS_ADMIN, 'origem'),
    );
  }

  @Patch(':id')
  atualizar(
    @Param('id') id: string,
    @Body() alteracao: AlteracaoDeAgendamento,
  ) {
    return this.agendamentos.atualizar(id, alteracao);
  }

  @Patch(':id/status')
  alterarStatus(
    @Param('id') id: string,
    @Body('status') status: StatusAgendamento,
  ) {
    return this.agendamentos.alterarStatus(id, status);
  }

  @Post(':id/cancelar')
  cancelar(@Param('id') id: string) {
    return this.agendamentos.cancelar(id);
  }

  @Post(':id/remarcar')
  remarcar(
    @Param('id') id: string,
    @Body() novo: { data: string; horaInicio: string },
  ) {
    return this.agendamentos.remarcar(id, novo);
  }
}

/** Histórico de atendimentos de um cliente: GET /api/clientes/:id/agendamentos. */
@Controller('clientes')
export class HistoricoDoClienteController {
  constructor(private readonly agendamentos: AppointmentsService) {}

  @Get(':id/agendamentos')
  historico(@Param('id') id: string) {
    return this.agendamentos.historicoDoCliente(id);
  }
}
