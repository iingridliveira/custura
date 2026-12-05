import Feather from '@expo/vector-icons/Feather';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { api } from '@/api/api';
import { Texto } from '@/components/Texto';
import { DIAS_CURTOS, dataPorExtenso, diaDaSemana, diaDoMes, somarDias } from '@/lib/datas';
import { cores, espacos, fontes, raios, toqueMinimo } from '@/tema/tokens';

interface Props {
  servicoId: string;
  hoje: string;
  /** Até quantos dias à frente mostrar (configuracoes.diasMaximosFuturo). */
  dias: number;
  data: string;
  hora: string | null;
  onMudar: (data: string, hora: string | null) => void;
}

/**
 * Escolha de dia e horário. Os horários vêm de /agenda/horarios-livres: quem decide o que
 * está livre é o backend, que confere de novo ao gravar.
 */
export function EscolhaDeHorario({ servicoId, hoje, dias, data, hora, onMudar }: Props) {
  // Resultado guardado junto com o pedido que o gerou: se o dia ou o serviço mudou, o que
  // está guardado é de outro pedido e a tela mostra "carregando" até chegar o novo.
  const chave = `${data}|${servicoId}`;
  const [resultado, setResultado] = useState<{
    chave: string;
    horarios?: string[];
    erro?: string;
  } | null>(null);

  useEffect(() => {
    let vivo = true;
    api.agenda
      .horariosLivres(data, servicoId)
      .then((h) => vivo && setResultado({ chave: `${data}|${servicoId}`, horarios: h }))
      .catch((e: Error) => vivo && setResultado({ chave: `${data}|${servicoId}`, erro: e.message }));
    return () => {
      vivo = false;
    };
  }, [data, servicoId]);

  const atual = resultado?.chave === chave ? resultado : null;
  const horarios = atual?.horarios ?? null;
  const erro = atual?.erro ?? null;

  const datas = Array.from({ length: dias + 1 }, (_, i) => somarDias(hoje, i));

  return (
    <View style={estilos.bloco}>
      <Texto variante="rotulo">Dia</Texto>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={estilos.faixa}
        accessibilityLabel="Dias disponíveis"
      >
        {datas.map((d) => {
          const ativo = d === data;
          return (
            <Pressable
              key={d}
              accessibilityRole="radio"
              accessibilityState={{ checked: ativo }}
              accessibilityLabel={`${dataPorExtenso(d)}${d === hoje ? ', hoje' : ''}`}
              onPress={() => onMudar(d, null)}
              style={[estilos.dia, ativo && estilos.ativo]}
            >
              <Texto variante="auxiliar" cor={ativo ? cores.vinho : cores.cinza}>
                {d === hoje ? 'hoje' : DIAS_CURTOS[diaDaSemana(d)]}
              </Texto>
              <Texto style={estilos.numero}>{diaDoMes(d)}</Texto>
            </Pressable>
          );
        })}
      </ScrollView>
      <Texto variante="auxiliar">{dataPorExtenso(data)}</Texto>

      <Texto variante="rotulo" style={estilos.rotuloHorario}>
        Horário
      </Texto>
      {erro ? (
        <View style={estilos.aviso}>
          <Feather name="alert-circle" size={16} color={cores.erro} />
          <Texto variante="auxiliar" cor={cores.erro} style={estilos.flex}>
            {erro}
          </Texto>
        </View>
      ) : horarios === null ? (
        <ActivityIndicator color={cores.rosaProfundo} accessibilityLabel="Buscando horários livres" />
      ) : horarios.length === 0 ? (
        <Texto variante="auxiliar">
          Nenhum horário livre neste dia para esse serviço. Escolha outro dia.
        </Texto>
      ) : (
        <View style={estilos.horarios} accessibilityRole="radiogroup" accessibilityLabel="Horários livres">
          {horarios.map((h) => {
            const ativo = h === hora;
            return (
              <Pressable
                key={h}
                accessibilityRole="radio"
                accessibilityState={{ checked: ativo }}
                accessibilityLabel={h}
                onPress={() => onMudar(data, h)}
                style={[estilos.horario, ativo && estilos.horarioAtivo]}
              >
                <Texto style={[estilos.textoHorario, ativo && { color: cores.branco }]}>{h}</Texto>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  bloco: { gap: espacos.s },
  faixa: { gap: 6, paddingVertical: 2 },
  dia: {
    width: 56,
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: raios.controle,
    borderWidth: 1,
    borderColor: cores.borda,
    backgroundColor: cores.branco,
  },
  ativo: { backgroundColor: cores.rosaClaro, borderColor: cores.rosaProfundo },
  numero: { fontFamily: fontes.titulo, fontSize: 20, lineHeight: 26 },
  rotuloHorario: { marginTop: espacos.m },
  horarios: { flexDirection: 'row', flexWrap: 'wrap', gap: espacos.s },
  horario: {
    minWidth: 76,
    minHeight: toqueMinimo,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: raios.controle,
    borderWidth: 1.5,
    borderColor: cores.borda,
    backgroundColor: cores.branco,
  },
  horarioAtivo: { backgroundColor: cores.rosaProfundo, borderColor: cores.rosaProfundo },
  textoHorario: { fontFamily: fontes.textoForte, fontVariant: ['tabular-nums'] },
  aviso: { flexDirection: 'row', gap: espacos.s, alignItems: 'center' },
  flex: { flex: 1 },
});
