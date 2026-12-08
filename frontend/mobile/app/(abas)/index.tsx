import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '@/api/api';
import { useAviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { BotaoFlutuante } from '@/components/BotaoFlutuante';
import { EstadoCarregando, EstadoErro, EstadoVazio } from '@/components/Estados';
import { MarcaAtelie } from '@/components/MarcaAtelie';
import { Secao } from '@/components/Secao';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { LinhaDoDia } from '@/features/agenda/LinhaDoDia';
import { montarLinhaDoDia } from '@/features/agenda/linha-do-dia';
import { descreverSituacao } from '@/features/dia/dia';
import { useDadosDaAgenda } from '@/features/agenda/useDadosDaAgenda';
import { ItemDeAgendamento } from '@/features/agendamentos/ItemDeAgendamento';
import { resumirDia } from '@/features/inicio/resumo-do-dia';
import {
  dataPorExtenso,
  hojeEmFortaleza,
  horaEmFortaleza,
  saudacao,
  somarDias,
} from '@/lib/datas';
import { cores, espacos, fontes, raios } from '@/tema/tokens';

export default function Inicio() {
  const hoje = hojeEmFortaleza();
  const agora = horaEmFortaleza();
  const dados = useDadosDaAgenda(hoje, somarDias(hoje, 30));
  const avisar = useAviso();
  const [confirmando, setConfirmando] = useState<string | null>(null);

  const abrir = (id: string) => router.push(`/agendamento/${id}`);

  async function confirmar(id: string) {
    setConfirmando(id);
    try {
      await api.agendamentos.alterarStatus(id, 'confirmado');
      avisar('Agendamento confirmado');
      await dados.recarregar();
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setConfirmando(null);
    }
  }

  return (
    <Tela
      atualizando={dados.fase === 'carregando' && !!dados.dados}
      onAtualizar={dados.recarregar}
      rodape={
        <BotaoFlutuante
          titulo="Novo agendamento"
          onPress={() => router.push('/agendamento/novo')}
        />
      }
    >
      <View style={estilos.abertura}>
        <MarcaAtelie compacta />
        <View>
          <Texto variante="display">{saudacao(agora)}</Texto>
          <Texto variante="subtitulo" cor={cores.cinza} style={estilos.data}>
            {dataPorExtenso(hoje)}
          </Texto>
        </View>
      </View>

      {!dados.dados && dados.fase === 'carregando' && <EstadoCarregando />}
      {!dados.dados && dados.fase === 'erro' && (
        <EstadoErro erro={dados.erro} onTentarDeNovo={dados.recarregar} />
      )}
      {dados.dados && (() => {
        const d = dados.dados;
        const r = resumirDia(d.agendamentos, hoje, agora);
        const nome = (clienteId: string) =>
          d.clientes.get(clienteId)?.nome ?? 'Cliente não encontrada';
        const linha = montarLinhaDoDia({
          data: hoje,
          faixas: d.dias.get(hoje)?.faixas ?? [],
          bloqueios: d.bloqueios,
          agendamentos: d.agendamentos,
        });
        return (
          <>
            <View style={estilos.resumo} accessibilityRole="summary">
              <Numero valor={r.hoje} nome={r.hoje === 1 ? 'atendimento hoje' : 'atendimentos hoje'} />
              <View style={estilos.divisor} />
              <Numero
                valor={r.aguardando.length}
                nome="aguardando confirmação"
                destaque={r.aguardando.length > 0}
              />
              {(r.concluidosHoje > 0 || r.canceladosHoje > 0) && (
                <>
                  <View style={estilos.divisor} />
                  <Numero
                    valor={r.concluidosHoje}
                    nome={r.canceladosHoje ? `concluídos, ${r.canceladosHoje} cancelado${r.canceladosHoje > 1 ? 's' : ''}` : 'concluídos'}
                  />
                </>
              )}
            </View>

            {r.aguardando.length > 0 && (
              <Secao titulo="Aguardando confirmação">
                {r.aguardando.map((a) => (
                  <ItemDeAgendamento
                    key={a.id}
                    agendamento={a}
                    nomeCliente={nome(a.clienteId)}
                    comData
                    onAbrir={() => abrir(a.id)}
                    acao={
                      <Botao
                        titulo="Confirmar"
                        icone="check"
                        variante="texto"
                        carregando={confirmando === a.id}
                        desabilitado={!!confirmando}
                        onPress={() => confirmar(a.id)}
                      />
                    }
                  />
                ))}
              </Secao>
            )}

            <Secao
              titulo="Hoje"
              acao={
                <Botao titulo="Ver agenda" variante="texto" onPress={() => router.push('/agenda')} />
              }
            >
              {linha.length ? (
                <LinhaDoDia trechos={linha} clientes={d.clientes} onAbrir={abrir} />
              ) : (
                <EstadoVazio
                  icone="sun"
                  titulo="Nada marcado para hoje"
                  texto={`${d.dias.get(hoje) ? descreverSituacao(d.dias.get(hoje)!) : 'Hoje não tem expediente'}. Para mudar só o dia de hoje, use Disponibilidade do dia na Agenda.`}
                />
              )}
            </Secao>

            {r.proximos.some((a) => a.data !== hoje) && (
              <Secao titulo="Próximos dias">
                {r.proximos
                  .filter((a) => a.data !== hoje)
                  .map((a) => (
                    <ItemDeAgendamento
                      key={a.id}
                      agendamento={a}
                      nomeCliente={nome(a.clienteId)}
                      comData
                      onAbrir={() => abrir(a.id)}
                    />
                  ))}
              </Secao>
            )}
          </>
        );
      })()}
    </Tela>
  );
}

function Numero({ valor, nome, destaque }: { valor: number; nome: string; destaque?: boolean }) {
  return (
    <View style={estilos.numero} accessible accessibilityLabel={`${valor} ${nome}`}>
      <Texto style={[estilos.valor, destaque && { color: cores.ambarTinta }]}>{valor}</Texto>
      <Texto variante="auxiliar">{nome}</Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  abertura: { gap: espacos.l },
  data: { fontFamily: fontes.tituloItalico },
  resumo: {
    flexDirection: 'row',
    backgroundColor: cores.branco,
    borderRadius: raios.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    paddingVertical: espacos.m,
  },
  numero: { flex: 1, paddingHorizontal: espacos.m, gap: 2 },
  valor: {
    fontFamily: fontes.titulo,
    fontSize: 30,
    lineHeight: 36,
    color: cores.vinho,
    fontVariant: ['tabular-nums'],
  },
  divisor: { width: 1, backgroundColor: cores.borda, marginVertical: espacos.xs },
});
