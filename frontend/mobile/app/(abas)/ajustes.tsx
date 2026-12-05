import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api, ENDERECO_API } from '@/api/api';
import type { Bloqueio } from '@/api/tipos';
import { useAviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { DialogoDeConfirmacao } from '@/components/DialogoDeConfirmacao';
import { EstadoCarregando, EstadoErro } from '@/components/Estados';
import { MarcaAtelie } from '@/components/MarcaAtelie';
import { Secao } from '@/components/Secao';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { detalheDoBloqueio, ehPeriodo, tituloDoBloqueio } from '@/features/bloqueios/bloqueios';
import { ListaDaSemana } from '@/features/semana/ListaDaSemana';
import { montarSemana } from '@/features/semana/semana-padrao';
import { useCarregar } from '@/hooks/useCarregar';
import { dataPorExtenso, duracaoPorExtenso, hojeEmFortaleza } from '@/lib/datas';
import { cores, espacos, raios } from '@/tema/tokens';

const VISITA = { avaliacao: 'avaliação', execucao: 'execução' } as const;

export default function Ajustes() {
  const hoje = hojeEmFortaleza();
  const avisar = useAviso();
  const [removendo, setRemovendo] = useState<Bloqueio | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const dados = useCarregar(async () => {
    const [expedientes, bloqueios, configuracoes] = await Promise.all([
      api.agenda.expedientes(),
      api.agenda.bloqueios(hoje),
      api.agenda.configuracoes(),
    ]);
    return { expedientes, bloqueios, configuracoes };
  });

  async function remover(b: Bloqueio) {
    setOcupado(true);
    try {
      await api.agenda.removerBloqueio(b.id);
      avisar('Bloqueio removido');
      setRemovendo(null);
      await dados.recarregar();
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Tela
      atualizando={dados.fase === 'carregando' && !!dados.dados}
      onAtualizar={dados.recarregar}
      topo={<Texto variante="titulo">Ajustes</Texto>}
    >
      {!dados.dados && dados.fase === 'carregando' && <EstadoCarregando />}
      {!dados.dados && dados.fase === 'erro' && (
        <EstadoErro erro={dados.erro} onTentarDeNovo={dados.recarregar} />
      )}
      {dados.dados && (
        <>
          <Secao
            titulo="Folgas e bloqueios"
            acao={
              <Botao titulo="Bloquear" icone="lock" variante="texto" onPress={() => router.push('/bloqueio/novo')} />
            }
          >
            {dados.dados.bloqueios.length === 0 ? (
              <Texto variante="auxiliar">
                Nenhum bloqueio daqui para frente. Use Bloquear para marcar folga, compromisso ou dia fechado.
              </Texto>
            ) : (
              <View style={estilos.caixa}>
                {[...dados.dados.bloqueios]
                  .sort((a, b) => (a.data + (a.horaInicio ?? '')).localeCompare(b.data + (b.horaInicio ?? '')))
                  .map((b, i, lista) => (
                    <View key={b.id} style={[estilos.linha, i < lista.length - 1 && estilos.comBorda]}>
                      <Feather name={ehPeriodo(b) ? 'calendar' : 'lock'} size={18} color={cores.vinho} />
                      <View style={estilos.flex}>
                        <Texto variante="forte">{tituloDoBloqueio(b)}</Texto>
                        <Texto variante="auxiliar">{detalheDoBloqueio(b)}</Texto>
                      </View>
                      <Botao titulo="Remover" variante="textoPerigo" onPress={() => setRemovendo(b)} />
                    </View>
                  ))}
              </View>
            )}
            <Botao
              titulo="Fechar vários dias"
              icone="calendar"
              variante="secundario"
              onPress={() => router.push({ pathname: '/bloqueio/novo', params: { tipo: 'periodo' } })}
            />
          </Secao>

          <Secao titulo="Semana padrão">
            <Texto variante="auxiliar">
              Os horários de atendimento de cada dia da semana. Toque num dia para mudar.
            </Texto>
            <ListaDaSemana
              semana={montarSemana(dados.dados.expedientes)}
              onAbrir={(dia) => router.push({ pathname: '/semana/[dia]', params: { dia: String(dia) } })}
            />
          </Secao>

          <Secao titulo="Regras da agenda">
            <View style={estilos.caixa}>
              {[
                ['Horários oferecidos a cada', duracaoPorExtenso(dados.dados.configuracoes.passoMin)],
                ['Antecedência mínima', duracaoPorExtenso(dados.dados.configuracoes.antecedenciaMinimaMin)],
                ['Marcações até', `${dados.dados.configuracoes.diasMaximosFuturo} dias à frente`],
                [
                  'Folga entre atendimentos',
                  dados.dados.configuracoes.intervaloEntreAtendimentosMin
                    ? duracaoPorExtenso(dados.dados.configuracoes.intervaloEntreAtendimentosMin)
                    : 'Nenhuma',
                ],
                [
                  'Tipos de visita aceitos',
                  dados.dados.configuracoes.tiposVisitaDisponiveis.map((t) => VISITA[t]).join(' e ') || 'Nenhum',
                ],
              ].map(([rotulo, valor], i, lista) => (
                <View key={rotulo} style={[estilos.linhaRegra, i < lista.length - 1 && estilos.comBorda]}>
                  <Texto variante="auxiliar">{rotulo}</Texto>
                  <Texto>{valor}</Texto>
                </View>
              ))}
            </View>
          </Secao>

          <View style={estilos.rodape}>
            <MarcaAtelie compacta />
            <Texto variante="auxiliar">Conectado a {ENDERECO_API}</Texto>
          </View>
        </>
      )}

      <DialogoDeConfirmacao
        visivel={!!removendo}
        titulo={removendo && ehPeriodo(removendo) ? 'Remover este período?' : 'Remover este bloqueio?'}
        texto={
          removendo
            ? ehPeriodo(removendo)
              ? `Todos os dias de ${tituloDoBloqueio(removendo)} voltam a seguir a semana padrão.`
              : `${dataPorExtenso(removendo.data)} volta a ficar disponível para agendamentos.`
            : ''
        }
        confirmar="Remover bloqueio"
        voltar="Manter bloqueio"
        perigoso
        carregando={ocupado}
        onVoltar={() => setRemovendo(null)}
        onConfirmar={() => removendo && remover(removendo)}
      />
    </Tela>
  );
}

const estilos = StyleSheet.create({
  caixa: {
    backgroundColor: cores.branco,
    borderRadius: raios.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    paddingHorizontal: espacos.l,
  },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espacos.m, paddingVertical: espacos.m },
  linhaRegra: { paddingVertical: espacos.m, gap: 2 },
  comBorda: { borderBottomWidth: 1, borderBottomColor: cores.borda },
  flex: { flex: 1 },
  rodape: { gap: espacos.s, alignItems: 'flex-start', paddingTop: espacos.l },
});
