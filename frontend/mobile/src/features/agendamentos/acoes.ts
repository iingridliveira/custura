import type { StatusAgendamento } from '@/api/tipos';

export type AcaoDeAgendamento =
  | 'confirmar'
  | 'concluir'
  | 'remarcar'
  | 'editar'
  | 'cancelar';

/**
 * Ações que fazem sentido em cada status. Espelha o que o backend aceita
 * (`appointments.service.ts`): concluído e cancelado não podem ser remarcados, e
 * concluído não pode ser cancelado.
 */
export function acoesDisponiveis(status: StatusAgendamento): AcaoDeAgendamento[] {
  switch (status) {
    case 'solicitado':
      return ['confirmar', 'remarcar', 'editar', 'cancelar'];
    case 'confirmado':
      return ['concluir', 'remarcar', 'editar', 'cancelar'];
    default:
      return ['editar'];
  }
}
