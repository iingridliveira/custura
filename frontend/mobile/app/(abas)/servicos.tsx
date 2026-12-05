import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { api } from '@/api/api';
import type { Servico } from '@/api/tipos';
import { BotaoFlutuante } from '@/components/BotaoFlutuante';
import { EstadoCarregando, EstadoErro, EstadoVazio } from '@/components/Estados';
import { Secao } from '@/components/Secao';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useCarregar } from '@/hooks/useCarregar';
import { duracaoPorExtenso } from '@/lib/datas';
import { cores, espacos, raios } from '@/tema/tokens';

export default function Servicos() {
  const dados = useCarregar(() => api.servicos.listar());
  const ordenados = [...(dados.dados ?? [])].sort((a, b) => a.nome.localeCompare(b.nome));
  const ativos = ordenados.filter((s) => s.ativo);
  const inativos = ordenados.filter((s) => !s.ativo);

  return (
    <Tela
      atualizando={dados.fase === 'carregando' && !!dados.dados}
      onAtualizar={dados.recarregar}
      rodape={<BotaoFlutuante titulo="Novo serviço" onPress={() => router.push('/servico/novo')} />}
      topo={<Texto variante="titulo">Serviços</Texto>}
    >
      {!dados.dados && dados.fase === 'carregando' && <EstadoCarregando />}
      {!dados.dados && dados.fase === 'erro' && (
        <EstadoErro erro={dados.erro} onTentarDeNovo={dados.recarregar} />
      )}
      {dados.dados?.length === 0 && (
        <EstadoVazio
          icone="scissors"
          titulo="Nenhum serviço cadastrado"
          texto="Cadastre o que o ateliê faz e quanto tempo cada serviço leva. A duração define o tamanho do horário na agenda."
        />
      )}
      {ativos.length > 0 && <Lista servicos={ativos} />}
      {inativos.length > 0 && (
        <Secao titulo="Desativados">
          <Texto variante="auxiliar">Não aparecem para novos agendamentos.</Texto>
          <Lista servicos={inativos} />
        </Secao>
      )}
    </Tela>
  );
}

function Lista({ servicos }: { servicos: Servico[] }) {
  return (
    <View style={estilos.lista} accessibilityRole="list">
      {servicos.map((s, i) => (
        <Pressable
          key={s.id}
          accessibilityRole="button"
          accessibilityLabel={`${s.nome}, ${duracaoPorExtenso(s.duracaoEstimada)}${s.ativo ? '' : ', desativado'}`}
          accessibilityHint="Abre para editar"
          onPress={() => router.push(`/servico/${s.id}`)}
          style={({ pressed }) => [
            estilos.item,
            i < servicos.length - 1 && estilos.itemComBorda,
            pressed && { backgroundColor: cores.rosaVeu },
          ]}
        >
          <View style={estilos.flex}>
            <Texto variante="forte" cor={s.ativo ? undefined : cores.cinza}>
              {s.nome}
            </Texto>
            {s.descricao ? (
              <Texto variante="auxiliar" numberOfLines={2}>
                {s.descricao}
              </Texto>
            ) : null}
          </View>
          <View style={estilos.duracao}>
            <Feather name="clock" size={14} color={cores.cinza} />
            <Texto variante="auxiliar">{duracaoPorExtenso(s.duracaoEstimada)}</Texto>
          </View>
        </Pressable>
      ))}
    </View>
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
    padding: espacos.l,
    minHeight: 64,
  },
  itemComBorda: { borderBottomWidth: 1, borderBottomColor: cores.borda },
  flex: { flex: 1, gap: 2 },
  duracao: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
