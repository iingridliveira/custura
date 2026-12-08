import Feather from '@expo/vector-icons/Feather';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cores, espacos, raios } from '@/tema/tokens';
import { Texto } from './Texto';

type Tipo = 'sucesso' | 'erro';
type Avisar = (mensagem: string, tipo?: Tipo) => void;

const ContextoAviso = createContext<Avisar>(() => {});

/** Feedback depois de salvar, editar ou cancelar (SPEC-02, seção 5). */
export function useAviso(): Avisar {
  return useContext(ContextoAviso);
}

export function ProvedorDeAviso({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<{ mensagem: string; tipo: Tipo } | null>(null);
  const [opacidade] = useState(() => new Animated.Value(0));
  const margens = useSafeAreaInsets();

  const avisar = useCallback<Avisar>((mensagem, tipo = 'sucesso') => {
    setAviso({ mensagem, tipo });
    AccessibilityInfo.announceForAccessibility(mensagem);
  }, []);

  useEffect(() => {
    if (!aviso) return;
    Animated.timing(opacidade, { toValue: 1, duration: 160, useNativeDriver: true }).start();
    const t = setTimeout(() => {
      Animated.timing(opacidade, { toValue: 0, duration: 200, useNativeDriver: true }).start(
        () => setAviso(null),
      );
    }, 3200);
    return () => clearTimeout(t);
  }, [aviso, opacidade]);

  return (
    <ContextoAviso.Provider value={avisar}>
      {children}
      {aviso && (
        <Animated.View
          pointerEvents="none"
          style={[estilos.camada, { opacity: opacidade, top: margens.top + espacos.s }]}
        >
          <View
            style={[estilos.aviso, aviso.tipo === 'erro' && estilos.avisoErro]}
            accessibilityLiveRegion="polite"
          >
            <Feather
              name={aviso.tipo === 'erro' ? 'alert-circle' : 'check'}
              size={18}
              color={cores.branco}
            />
            <Texto cor={cores.branco} style={estilos.texto}>
              {aviso.mensagem}
            </Texto>
          </View>
        </Animated.View>
      )}
    </ContextoAviso.Provider>
  );
}

const estilos = StyleSheet.create({
  camada: { position: 'absolute', left: espacos.l, right: espacos.l, alignItems: 'center' },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacos.s,
    backgroundColor: cores.vinho,
    borderRadius: raios.controle,
    paddingVertical: espacos.m,
    paddingHorizontal: espacos.l,
    maxWidth: 480,
  },
  avisoErro: { backgroundColor: cores.erro },
  texto: { flexShrink: 1 },
});
