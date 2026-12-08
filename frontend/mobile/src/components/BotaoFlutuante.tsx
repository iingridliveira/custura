import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet } from 'react-native';
import { cores, espacos, fontes, raios } from '@/tema/tokens';
import { Texto } from './Texto';

/** Ação principal da tela, ao alcance do polegar (canto inferior direito). */
export function BotaoFlutuante({ titulo, onPress }: { titulo: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      onPress={onPress}
      style={({ pressed }) => [estilos.botao, pressed && { opacity: 0.85 }]}
    >
      <Feather name="plus" size={22} color={cores.branco} />
      <Texto cor={cores.branco} style={estilos.texto}>
        {titulo}
      </Texto>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  botao: {
    position: 'absolute',
    right: espacos.l,
    bottom: espacos.l,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacos.s,
    paddingHorizontal: espacos.l + 4,
    borderRadius: raios.pilula,
    backgroundColor: cores.rosaProfundo,
    shadowColor: cores.vinho,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  texto: { fontFamily: fontes.textoForte },
});
