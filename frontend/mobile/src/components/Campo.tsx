import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { cores, espacos, fontes, raios, tamanhos, toqueMinimo } from '@/tema/tokens';
import { Texto } from './Texto';

interface Props extends TextInputProps {
  rotulo: string;
  ajuda?: string;
  erro?: string;
}

/** Campo com rótulo visível, ajuda e mensagem de erro logo abaixo. */
export function Campo({ rotulo, ajuda, erro, multiline, style, ...resto }: Props) {
  const [focado, setFocado] = useState(false);
  return (
    <View style={estilos.grupo}>
      <Texto variante="rotulo">{rotulo}</Texto>
      <TextInput
        accessibilityLabel={rotulo}
        accessibilityHint={erro ?? ajuda}
        placeholderTextColor={cores.cinza}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        {...resto}
        onFocus={(e) => {
          setFocado(true);
          resto.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocado(false);
          resto.onBlur?.(e);
        }}
        style={[
          estilos.entrada,
          multiline && estilos.multilinha,
          focado && estilos.focado,
          erro ? estilos.comErro : null,
          style,
        ]}
      />
      {erro ? (
        <View style={estilos.linhaErro} accessibilityLiveRegion="polite">
          <Feather name="alert-circle" size={16} color={cores.erro} />
          <Texto variante="auxiliar" cor={cores.erro} style={estilos.textoErro}>
            {erro}
          </Texto>
        </View>
      ) : ajuda ? (
        <Texto variante="auxiliar">{ajuda}</Texto>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: { gap: espacos.xs + 2 },
  entrada: {
    minHeight: toqueMinimo + 4,
    borderWidth: 1.5,
    borderColor: cores.borda,
    borderRadius: raios.controle,
    backgroundColor: cores.branco,
    paddingHorizontal: espacos.m + 2,
    paddingVertical: espacos.m,
    fontFamily: fontes.texto,
    fontSize: tamanhos.destaque,
    color: cores.vinho,
  },
  multilinha: { minHeight: 110 },
  focado: { borderColor: cores.rosaProfundo },
  comErro: { borderColor: cores.erro },
  linhaErro: { flexDirection: 'row', alignItems: 'center', gap: espacos.xs + 2 },
  textoErro: { flex: 1 },
});
