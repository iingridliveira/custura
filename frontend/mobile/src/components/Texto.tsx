import { StyleSheet, Text, type TextProps } from 'react-native';
import { cores, fontes, tamanhos } from '@/tema/tokens';

type Variante =
  | 'display'
  | 'titulo'
  | 'subtitulo'
  | 'corpo'
  | 'forte'
  | 'rotulo'
  | 'auxiliar'
  | 'hora';

interface Props extends TextProps {
  variante?: Variante;
  cor?: string;
}

/** Texto com a escala tipográfica do ateliê. Respeita o tamanho de fonte do aparelho. */
export function Texto({ variante = 'corpo', cor, style, ...resto }: Props) {
  return (
    <Text
      {...resto}
      accessibilityRole={
        variante === 'display' || variante === 'titulo' ? 'header' : resto.accessibilityRole
      }
      style={[estilos[variante], cor ? { color: cor } : null, style]}
    />
  );
}

const estilos = StyleSheet.create({
  display: {
    fontFamily: fontes.titulo,
    fontSize: tamanhos.display,
    lineHeight: 40,
    color: cores.vinho,
  },
  titulo: {
    fontFamily: fontes.titulo,
    fontSize: tamanhos.titulo,
    lineHeight: 34,
    color: cores.vinho,
  },
  subtitulo: {
    fontFamily: fontes.tituloMedio,
    fontSize: tamanhos.subtitulo,
    lineHeight: 28,
    color: cores.vinho,
  },
  corpo: {
    fontFamily: fontes.texto,
    fontSize: tamanhos.corpo,
    lineHeight: 24,
    color: cores.vinho,
  },
  forte: {
    fontFamily: fontes.textoForte,
    fontSize: tamanhos.corpo,
    lineHeight: 24,
    color: cores.vinho,
  },
  rotulo: {
    fontFamily: fontes.textoMedio,
    fontSize: tamanhos.corpo,
    lineHeight: 22,
    color: cores.vinho,
  },
  auxiliar: {
    fontFamily: fontes.texto,
    fontSize: tamanhos.auxiliar,
    lineHeight: 20,
    color: cores.cinza,
  },
  hora: {
    fontFamily: fontes.textoForte,
    fontSize: tamanhos.destaque,
    lineHeight: 24,
    color: cores.vinho,
    fontVariant: ['tabular-nums'],
  },
});
