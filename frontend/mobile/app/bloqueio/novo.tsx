import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '@/api/api';
import type { Agendamento, NovoBloqueio as DadosDoBloqueio } from '@/api/tipos';
import { useAviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { Campo } from '@/components/Campo';
import { DialogoDeConfirmacao } from '@/components/DialogoDeConfirmacao';
import { Escolha } from '@/components/Escolha';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { agendamentosAfetados, diasDoPeriodo, validarPeriodo } from '@/features/bloqueios/bloqueios';
import { dataCurta, dataPorExtenso, hojeEmFortaleza, lerData } from '@/lib/datas';
import { espacos } from '@/tema/tokens';

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

type Tipo = 'dia' | 'horas' | 'periodo';

const paraTexto = (data: string) => data.split('-').reverse().join('/');

/**
 * Novo bloqueio (`/bloqueio/novo`). Aceita `data` para começar numa data e
 * `tipo=periodo` para abrir já em "Vários dias" (o "Fechar vários dias" da Agenda).
 */
export default function NovoBloqueio() {
  const params = useLocalSearchParams<{ data?: string; tipo?: string }>();
  const avisar = useAviso();
  const hoje = hojeEmFortaleza();
  const inicial = params.data && params.data >= hoje ? params.data : hoje;
  const [dataTexto, setDataTexto] = useState(paraTexto(inicial));
  const [fimTexto, setFimTexto] = useState('');
  const [tipo, setTipo] = useState<Tipo>(params.tipo === 'periodo' ? 'periodo' : 'dia');
  const [inicio, setInicio] = useState('');
  const [fim, setFim] = useState('');
  const [motivo, setMotivo] = useState('');
  const [tentou, setTentou] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [confirmacao, setConfirmacao] = useState<{ dados: DadosDoBloqueio; texto: string } | null>(null);

  const data = lerData(dataTexto);
  const dataFim = tipo === 'periodo' ? lerData(fimTexto) : data;
  const formatoDeData = 'Use o formato dia/mês/ano, por exemplo 25/12/2026.';

  const erroData = tentou && !data ? formatoDeData : undefined;
  const erroFimDoPeriodo =
    tipo === 'periodo' && tentou
      ? !dataFim
        ? formatoDeData
        : data
          ? (validarPeriodo(data, dataFim) ?? undefined)
          : undefined
      : undefined;
  const erroInicio = tentou && tipo === 'horas' && !HORA.test(inicio) ? 'Use HH:mm, por exemplo 14:00.' : undefined;
  const erroFim =
    tentou && tipo === 'horas'
      ? !HORA.test(fim)
        ? 'Use HH:mm, por exemplo 15:30.'
        : fim <= inicio
          ? 'O fim precisa ser depois do início.'
          : undefined
      : undefined;

  const descricao = (d: DadosDoBloqueio) =>
    d.dataFim && d.dataFim !== d.data
      ? `${dataCurta(d.data)} a ${dataCurta(d.dataFim)} fechado`
      : `Bloqueado: ${dataPorExtenso(d.data)}`;

  async function gravar(dados: DadosDoBloqueio) {
    setSalvando(true);
    try {
      await api.agenda.criarBloqueio(dados);
      avisar(descricao(dados));
      setConfirmacao(null);
      router.back();
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setSalvando(false);
    }
  }

  async function salvar() {
    setTentou(true);
    if (!data || !dataFim) return;
    if (tipo === 'periodo' && validarPeriodo(data, dataFim)) return;
    if (tipo === 'horas' && (!HORA.test(inicio) || !HORA.test(fim) || fim <= inicio)) return;

    const dados: DadosDoBloqueio = {
      data,
      diaInteiro: tipo !== 'horas',
      motivo: motivo.trim(),
      ...(tipo === 'periodo' && dataFim !== data ? { dataFim } : {}),
      ...(tipo === 'horas' ? { horaInicio: inicio, horaFim: fim } : {}),
    };

    setSalvando(true);
    let fora: Agendamento[];
    let nomes: Map<string, string>;
    try {
      const [agendamentos, clientes] = await Promise.all([
        api.agendamentos.listar({ de: data, ate: dataFim }),
        api.clientes.listar(),
      ]);
      fora = agendamentosAfetados(agendamentos, { ...dados, dataFim });
      nomes = new Map(clientes.map((c) => [c.id, c.nome]));
    } catch (e) {
      avisar((e as Error).message, 'erro');
      setSalvando(false);
      return;
    }
    setSalvando(false);

    if (fora.length === 0) {
      await gravar(dados);
      return;
    }
    const lista = fora
      .map((a) => `• ${nomes.get(a.clienteId) ?? 'Cliente'}: ${dataPorExtenso(a.data)}, às ${a.horaInicio}`)
      .join('\n');
    setConfirmacao({
      dados,
      texto:
        'Estes agendamentos ficam dentro do bloqueio. Eles não são cancelados: remarque ou cancele cada um na Agenda.' +
        `\n\n${lista}`,
    });
  }

  const ajudaDoFim =
    data && dataFim && !validarPeriodo(data, dataFim)
      ? `${dataPorExtenso(dataFim, { comAno: true })} · ${diasDoPeriodo(data, dataFim)} dias`
      : 'dia/mês/ano, incluindo esse dia';

  return (
    <Tela bordas={['bottom']}>
      <Stack.Screen options={{ title: tipo === 'periodo' ? 'Fechar vários dias' : 'Bloquear horário' }} />
      <View style={estilos.form}>
        <View style={estilos.grupo}>
          <Texto variante="rotulo">O que bloquear</Texto>
          <Escolha
            rotulo="O que bloquear"
            valor={tipo}
            onMudar={setTipo}
            opcoes={[
              { valor: 'dia', nome: 'Dia inteiro' },
              { valor: 'horas', nome: 'Algumas horas' },
              { valor: 'periodo', nome: 'Vários dias' },
            ]}
          />
        </View>
        <Campo
          rotulo={tipo === 'periodo' ? 'Primeiro dia' : 'Data'}
          value={dataTexto}
          onChangeText={setDataTexto}
          erro={erroData}
          keyboardType="numbers-and-punctuation"
          ajuda={data ? dataPorExtenso(data, { comAno: true }) : 'dia/mês/ano'}
        />
        {tipo === 'periodo' && (
          <Campo
            rotulo="Último dia"
            value={fimTexto}
            onChangeText={setFimTexto}
            erro={erroFimDoPeriodo}
            placeholder={data ? paraTexto(data) : undefined}
            keyboardType="numbers-and-punctuation"
            ajuda={ajudaDoFim}
          />
        )}
        {tipo === 'horas' && (
          <View style={estilos.horas}>
            <View style={estilos.flex}>
              <Campo rotulo="Das" value={inicio} onChangeText={setInicio} erro={erroInicio} placeholder="14:00" keyboardType="numbers-and-punctuation" />
            </View>
            <View style={estilos.flex}>
              <Campo rotulo="Até" value={fim} onChangeText={setFim} erro={erroFim} placeholder="15:00" keyboardType="numbers-and-punctuation" />
            </View>
          </View>
        )}
        <Campo
          rotulo="Motivo (opcional)"
          value={motivo}
          onChangeText={setMotivo}
          placeholder={tipo === 'periodo' ? 'Ex.: férias, viagem' : 'Ex.: dentista, feriado'}
        />
        <Texto variante="auxiliar">
          {tipo === 'periodo'
            ? 'Todos os dias do período ficam fechados, do primeiro ao último. Até 90 dias de uma vez.'
            : 'Se houver atendimentos marcados nesse horário, o app avisa antes de salvar. Nada é cancelado automaticamente.'}
        </Texto>
        <Botao
          titulo={tipo === 'periodo' ? 'Fechar estes dias' : 'Bloquear horário'}
          icone="lock"
          largo
          carregando={salvando && !confirmacao}
          onPress={salvar}
        />
      </View>

      <DialogoDeConfirmacao
        visivel={!!confirmacao}
        titulo="Salvar mesmo assim?"
        texto={confirmacao?.texto ?? ''}
        confirmar="Salvar mesmo assim"
        carregando={salvando}
        onVoltar={() => setConfirmacao(null)}
        onConfirmar={() => confirmacao && gravar(confirmacao.dados)}
      />
    </Tela>
  );
}

const estilos = StyleSheet.create({
  form: { gap: espacos.l },
  grupo: { gap: espacos.s },
  horas: { flexDirection: 'row', gap: espacos.m },
  flex: { flex: 1 },
});
