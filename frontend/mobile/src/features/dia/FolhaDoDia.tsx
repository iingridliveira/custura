import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '@/api/api';
import type { Agendamento, DiaDaAgenda, Expediente } from '@/api/tipos';
import { useAviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { DialogoDeConfirmacao } from '@/components/DialogoDeConfirmacao';
import { Folha } from '@/components/Folha';
import { Texto } from '@/components/Texto';
import { dataPorExtenso, diaDaSemana } from '@/lib/datas';
import { espacos } from '@/tema/tokens';
import { acoesDoDia, agendamentosForaDasFaixas, bloqueiosQueFecham, descreverSituacao } from './dia';

interface Props {
  /** O dia aberto, ou null com a folha fechada. */
  dia: DiaDaAgenda | null;
  hoje: string;
  agendamentos: Agendamento[];
  expedientes: Expediente[];
  nomeDaCliente: (clienteId: string) => string;
  onFechar: () => void;
  /** Depois de mudar algo, para a tela recarregar. */
  onMudou: () => Promise<void> | void;
}

interface Confirmacao {
  titulo: string;
  texto: string;
  confirmar: string;
  perigoso?: boolean;
  executar: () => Promise<unknown>;
  sucesso: string;
}

/** "Disponibilidade do dia": a situação da data e o que dá para mudar nela. */
export function FolhaDoDia({ dia, hoje, agendamentos, expedientes, nomeDaCliente, onFechar, onMudou }: Props) {
  const avisar = useAviso();
  const [confirmacao, setConfirmacao] = useState<Confirmacao | null>(null);
  const [salvando, setSalvando] = useState(false);

  if (!dia) return null;
  const acoes = acoesDoDia(dia, hoje);
  const quando = dataPorExtenso(dia.data);

  function abrir(rota: Parameters<typeof router.push>[0]) {
    onFechar();
    router.push(rota);
  }

  function pedirVoltaAoPadrao(d: DiaDaAgenda) {
    const padrao = expedientes.filter((e) => e.ativo && e.diaSemana === diaDaSemana(d.data));
    const fora = agendamentosForaDasFaixas(agendamentos, d.data, padrao);
    setConfirmacao({
      titulo: 'Voltar ao padrão?',
      texto:
        `${quando} deixa de ter horário especial e segue a semana padrão.` +
        (fora.length
          ? '\n\nEstes agendamentos ficam fora do horário de atendimento. Eles não são cancelados: remarque ou cancele cada um na Agenda.\n\n' +
            fora.map((a) => `• ${nomeDaCliente(a.clienteId)}: às ${a.horaInicio}`).join('\n')
          : ''),
      confirmar: fora.length ? 'Salvar mesmo assim' : 'Voltar ao padrão',
      executar: () => api.agenda.voltarAoPadrao(d.data),
      sucesso: `${quando}: segue o padrão`,
    });
  }

  function pedirReabertura(d: DiaDaAgenda) {
    const bloqueios = bloqueiosQueFecham(d);
    setConfirmacao({
      titulo: 'Reabrir o dia?',
      texto: `${quando} volta a oferecer horários${bloqueios.some((b) => b.motivo) ? ` (o bloqueio "${bloqueios.map((b) => b.motivo).filter(Boolean).join(', ')}" é removido)` : ''}.`,
      confirmar: 'Reabrir o dia',
      executar: async () => {
        for (const b of bloqueios) await api.agenda.removerBloqueio(b.id);
      },
      sucesso: `${quando} reaberto`,
    });
  }

  async function executar(c: Confirmacao) {
    setSalvando(true);
    try {
      await c.executar();
      avisar(c.sucesso);
      setConfirmacao(null);
      onFechar();
      await onMudou();
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <>
      <Folha visivel={!confirmacao} titulo={`Disponibilidade · ${quando}`} onFechar={onFechar}>
        <View style={estilos.corpo}>
          <Texto>{descreverSituacao(dia)}</Texto>
          {acoes.length === 0 && (
            <Texto variante="auxiliar">Esta data já passou: o horário dela não muda mais.</Texto>
          )}
          {acoes.includes('mudar') && (
            <Botao
              titulo={dia.faixas.length || bloqueiosQueFecham(dia).length ? 'Mudar só este dia' : 'Abrir este dia'}
              icone="edit-2"
              largo
              onPress={() => abrir({ pathname: '/dia/[data]', params: { data: dia.data } })}
            />
          )}
          {acoes.includes('voltar') && (
            <Botao
              titulo="Voltar ao padrão"
              icone="rotate-ccw"
              variante="secundario"
              largo
              onPress={() => pedirVoltaAoPadrao(dia)}
            />
          )}
          {acoes.includes('fechar') && (
            <Botao
              titulo="Fechar o dia"
              icone="lock"
              variante="secundario"
              largo
              onPress={() => abrir({ pathname: '/bloqueio/novo', params: { data: dia.data } })}
            />
          )}
          {acoes.includes('reabrir') && (
            <Botao titulo="Reabrir o dia" icone="unlock" variante="secundario" largo onPress={() => pedirReabertura(dia)} />
          )}
          {acoes.includes('periodo') && (
            <>
              <Texto variante="auxiliar">
                Para reabrir, mude o período inteiro em Ajustes. Não dá para reabrir só um dia dele.
              </Texto>
              <Botao titulo="Ver o período" icone="calendar" variante="secundario" largo onPress={() => abrir('/ajustes')} />
            </>
          )}
        </View>
      </Folha>

      <DialogoDeConfirmacao
        visivel={!!confirmacao}
        titulo={confirmacao?.titulo ?? ''}
        texto={confirmacao?.texto ?? ''}
        confirmar={confirmacao?.confirmar ?? ''}
        perigoso={confirmacao?.perigoso}
        carregando={salvando}
        onVoltar={() => setConfirmacao(null)}
        onConfirmar={() => confirmacao && executar(confirmacao)}
      />
    </>
  );
}

const estilos = StyleSheet.create({
  corpo: { gap: espacos.m },
});
