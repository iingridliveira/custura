import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { api } from '@/api/api';
import { BotaoFlutuante } from '@/components/BotaoFlutuante';
import { Campo } from '@/components/Campo';
import { EstadoCarregando, EstadoErro, EstadoVazio } from '@/components/Estados';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { filtrarClientes, formatarTelefone } from '@/features/clientes/filtrar';
import { useCarregar } from '@/hooks/useCarregar';
import { cores, espacos, raios } from '@/tema/tokens';

export default function Clientes() {
  const dados = useCarregar(() => api.clientes.listar());
  const [busca, setBusca] = useState('');
  const lista = dados.dados ? filtrarClientes(dados.dados, busca) : [];

  return (
    <Tela
      atualizando={dados.fase === 'carregando' && !!dados.dados}
      onAtualizar={dados.recarregar}
      rodape={<BotaoFlutuante titulo="Nova cliente" onPress={() => router.push('/cliente/novo')} />}
      topo={
        <>
          <Texto variante="titulo">Clientes</Texto>
          {!!dados.dados?.length && (
            <Campo
              rotulo="Buscar"
              placeholder="Nome ou telefone"
              value={busca}
              onChangeText={setBusca}
              autoCorrect={false}
              returnKeyType="search"
            />
          )}
        </>
      }
    >
      {!dados.dados && dados.fase === 'carregando' && <EstadoCarregando />}
      {!dados.dados && dados.fase === 'erro' && (
        <EstadoErro erro={dados.erro} onTentarDeNovo={dados.recarregar} />
      )}
      {dados.dados?.length === 0 && (
        <EstadoVazio
          icone="users"
          titulo="Nenhuma cliente ainda"
          texto="As clientes que escrevem pelo WhatsApp entram aqui sozinhas. Você também pode cadastrar à mão em Nova cliente."
        />
      )}
      {!!dados.dados?.length && lista.length === 0 && (
        <EstadoVazio
          icone="search"
          titulo="Ninguém com esse nome ou telefone"
          texto="Confira a grafia ou busque só pelos últimos números do telefone."
        />
      )}
      {lista.length > 0 && (
        <View style={estilos.lista} accessibilityRole="list">
          {lista.map((c, i) => (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              accessibilityLabel={`${c.nome}, ${formatarTelefone(c.telefone)}${c.ativo ? '' : ', inativa'}`}
              onPress={() => router.push(`/cliente/${c.id}`)}
              style={({ pressed }) => [
                estilos.item,
                i < lista.length - 1 && estilos.itemComBorda,
                pressed && { backgroundColor: cores.rosaVeu },
              ]}
            >
              <View style={estilos.inicial}>
                <Texto variante="forte" cor={cores.rosaProfundo}>
                  {c.nome.trim().charAt(0).toUpperCase()}
                </Texto>
              </View>
              <View style={estilos.flex}>
                <Texto variante="forte" cor={c.ativo ? undefined : cores.cinza} numberOfLines={1}>
                  {c.nome}
                </Texto>
                <Texto variante="auxiliar">
                  {formatarTelefone(c.telefone)}
                  {c.ativo ? '' : ' (inativa)'}
                </Texto>
              </View>
              <Feather name="chevron-right" size={20} color={cores.cinza} />
            </Pressable>
          ))}
        </View>
      )}
    </Tela>
  );
}

const estilos = StyleSheet.create({
  lista: {
    backgroundColor: cores.branco,
    borderRadius: raios.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    overflow: 'hidden',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacos.m,
    paddingHorizontal: espacos.l,
    paddingVertical: espacos.m,
    minHeight: 64,
  },
  itemComBorda: { borderBottomWidth: 1, borderBottomColor: cores.borda },
  inicial: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: cores.rosaClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
});
