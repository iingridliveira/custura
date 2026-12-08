import Feather from '@expo/vector-icons/Feather';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Agendamento } from '@/api/tipos';
import { STATUS_VISUAL, SeloDeStatus } from '@/components/SeloDeStatus';
import { Texto } from '@/components/Texto';
import { dataPorExtenso } from '@/lib/datas';
import { cores, espacos, raios } from '@/tema/tokens';

interface Props {
  agendamento: Agendamento;
  nomeCliente: string;
  onAbrir: () => void;
  /** Mostra a data além da hora (listas que atravessam dias). */
  comData?: boolean;
  /** Mostra o selo mesmo quando o status é "confirmado". */
  sempreComStatus?: boolean;
  acao?: ReactNode;
}

/** Atendimento em lista: horário em destaque à esquerda, quem e o quê à direita. */
export function ItemDeAgendamento({
  agendamento: a,
  nomeCliente,
  onAbrir,
  comData,
  sempreComStatus,
  acao,
}: Props) {
  const quando = comData
    ? `${dataPorExtenso(a.data)}, ${a.horaInicio}`
    : `${a.horaInicio} às ${a.horaFim}`;
  return (
    <View style={estilos.item}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${quando}, ${nomeCliente}, ${a.servico}, ${STATUS_VISUAL[a.status].nome}`}
        accessibilityHint="Abre os detalhes do agendamento"
        onPress={onAbrir}
        style={({ pressed }) => [estilos.toque, pressed && estilos.pressionado]}
      >
        <View style={estilos.texto}>
          <Texto variante={comData ? 'rotulo' : 'hora'}>{quando}</Texto>
          <Texto variante="forte" numberOfLines={1}>
            {nomeCliente}
          </Texto>
          <Texto variante="auxiliar" numberOfLines={1}>
            {a.servico}
          </Texto>
          {(sempreComStatus || a.status !== 'confirmado') && <SeloDeStatus status={a.status} />}
        </View>
        <Feather name="chevron-right" size={20} color={cores.cinza} />
      </Pressable>
      {acao ? <View style={estilos.acao}>{acao}</View> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  item: {
    backgroundColor: cores.branco,
    borderRadius: raios.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    overflow: 'hidden',
  },
  toque: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: espacos.m + 2,
    gap: espacos.m,
  },
  pressionado: { backgroundColor: cores.rosaVeu },
  texto: { flex: 1, gap: 2 },
  acao: {
    borderTopWidth: 1,
    borderTopColor: cores.borda,
    paddingHorizontal: espacos.m,
    paddingVertical: espacos.s,
    alignItems: 'flex-start',
  },
});
