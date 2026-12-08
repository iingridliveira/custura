import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, Pattern, Rect } from 'react-native-svg';
import type { Cliente } from '@/api/tipos';
import { STATUS_VISUAL, SeloDeStatus } from '@/components/SeloDeStatus';
import { Texto } from '@/components/Texto';
import { cores, espacos, fontes, raios } from '@/tema/tokens';
import type { TrechoDoDia } from './linha-do-dia';

interface Props {
  trechos: TrechoDoDia[];
  clientes: Map<string, Cliente>;
  onAbrir: (agendamentoId: string) => void;
}

/**
 * A agenda do dia como uma linha de pesponto: um tracejado vertical em que cada atendimento
 * é um nó. Livre, intervalo e bloqueio têm forma e texto próprios, não só cor (SPEC-02, 4.3).
 */
export function LinhaDoDia({ trechos, clientes, onAbrir }: Props) {
  return (
    <View accessibilityRole="list">
      {trechos.map((t, i) => (
        <View key={`${t.tipo}-${t.inicio}-${i}`} style={estilos.linha}>
          <View style={estilos.colHora}>
            <Texto
              variante={t.tipo === 'agendamento' ? 'hora' : 'auxiliar'}
              style={t.tipo !== 'agendamento' && estilos.horaQuieta}
            >
              {t.inicio}
            </Texto>
          </View>
          <Pesponto tipo={t.tipo} primeiro={i === 0} ultimo={i === trechos.length - 1} />
          <View style={estilos.colConteudo}>
            <Conteudo trecho={t} clientes={clientes} onAbrir={onAbrir} />
          </View>
        </View>
      ))}
    </View>
  );
}

function Pesponto({
  tipo,
  primeiro,
  ultimo,
}: {
  tipo: TrechoDoDia['tipo'];
  primeiro: boolean;
  ultimo: boolean;
}) {
  return (
    <View style={estilos.colPesponto} importantForAccessibility="no-hide-descendants">
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Line
          x1="50%"
          x2="50%"
          y1={primeiro ? 14 : 0}
          y2={ultimo ? 14 : '100%'}
          stroke={cores.rosa}
          strokeWidth={2}
          strokeDasharray="6 4"
          strokeLinecap="round"
        />
      </Svg>
      <View style={estilos.no}>
        <Svg width={14} height={14}>
          {tipo === 'agendamento' ? (
            <Circle cx={7} cy={7} r={6} fill={cores.rosa} />
          ) : tipo === 'bloqueio' ? (
            <Rect x={2} y={2} width={10} height={10} fill={cores.vinho} rx={1} />
          ) : (
            <Circle cx={7} cy={7} r={4.5} fill={cores.creme} stroke={cores.rosa} strokeWidth={1.6} />
          )}
        </Svg>
      </View>
    </View>
  );
}

function Conteudo({
  trecho: t,
  clientes,
  onAbrir,
}: {
  trecho: TrechoDoDia;
  clientes: Map<string, Cliente>;
  onAbrir: (id: string) => void;
}) {
  if (t.tipo === 'agendamento') {
    const a = t.agendamento;
    const nome = clientes.get(a.clienteId)?.nome ?? 'Cliente não encontrada';
    const tipoVisita = a.tipoVisita === 'avaliacao' ? 'Avaliação' : 'Execução';
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${a.horaInicio} às ${a.horaFim}, ${nome}, ${a.servico}, ${tipoVisita}, ${STATUS_VISUAL[a.status].nome}`}
        accessibilityHint="Abre os detalhes do agendamento"
        onPress={() => onAbrir(a.id)}
        style={({ pressed }) => [estilos.cartao, pressed && estilos.pressionado]}
      >
        <View style={estilos.cartaoTopo}>
          <Texto variante="forte" style={estilos.flex} numberOfLines={1}>
            {nome}
          </Texto>
          <Feather name="chevron-right" size={20} color={cores.cinza} />
        </View>
        <Texto>{a.servico}</Texto>
        <Texto variante="auxiliar">
          {a.horaInicio} às {a.horaFim}, {tipoVisita.toLowerCase()}
        </Texto>
        {a.status !== 'confirmado' && <SeloDeStatus status={a.status} />}
      </Pressable>
    );
  }
  if (t.tipo === 'bloqueio') {
    return (
      <View
        style={estilos.bloqueio}
        accessible
        accessibilityLabel={`Bloqueado das ${t.inicio} às ${t.fim}${t.motivo ? `: ${t.motivo}` : ''}`}
      >
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
          <Defs>
            <Pattern id="riscado" width={8} height={8} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <Line x1={0} y1={0} x2={0} y2={8} stroke={cores.riscado} strokeWidth={2} />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#riscado)" />
        </Svg>
        <View style={estilos.etiqueta}>
          <Feather name="lock" size={15} color={cores.vinho} />
          <Texto variante="rotulo" style={estilos.flexEncolhe}>
            Bloqueado{t.motivo ? `: ${t.motivo}` : ''}
          </Texto>
        </View>
        <Texto variante="auxiliar" style={estilos.etiquetaHora}>
          até {t.fim}
        </Texto>
      </View>
    );
  }
  if (t.tipo === 'intervalo') {
    return (
      <View style={estilos.quieto}>
        <Texto style={estilos.intervalo}>Intervalo até {t.fim}</Texto>
      </View>
    );
  }
  return (
    <View style={estilos.quieto}>
      <Texto variante="auxiliar" cor={cores.salviaTinta} style={estilos.livre}>
        Livre até {t.fim}
      </Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'stretch' },
  colHora: { width: 54, paddingTop: espacos.xs },
  horaQuieta: { fontVariant: ['tabular-nums'], marginTop: 2 },
  colPesponto: { width: 22, alignItems: 'center' },
  no: { marginTop: 7, backgroundColor: cores.creme, borderRadius: 8, padding: 1 },
  colConteudo: { flex: 1, paddingLeft: espacos.s, paddingBottom: espacos.m },
  cartao: {
    backgroundColor: cores.branco,
    borderRadius: raios.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: espacos.m + 2,
    gap: 2,
  },
  cartaoTopo: { flexDirection: 'row', alignItems: 'center', gap: espacos.s },
  pressionado: { backgroundColor: cores.rosaVeu },
  flex: { flex: 1 },
  flexEncolhe: { flexShrink: 1 },
  bloqueio: {
    borderRadius: raios.controle,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: cores.riscado,
    padding: espacos.m,
    gap: espacos.xs,
    backgroundColor: cores.branco,
  },
  etiqueta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacos.xs + 2,
    alignSelf: 'flex-start',
    backgroundColor: cores.creme,
    paddingHorizontal: espacos.s,
    paddingVertical: 2,
    borderRadius: raios.controle - 4,
    maxWidth: '100%',
  },
  etiquetaHora: {
    alignSelf: 'flex-start',
    backgroundColor: cores.creme,
    paddingHorizontal: espacos.s,
    borderRadius: raios.controle - 4,
  },
  quieto: { paddingTop: espacos.xs + 1, minHeight: 36 },
  intervalo: { fontFamily: fontes.tituloItalico, color: cores.cinza },
  livre: { fontFamily: fontes.textoMedio },
});
