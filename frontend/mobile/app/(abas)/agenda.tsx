import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import type { Agendamento } from '@/api/tipos';
import { Botao } from '@/components/Botao';
import { BotaoFlutuante } from '@/components/BotaoFlutuante';
import { Escolha } from '@/components/Escolha';
import { EstadoCarregando, EstadoErro, EstadoVazio } from '@/components/Estados';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { LinhaDoDia } from '@/features/agenda/LinhaDoDia';
import { montarLinhaDoDia } from '@/features/agenda/linha-do-dia';
import { useDadosDaAgenda, type DadosDaAgenda } from '@/features/agenda/useDadosDaAgenda';
import { ItemDeAgendamento } from '@/features/agendamentos/ItemDeAgendamento';
import { bloqueioCobre } from '@/features/bloqueios/bloqueios';
import {
  DIAS_CURTOS,
  dataPorExtenso,
  diaDaSemana,
  diaDoMes,
  diasDaSemanaDe,
  diasDoMes,
  hojeEmFortaleza,
  nomeDoMes,
  somarDias,
} from '@/lib/datas';
import { cores, espacos, fontes, raios, toqueMinimo } from '@/tema/tokens';

type Modo = 'dia' | 'semana' | 'mes';

const valendo = (a: Agendamento) => a.status !== 'cancelado';

export default function Agenda() {
  const hoje = hojeEmFortaleza();
  const [modo, setModo] = useState<Modo>('dia');
  const [data, setData] = useState(hoje);

  const semana = diasDaSemanaDe(data);
  const mes = diasDoMes(data);
  const [de, ate] =
    modo === 'mes' ? [mes[0][0], mes.at(-1)!.at(-1)!] : [semana[0], semana[6]];
  const dados = useDadosDaAgenda(de, ate);

  const passo = modo === 'dia' ? 1 : modo === 'semana' ? 7 : 0;
  const mover = (sentido: 1 | -1) => {
    if (passo) return setData(somarDias(data, passo * sentido));
    // Mês: vai para o dia 1 do mês vizinho.
    const [ano, m] = data.split('-').map(Number);
    const alvo = new Date(Date.UTC(ano, m - 1 + sentido, 1));
    setData(alvo.toISOString().slice(0, 10));
  };

  const titulo =
    modo === 'mes'
      ? nomeDoMes(data)
      : modo === 'semana'
        ? `${
            semana[0].slice(5, 7) === semana[6].slice(5, 7)
              ? diaDoMes(semana[0])
              : dataPorExtenso(semana[0], { semDiaDaSemana: true })
          } a ${dataPorExtenso(semana[6], { semDiaDaSemana: true })}`
        : dataPorExtenso(data);
  const nomeDoPasso = modo === 'dia' ? 'dia' : modo === 'semana' ? 'semana' : 'mês';

  return (
    <Tela
      atualizando={dados.fase === 'carregando' && !!dados.dados}
      onAtualizar={dados.recarregar}
      rodape={
        <BotaoFlutuante
          titulo="Novo agendamento"
          onPress={() => router.push({ pathname: '/agendamento/novo', params: { data } })}
        />
      }
      topo={
        <>
          <Escolha
            rotulo="Visualização da agenda"
            valor={modo}
            onMudar={setModo}
            opcoes={[
              { valor: 'dia', nome: 'Dia' },
              { valor: 'semana', nome: 'Semana' },
              { valor: 'mes', nome: 'Mês' },
            ]}
          />
          <View style={estilos.navegacao}>
            <Seta icone="chevron-left" rotulo={`${nomeDoPasso} anterior`} onPress={() => mover(-1)} />
            <Texto variante="subtitulo" style={estilos.titulo} accessibilityRole="header">
              {titulo}
            </Texto>
            <Seta icone="chevron-right" rotulo={`Próximo ${nomeDoPasso}`} onPress={() => mover(1)} />
          </View>
          {data !== hoje && (
            <Botao titulo="Voltar para hoje" variante="texto" icone="corner-up-left" onPress={() => setData(hoje)} />
          )}
        </>
      }
    >
      {!dados.dados && dados.fase === 'carregando' && <EstadoCarregando />}
      {!dados.dados && dados.fase === 'erro' && (
        <EstadoErro erro={dados.erro} onTentarDeNovo={dados.recarregar} />
      )}
      {dados.dados && modo === 'dia' && (
        <VisaoDia dados={dados.dados} data={data} hoje={hoje} semana={semana} onEscolher={setData} />
      )}
      {dados.dados && modo === 'semana' && (
        <VisaoSemana
          dados={dados.dados}
          semana={semana}
          hoje={hoje}
          onEscolher={(d) => {
            setData(d);
            setModo('dia');
          }}
        />
      )}
      {dados.dados && modo === 'mes' && (
        <VisaoMes
          dados={dados.dados}
          semanas={mes}
          data={data}
          hoje={hoje}
          onEscolher={(d) => {
            setData(d);
            setModo('dia');
          }}
        />
      )}
      {dados.dados && (
        <Botao
          titulo="Fechar vários dias"
          icone="calendar"
          variante="texto"
          onPress={() => router.push({ pathname: '/bloqueio/novo', params: { tipo: 'periodo', data } })}
        />
      )}
    </Tela>
  );
}

function Seta({
  icone,
  rotulo,
  onPress,
}: {
  icone: 'chevron-left' | 'chevron-right';
  rotulo: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [estilos.seta, pressed && { backgroundColor: cores.rosaVeu }]}
    >
      <Feather name={icone} size={24} color={cores.rosaProfundo} />
    </Pressable>
  );
}

function VisaoDia({
  dados,
  data,
  hoje,
  semana,
  onEscolher,
}: {
  dados: DadosDaAgenda;
  data: string;
  hoje: string;
  semana: string[];
  onEscolher: (d: string) => void;
}) {
  const linha = montarLinhaDoDia({ data, ...dados });
  const cancelados = dados.agendamentos.filter((a) => a.data === data && a.status === 'cancelado');
  return (
    <>
      <View style={estilos.faixaSemana}>
        {semana.map((d) => {
          const qtd = dados.agendamentos.filter((a) => a.data === d && valendo(a)).length;
          const escolhido = d === data;
          return (
            <Pressable
              key={d}
              accessibilityRole="button"
              accessibilityState={{ selected: escolhido }}
              accessibilityLabel={`${dataPorExtenso(d)}${d === hoje ? ', hoje' : ''}, ${qtd} ${qtd === 1 ? 'atendimento' : 'atendimentos'}`}
              onPress={() => onEscolher(d)}
              style={[estilos.diaDaFaixa, escolhido && estilos.diaEscolhido, d === hoje && estilos.diaHoje]}
            >
              <Texto variante="auxiliar" cor={escolhido ? cores.vinho : cores.cinza}>
                {DIAS_CURTOS[diaDaSemana(d)]}
              </Texto>
              <Texto style={estilos.numeroDia}>{diaDoMes(d)}</Texto>
              <View style={estilos.pontos}>
                {Array.from({ length: Math.min(qtd, 3) }, (_, i) => (
                  <View key={i} style={estilos.ponto} />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>

      {linha.length ? (
        <>
          <Legenda />
          <LinhaDoDia
            trechos={linha}
            clientes={dados.clientes}
            onAbrir={(id) => router.push(`/agendamento/${id}`)}
          />
        </>
      ) : (
        <EstadoVazio
          icone="calendar"
          titulo="Sem expediente neste dia"
          texto="Não há atendimentos nem horário de trabalho cadastrado para este dia da semana. O expediente fica em Ajustes."
        />
      )}

      {cancelados.length > 0 && (
        <View style={estilos.cancelados}>
          <Texto variante="rotulo">Cancelados neste dia</Texto>
          {cancelados.map((a) => (
            <ItemDeAgendamento
              key={a.id}
              agendamento={a}
              nomeCliente={dados.clientes.get(a.clienteId)?.nome ?? 'Cliente não encontrada'}
              onAbrir={() => router.push(`/agendamento/${a.id}`)}
            />
          ))}
        </View>
      )}
    </>
  );
}

function Legenda() {
  const item = (forma: React.ReactNode, nome: string) => (
    <View style={estilos.itemLegenda}>
      <Svg width={14} height={14}>
        {forma}
      </Svg>
      <Texto variante="auxiliar">{nome}</Texto>
    </View>
  );
  return (
    <View style={estilos.legenda} accessibilityRole="text" accessibilityLabel="Legenda: círculo cheio é atendimento, círculo vazio é horário livre, quadrado é bloqueado">
      {item(<Circle cx={7} cy={7} r={6} fill={cores.rosa} />, 'Atendimento')}
      {item(<Circle cx={7} cy={7} r={4.5} fill={cores.creme} stroke={cores.rosa} strokeWidth={1.6} />, 'Livre')}
      {item(<Rect x={2} y={2} width={10} height={10} fill={cores.vinho} rx={1} />, 'Bloqueado')}
    </View>
  );
}

function VisaoSemana({
  dados,
  semana,
  hoje,
  onEscolher,
}: {
  dados: DadosDaAgenda;
  semana: string[];
  hoje: string;
  onEscolher: (d: string) => void;
}) {
  return (
    <View style={estilos.semana}>
      {semana.map((d) => {
        const doDia = dados.agendamentos
          .filter((a) => a.data === d && valendo(a))
          .sort((x, y) => x.horaInicio.localeCompare(y.horaInicio));
        const folga = dados.bloqueios.find((b) => bloqueioCobre(b, d) && b.diaInteiro);
        const temExpediente = dados.expedientes.some(
          (e) => e.ativo && e.diaSemana === diaDaSemana(d),
        );
        return (
          <View key={d} style={[estilos.diaSemana, d === hoje && estilos.diaSemanaHoje]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Abrir ${dataPorExtenso(d)}`}
              onPress={() => onEscolher(d)}
              style={estilos.cabecaDia}
            >
              <Texto variante="rotulo" style={estilos.flex}>
                {dataPorExtenso(d)}
                {d === hoje ? ' (hoje)' : ''}
              </Texto>
              <Feather name="chevron-right" size={18} color={cores.cinza} />
            </Pressable>
            {doDia.length === 0 ? (
              <Texto variante="auxiliar">
                {folga
                  ? `Bloqueado: ${folga.motivo || 'dia inteiro'}`
                  : temExpediente
                    ? 'Nenhum atendimento'
                    : 'Sem expediente'}
              </Texto>
            ) : (
              doDia.map((a) => (
                <Pressable
                  key={a.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${a.horaInicio}, ${dados.clientes.get(a.clienteId)?.nome ?? 'Cliente'}, ${a.servico}`}
                  onPress={() => router.push(`/agendamento/${a.id}`)}
                  style={estilos.linhaSemana}
                >
                  <Texto style={estilos.horaSemana}>{a.horaInicio}</Texto>
                  <Texto style={estilos.flex} numberOfLines={1}>
                    {dados.clientes.get(a.clienteId)?.nome ?? 'Cliente não encontrada'}
                    <Texto variante="auxiliar">{`  ${a.servico}`}</Texto>
                  </Texto>
                  {a.status === 'solicitado' && (
                    <Feather name="clock" size={16} color={cores.ambarTinta} accessibilityLabel="Aguardando confirmação" />
                  )}
                </Pressable>
              ))
            )}
          </View>
        );
      })}
    </View>
  );
}

function VisaoMes({
  dados,
  semanas,
  data,
  hoje,
  onEscolher,
}: {
  dados: DadosDaAgenda;
  semanas: string[][];
  data: string;
  hoje: string;
  onEscolher: (d: string) => void;
}) {
  const mes = data.slice(0, 7);
  return (
    <View style={estilos.mes}>
      <View style={estilos.linhaMes}>
        {DIAS_CURTOS.map((d) => (
          <Texto key={d} variante="auxiliar" style={estilos.cabecaMes}>
            {d}
          </Texto>
        ))}
      </View>
      {semanas.map((s) => (
        <View key={s[0]} style={estilos.linhaMes}>
          {s.map((d) => {
            const qtd = dados.agendamentos.filter((a) => a.data === d && valendo(a)).length;
            const folga = dados.bloqueios.some((b) => bloqueioCobre(b, d) && b.diaInteiro);
            const deFora = d.slice(0, 7) !== mes;
            return (
              <Pressable
                key={d}
                accessibilityRole="button"
                accessibilityLabel={`${dataPorExtenso(d)}${d === hoje ? ', hoje' : ''}, ${qtd} ${qtd === 1 ? 'atendimento' : 'atendimentos'}${folga ? ', bloqueado' : ''}`}
                onPress={() => onEscolher(d)}
                style={[estilos.celula, d === hoje && estilos.celulaHoje]}
              >
                <Texto
                  style={[estilos.numeroCelula, deFora && { color: cores.cinza }]}
                >
                  {diaDoMes(d)}
                </Texto>
                {folga ? (
                  <Feather name="lock" size={12} color={cores.vinho} />
                ) : qtd ? (
                  <Texto style={estilos.qtdCelula}>{qtd}</Texto>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ))}
      <Texto variante="auxiliar">
        O número em cada dia é a quantidade de atendimentos. O cadeado marca dia bloqueado.
      </Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  navegacao: { flexDirection: 'row', alignItems: 'center', gap: espacos.s },
  titulo: { flex: 1, textAlign: 'center' },
  seta: {
    width: toqueMinimo,
    height: toqueMinimo,
    borderRadius: toqueMinimo / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  faixaSemana: { flexDirection: 'row', gap: 4 },
  diaDaFaixa: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: espacos.s,
    borderRadius: raios.controle,
    minHeight: 72,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  diaEscolhido: { backgroundColor: cores.rosaClaro },
  diaHoje: { borderColor: cores.rosaProfundo },
  numeroDia: { fontFamily: fontes.titulo, fontSize: 20, lineHeight: 26, color: cores.vinho },
  pontos: { flexDirection: 'row', gap: 3, height: 6, marginTop: 2 },
  ponto: { width: 5, height: 5, borderRadius: 3, backgroundColor: cores.rosaProfundo },
  legenda: { flexDirection: 'row', flexWrap: 'wrap', gap: espacos.l },
  itemLegenda: { flexDirection: 'row', alignItems: 'center', gap: espacos.xs + 2 },
  cancelados: { gap: espacos.s },
  semana: { gap: espacos.s },
  diaSemana: {
    backgroundColor: cores.branco,
    borderRadius: raios.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: espacos.m,
    gap: espacos.xs,
  },
  diaSemanaHoje: { borderColor: cores.rosaProfundo, borderWidth: 1.5 },
  cabecaDia: { flexDirection: 'row', alignItems: 'center', minHeight: 36 },
  linhaSemana: { flexDirection: 'row', alignItems: 'center', gap: espacos.m, minHeight: 40 },
  horaSemana: { fontFamily: fontes.textoForte, fontVariant: ['tabular-nums'], width: 48 },
  mes: { gap: 4 },
  linhaMes: { flexDirection: 'row', gap: 4 },
  cabecaMes: { flex: 1, textAlign: 'center' },
  celula: {
    flex: 1,
    aspectRatio: 0.9,
    alignItems: 'center',
    paddingTop: espacos.xs,
    gap: 2,
    borderRadius: raios.controle,
    backgroundColor: cores.branco,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  celulaHoje: { borderColor: cores.rosaProfundo, borderWidth: 2 },
  numeroCelula: { fontFamily: fontes.textoMedio, fontVariant: ['tabular-nums'] },
  qtdCelula: {
    fontFamily: fontes.textoForte,
    fontSize: 14,
    lineHeight: 19,
    color: cores.branco,
    backgroundColor: cores.rosaProfundo,
    borderRadius: 9,
    minWidth: 18,
    textAlign: 'center',
    overflow: 'hidden',
  },
});
