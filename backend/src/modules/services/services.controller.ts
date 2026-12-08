import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ServicesService } from './services.service';
import type { AlteracaoDeServico, NovoServico } from './services.service';

@Controller('servicos')
export class ServicesController {
  constructor(private readonly servicos: ServicesService) {}

  @Get()
  listar(@Query('ativos') ativos?: string) {
    return this.servicos.listar({ somenteAtivos: ativos === 'true' });
  }

  @Get(':id')
  obter(@Param('id') id: string) {
    return this.servicos.obter(id);
  }

  @Post()
  criar(@Body() dados: NovoServico) {
    return this.servicos.criar(dados);
  }

  @Patch(':id')
  atualizar(@Param('id') id: string, @Body() alteracao: AlteracaoDeServico) {
    return this.servicos.atualizar(id, alteracao);
  }
}
