import { Pressable, StyleSheet, View } from 'react-native';
import { cores, espacos, fontes, raios, toqueMinimo } from '@/tema/tokens';
import { Texto } from './Texto';

interface Props<T extends string> {
  rotulo: string;
  opcoes: { valor: T; nome: string }[];
  valor: T;
  onMudar: (valor: T) => void;
}

/** Escolha de uma opção entre poucas (Dia/Semana/Mês, Avaliação/Execução). */
export function Escolha<T extends string>({ rotulo, opcoes, valor, onMudar }: Props<T>) {
  return (
    <View style={estilos.grupo} accessibilityRole="radiogroup" accessibilityLabel={rotulo}>
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            accessibilityRole="radio"
            accessibilityState={{ checked: ativo }}
            accessibilityLabel={o.nome}
            onPress={() => onMudar(o.valor)}
            style={[estilos.opcao, ativo && estilos.ativo]}
          >
            <Texto style={[estilos.texto, ativo && estilos.textoAtivo]}>{o.nome}</Texto>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: {
    flexDirection: 'row',
    backgroundColor: cores.branco,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: raios.controle + 2,
    padding: 3,
    gap: 3,
  },
  opcao: {
    flex: 1,
    minHeight: toqueMinimo - 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: raios.controle,
    paddingHorizontal: espacos.s,
  },
  ativo: { backgroundColor: cores.rosaClaro },
  texto: { fontFamily: fontes.textoMedio, color: cores.cinza },
  textoAtivo: { color: cores.vinho, fontFamily: fontes.textoForte },
});
