import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { NaoEncontradoError } from '../../common/erros';
import {
  booleano,
  inteiroPositivo,
  textoObrigatorio,
  textoOpcional,
} from '../../common/validacao';
import { Servico, ServicosRepository } from './services.repository';

export interface NovoServico {
  nome: string;
  descricao?: string;
  duracaoEstimada: number;
}

export type AlteracaoDeServico = Partial<Omit<Servico, 'id'>>;

@Injectable()
export class ServicesService {
  constructor(private readonly servicos: ServicosRepository) {}

  async listar(filtro: { somenteAtivos?: boolean } = {}): Promise<Servico[]> {
    const todos = await this.servicos.listar();
    return filtro.somenteAtivos ? todos.filter((s) => s.ativo) : todos;
  }

  async obter(id: string): Promise<Servico> {
    const servico = await this.servicos.buscarPorId(id);
    if (!servico) throw new NaoEncontradoError('Serviço não encontrado.');
    return servico;
  }

  async criar(dados: NovoServico): Promise<Servico> {
    return this.servicos.salvar({
      id: randomUUID(),
      nome: textoObrigatorio(dados.nome, 'o nome do serviço'),
      descricao: textoOpcional(dados.descricao, 'descricao'),
      duracaoEstimada: inteiroPositivo(
        dados.duracaoEstimada,
        'duracaoEstimada',
      ),
      ativo: true,
    });
  }

  async atualizar(id: string, alteracao: AlteracaoDeServico): Promise<Servico> {
    const s = await this.obter(id);
    if (alteracao.nome !== undefined)
      s.nome = textoObrigatorio(alteracao.nome, 'o nome do serviço');
    if (alteracao.descricao !== undefined)
      s.descricao = textoOpcional(alteracao.descricao, 'descricao');
    if (alteracao.duracaoEstimada !== undefined) {
      s.duracaoEstimada = inteiroPositivo(
        alteracao.duracaoEstimada,
        'duracaoEstimada',
      );
    }
    if (alteracao.ativo !== undefined)
      s.ativo = booleano(alteracao.ativo, 'ativo');
    return this.servicos.salvar(s);
  }
}
