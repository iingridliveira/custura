import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { cores, espacos } from '@/tema/tokens';

interface Props {
  children: ReactNode;
  /** Conteúdo fixo acima da rolagem (cabeçalho, busca). */
  topo?: ReactNode;
  /** Botão flutuante ou barra fixa abaixo. */
  rodape?: ReactNode;
  atualizando?: boolean;
  onAtualizar?: () => void;
  /** Telas empilhadas já têm cabeçalho do navegador cuidando da área segura de cima. */
  bordas?: Edge[];
}

/** Contêiner padrão: fundo creme, área segura, rolagem e "puxar para atualizar". */
export function Tela({
  children,
  topo,
  rodape,
  atualizando = false,
  onAtualizar,
  bordas = ['top'],
}: Props) {
  return (
    <SafeAreaView style={estilos.fundo} edges={bordas}>
      {topo ? <View style={estilos.topo}>{topo}</View> : null}
      <ScrollView
        contentContainerStyle={estilos.conteudo}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onAtualizar ? (
            <RefreshControl
              refreshing={atualizando}
              onRefresh={onAtualizar}
              tintColor={cores.rosaProfundo}
              colors={[cores.rosaProfundo]}
            />
          ) : undefined
        }
      >
        <View style={estilos.coluna}>{children}</View>
      </ScrollView>
      {rodape}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: cores.creme },
  topo: { paddingHorizontal: espacos.l, paddingTop: espacos.m, gap: espacos.m },
  conteudo: { paddingHorizontal: espacos.l, paddingTop: espacos.l, paddingBottom: 120 },
  coluna: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: espacos.xl },
});
