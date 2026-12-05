import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { cores, espacos, raios } from '@/tema/tokens';
import { Botao } from './Botao';
import { Texto } from './Texto';

interface Props {
  visivel: boolean;
  titulo: string;
  texto: string;
  /** Nome da ação, igual ao botão que abriu o diálogo ("Cancelar agendamento"). */
  confirmar: string;
  voltar?: string;
  perigoso?: boolean;
  carregando?: boolean;
  onConfirmar: () => void;
  onVoltar: () => void;
}

export function DialogoDeConfirmacao({
  visivel,
  titulo,
  texto,
  confirmar,
  voltar = 'Voltar',
  perigoso,
  carregando,
  onConfirmar,
  onVoltar,
}: Props) {
  return (
    <Modal visible={visivel} transparent animationType="fade" onRequestClose={onVoltar}>
      <Pressable style={estilos.veu} onPress={onVoltar} accessibilityLabel={voltar}>
        <Pressable style={estilos.caixa} accessibilityViewIsModal onPress={() => {}}>
          <Texto variante="subtitulo">{titulo}</Texto>
          <Texto>{texto}</Texto>
          <View style={estilos.botoes}>
            <Botao titulo={voltar} variante="secundario" onPress={onVoltar} largo />
            <Botao
              titulo={confirmar}
              variante={perigoso ? 'perigo' : 'primario'}
              carregando={carregando}
              onPress={onConfirmar}
              largo
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  veu: {
    flex: 1,
    backgroundColor: 'rgba(74, 38, 50, 0.45)',
    justifyContent: 'flex-end',
    padding: espacos.l,
  },
  caixa: {
    backgroundColor: cores.creme,
    borderRadius: raios.superficie,
    padding: espacos.xl,
    gap: espacos.m,
    marginBottom: espacos.l,
  },
  botoes: { gap: espacos.s, marginTop: espacos.s },
});
