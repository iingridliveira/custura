import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { AvailabilityService } from './availability.service';
import type { DadosDeExpediente, NovoBloqueio } from './availability.service';
import type { Configuracoes } from './availability.types';

@Controller('agenda')
export class AvailabilityController {
  constructor(private readonly agenda: AvailabilityService) {}

  @Get('horarios-livres')
  horariosLivres(
    @Query('data') data: string,
    @Query('servicoId') servicoId: string,
  ) {
    return this.agenda.horariosLivres(data, servicoId);
  }

  @Get('expedientes')
  listarExpedientes() {
    return this.agenda.listarExpedientes();
  }

  @Post('expedientes')
  criarExpediente(@Body() dados: DadosDeExpediente) {
    return this.agenda.salvarExpediente({ ...dados, id: undefined });
  }

  @Put('expedientes/:id')
  atualizarExpediente(
    @Param('id') id: string,
    @Body() dados: DadosDeExpediente,
  ) {
    return this.agenda.salvarExpediente({ ...dados, id });
  }

  @Delete('expedientes/:id')
  @HttpCode(204)
  removerExpediente(@Param('id') id: string) {
    return this.agenda.removerExpediente(id);
  }

  @Get('bloqueios')
  listarBloqueios(@Query('de') de?: string, @Query('ate') ate?: string) {
    return this.agenda.listarBloqueios({ de, ate });
  }

  @Post('bloqueios')
  criarBloqueio(@Body() dados: NovoBloqueio) {
    return this.agenda.criarBloqueio(dados);
  }

  @Delete('bloqueios/:id')
  @HttpCode(204)
  removerBloqueio(@Param('id') id: string) {
    return this.agenda.removerBloqueio(id);
  }

  @Get('configuracoes')
  obterConfiguracoes() {
    return this.agenda.obterConfiguracoes();
  }

  @Patch('configuracoes')
  atualizarConfiguracoes(@Body() alteracao: Partial<Configuracoes>) {
    return this.agenda.atualizarConfiguracoes(alteracao);
  }
}
