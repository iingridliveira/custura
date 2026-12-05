import {
  dataPorExtenso,
  diaDaSemana,
  diasDaSemanaDe,
  hojeEmFortaleza,
  horaEmFortaleza,
  saudacao,
  somarDias,
  diasDoMes,
} from './datas';

describe('datas', () => {
  it('calcula o dia de hoje no horário de Fortaleza (UTC-3), não no do aparelho', () => {
    // 02:30 UTC do dia 5 ainda é 23:30 do dia 4 em Fortaleza.
    expect(hojeEmFortaleza(new Date('2026-12-05T02:30:00Z'))).toBe('2026-12-04');
    expect(hojeEmFortaleza(new Date('2026-12-05T03:00:00Z'))).toBe('2026-12-05');
    expect(horaEmFortaleza(new Date('2026-12-05T02:30:00Z'))).toBe('23:30');
  });

  it('escreve a data por extenso em português', () => {
    expect(dataPorExtenso('2026-12-10')).toBe('quinta-feira, 10 de dezembro');
    expect(dataPorExtenso('2027-01-03', { comAno: true })).toBe(
      'domingo, 3 de janeiro de 2027',
    );
  });

  it('soma dias atravessando mês e ano', () => {
    expect(somarDias('2026-12-30', 3)).toBe('2027-01-02');
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('informa o dia da semana (0 = domingo)', () => {
    expect(diaDaSemana('2026-12-06')).toBe(0);
    expect(diaDaSemana('2026-12-10')).toBe(4);
  });

  it('lista a semana de domingo a sábado que contém a data', () => {
    expect(diasDaSemanaDe('2026-12-10')).toEqual([
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
    ]);
  });

  it('monta as semanas do mês completando com dias vizinhos', () => {
    const semanas = diasDoMes('2026-12-10');
    expect(semanas[0][0]).toBe('2026-11-29');
    expect(semanas[0][2]).toBe('2026-12-01');
    expect(semanas.at(-1)?.at(-1)).toBe('2027-01-02');
    expect(semanas.every((s) => s.length === 7)).toBe(true);
  });

  it('cumprimenta conforme a hora do dia', () => {
    expect(saudacao('05:00')).toBe('Bom dia');
    expect(saudacao('12:00')).toBe('Boa tarde');
    expect(saudacao('18:00')).toBe('Boa noite');
  });
});
