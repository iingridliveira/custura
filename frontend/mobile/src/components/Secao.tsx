import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { espacos } from '@/tema/tokens';
import { Texto } from './Texto';

/** Bloco de conteúdo com título; `acao` fica à direita do título (ex.: "Ver agenda"). */
export function Secao({
  titulo,
  acao,
  children,
}: {
  titulo: string;
  acao?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View style={estilos.secao}>
      <View style={estilos.cabeca}>
        <Texto variante="subtitulo" accessibilityRole="header" style={estilos.titulo}>
          {titulo}
        </Texto>
        {acao}
      </View>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  secao: { gap: espacos.m },
  cabeca: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titulo: { flexShrink: 1 },
});
