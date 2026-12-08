import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { cores, espacos, fontes, raios, tamanhos, toqueMinimo } from '@/tema/tokens';
import { Texto } from './Texto';

type Variante = 'primario' | 'secundario' | 'texto' | 'perigo' | 'textoPerigo';

interface Props {
  titulo: string;
  onPress: () => void;
  variante?: Variante;
  icone?: ComponentProps<typeof Feather>['name'];
  carregando?: boolean;
  desabilitado?: boolean;
  /** Ocupa a largura toda (padrão em formulários). */
  largo?: boolean;
  dica?: string;
}

const paleta: Record<Variante, { fundo: string; texto: string; borda: string }> = {
  primario: { fundo: cores.rosaProfundo, texto: cores.branco, borda: cores.rosaProfundo },
  secundario: { fundo: cores.branco, texto: cores.vinho, borda: cores.borda },
  texto: { fundo: 'transparent', texto: cores.rosaProfundo, borda: 'transparent' },
  perigo: { fundo: cores.branco, texto: cores.erro, borda: cores.erro },
  textoPerigo: { fundo: 'transparent', texto: cores.erro, borda: 'transparent' },
};

export function Botao({
  titulo,
  onPress,
  variante = 'primario',
  icone,
  carregando,
  desabilitado,
  largo,
  dica,
}: Props) {
  const p = paleta[variante];
  const inativo = desabilitado || carregando;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityHint={dica}
      accessibilityState={{ disabled: !!inativo, busy: !!carregando }}
      disabled={inativo}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.base,
        (variante === 'texto' || variante === 'textoPerigo') && estilos.textoSo,
        largo && estilos.largo,
        { backgroundColor: p.fundo, borderColor: p.borda },
        pressed && estilos.pressionado,
        inativo && estilos.inativo,
      ]}
    >
      <View style={estilos.conteudo}>
        {carregando ? (
          <ActivityIndicator color={p.texto} />
        ) : icone ? (
          <Feather name={icone} size={20} color={p.texto} />
        ) : null}
        <Texto style={[estilos.titulo, { color: p.texto }]}>{titulo}</Texto>
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  base: {
    minHeight: toqueMinimo,
    paddingHorizontal: espacos.l,
    borderRadius: raios.controle,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  textoSo: { paddingHorizontal: espacos.s },
  largo: { alignSelf: 'stretch' },
  conteudo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacos.s,
  },
  titulo: { fontFamily: fontes.textoForte, fontSize: tamanhos.corpo },
  pressionado: { opacity: 0.8 },
  inativo: { opacity: 0.5 },
});
