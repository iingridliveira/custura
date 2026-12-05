import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '@/api/api';
import { useAviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { Campo } from '@/components/Campo';
import { Escolha } from '@/components/Escolha';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { dataPorExtenso, hojeEmFortaleza } from '@/lib/datas';
import { espacos } from '@/tema/tokens';

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Converte "10/12/2026" ou "2026-12-10" para AAAA-MM-DD. */
function lerData(texto: string): string | null {
  const t = texto.trim();
  if (DATA.test(t)) return t;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
}

export default function NovoBloqueio() {
  const avisar = useAviso();
  const hoje = hojeEmFortaleza();
  const [dataTexto, setDataTexto] = useState(hoje.split('-').reverse().join('/'));
  const [periodo, setPeriodo] = useState<'dia' | 'horas'>('dia');
  const [inicio, setInicio] = useState('');
  const [fim, setFim] = useState('');
  const [motivo, setMotivo] = useState('');
  const [tentou, setTentou] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const data = lerData(dataTexto);
  const erroData = tentou && !data ? 'Use o formato dia/mês/ano, por exemplo 25/12/2026.' : undefined;
  const erroInicio = tentou && periodo === 'horas' && !HORA.test(inicio) ? 'Use HH:mm, por exemplo 14:00.' : undefined;
  const erroFim =
    tentou && periodo === 'horas'
      ? !HORA.test(fim)
        ? 'Use HH:mm, por exemplo 15:30.'
        : fim <= inicio
          ? 'O fim precisa ser depois do início.'
          : undefined
      : undefined;

  async function salvar() {
    setTentou(true);
    if (!data || (periodo === 'horas' && (!HORA.test(inicio) || !HORA.test(fim) || fim <= inicio))) return;
    setSalvando(true);
    try {
      await api.agenda.criarBloqueio({
        data,
        diaInteiro: periodo === 'dia',
        motivo: motivo.trim(),
        ...(periodo === 'horas' ? { horaInicio: inicio, horaFim: fim } : {}),
      });
      avisar(`Bloqueado: ${dataPorExtenso(data)}`);
      router.back();
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Tela bordas={['bottom']}>
      <View style={estilos.form}>
        <Campo
          rotulo="Data"
          value={dataTexto}
          onChangeText={setDataTexto}
          erro={erroData}
          keyboardType="numbers-and-punctuation"
          ajuda={data ? dataPorExtenso(data, { comAno: true }) : 'dia/mês/ano'}
        />
        <View style={estilos.grupo}>
          <Texto variante="rotulo">Período</Texto>
          <Escolha
            rotulo="Período bloqueado"
            valor={periodo}
            onMudar={setPeriodo}
            opcoes={[
              { valor: 'dia', nome: 'Dia inteiro' },
              { valor: 'horas', nome: 'Algumas horas' },
            ]}
          />
        </View>
        {periodo === 'horas' && (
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
          placeholder="Ex.: dentista, feriado"
        />
        <Texto variante="auxiliar">
          Atendimentos já marcados nesse período não são cancelados automaticamente.
        </Texto>
        <Botao titulo="Bloquear horário" icone="lock" largo carregando={salvando} onPress={salvar} />
      </View>
    </Tela>
  );
}

const estilos = StyleSheet.create({
  form: { gap: espacos.l },
  grupo: { gap: espacos.s },
  horas: { flexDirection: 'row', gap: espacos.m },
  flex: { flex: 1 },
});
