import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { api } from '@/api/api';
import { useAviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { DialogoDeConfirmacao } from '@/components/DialogoDeConfirmacao';
import { EstadoCarregando, EstadoErro } from '@/components/Estados';
import { Folha } from '@/components/Folha';
import { Secao } from '@/components/Secao';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { ItemDeAgendamento } from '@/features/agendamentos/ItemDeAgendamento';
import { FormularioDeCliente } from '@/features/clientes/FormularioDeCliente';
import { formatarTelefone } from '@/features/clientes/filtrar';
import { useCarregar } from '@/hooks/useCarregar';
import { dataPorExtenso } from '@/lib/datas';
import { cores, espacos, raios } from '@/tema/tokens';

export default function PerfilDaCliente() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const avisar = useAviso();
  const [editando, setEditando] = useState(false);
  const [desativando, setDesativando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string>();

  const dados = useCarregar(async () => {
    const [cliente, historico] = await Promise.all([
      api.clientes.obter(id),
      api.clientes.historico(id),
    ]);
    return { cliente, historico };
  }, [id]);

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
  const { cliente: c, historico } = dados.dados;
  // Mais recentes primeiro: é o que se procura ao abrir o histórico.
  const atendimentos = [...historico].reverse();

  async function salvar(alteracao: Parameters<typeof api.clientes.atualizar>[1], sucesso: string) {
    setSalvando(true);
    setErro(undefined);
    try {
      await api.clientes.atualizar(c.id, alteracao);
      avisar(sucesso);
      setEditando(false);
      setDesativando(false);
      await dados.recarregar();
    } catch (e) {
      setErro((e as Error).message);
      avisar((e as Error).message, 'erro');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Tela bordas={[]} atualizando={dados.fase === 'carregando'} onAtualizar={dados.recarregar}>
      <View style={estilos.topo}>
        <Texto variante="titulo">{c.nome}</Texto>
        <Texto variante="subtitulo" cor={cores.cinza}>
          {formatarTelefone(c.telefone)}
        </Texto>
        <Texto variante="auxiliar">
          Cliente desde {dataPorExtenso(c.dataCadastro, { comAno: true, semDiaDaSemana: true })}
          {c.ativo ? '' : '. Cadastro inativo.'}
        </Texto>
      </View>

      <View style={estilos.acoes}>
        <Botao
          titulo="Marcar horário"
          icone="calendar"
          onPress={() => router.push({ pathname: '/agendamento/novo', params: { clienteId: c.id } })}
          desabilitado={!c.ativo}
        />
        <Botao
          titulo="WhatsApp"
          icone="message-circle"
          variante="secundario"
          onPress={() => Linking.openURL(`https://wa.me/${c.telefone.replace(/\D/g, '')}`)}
        />
      </View>

      <Secao
        titulo="Observações"
        acao={<Botao titulo="Editar" variante="texto" icone="edit-3" onPress={() => setEditando(true)} />}
      >
        <View style={estilos.caixa}>
          <Texto cor={c.observacoes ? undefined : cores.cinza}>
            {c.observacoes || 'Nenhuma observação sobre esta cliente.'}
          </Texto>
        </View>
      </Secao>

      <Secao titulo="Histórico de atendimentos">
        {atendimentos.length === 0 ? (
          <Texto variante="auxiliar">Nenhum atendimento marcado ainda.</Texto>
        ) : (
          atendimentos.map((a) => (
            <ItemDeAgendamento
              key={a.id}
              agendamento={a}
              nomeCliente={a.servico}
              comData
              sempreComStatus
              onAbrir={() => router.push(`/agendamento/${a.id}`)}
            />
          ))
        )}
      </Secao>

      {c.ativo ? (
        <Botao
          titulo="Desativar cadastro"
          variante="textoPerigo"
          icone="user-x"
          onPress={() => setDesativando(true)}
        />
      ) : (
        <Botao
          titulo="Reativar cadastro"
          variante="secundario"
          icone="user-check"
          carregando={salvando}
          onPress={() => salvar({ ativo: true }, 'Cadastro reativado')}
        />
      )}

      <Folha visivel={editando} titulo="Editar cliente" onFechar={() => setEditando(false)}>
        <FormularioDeCliente
          inicial={{ nome: c.nome, telefone: formatarTelefone(c.telefone), observacoes: c.observacoes }}
          acao="Salvar alterações"
          salvando={salvando}
          erroDoServidor={erro}
          onSalvar={(d) => salvar(d, 'Alterações salvas')}
        />
      </Folha>
      <DialogoDeConfirmacao
        visivel={desativando}
        titulo="Desativar este cadastro?"
        texto="A cliente some das buscas para novos agendamentos. O histórico continua guardado e dá para reativar depois."
        confirmar="Desativar cadastro"
        voltar="Manter ativo"
        perigoso
        carregando={salvando}
        onVoltar={() => setDesativando(false)}
        onConfirmar={() => salvar({ ativo: false }, 'Cadastro desativado')}
      />
    </Tela>
  );
}

const estilos = StyleSheet.create({
  topo: { gap: espacos.xs },
  acoes: { flexDirection: 'row', gap: espacos.s, flexWrap: 'wrap' },
  caixa: {
    backgroundColor: cores.branco,
    borderRadius: raios.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: espacos.l,
  },
});
