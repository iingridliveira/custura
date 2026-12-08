import {
  calcularHorariosLivres,
  ContextoDeAgenda,
  motivoIndisponivel,
} from './horarios-livres';

// 2026-12-07 é uma segunda-feira.
const SEGUNDA = '2026-12-07';

function contexto(extra: Partial<ContextoDeAgenda> = {}): ContextoDeAgenda {
  return {
    data: SEGUNDA,
    duracaoMin: 60,
    expedientes: [
      {
        id: 'e1',
        diaSemana: 1,
        horaInicio: '08:00',
        horaFim: '12:00',
        ativo: true,
      },
    ],
    especiais: [],
    bloqueios: [],
    agendamentos: [],
    configuracoes: {
      tiposVisitaDisponiveis: ['avaliacao', 'execucao'],
      passoMin: 60,
      antecedenciaMinimaMin: 0,
      diasMaximosFuturo: 30,
      roboAtivo: true,
      intervaloEntreAtendimentosMin: 0,
    },
    agora: { data: '2026-12-03', hora: '10:00' },
    ...extra,
  };
}

describe('calcularHorariosLivres', () => {
  it('oferece somente horários dentro do expediente', () => {
    expect(calcularHorariosLivres(contexto())).toEqual([
      '08:00',
      '09:00',
      '10:00',
      '11:00',
    ]);
  });

  it('não oferece nada em dia sem expediente', () => {
    expect(calcularHorariosLivres(contexto({ data: '2026-12-08' }))).toEqual(
      [],
    );
  });

  it('ignora expediente desativado', () => {
    const ctx = contexto();
    ctx.expedientes[0].ativo = false;
    expect(calcularHorariosLivres(ctx)).toEqual([]);
  });

  it('respeita a duração do serviço: o atendimento precisa terminar no expediente', () => {
    expect(calcularHorariosLivres(contexto({ duracaoMin: 90 }))).toEqual([
      '08:00',
      '09:00',
      '10:00',
    ]);
  });

  it('não oferece horário que cruze o intervalo do expediente', () => {
    const ctx = contexto();
    ctx.expedientes[0] = {
      ...ctx.expedientes[0],
      horaFim: '14:00',
      intervaloInicio: '10:00',
      intervaloFim: '11:00',
    };
    expect(calcularHorariosLivres(ctx)).toEqual([
      '08:00',
      '09:00',
      '11:00',
      '12:00',
      '13:00',
    ]);
  });

  it('não oferece horário bloqueado em parte do dia', () => {
    const ctx = contexto({
      bloqueios: [
        {
          id: 'b1',
          data: SEGUNDA,
          dataFim: SEGUNDA,
          horaInicio: '09:30',
          horaFim: '10:30',
          motivo: 'médico',
          diaInteiro: false,
        },
      ],
    });
    expect(calcularHorariosLivres(ctx)).toEqual(['08:00', '11:00']);
  });

  it('não oferece nada em dia inteiro bloqueado', () => {
    const ctx = contexto({
      bloqueios: [
        {
          id: 'b1',
          data: SEGUNDA,
          dataFim: SEGUNDA,
          motivo: 'folga',
          diaInteiro: true,
        },
      ],
    });
    expect(calcularHorariosLivres(ctx)).toEqual([]);
  });

  it('um período fecha do primeiro ao último dia, sem tocar nos vizinhos', () => {
    // Férias de terça 22/12 a terça 05/01, com expediente todos os dias.
    const todosOsDias = [0, 1, 2, 3, 4, 5, 6].map((diaSemana) => ({
      id: `e${diaSemana}`,
      diaSemana,
      horaInicio: '08:00',
      horaFim: '12:00',
      ativo: true,
    }));
    const livres = (data: string) =>
      calcularHorariosLivres(
        contexto({
          data,
          expedientes: todosOsDias,
          configuracoes: { ...contexto().configuracoes, diasMaximosFuturo: 60 },
          bloqueios: [
            {
              id: 'ferias',
              data: '2026-12-22',
              dataFim: '2027-01-05',
              motivo: 'Férias',
              diaInteiro: true,
            },
          ],
        }),
      );
    expect(livres('2026-12-22')).toEqual([]);
    expect(livres('2026-12-31')).toEqual([]);
    expect(livres('2027-01-05')).toEqual([]);
    expect(livres('2026-12-21')).toHaveLength(4);
    expect(livres('2027-01-06')).toHaveLength(4);
  });

  it('em data com horário especial, usa só as faixas especiais', () => {
    const ctx = contexto({
      especiais: [
        { id: 'h1', data: SEGUNDA, horaInicio: '14:00', horaFim: '16:00' },
        { id: 'h2', data: '2026-12-14', horaInicio: '08:00', horaFim: '09:00' },
      ],
    });
    expect(calcularHorariosLivres(ctx)).toEqual(['14:00', '15:00']);
    expect(motivoIndisponivel(ctx, '08:00')).toBe(
      'O horário está fora do expediente.',
    );
  });

  it('abre um sábado sem semana padrão com horário especial', () => {
    const ctx = contexto({
      data: '2026-12-12',
      especiais: [
        { id: 'h1', data: '2026-12-12', horaInicio: '09:00', horaFim: '13:00' },
      ],
    });
    expect(calcularHorariosLivres(ctx)).toEqual([
      '09:00',
      '10:00',
      '11:00',
      '12:00',
    ]);
  });

  it('respeita o intervalo de uma faixa especial', () => {
    const ctx = contexto({
      especiais: [
        {
          id: 'h1',
          data: SEGUNDA,
          horaInicio: '08:00',
          horaFim: '12:00',
          intervaloInicio: '09:00',
          intervaloFim: '10:00',
        },
      ],
    });
    expect(calcularHorariosLivres(ctx)).toEqual(['08:00', '10:00', '11:00']);
  });

  it('bloqueio de dia inteiro fecha também uma data com horário especial', () => {
    const ctx = contexto({
      especiais: [
        { id: 'h1', data: SEGUNDA, horaInicio: '14:00', horaFim: '16:00' },
      ],
      bloqueios: [
        {
          id: 'b1',
          data: SEGUNDA,
          dataFim: SEGUNDA,
          motivo: 'folga',
          diaInteiro: true,
        },
      ],
    });
    expect(calcularHorariosLivres(ctx)).toEqual([]);
  });

  it('ignora bloqueio de outra data', () => {
    const ctx = contexto({
      bloqueios: [
        {
          id: 'b1',
          data: '2026-12-14',
          dataFim: '2026-12-14',
          motivo: 'folga',
          diaInteiro: true,
        },
      ],
    });
    expect(calcularHorariosLivres(ctx)).toHaveLength(4);
  });

  it('não oferece horário já ocupado', () => {
    const ctx = contexto({
      agendamentos: [
        {
          id: 'a1',
          data: SEGUNDA,
          horaInicio: '09:00',
          horaFim: '10:00',
          status: 'confirmado',
        },
      ],
    });
    expect(calcularHorariosLivres(ctx)).toEqual(['08:00', '10:00', '11:00']);
  });

  it('libera o horário de agendamento cancelado', () => {
    const ctx = contexto({
      agendamentos: [
        {
          id: 'a1',
          data: SEGUNDA,
          horaInicio: '09:00',
          horaFim: '10:00',
          status: 'cancelado',
        },
      ],
    });
    expect(calcularHorariosLivres(ctx)).toContain('09:00');
  });

  it('respeita o intervalo configurado entre atendimentos', () => {
    const ctx = contexto({
      configuracoes: {
        ...contexto().configuracoes,
        passoMin: 30,
        intervaloEntreAtendimentosMin: 30,
      },
      agendamentos: [
        {
          id: 'a1',
          data: SEGUNDA,
          horaInicio: '10:00',
          horaFim: '11:00',
          status: 'solicitado',
        },
      ],
    });
    // 09:00-10:00 encostaria no atendimento sem os 30 min de folga.
    expect(calcularHorariosLivres(ctx)).toEqual(['08:00', '08:30']);
  });

  it('não oferece horário que já passou hoje, considerando a antecedência mínima', () => {
    const ctx = contexto({
      agora: { data: SEGUNDA, hora: '08:10' },
      configuracoes: { ...contexto().configuracoes, antecedenciaMinimaMin: 60 },
    });
    expect(calcularHorariosLivres(ctx)).toEqual(['10:00', '11:00']);
  });

  it('não oferece datas passadas', () => {
    expect(
      calcularHorariosLivres(
        contexto({ agora: { data: '2026-12-08', hora: '07:00' } }),
      ),
    ).toEqual([]);
  });

  it('não oferece datas além do período máximo de agendamento', () => {
    const ctx = contexto({
      configuracoes: { ...contexto().configuracoes, diasMaximosFuturo: 3 },
    });
    expect(calcularHorariosLivres(ctx)).toEqual([]);
  });
});

describe('motivoIndisponivel', () => {
  it('aceita horário fora da grade de passos se ele couber na agenda', () => {
    expect(motivoIndisponivel(contexto(), '08:15')).toBeNull();
  });

  it('explica por que o horário não serve', () => {
    const ctx = contexto({
      agendamentos: [
        {
          id: 'a1',
          data: SEGUNDA,
          horaInicio: '09:00',
          horaFim: '10:00',
          status: 'confirmado',
        },
      ],
    });
    expect(motivoIndisponivel(ctx, '09:30')).toMatch(/ocupado/i);
    expect(motivoIndisponivel(ctx, '13:00')).toMatch(/expediente/i);
  });

  it('desconsidera o próprio agendamento ao remarcar', () => {
    const ctx = contexto({
      agendamentos: [
        {
          id: 'a1',
          data: SEGUNDA,
          horaInicio: '09:00',
          horaFim: '10:00',
          status: 'confirmado',
        },
      ],
      ignorarAgendamentoId: 'a1',
    });
    expect(motivoIndisponivel(ctx, '09:30')).toBeNull();
  });
});
