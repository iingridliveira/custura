import {
  dataHoraEmFortaleza,
  diaDaSemana,
  paraHora,
  paraMinutos,
  somarDias,
} from './fuso-horario';

describe('fuso horário America/Fortaleza', () => {
  it('converte um instante UTC para data e hora de Fortaleza (UTC-3)', () => {
    expect(dataHoraEmFortaleza(new Date('2026-12-03T12:30:00Z'))).toEqual({
      data: '2026-12-03',
      hora: '09:30',
    });
  });

  it('muda o dia quando em UTC já é madrugada do dia seguinte', () => {
    expect(dataHoraEmFortaleza(new Date('2026-12-04T01:15:00Z'))).toEqual({
      data: '2026-12-03',
      hora: '22:15',
    });
  });

  it('calcula o dia da semana de uma data (0 = domingo)', () => {
    expect(diaDaSemana('2026-12-03')).toBe(4);
    expect(diaDaSemana('2026-12-06')).toBe(0);
  });

  it('soma dias atravessando o mês', () => {
    expect(somarDias('2026-12-30', 3)).toBe('2027-01-02');
  });

  it('converte hora em minutos e de volta', () => {
    expect(paraMinutos('08:30')).toBe(510);
    expect(paraHora(510)).toBe('08:30');
  });

  it('rejeita hora mal formatada', () => {
    expect(() => paraMinutos('8h30')).toThrow();
    expect(() => paraMinutos('25:00')).toThrow();
  });
});
