import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StatusAgendamento } from '@/api/tipos';
import { Botao } from '@/components/Botao';
import { DialogoDeConfirmacao } from '@/components/DialogoDeConfirmacao';
import { espacos } from '@/tema/tokens';
import { acoesDisponiveis } from './acoes';

interface Props {
  status: StatusAgendamento;
  /** Alguma ação em andamento: trava os botões. */
  ocupado: boolean;
  onConfirmar: () => void;
  onConcluir: () => void;
  onRemarcar: () => void;
  onEditar: () => void;
  onCancelar: () => void;
}

type Pendente = 'cancelar' | 'concluir' | null;

/** Ações do agendamento. Cancelar e concluir pedem confirmação antes. */
export function AcoesDoAgendamento({
  status,
  ocupado,
  onConfirmar,
  onConcluir,
  onRemarcar,
  onEditar,
  onCancelar,
}: Props) {
  const [pendente, setPendente] = useState<Pendente>(null);
  const acoes = acoesDisponiveis(status);

  return (
    <View style={estilos.coluna}>
      {acoes.includes('confirmar') && (
        <Botao
          titulo="Confirmar agendamento"
          icone="check"
          largo
          carregando={ocupado}
          onPress={onConfirmar}
        />
      )}
      {acoes.includes('concluir') && (
        <Botao
          titulo="Marcar como concluído"
          icone="check-circle"
          largo
          desabilitado={ocupado}
          onPress={() => setPendente('concluir')}
        />
      )}
      {acoes.includes('remarcar') && (
        <Botao
          titulo="Remarcar"
          icone="calendar"
          variante="secundario"
          largo
          desabilitado={ocupado}
          onPress={onRemarcar}
        />
      )}
      <Botao
        titulo="Editar anotações"
        icone="edit-3"
        variante="secundario"
        largo
        desabilitado={ocupado}
        onPress={onEditar}
      />
      {acoes.includes('cancelar') && (
        <Botao
          titulo="Cancelar agendamento"
          icone="x"
          variante="textoPerigo"
          desabilitado={ocupado}
          onPress={() => setPendente('cancelar')}
        />
      )}

      <DialogoDeConfirmacao
        visivel={pendente === 'cancelar'}
        titulo="Cancelar este agendamento?"
        texto="O horário fica livre para outra cliente. O registro continua no histórico."
        confirmar="Cancelar agendamento"
        voltar="Manter agendamento"
        perigoso
        onVoltar={() => setPendente(null)}
        onConfirmar={() => {
          setPendente(null);
          onCancelar();
        }}
      />
      <DialogoDeConfirmacao
        visivel={pendente === 'concluir'}
        titulo="O atendimento foi feito?"
        texto="Depois de concluído, ele não pode mais ser remarcado nem cancelado."
        confirmar="Marcar como concluído"
        onVoltar={() => setPendente(null)}
        onConfirmar={() => {
          setPendente(null);
          onConcluir();
        }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  coluna: { gap: espacos.s },
});
