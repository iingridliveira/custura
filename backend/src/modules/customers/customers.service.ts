import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ConflitoError, NaoEncontradoError } from '../../common/erros';
import { Relogio } from '../../common/relogio';
import { normalizarTelefone } from '../../common/telefone';
import {
  booleano,
  textoObrigatorio,
  textoOpcional,
} from '../../common/validacao';
import { Cliente, ClientesRepository } from './customers.repository';

export interface NovoCliente {
  nome: string;
  telefone: string;
  observacoes?: string;
}

export type AlteracaoDeCliente = Partial<
  Pick<Cliente, 'nome' | 'telefone' | 'observacoes' | 'ativo'>
>;

@Injectable()
export class CustomersService {
  constructor(
    private readonly clientes: ClientesRepository,
    private readonly relogio: Relogio,
  ) {}

  listar(): Promise<Cliente[]> {
    return this.clientes.listar();
  }

  async obter(id: string): Promise<Cliente> {
    const cliente = await this.clientes.buscarPorId(id);
    if (!cliente) throw new NaoEncontradoError('Cliente não encontrado.');
    return cliente;
  }

  async buscarPorTelefone(telefone: string): Promise<Cliente | null> {
    const padronizado = normalizarTelefone(telefone);
    const todos = await this.clientes.listar();
    return todos.find((c) => c.telefone === padronizado) ?? null;
  }

  async cadastrar(dados: NovoCliente): Promise<Cliente> {
    const nome = textoObrigatorio(dados.nome, 'o nome');
    const telefone = normalizarTelefone(dados.telefone);
    if (await this.buscarPorTelefone(telefone)) {
      throw new ConflitoError('Já existe um cliente com esse telefone.');
    }
    return this.clientes.salvar({
      id: randomUUID(),
      nome,
      telefone,
      dataCadastro: this.relogio.agoraEmFortaleza().data,
      observacoes: textoOpcional(dados.observacoes, 'observacoes'),
      ativo: true,
    });
  }

  async atualizar(id: string, alteracao: AlteracaoDeCliente): Promise<Cliente> {
    const cliente = await this.obter(id);
    if (alteracao.nome !== undefined)
      cliente.nome = textoObrigatorio(alteracao.nome, 'o nome');
    if (alteracao.observacoes !== undefined) {
      cliente.observacoes = textoOpcional(alteracao.observacoes, 'observacoes');
    }
    if (alteracao.ativo !== undefined)
      cliente.ativo = booleano(alteracao.ativo, 'ativo');
    if (alteracao.telefone !== undefined) {
      const telefone = normalizarTelefone(alteracao.telefone);
      const dono = await this.buscarPorTelefone(telefone);
      if (dono && dono.id !== id)
        throw new ConflitoError('Já existe um cliente com esse telefone.');
      cliente.telefone = telefone;
    }
    return this.clientes.salvar(cliente);
  }
}
