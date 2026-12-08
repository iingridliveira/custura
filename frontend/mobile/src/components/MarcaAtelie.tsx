import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { cores, espacos, fontes } from '@/tema/tokens';
import { Texto } from './Texto';

/**
 * Símbolo provisório (SPEC-02, 2.5): uma rosa feita de um único fio em espiral, com caule e
 * folha. Até existir o logotipo definitivo.
 */
export function SimboloRosa({ tamanho = 36 }: { tamanho?: number }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width={tamanho} height={tamanho} viewBox="0 0 40 40">
      {/* Botão: espiral de meias-voltas que crescem, como linha enrolada. */}
      <Path
        d="M20 14 a1.6 1.6 0 0 1 3.2 0 a3.2 3.2 0 0 1 -6.4 0 a4.8 4.8 0 0 1 9.6 0 a6.4 6.4 0 0 1 -12.8 0"
        fill="none"
        stroke={cores.rosa}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      {/* Caule: o fio continua descendo. */}
      <Path
        d="M20 20.4 C 19 26, 21.5 30, 19.5 37"
        fill="none"
        stroke={cores.salviaTinta}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeDasharray="3 2.2"
      />
      <Path
        d="M20.3 28 C 23 25, 27 25.5, 28.5 27.5 C 26 29.8, 22.6 30, 20.3 28 Z"
        fill={cores.salvia}
      />
    </Svg>
    </View>
  );
}

export function MarcaAtelie({ compacta }: { compacta?: boolean }) {
  return (
    <View
      style={estilos.marca}
      accessible
      accessibilityRole="header"
      accessibilityLabel="Ateliê da Dona Rosa"
    >
      <SimboloRosa tamanho={compacta ? 28 : 36} />
      <Texto variante={compacta ? 'rotulo' : 'subtitulo'} style={estilos.nome}>
        Ateliê da Dona Rosa
      </Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  marca: { flexDirection: 'row', alignItems: 'center', gap: espacos.s },
  nome: { fontFamily: fontes.titulo },
});
