import { normalizarTelefone } from './telefone';
import { DadosInvalidosError } from './erros';

describe('normalizarTelefone', () => {
  it('mantém um número completo com código do país', () => {
    expect(normalizarTelefone('+55 (85) 99999-8888')).toBe('+5585999998888');
  });

  it('adiciona o código do Brasil quando vem só DDD e número', () => {
    expect(normalizarTelefone('85 99999-8888')).toBe('+5585999998888');
  });

  it('aceita o formato que o WhatsApp entrega (só dígitos)', () => {
    expect(normalizarTelefone('5585999998888')).toBe('+5585999998888');
  });

  it('acrescenta o nono dígito em celular antigo que o WhatsApp entrega sem ele', () => {
    expect(normalizarTelefone('558588887777')).toBe('+5585988887777');
  });

  it('não acrescenta nono dígito em telefone fixo', () => {
    expect(normalizarTelefone('558532221111')).toBe('+558532221111');
  });

  it.each(['', '   ', '1234', '+1 202 555 0100', '55859999988881'])(
    'rejeita telefone inválido: "%s"',
    (entrada) => {
      expect(() => normalizarTelefone(entrada)).toThrow(DadosInvalidosError);
    },
  );

  it('rejeita telefone ausente', () => {
    expect(() => normalizarTelefone(undefined as unknown as string)).toThrow(
      DadosInvalidosError,
    );
  });
});
