import Feather from '@expo/vector-icons/Feather';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '@/api/api';
import type { FaixaDeHorario } from '@/api/tipos';
import { useAviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { DialogoDeConfirmacao } from '@/components/DialogoDeConfirmacao';
import { EstadoCarregando, EstadoErro } from '@/components/Estados';
import { Folha } from '@/components/Folha';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { agendamentosForaDasFaixas, descreverSituacao } from '@/features/dia/dia';
import { FormularioDeFaixa } from '@/features/semana/FormularioDeFaixa';
import { descreverFaixa } from '@/features/semana/semana-padrao';
import { useCarregar } from '@/hooks/useCarregar';
import { dataPorExtenso, hojeEmFortaleza } from '@/lib/datas';
import { cores, espacos, raios } from '@/tema/tokens';

const porInicio = (a: FaixaDeHorario, b: FaixaDeHorario) => a.horaInicio.localeCompare(b.horaInicio);

/**
 * "Mudar só este dia" (`/dia/<AAAA-MM-DD>`): monta as faixas da data e salva como
 * horário especial, que substitui a semana padrão só nesse dia.
 */
export default function HorarioDoDia() {
  const { data } = useLocalSearchParams<{ data: string }>();
  const hoje = hojeEmFortaleza();
  const avisar = useAviso();
  const quando = dataPorExtenso(data);

  const dados = useCarregar(async () => {
    const [[dia], agendamentos, clientes] = await Promise.all([
      api.agenda.dias(data, data),
      api.agendamentos.listar({ de: data, ate: data }),
      api.clientes.listar(),
    ]);
    return { dia, agendamentos, nomes: new Map(clientes.map((c) => [c.id, c.nome])) };
  }, [data]);

  // null enquanto ela não mexeu: vale o que a data já tem (especial ou padrão).
  const [editadas, setFaixas] = useState<FaixaDeHorario[] | null>(null);
  const [editando, setEditando] = useState<number | 'nova' | null>(null);
  const [confirmacao, setConfirmacao] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const carregado = dados.dados;
  if (!carregado) {
    return (
      <Tela bordas={['bottom']}>
        <Stack.Screen options={{ title: quando }} />
        {dados.fase === 'erro' ? <EstadoErro erro={dados.erro} onTentarDeNovo={dados.recarregar} /> : <EstadoCarregando />}
      </Tela>
    );
  }
  const { dia, agendamentos, nomes } = carregado;
  const faixas = editadas ?? [...dia.faixas].sort(porInicio);
  const passou = data < hoje;

  function guardarFaixa(faixa: FaixaDeHorario) {
    setErro(null);
    setFaixas(() => {
      const lista = [...faixas];
      if (editando === 'nova' || editando === null) lista.push(faixa);
      else lista[editando] = faixa;
      return lista.sort(porInicio);
    });
    setEditando(null);
  }

  async function gravar(lista: FaixaDeHorario[]) {
    setSalvando(true);
    try {
      await api.agenda.mudarHorariosDoDia(data, lista);
      avisar(`${quando}: horário especial salvo`);
      setConfirmacao(null);
      router.back();
    } catch (e) {
      setConfirmacao(null);
      avisar((e as Error).message, 'erro');
    } finally {
      setSalvando(false);
    }
  }

  function salvar(lista: FaixaDeHorario[]) {
    if (lista.length === 0) {
      setErro('Adicione ao menos uma faixa. Para não atender neste dia, use "Fechar o dia" na Agenda.');
      return;
    }
    const fora = agendamentosForaDasFaixas(agendamentos, data, lista);
    if (fora.length === 0) {
      void gravar(lista);
      return;
    }
    setConfirmacao(
      'Estes agendamentos ficam fora do horário de atendimento. Eles não são cancelados: remarque ou cancele cada um na Agenda.\n\n' +
        fora.map((a) => `• ${nomes.get(a.clienteId) ?? 'Cliente'}: às ${a.horaInicio}`).join('\n'),
    );
  }

  return (
    <Tela bordas={['bottom']}>
      <Stack.Screen options={{ title: quando }} />
      <View style={estilos.corpo}>
        <Texto variante="auxiliar">
          {descreverSituacao(dia)}. As faixas abaixo valem só para {quando}; as outras semanas não mudam.
        </Texto>

        {passou ? (
          <Texto>Esta data já passou: o horário dela não muda mais.</Texto>
        ) : (
          <>
            {faixas.length === 0 ? (
              <View style={estilos.vazio}>
                <Feather name="moon" size={22} color={cores.cinza} />
                <Texto>Nenhuma faixa ainda. Adicione o horário em que vai atender neste dia.</Texto>
              </View>
            ) : (
              <View style={estilos.caixa}>
                {faixas.map((f, i) => (
                  <View key={`${f.horaInicio}-${i}`} style={[estilos.linha, i < faixas.length - 1 && estilos.comBorda]}>
                    <Feather name="clock" size={18} color={cores.rosaProfundo} />
                    <Texto style={estilos.flex}>{descreverFaixa(f)}</Texto>
                    <Botao titulo="Editar" variante="texto" onPress={() => setEditando(i)} />
                    <Botao
                      titulo="Remover"
                      variante="textoPerigo"
                      onPress={() => setFaixas(faixas.filter((_, j) => j !== i))}
                    />
                  </View>
                ))}
              </View>
            )}
            <Botao titulo="Adicionar faixa" icone="plus" variante="secundario" largo onPress={() => setEditando('nova')} />
            {erro && (
              <Texto cor={cores.vinho} accessibilityRole="alert">
                {erro}
              </Texto>
            )}
            <Botao titulo="Salvar este dia" icone="check" largo carregando={salvando && !confirmacao} onPress={() => salvar(faixas)} />
          </>
        )}
      </View>

      <Folha
        visivel={editando !== null}
        titulo={editando === 'nova' ? 'Nova faixa' : 'Editar faixa'}
        onFechar={() => setEditando(null)}
      >
        {editando !== null && (
          <FormularioDeFaixa
            inicial={editando === 'nova' ? undefined : faixas[editando]}
            onSalvar={guardarFaixa}
            onCancelar={() => setEditando(null)}
          />
        )}
      </Folha>

      <DialogoDeConfirmacao
        visivel={!!confirmacao}
        titulo="Salvar mesmo assim?"
        texto={confirmacao ?? ''}
        confirmar="Salvar mesmo assim"
        carregando={salvando}
        onVoltar={() => setConfirmacao(null)}
        onConfirmar={() => gravar(faixas)}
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
