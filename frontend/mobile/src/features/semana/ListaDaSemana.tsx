import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View } from 'react-native';
import { Texto } from '@/components/Texto';
import { cores, espacos, raios, toqueMinimo } from '@/tema/tokens';
import { descreverFaixa, type DiaDaSemanaPadrao } from './semana-padrao';

interface Props {
  semana: DiaDaSemanaPadrao[];
  onAbrir: (diaSemana: number) => void;
}

/** Os sete dias da semana padrão; cada um abre a edição das suas faixas. */
export function ListaDaSemana({ semana, onAbrir }: Props) {
  return (
    <View style={estilos.caixa}>
      {semana.map((dia, i) => {
        const fechado = dia.faixas.length === 0;
        const resumo = fechado ? 'Fechado' : dia.faixas.map(descreverFaixa).join(', ');
        return (
          <Pressable
            key={dia.diaSemana}
            accessibilityRole="button"
            accessibilityLabel={`${dia.nome}: ${resumo}`}
            accessibilityHint="Abre os horários deste dia"
            onPress={() => onAbrir(dia.diaSemana)}
            style={({ pressed }) => [
              estilos.linha,
              i < semana.length - 1 && estilos.comBorda,
              pressed && estilos.pressionado,
            ]}
          >
            <Texto variante="forte" style={estilos.dia} cor={fechado ? cores.cinza : undefined}>
              {dia.nome}
            </Texto>
            <View style={estilos.flex}>
              {fechado ? (
                <Texto cor={cores.cinza}>Fechado</Texto>
              ) : (
                dia.faixas.map((f) => <Texto key={f.id}>{descreverFaixa(f)}</Texto>)
              )}
            </View>
            <Feather name="chevron-right" size={20} color={cores.cinza} />
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: {
    backgroundColor: cores.branco,
    borderRadius: raios.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    paddingHorizontal: espacos.l,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacos.m,
    paddingVertical: espacos.m,
    minHeight: toqueMinimo,
  },
  comBorda: { borderBottomWidth: 1, borderBottomColor: cores.borda },
  pressionado: { opacity: 0.6 },
  dia: { width: 84 },
  flex: { flex: 1, gap: 2 },
});
