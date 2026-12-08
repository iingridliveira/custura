import Feather from '@expo/vector-icons/Feather';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cores, espacos, raios, toqueMinimo } from '@/tema/tokens';
import { Texto } from './Texto';

interface Props {
  visivel: boolean;
  titulo: string;
  onFechar: () => void;
  children: ReactNode;
  rodape?: ReactNode;
}

/** Painel que sobe de baixo para uma tarefa curta (remarcar, editar anotações). */
export function Folha({ visivel, titulo, onFechar, children, rodape }: Props) {
  const margens = useSafeAreaInsets();
  return (
    <Modal visible={visivel} animationType="slide" transparent onRequestClose={onFechar}>
      <View style={estilos.veu}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[estilos.folha, { paddingBottom: margens.bottom + espacos.l }]}
          accessibilityViewIsModal
        >
          <View style={estilos.cabeca}>
            <Texto variante="subtitulo" accessibilityRole="header" style={estilos.titulo}>
              {titulo}
            </Texto>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar"
              onPress={onFechar}
              style={estilos.fechar}
            >
              <Feather name="x" size={24} color={cores.vinho} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={estilos.corpo} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {rodape ? <View style={estilos.rodape}>{rodape}</View> : null}
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  veu: { flex: 1, backgroundColor: 'rgba(74, 38, 50, 0.45)', justifyContent: 'flex-end' },
  folha: {
    backgroundColor: cores.creme,
    borderTopLeftRadius: raios.superficie + 8,
    borderTopRightRadius: raios.superficie + 8,
    maxHeight: '92%',
    paddingTop: espacos.m,
  },
  cabeca: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: espacos.xl,
    paddingRight: espacos.s,
  },
  titulo: { flex: 1 },
  fechar: {
    width: toqueMinimo,
    height: toqueMinimo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corpo: { paddingHorizontal: espacos.xl, paddingVertical: espacos.m, gap: espacos.l },
  rodape: { paddingHorizontal: espacos.xl, paddingTop: espacos.s },
});
