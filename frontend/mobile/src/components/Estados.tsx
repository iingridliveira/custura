import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { ErroDaApi } from '@/api/cliente-api';
import { cores, espacos } from '@/tema/tokens';
import { Botao } from './Botao';
import { Texto } from './Texto';

export function EstadoCarregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <View style={estilos.centro} accessibilityRole="progressbar" accessibilityLabel={texto}>
      <ActivityIndicator size="large" color={cores.rosaProfundo} />
      <Texto variante="auxiliar">{texto}</Texto>
    </View>
  );
}

interface VazioProps {
  icone: ComponentProps<typeof Feather>['name'];
  titulo: string;
  texto: string;
  acao?: ReactNode;
}

/** Tela vazia é um convite para a próxima ação. */
export function EstadoVazio({ icone, titulo, texto, acao }: VazioProps) {
  return (
    <View style={estilos.centro}>
      <View style={estilos.anel}>
        <Feather name={icone} size={26} color={cores.rosa} />
      </View>
      <Texto variante="subtitulo" style={estilos.textoCentro}>
        {titulo}
      </Texto>
      <Texto variante="auxiliar" style={[estilos.textoCentro, estilos.largura]}>
        {texto}
      </Texto>
      {acao}
    </View>
  );
}

export function EstadoErro({
  erro,
  onTentarDeNovo,
}: {
  erro: ErroDaApi | Error;
  onTentarDeNovo: () => void;
}) {
  const semConexao = 'semConexao' in erro && erro.semConexao;
  return (
    <View style={estilos.centro} accessibilityLiveRegion="polite">
      <View style={[estilos.anel, estilos.anelErro]}>
        <Feather name={semConexao ? 'wifi-off' : 'alert-triangle'} size={26} color={cores.erro} />
      </View>
      <Texto variante="subtitulo" style={estilos.textoCentro}>
        {semConexao ? 'Sem conexão' : 'Não deu para carregar'}
      </Texto>
      <Texto variante="auxiliar" style={[estilos.textoCentro, estilos.largura]}>
        {erro.message}
      </Texto>
      <Botao titulo="Tentar de novo" icone="refresh-cw" variante="secundario" onPress={onTentarDeNovo} />
    </View>
  );
}

const estilos = StyleSheet.create({
  centro: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacos.m,
    paddingVertical: espacos.xxxl,
    paddingHorizontal: espacos.xl,
  },
  anel: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: cores.rosaClaro,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  anelErro: { borderColor: cores.erro, borderStyle: 'solid' },
  textoCentro: { textAlign: 'center' },
  largura: { maxWidth: 320 },
});
