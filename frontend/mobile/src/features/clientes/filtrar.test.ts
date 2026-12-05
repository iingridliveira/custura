import type { Cliente } from '@/api/tipos';
import { filtrarClientes, formatarTelefone } from './filtrar';

const cliente = (nome: string, telefone: string, ativo = true): Cliente => ({
  id: nome,
  nome,
  telefone,
  dataCadastro: '2026-12-01',
  observacoes: '',
  ativo,
});

const lista = [
  cliente('Maria José', '+5585999990001'),
  cliente('Ana Lúcia', '+5585988887777'),
  cliente('Márcia', '+5585912345678', false),
];

describe('filtrarClientes', () => {
  it('ordena por nome e ignora acentos e maiúsculas na busca', () => {
    expect(filtrarClientes(lista, '').map((c) => c.nome)).toEqual([
      'Ana Lúcia',
      'Márcia',
      'Maria José',
    ]);
    expect(filtrarClientes(lista, 'jose').map((c) => c.nome)).toEqual([
      'Maria José',
    ]);
    expect(filtrarClientes(lista, 'MAR').map((c) => c.nome)).toEqual([
      'Márcia',
      'Maria José',
    ]);
  });

  it('busca pelo telefone digitado de qualquer jeito', () => {
    expect(filtrarClientes(lista, '(85) 98888').map((c) => c.nome)).toEqual([
      'Ana Lúcia',
    ]);
    expect(filtrarClientes(lista, '7777').map((c) => c.nome)).toEqual([
      'Ana Lúcia',
    ]);
  });
});

describe('formatarTelefone', () => {
  it('mostra celular brasileiro no formato local', () => {
    expect(formatarTelefone('+5585999990001')).toBe('(85) 99999-0001');
    expect(formatarTelefone('+558532345678')).toBe('(85) 3234-5678');
  });

  it('deixa como está o que não reconhece', () => {
    expect(formatarTelefone('+351912345678')).toBe('+351912345678');
  });
});
