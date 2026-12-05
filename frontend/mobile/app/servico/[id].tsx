import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '@/api/api';
import type { Servico } from '@/api/tipos';
import { useAviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { Campo } from '@/components/Campo';
import { DialogoDeConfirmacao } from '@/components/DialogoDeConfirmacao';
import { EstadoCarregando, EstadoErro } from '@/components/Estados';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useCarregar } from '@/hooks/useCarregar';
import { cores, espacos } from '@/tema/tokens';

/** Cadastro (`/servico/novo`) e edição (`/servico/<id>`) de serviço. */
export default function TelaDeServico() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const novo = id === 'novo';
  const dados = useCarregar<Servico | null>(
    () => (novo ? Promise.resolve(null) : api.servicos.obter(id)),
    [id],
  );

  if (dados.fase !== 'pronto') {
    return (
      <Tela bordas={['bottom']}>
        {dados.fase === 'erro' ? (
          <EstadoErro erro={dados.erro} onTentarDeNovo={dados.recarregar} />
        ) : (
          <EstadoCarregando />
        )}
      </Tela>
    );
  }
  return <Formulario servico={dados.dados} />;
}

function Formulario({ servico }: { servico: Servico | null }) {
  const avisar = useAviso();
  const [nome, setNome] = useState(servico?.nome ?? '');
  const [descricao, setDescricao] = useState(servico?.descricao ?? '');
  const [duracao, setDuracao] = useState(servico ? String(servico.duracaoEstimada) : '');
  const [tentou, setTentou] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [desativando, setDesativando] = useState(false);

  const minutos = Number(duracao);
  const erroNome = tentou && !nome.trim() ? 'Informe o nome do serviço.' : undefined;
  const erroDuracao =
    tentou && !(Number.isInteger(minutos) && minutos > 0)
      ? 'Informe a duração em minutos, por exemplo 60.'
      : undefined;

  async function executar(acao: () => Promise<unknown>, sucesso: string) {
    setSalvando(true);
    try {
      await acao();
      avisar(sucesso);
      router.back();
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setSalvando(false);
      setDesativando(false);
    }
  }

  function salvar() {
    setTentou(true);
    if (!nome.trim() || !(Number.isInteger(minutos) && minutos > 0)) return;
    const dados = { nome: nome.trim(), descricao: descricao.trim(), duracaoEstimada: minutos };
    void (servico
      ? executar(() => api.servicos.atualizar(servico.id, dados), 'Serviço salvo')
      : executar(() => api.servicos.criar(dados), 'Serviço cadastrado'));
  }

  return (
    <Tela bordas={['bottom']}>
      <Stack.Screen options={{ title: servico ? 'Editar serviço' : 'Novo serviço' }} />
      <View style={estilos.form}>
        <Campo rotulo="Nome" value={nome} onChangeText={setNome} erro={erroNome} placeholder="Ex.: Barra de calça" />
        <Campo
          rotulo="Duração (minutos)"
          value={duracao}
          onChangeText={setDuracao}
          erro={erroDuracao}
          keyboardType="number-pad"
          ajuda="Quanto tempo o atendimento ocupa na agenda."
        />
        <Campo rotulo="Descrição (opcional)" value={descricao} onChangeText={setDescricao} multiline />
        <Botao titulo={servico ? 'Salvar serviço' : 'Cadastrar serviço'} largo carregando={salvando} onPress={salvar} />

        {servico &&
          (servico.ativo ? (
            <Botao titulo="Desativar serviço" variante="textoPerigo" icone="slash" onPress={() => setDesativando(true)} />
          ) : (
            <View style={estilos.inativo}>
              <Texto variante="auxiliar" cor={cores.cinza}>
                Este serviço está desativado e não aparece para novos agendamentos.
              </Texto>
              <Botao
                titulo="Reativar serviço"
                variante="secundario"
                carregando={salvando}
                onPress={() => executar(() => api.servicos.atualizar(servico.id, { ativo: true }), 'Serviço reativado')}
              />
            </View>
          ))}
      </View>
      {servico && (
        <DialogoDeConfirmacao
          visivel={desativando}
          titulo="Desativar este serviço?"
          texto="Ele deixa de aparecer para novos agendamentos. Os atendimentos já marcados continuam valendo."
          confirmar="Desativar serviço"
          voltar="Manter ativo"
          perigoso
          carregando={salvando}
          onVoltar={() => setDesativando(false)}
          onConfirmar={() => executar(() => api.servicos.atualizar(servico.id, { ativo: false }), 'Serviço desativado')}
        />
      )}
    </Tela>
  );
}

const estilos = StyleSheet.create({
  form: { gap: espacos.l },
  inativo: { gap: espacos.s },
});
