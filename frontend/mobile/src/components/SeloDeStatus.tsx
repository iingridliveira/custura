import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StatusAgendamento } from '@/api/tipos';
import { cores, espacos, fontes, raios } from '@/tema/tokens';
import { Texto } from './Texto';

type Icone = ComponentProps<typeof Feather>['name'];

/** Cada status tem cor, ícone e nome escrito: nunca só a cor. */
export const STATUS_VISUAL: Record<
  StatusAgendamento,
  { nome: string; icone: Icone; tinta: string; fundo: string }
> = {
  solicitado: {
    nome: 'Aguardando confirmação',
    icone: 'clock',
    tinta: cores.ambarTinta,
    fundo: cores.ambarVeu,
  },
  confirmado: {
    nome: 'Confirmado',
    icone: 'check',
    tinta: cores.rosaProfundo,
    fundo: cores.rosaVeu,
  },
  concluido: {
    nome: 'Concluído',
    icone: 'check-circle',
    tinta: cores.salviaTinta,
    fundo: cores.salviaVeu,
  },
  cancelado: {
    nome: 'Cancelado',
    icone: 'x-circle',
    tinta: cores.cinza,
    fundo: '#F1ECEB',
  },
};

export function SeloDeStatus({ status }: { status: StatusAgendamento }) {
  const v = STATUS_VISUAL[status];
  return (
    <View
      style={[estilos.selo, { backgroundColor: v.fundo }]}
      accessible
      accessibilityLabel={`Status: ${v.nome}`}
    >
      <Feather name={v.icone} size={14} color={v.tinta} />
      <Texto variante="auxiliar" cor={v.tinta} style={estilos.texto}>
        {v.nome}
      </Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  selo: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: espacos.xs + 1,
    paddingHorizontal: espacos.s + 2,
    paddingVertical: 3,
    borderRadius: raios.pilula,
  },
  texto: { fontFamily: fontes.textoMedio },
});
