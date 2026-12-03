import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CustomersService } from './customers.service';
import type { AlteracaoDeCliente, NovoCliente } from './customers.service';

@Controller('clientes')
export class CustomersController {
  constructor(private readonly clientes: CustomersService) {}

  /** Sem filtro lista todos; com `?telefone=` devolve o cliente daquele número (ou lista vazia). */
  @Get()
  async listar(@Query('telefone') telefone?: string) {
    if (telefone === undefined) return this.clientes.listar();
    const cliente = await this.clientes.buscarPorTelefone(telefone);
    return cliente ? [cliente] : [];
  }

  @Get(':id')
  obter(@Param('id') id: string) {
    return this.clientes.obter(id);
  }

  @Post()
  cadastrar(@Body() dados: NovoCliente) {
    return this.clientes.cadastrar(dados);
  }

  @Patch(':id')
  atualizar(@Param('id') id: string, @Body() alteracao: AlteracaoDeCliente) {
    return this.clientes.atualizar(id, alteracao);
  }
}
