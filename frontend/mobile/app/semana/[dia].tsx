import Feather from '@expo/vector-icons/Feather';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '@/api/api';
import type { Agendamento, Expediente } from '@/api/tipos';
import { useAviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { DialogoDeConfirmacao } from '@/components/DialogoDeConfirmacao';
import { EstadoCarregando, EstadoErro } from '@/components/Estados';
import { Folha } from '@/components/Folha';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { FormularioDeFaixa } from '@/features/semana/FormularioDeFaixa';
import {
  agendamentosForaDoHorario,
  descreverFaixa,
  NOMES_DOS_DIAS,
  type Faixa,
} from '@/features/semana/semana-padrao';
import { useCarregar } from '@/hooks/useCarregar';
import { datasQueNaoSeguemOPadrao, janelasDeConsulta } from '@/features/dia/dia';
import { dataPorExtenso, diaDaSemana, hojeEmFortaleza } from '@/lib/datas';
import { cores, espacos, raios } from '@/tema/tokens';

interface Confirmacao {
  titulo: string;
  texto: string;
  confirmar: string;
  perigoso?: boolean;
  executar: () => Promise<unknown>;
  sucesso: string;
}

/** Faixas de atendimento de um dia da semana padrão (`/semana/<0 a 6>`). */
export default function DiaDaSemanaPadrao() {
  const { dia } = useLocalSearchParams<{ dia: string }>();
  const diaSemana = Number(dia);
  const nome = NOMES_DOS_DIAS[diaSemana] ?? 'Dia';
  const hoje = hojeEmFortaleza();
  const avisar = useAviso();

  const [editando, setEditando] = useState<Expediente | 'nova' | null>(null);
  const [confirmacao, setConfirmacao] = useState<Confirmacao | null>(null);
  const [salvando, setSalvando] = useState(false);

  const dados = useCarregar(async () => {
    const [expedientes, agendamentos, clientes] = await Promise.all([
      api.agenda.expedientes(),
      api.agendamentos.listar({ de: hoje }),
      api.clientes.listar(),
    ]);
    // Só importam as datas dos agendamentos ativos deste dia da semana.
    const datas = agendamentos
      .filter((a) => a.data >= hoje && diaDaSemana(a.data) === diaSemana && a.status !== 'cancelado')
      .map((a) => a.data)
      .sort();
    const dias = datas.length
      ? (await Promise.all(janelasDeConsulta(hoje, datas[datas.length - 1]).map(([de, ate]) => api.agenda.dias(de, ate)))).flat()
      : [];
    return {
      foraDoPadrao: datasQueNaoSeguemOPadrao(dias),
      faixas: expedientes
        .filter((e) => e.ativo && e.diaSemana === diaSemana)
        .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio)),
      agendamentos,
      nomes: new Map(clientes.map((c) => [c.id, c.nome])),
    };
  }, [diaSemana]);

  if (!dados.dados) {
    return (
      <Tela bordas={['bottom']}>
        <Stack.Screen options={{ title: nome }} />
        {dados.fase === 'erro' ? (
          <EstadoErro erro={dados.erro} onTentarDeNovo={dados.recarregar} />
        ) : (
          <EstadoCarregando />
        )}
      </Tela>
    );
  }
  const { faixas, agendamentos, nomes, foraDoPadrao } = dados.dados;

  /** Agendamentos que hoje cabem no horário e deixariam de caber com as faixas novas. */
  function afetados(novas: Faixa[]): Agendamento[] {
    const jaFora = new Set(
      agendamentosForaDoHorario(agendamentos, diaSemana, faixas, hoje, foraDoPadrao).map((a) => a.id),
    );
    return agendamentosForaDoHorario(agendamentos, diaSemana, novas, hoje, foraDoPadrao).filter(
      (a) => !jaFora.has(a.id),
    );
  }

  function listar(lista: Agendamento[]): string {
    return lista
      .map((a) => `• ${nomes.get(a.clienteId) ?? 'Cliente'}: ${dataPorExtenso(a.data)}, às ${a.horaInicio}`)
      .join('\n');
  }

  const AVISO =
    'Estes agendamentos ficam fora do horário de atendimento. Eles não são cancelados: remarque ou cancele cada um na Agenda.';

  async function executar(acao: () => Promise<unknown>, sucesso: string) {
    setSalvando(true);
    try {
      await acao();
      avisar(sucesso);
      setEditando(null);
      setConfirmacao(null);
      await dados.recarregar();
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setSalvando(false);
    }
  }

  function salvarFaixa(faixa: Faixa) {
    const atual = editando === 'nova' ? null : editando;
    const corpo = { diaSemana, ...faixa };
    const acao = () =>
      atual ? api.agenda.atualizarExpediente(atual.id, corpo) : api.agenda.criarExpediente(corpo);
    const novas = [...faixas.filter((f) => f.id !== atual?.id), faixa];
    const fora = afetados(novas);
    if (fora.length === 0) {
      void executar(acao, 'Horário salvo');
      return;
    }
    setEditando(null);
    setConfirmacao({
      titulo: 'Salvar mesmo assim?',
      texto: `${AVISO}\n\n${listar(fora)}`,
      confirmar: 'Salvar mesmo assim',
      executar: acao,
      sucesso: 'Horário salvo',
    });
  }

  function pedirRemocao(faixa: Expediente) {
    const fora = afetados(faixas.filter((f) => f.id !== faixa.id));
    setConfirmacao({
      titulo: 'Remover esta faixa?',
      texto:
        `${descreverFaixa(faixa)} deixa de ser horário de atendimento em toda ${nome.toLowerCase()}.` +
        (fora.length ? `\n\n${AVISO}\n\n${listar(fora)}` : ''),
      confirmar: 'Remover faixa',
      perigoso: true,
      executar: () => api.agenda.removerExpediente(faixa.id),
      sucesso: 'Faixa removida',
    });
  }

  function pedirFechamento() {
    const fora = afetados([]);
    setConfirmacao({
      titulo: `Fechar ${nome.toLowerCase()}?`,
      texto:
        `Nenhuma ${nome.toLowerCase()} vai oferecer horários.` +
        (fora.length ? `\n\n${AVISO}\n\n${listar(fora)}` : ''),
      confirmar: 'Fechar o dia',
      perigoso: true,
      executar: async () => {
        for (const f of faixas) await api.agenda.removerExpediente(f.id);
      },
      sucesso: `${nome} fechada`,
    });
  }

  return (
    <Tela bordas={['bottom']} atualizando={dados.fase === 'carregando'} onAtualizar={dados.recarregar}>
      <Stack.Screen options={{ title: nome }} />
      <View style={estilos.corpo}>
        <Texto variante="auxiliar">
          Vale para toda {nome.toLowerCase()}. Para mudar uma data só, use a Agenda.
        </Texto>

        {faixas.length === 0 ? (
          <View style={estilos.vazio}>
            <Feather name="moon" size={22} color={cores.cinza} />
            <Texto>Fechado. Nenhuma {nome.toLowerCase()} oferece horários.</Texto>
          </View>
        ) : (
          <View style={estilos.caixa}>
            {faixas.map((f, i) => (
              <View key={f.id} style={[estilos.linha, i < faixas.length - 1 && estilos.comBorda]}>
                <Feather name="clock" size={18} color={cores.rosaProfundo} />
                <Texto style={estilos.flex}>{descreverFaixa(f)}</Texto>
                <Botao titulo="Editar" variante="texto" onPress={() => setEditando(f)} />
                <Botao titulo="Remover" variante="textoPerigo" onPress={() => pedirRemocao(f)} />
              </View>
            ))}
          </View>
        )}

        <Botao
          titulo={faixas.length === 0 ? 'Abrir com uma faixa' : 'Adicionar faixa'}
          icone="plus"
          variante={faixas.length === 0 ? 'primario' : 'secundario'}
          largo
          onPress={() => setEditando('nova')}
        />
        {faixas.length > 0 && (
          <Botao titulo="Fechar o dia" icone="slash" variante="textoPerigo" onPress={pedirFechamento} />
        )}
      </View>

      <Folha
        visivel={editando !== null}
        titulo={editando === 'nova' ? `Nova faixa · ${nome}` : `Editar faixa · ${nome}`}
        onFechar={() => setEditando(null)}
      >
        {editando !== null && (
          <FormularioDeFaixa
            inicial={editando === 'nova' ? undefined : editando}
            salvando={salvando}
            onSalvar={salvarFaixa}
            onCancelar={() => setEditando(null)}
          />
        )}
      </Folha>

      <DialogoDeConfirmacao
        visivel={!!confirmacao}
        titulo={confirmacao?.titulo ?? ''}
        texto={confirmacao?.texto ?? ''}
        confirmar={confirmacao?.confirmar ?? ''}
        perigoso={confirmacao?.perigoso}
        carregando={salvando}
        onVoltar={() => setConfirmacao(null)}
        onConfirmar={() => confirmacao && executar(confirmacao.executar, confirmacao.sucesso)}
      />
    </Tela>
  );
}

const estilos = StyleSheet.create({
  corpo: { gap: espacos.l },
  caixa: {
    backgroundColor: cores.branco,
    borderRadius: raios.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    paddingHorizontal: espacos.l,
  },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espacos.s, paddingVertical: espacos.s },
  comBorda: { borderBottomWidth: 1, borderBottomColor: cores.borda },
  flex: { flex: 1 },
  vazio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacos.m,
    padding: espacos.l,
    borderRadius: raios.superficie,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: cores.borda,
  },
});
