import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Botao } from '@/components/Botao';
import { Campo } from '@/components/Campo';
import { espacos } from '@/tema/tokens';

export interface DadosDeCliente {
  nome: string;
  telefone: string;
  observacoes: string;
}

interface Props {
  inicial?: DadosDeCliente;
  acao: string;
  salvando: boolean;
  /** Erro devolvido pelo backend (telefone inválido, já cadastrado...). */
  erroDoServidor?: string;
  onSalvar: (dados: DadosDeCliente) => void;
}

/** Validação mínima no aparelho; a regra completa do telefone fica no backend. */
export function FormularioDeCliente({ inicial, acao, salvando, erroDoServidor, onSalvar }: Props) {
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [telefone, setTelefone] = useState(inicial?.telefone ?? '');
  const [observacoes, setObservacoes] = useState(inicial?.observacoes ?? '');
  const [tentou, setTentou] = useState(false);

  const erroNome = tentou && !nome.trim() ? 'Informe o nome da cliente.' : undefined;
  const digitos = telefone.replace(/\D/g, '').length;
  const erroTelefone =
    tentou && digitos < 10
      ? 'Informe o telefone com DDD, por exemplo (85) 99999-0001.'
      : erroDoServidor && /telefone/i.test(erroDoServidor)
        ? erroDoServidor
        : undefined;

  return (
    <View style={estilos.form}>
      <Campo
        rotulo="Nome"
        value={nome}
        onChangeText={setNome}
        erro={erroNome}
        autoCapitalize="words"
        textContentType="name"
        autoComplete="name"
      />
      <Campo
        rotulo="Telefone (WhatsApp)"
        value={telefone}
        onChangeText={setTelefone}
        erro={erroTelefone}
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        placeholder="(85) 99999-0001"
      />
      <Campo
        rotulo="Observações (opcional)"
        value={observacoes}
        onChangeText={setObservacoes}
        multiline
        ajuda="Ex.: prefere atendimento pela manhã."
      />
      <Botao
        titulo={acao}
        largo
        carregando={salvando}
        onPress={() => {
          setTentou(true);
          if (!nome.trim() || digitos < 10) return;
          onSalvar({ nome: nome.trim(), telefone, observacoes });
        }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({ form: { gap: espacos.l } });
