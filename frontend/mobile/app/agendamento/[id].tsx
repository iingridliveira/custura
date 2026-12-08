import Feather from '@expo/vector-icons/Feather';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { api } from '@/api/api';
import type { Agendamento, Cliente, Configuracoes, TipoVisita } from '@/api/tipos';
import { useAviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { Campo } from '@/components/Campo';
import { Escolha } from '@/components/Escolha';
import { EstadoCarregando, EstadoErro } from '@/components/Estados';
import { Folha } from '@/components/Folha';
import { SeloDeStatus } from '@/components/SeloDeStatus';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { AcoesDoAgendamento } from '@/features/agendamentos/AcoesDoAgendamento';
import { EscolhaDeHorario } from '@/features/agendamentos/EscolhaDeHorario';
import { formatarTelefone } from '@/features/clientes/filtrar';
import { useCarregar } from '@/hooks/useCarregar';
import { dataPorExtenso, hojeEmFortaleza } from '@/lib/datas';
import { cores, espacos, raios } from '@/tema/tokens';

const ORIGEM = { whatsapp: 'WhatsApp', web: 'Painel Web', mobile: 'Aplicativo' } as const;
const VISITA = { avaliacao: 'Avaliação', execucao: 'Execução' } as const;

export default function DetalhesDoAgendamento() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const avisar = useAviso();
  const [ocupado, setOcupado] = useState(false);
  const [folha, setFolha] = useState<'remarcar' | 'editar' | null>(null);

  const dados = useCarregar(async () => {
    const agendamento = await api.agendamentos.obter(id);
    const [cliente, configuracoes] = await Promise.all([
      api.clientes.obter(agendamento.clienteId).catch(() => null),
      api.agenda.configuracoes(),
    ]);
    return { agendamento, cliente, configuracoes };
  }, [id]);

  async function executar(acao: () => Promise<unknown>, sucesso: string) {
    setOcupado(true);
    try {
      await acao();
      avisar(sucesso);
      setFolha(null);
      await dados.recarregar();
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setOcupado(false);
    }
  }

  if (!dados.dados) {
    return (
      <Tela bordas={[]}>
        {dados.fase === 'erro' ? (
          <EstadoErro erro={dados.erro} onTentarDeNovo={dados.recarregar} />
        ) : (
          <EstadoCarregando />
        )}
      </Tela>
    );
  }

  const { agendamento: a, cliente, configuracoes } = dados.dados;

  return (
    <Tela bordas={[]} atualizando={dados.fase === 'carregando'} onAtualizar={dados.recarregar}>
      <View style={estilos.topo}>
        <SeloDeStatus status={a.status} />
        <Texto variante="display" style={a.status === 'cancelado' && estilos.riscado}>
          {a.horaInicio} às {a.horaFim}
        </Texto>
        <Texto variante="subtitulo" cor={cores.cinza}>
          {dataPorExtenso(a.data, { comAno: true })}
        </Texto>
      </View>

      <CartaoCliente cliente={cliente} />

      <View style={estilos.ficha}>
        <Linha rotulo="Serviço" valor={a.servico} />
        <Linha rotulo="Tipo de visita" valor={VISITA[a.tipoVisita]} />
        <Linha rotulo="Pedido feito por" valor={ORIGEM[a.origem]} />
        <Linha
          rotulo="Descrição da cliente"
          valor={a.descricao || 'A cliente não deixou descrição.'}
          vazio={!a.descricao}
        />
        <Linha
          rotulo="Observações internas"
          valor={a.observacoes || 'Nenhuma anotação ainda.'}
          vazio={!a.observacoes}
          ultima
        />
      </View>

      <AcoesDoAgendamento
        status={a.status}
        ocupado={ocupado}
        onConfirmar={() =>
          executar(() => api.agendamentos.alterarStatus(a.id, 'confirmado'), 'Agendamento confirmado')
        }
        onConcluir={() =>
          executar(() => api.agendamentos.alterarStatus(a.id, 'concluido'), 'Atendimento concluído')
        }
        onCancelar={() => executar(() => api.agendamentos.cancelar(a.id), 'Agendamento cancelado')}
        onRemarcar={() => setFolha('remarcar')}
        onEditar={() => setFolha('editar')}
      />

      <FolhaRemarcar
        visivel={folha === 'remarcar'}
        agendamento={a}
        configuracoes={configuracoes}
        ocupado={ocupado}
        onFechar={() => setFolha(null)}
        onRemarcar={(data, hora) =>
          executar(
            () => api.agendamentos.remarcar(a.id, { data, horaInicio: hora }),
            `Remarcado para ${dataPorExtenso(data)}, às ${hora}`,
          )
        }
      />
      <FolhaEditar
        visivel={folha === 'editar'}
        agendamento={a}
        configuracoes={configuracoes}
        ocupado={ocupado}
        onFechar={() => setFolha(null)}
        onSalvar={(alteracao) =>
          executar(() => api.agendamentos.atualizar(a.id, alteracao), 'Anotações salvas')
        }
      />
    </Tela>
  );
}

function CartaoCliente({ cliente }: { cliente: Cliente | null }) {
  if (!cliente) {
    return (
      <View style={estilos.cliente}>
        <Texto variante="forte">Cliente não encontrada</Texto>
        <Texto variante="auxiliar">O cadastro dessa cliente não existe mais na planilha.</Texto>
      </View>
    );
  }
  const telefone = formatarTelefone(cliente.telefone);
  return (
    <View style={estilos.cliente}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${cliente.nome}, abrir cadastro`}
        onPress={() => router.push(`/cliente/${cliente.id}`)}
        style={estilos.clienteNome}
      >
        <View style={estilos.flex}>
          <Texto variante="subtitulo">{cliente.nome}</Texto>
          <Texto variante="auxiliar">{telefone}</Texto>
        </View>
        <Feather name="chevron-right" size={20} color={cores.cinza} />
      </Pressable>
      <View style={estilos.contato}>
        <Botao
          titulo="Ligar"
          icone="phone"
          variante="secundario"
          onPress={() => Linking.openURL(`tel:${cliente.telefone}`)}
        />
        <Botao
          titulo="WhatsApp"
          icone="message-circle"
          variante="secundario"
          onPress={() => Linking.openURL(`https://wa.me/${cliente.telefone.replace(/\D/g, '')}`)}
        />
      </View>
    </View>
  );
}

function Linha({
  rotulo,
  valor,
  vazio,
  ultima,
}: {
  rotulo: string;
  valor: ReactNode;
  vazio?: boolean;
  ultima?: boolean;
}) {
  return (
    <View style={[estilos.linha, !ultima && estilos.linhaComBorda]}>
      <Texto variante="auxiliar">{rotulo}</Texto>
      <Texto cor={vazio ? cores.cinza : undefined}>{valor}</Texto>
    </View>
  );
}

function FolhaRemarcar({
  visivel,
  agendamento: a,
  configuracoes,
  ocupado,
  onFechar,
  onRemarcar,
}: {
  visivel: boolean;
  agendamento: Agendamento;
  configuracoes: Configuracoes;
  ocupado: boolean;
  onFechar: () => void;
  onRemarcar: (data: string, hora: string) => void;
}) {
  const hoje = hojeEmFortaleza();
  const [data, setData] = useState(a.data >= hoje ? a.data : hoje);
  const [hora, setHora] = useState<string | null>(null);
  return (
    <Folha
      visivel={visivel}
      titulo="Remarcar"
      onFechar={onFechar}
      rodape={
        <Botao
          titulo={hora ? `Remarcar para ${hora}` : 'Escolha um horário'}
          largo
          desabilitado={!hora}
          carregando={ocupado}
          onPress={() => hora && onRemarcar(data, hora)}
        />
      }
    >
      <Texto variante="auxiliar">
        Hoje marcado para {dataPorExtenso(a.data)}, às {a.horaInicio}. A duração continua a mesma.
      </Texto>
      {visivel && (
        <EscolhaDeHorario
          servicoId={a.servicoId}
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
    </Folha>
  );
}

function FolhaEditar({
  visivel,
  agendamento: a,
  configuracoes,
  ocupado,
  onFechar,
  onSalvar,
}: {
  visivel: boolean;
  agendamento: Agendamento;
  configuracoes: Configuracoes;
  ocupado: boolean;
  onFechar: () => void;
  onSalvar: (alteracao: { descricao: string; observacoes: string; tipoVisita: TipoVisita }) => void;
}) {
  const [descricao, setDescricao] = useState(a.descricao);
  const [observacoes, setObservacoes] = useState(a.observacoes);
  const [tipoVisita, setTipoVisita] = useState<TipoVisita>(a.tipoVisita);
  const tipos = Array.from(new Set([a.tipoVisita, ...configuracoes.tiposVisitaDisponiveis]));
  return (
    <Folha
      visivel={visivel}
      titulo="Editar anotações"
      onFechar={onFechar}
      rodape={
        <Botao
          titulo="Salvar anotações"
          largo
          carregando={ocupado}
          onPress={() => onSalvar({ descricao, observacoes, tipoVisita })}
        />
      }
    >
      {tipos.length > 1 && (
        <View style={estilos.grupo}>
          <Texto variante="rotulo">Tipo de visita</Texto>
          <Escolha
            rotulo="Tipo de visita"
            valor={tipoVisita}
            onMudar={setTipoVisita}
            opcoes={tipos.map((t) => ({ valor: t, nome: VISITA[t] }))}
          />
        </View>
      )}
      <Campo
        rotulo="Descrição da cliente"
        value={descricao}
        onChangeText={setDescricao}
        multiline
      />
      <Campo
        rotulo="Observações internas"
        ajuda="Só você vê. Ex.: trazer a peça lavada."
        value={observacoes}
        onChangeText={setObservacoes}
        multiline
      />
    </Folha>
  );
}

const estilos = StyleSheet.create({
  topo: { gap: espacos.s },
  riscado: { textDecorationLine: 'line-through', color: cores.cinza },
  flex: { flex: 1 },
  cliente: {
    backgroundColor: cores.branco,
    borderRadius: raios.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: espacos.l,
    gap: espacos.m,
  },
  clienteNome: { flexDirection: 'row', alignItems: 'center', gap: espacos.s },
  contato: { flexDirection: 'row', gap: espacos.s, flexWrap: 'wrap' },
  ficha: {
    backgroundColor: cores.branco,
    borderRadius: raios.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    paddingHorizontal: espacos.l,
  },
  linha: { paddingVertical: espacos.m, gap: 2 },
  linhaComBorda: { borderBottomWidth: 1, borderBottomColor: cores.borda },
  grupo: { gap: espacos.s },
});
