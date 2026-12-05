import Feather from '@expo/vector-icons/Feather';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { api } from '@/api/api';
import type { Cliente, Servico, TipoVisita } from '@/api/tipos';
import { useAviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { Campo } from '@/components/Campo';
import { Escolha } from '@/components/Escolha';
import { EstadoCarregando, EstadoErro, EstadoVazio } from '@/components/Estados';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { EscolhaDeHorario } from '@/features/agendamentos/EscolhaDeHorario';
import { filtrarClientes, formatarTelefone } from '@/features/clientes/filtrar';
import { useCarregar } from '@/hooks/useCarregar';
import { dataPorExtenso, duracaoPorExtenso, hojeEmFortaleza } from '@/lib/datas';
import { cores, espacos, raios } from '@/tema/tokens';

const ETAPAS = ['Cliente', 'Serviço', 'Horário', 'Detalhes'] as const;
const VISITA = { avaliacao: 'Avaliação', execucao: 'Execução' } as const;

export default function NovoAgendamento() {
  const params = useLocalSearchParams<{ data?: string; clienteId?: string }>();
  const hoje = hojeEmFortaleza();
  const avisar = useAviso();

  const base = useCarregar(async () => {
    const [clientes, servicos, configuracoes] = await Promise.all([
      api.clientes.listar(),
      api.servicos.listar(),
      api.agenda.configuracoes(),
    ]);
    return { clientes: clientes.filter((c) => c.ativo), servicos: servicos.filter((s) => s.ativo), configuracoes };
  });

  const [etapa, setEtapa] = useState(params.clienteId ? 1 : 0);
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [servico, setServico] = useState<Servico | null>(null);
  const [data, setData] = useState(params.data && params.data >= hoje ? params.data : hoje);
  const [hora, setHora] = useState<string | null>(null);
  const [tipoVisita, setTipoVisita] = useState<TipoVisita | null>(null);
  const [descricao, setDescricao] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [busca, setBusca] = useState('');
  const [salvando, setSalvando] = useState(false);

  if (!base.dados) {
    return (
      <Tela bordas={[]}>
        {base.fase === 'erro' ? (
          <EstadoErro erro={base.erro} onTentarDeNovo={base.recarregar} />
        ) : (
          <EstadoCarregando />
        )}
      </Tela>
    );
  }
  const { clientes, servicos, configuracoes } = base.dados;
  const clienteEscolhido =
    cliente ?? (params.clienteId ? clientes.find((c) => c.id === params.clienteId) ?? null : null);
  const tipos = configuracoes.tiposVisitaDisponiveis;
  const tipo = tipoVisita ?? tipos[0] ?? null;

  async function agendar() {
    if (!clienteEscolhido || !servico || !hora || !tipo) return;
    setSalvando(true);
    try {
      const criado = await api.agendamentos.criar({
        clienteId: clienteEscolhido.id,
        servicoId: servico.id,
        data,
        horaInicio: hora,
        tipoVisita: tipo,
        descricao,
        observacoes,
      });
      avisar(`Agendado para ${dataPorExtenso(data)}, às ${hora}`);
      router.replace(`/agendamento/${criado.id}`);
    } catch (e) {
      avisar((e as Error).message, 'erro');
      // Se o horário foi ocupado nesse meio-tempo, volta para escolher outro.
      setHora(null);
      setEtapa(2);
    } finally {
      setSalvando(false);
    }
  }

  const podeAvancar =
    (etapa === 0 && clienteEscolhido) ||
    (etapa === 1 && servico) ||
    (etapa === 2 && hora) ||
    etapa === 3;

  return (
    <Tela
      bordas={['bottom']}
      topo={<Progresso etapa={etapa} onVoltarPara={(i) => i < etapa && setEtapa(i)} />}
      rodape={
        <View style={estilos.rodape}>
          {etapa > 0 && (
            <View style={estilos.flex}>
              <Botao titulo="Voltar" variante="secundario" largo onPress={() => setEtapa(etapa - 1)} />
            </View>
          )}
          <View style={estilos.flex2}>
            {etapa < 3 ? (
              <Botao
                titulo="Continuar"
                largo
                desabilitado={!podeAvancar}
                onPress={() => setEtapa(etapa + 1)}
              />
            ) : (
              <Botao
                titulo="Agendar"
                icone="check"
                largo
                carregando={salvando}
                desabilitado={!tipo}
                onPress={agendar}
              />
            )}
          </View>
        </View>
      }
    >
      {etapa === 0 && (
        <>
          <Campo
            rotulo="Buscar cliente"
            placeholder="Nome ou telefone"
            value={busca}
            onChangeText={setBusca}
            autoCorrect={false}
          />
          {clientes.length === 0 ? (
            <EstadoVazio
              icone="users"
              titulo="Nenhuma cliente cadastrada"
              texto="Cadastre a cliente primeiro; depois volte para marcar o horário."
              acao={<Botao titulo="Cadastrar cliente" icone="user-plus" onPress={() => router.push('/cliente/novo')} />}
            />
          ) : (
            <View style={estilos.lista}>
              {filtrarClientes(clientes, busca).map((c) => (
                <Opcao
                  key={c.id}
                  titulo={c.nome}
                  detalhe={formatarTelefone(c.telefone)}
                  escolhida={clienteEscolhido?.id === c.id}
                  onPress={() => {
                    setCliente(c);
                    setEtapa(1);
                  }}
                />
              ))}
              <Botao
                titulo="Cadastrar nova cliente"
                icone="user-plus"
                variante="texto"
                onPress={() => router.push('/cliente/novo')}
              />
            </View>
          )}
        </>
      )}

      {etapa === 1 &&
        (servicos.length === 0 ? (
          <EstadoVazio
            icone="scissors"
            titulo="Nenhum serviço ativo"
            texto="Cadastre os serviços do ateliê na aba Serviços para poder marcar horários."
          />
        ) : (
          <View style={estilos.lista}>
            {servicos.map((s) => (
              <Opcao
                key={s.id}
                titulo={s.nome}
                detalhe={`${duracaoPorExtenso(s.duracaoEstimada)}${s.descricao ? `. ${s.descricao}` : ''}`}
                escolhida={servico?.id === s.id}
                onPress={() => {
                  setServico(s);
                  setHora(null);
                  setEtapa(2);
                }}
              />
            ))}
          </View>
        ))}

      {etapa === 2 && servico && (
        <EscolhaDeHorario
          servicoId={servico.id}
          hoje={hoje}
          dias={configuracoes.diasMaximosFuturo}
          data={data}
          hora={hora}
          onMudar={(d, h) => {
            setData(d);
            setHora(h);
          }}
        />
      )}

      {etapa === 3 && clienteEscolhido && servico && hora && (
        <>
          <View style={estilos.resumo}>
            <Texto variante="subtitulo">{clienteEscolhido.nome}</Texto>
            <Texto>{servico.nome}</Texto>
            <Texto variante="forte">
              {dataPorExtenso(data)}, das {hora} por {duracaoPorExtenso(servico.duracaoEstimada)}
            </Texto>
          </View>
          {tipos.length > 1 && tipo && (
            <View style={estilos.grupo}>
              <Texto variante="rotulo">Tipo de visita</Texto>
              <Escolha
                rotulo="Tipo de visita"
                valor={tipo}
                onMudar={setTipoVisita}
                opcoes={tipos.map((t) => ({ valor: t, nome: VISITA[t] }))}
              />
            </View>
          )}
          {tipos.length === 0 && (
            <Texto cor={cores.erro}>
              Nenhum tipo de visita está sendo aceito agora. Ajuste isso nas configurações da agenda.
            </Texto>
          )}
          <Campo
            rotulo="Descrição (opcional)"
            placeholder="Ex.: duas calças jeans para fazer a barra"
            value={descricao}
            onChangeText={setDescricao}
            multiline
          />
          <Campo
            rotulo="Observações internas (opcional)"
            value={observacoes}
            onChangeText={setObservacoes}
            multiline
          />
        </>
      )}
    </Tela>
  );
}

/** Etapas do formulário: aqui a numeração é real, é uma sequência. */
function Progresso({ etapa, onVoltarPara }: { etapa: number; onVoltarPara: (i: number) => void }) {
  return (
    <View style={estilos.progresso} accessibilityLabel={`Etapa ${etapa + 1} de 4: ${ETAPAS[etapa]}`}>
      {ETAPAS.map((nome, i) => {
        const feita = i < etapa;
        const atual = i === etapa;
        return (
          <Pressable
            key={nome}
            disabled={!feita}
            onPress={() => onVoltarPara(i)}
            accessibilityRole="button"
            accessibilityLabel={`Voltar para ${nome}`}
            accessibilityElementsHidden={!feita}
            style={estilos.passo}
          >
            <View style={[estilos.barra, (feita || atual) && estilos.barraAtiva]} />
            <Texto
              variante="auxiliar"
              cor={atual ? cores.vinho : cores.cinza}
              numberOfLines={1}
            >
              {i + 1}. {nome}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}

function Opcao({
  titulo,
  detalhe,
  escolhida,
  onPress,
}: {
  titulo: string;
  detalhe: string;
  escolhida: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: escolhida }}
      accessibilityLabel={`${titulo}, ${detalhe}`}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.opcao,
        escolhida && estilos.opcaoEscolhida,
        pressed && { backgroundColor: cores.rosaVeu },
      ]}
    >
      <View style={estilos.flex}>
        <Texto variante="forte">{titulo}</Texto>
        <Texto variante="auxiliar">{detalhe}</Texto>
      </View>
      {escolhida ? (
        <Feather name="check-circle" size={22} color={cores.rosaProfundo} />
      ) : (
        <Feather name="chevron-right" size={20} color={cores.cinza} />
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  flex2: { flex: 2 },
  rodape: {
    flexDirection: 'row',
    gap: espacos.s,
    padding: espacos.l,
    borderTopWidth: 1,
    borderTopColor: cores.borda,
    backgroundColor: cores.creme,
  },
  progresso: { flexDirection: 'row', gap: 6 },
  passo: { flex: 1, gap: 4 },
  barra: { height: 4, borderRadius: 2, backgroundColor: cores.borda },
  barraAtiva: { backgroundColor: cores.rosa },
  lista: { gap: espacos.s },
  opcao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacos.m,
    padding: espacos.m + 2,
    minHeight: 64,
    borderRadius: raios.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    backgroundColor: cores.branco,
  },
  opcaoEscolhida: { borderColor: cores.rosaProfundo, borderWidth: 1.5 },
  resumo: {
    backgroundColor: cores.branco,
    borderRadius: raios.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: espacos.l,
    gap: 2,
  },
  grupo: { gap: espacos.s },
});
