import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Botao } from '@/components/Botao';
import { Campo } from '@/components/Campo';
import { Texto } from '@/components/Texto';
import { espacos } from '@/tema/tokens';
import { validarFaixa, type CamposDaFaixa, type Faixa } from './semana-padrao';

interface Props {
  inicial?: Faixa;
  salvando?: boolean;
  onSalvar: (faixa: Faixa) => void;
  onCancelar: () => void;
}

/** Início, fim e intervalo opcional de uma faixa de atendimento. */
export function FormularioDeFaixa({ inicial, salvando, onSalvar, onCancelar }: Props) {
  const [campos, setCampos] = useState<CamposDaFaixa>({
    horaInicio: inicial?.horaInicio ?? '',
    horaFim: inicial?.horaFim ?? '',
    intervaloInicio: inicial?.intervaloInicio ?? '',
    intervaloFim: inicial?.intervaloFim ?? '',
  });
  const [tentou, setTentou] = useState(false);
  const erros = tentou ? validarFaixa(campos) : {};
  const mudar = (campo: keyof CamposDaFaixa) => (valor: string) =>
    setCampos((c) => ({ ...c, [campo]: valor.trim() }));

  function salvar() {
    setTentou(true);
    if (Object.keys(validarFaixa(campos)).length > 0) return;
    const { horaInicio, horaFim, intervaloInicio, intervaloFim } = campos;
    onSalvar(intervaloInicio ? { horaInicio, horaFim, intervaloInicio, intervaloFim } : { horaInicio, horaFim });
  }

  const hora = { keyboardType: 'numbers-and-punctuation', placeholder: 'HH:mm', maxLength: 5 } as const;

  return (
    <View style={estilos.form}>
      <View style={estilos.par}>
        <View style={estilos.metade}>
          <Campo rotulo="Início" value={campos.horaInicio} onChangeText={mudar('horaInicio')} erro={erros.horaInicio} {...hora} />
        </View>
        <View style={estilos.metade}>
          <Campo rotulo="Fim" value={campos.horaFim} onChangeText={mudar('horaFim')} erro={erros.horaFim} {...hora} />
        </View>
      </View>
      <Texto variante="auxiliar">Intervalo (opcional): uma pausa dentro da faixa, como o almoço.</Texto>
      <View style={estilos.par}>
        <View style={estilos.metade}>
          <Campo
            rotulo="Início do intervalo"
            value={campos.intervaloInicio}
            onChangeText={mudar('intervaloInicio')}
            erro={erros.intervaloInicio}
            {...hora}
          />
        </View>
        <View style={estilos.metade}>
          <Campo
            rotulo="Fim do intervalo"
            value={campos.intervaloFim}
            onChangeText={mudar('intervaloFim')}
            erro={erros.intervaloFim}
            {...hora}
          />
        </View>
      </View>
      <Botao titulo="Salvar faixa" largo carregando={salvando} onPress={salvar} />
      <Botao titulo="Cancelar" variante="texto" onPress={onCancelar} />
    </View>
  );
}

const estilos = StyleSheet.create({
  form: { gap: espacos.l },
  par: { flexDirection: 'row', gap: espacos.m },
  metade: { flex: 1 },
});
