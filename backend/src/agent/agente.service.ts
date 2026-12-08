import { Injectable, Logger } from '@nestjs/common';
import { ConflitoError } from '../common/erros';
import { FilaExclusiva } from '../common/fila-exclusiva';
import { somarDias } from '../common/fuso-horario';
import { Relogio } from '../common/relogio';
import { normalizarTelefone } from '../common/telefone';
import type { Agendamento } from '../modules/appointments/appointments.repository';
import { AppointmentsService } from '../modules/appointments/appointments.service';
import { AvailabilityService } from '../modules/availability/availability.service';
import type { TipoVisita } from '../modules/availability/availability.types';
import { CustomersService } from '../modules/customers/customers.service';
import type { Servico } from '../modules/services/services.repository';
import { ServicesService } from '../modules/services/services.service';
import { CanalDeMensagens, MensagemRecebida } from './canal';
import { dataPorExtenso, OPCOES_DO_MENU, textos } from './textos';

const MINUTO = 60_000;
/** Conversa parada por mais tempo que isso recomeça do início (SPEC-04, 3.4). */
const VALIDADE_DA_CONVERSA = 30 * MINUTO;
/** Silêncio do robô depois de passar a conversa para a Dona Rosa (SPEC-04, seção 5). */
const PAUSA_HUMANA = 12 * 60 * MINUTO;
const DIAS_POR_PAGINA = 5;
const HORARIOS_POR_PAGINA = 8;

const NOMES_DOS_TIPOS: Record<TipoVisita, string> = {
  avaliacao: 'Trazer a peça para a Dona Rosa avaliar',
  execucao: 'Já fazer o serviço',
};
const TIPO_NO_RESUMO: Record<TipoVisita, string> = {
  avaliacao: 'Avaliação',
  execucao: 'Execução do serviço',
};

interface Pedido {
  servico: Servico;
  descricao: string;
  tipoVisita: TipoVisita;
}

type DiaLivre = { data: string; horarios: string[] };

type Etapa =
  | { tipo: 'nome' }
  | { tipo: 'menu' }
  | { tipo: 'servico'; servicos: Servico[] }
  | { tipo: 'descricao'; servico: Servico }
  | { tipo: 'tipo'; servico: Servico; descricao: string; tipos: TipoVisita[] }
  | { tipo: 'dia'; pedido: Pedido; dias: DiaLivre[]; pagina: number }
  | { tipo: 'horario'; pedido: Pedido; dia: DiaLivre; pagina: number }
  | { tipo: 'confirmar'; pedido: Pedido; data: string; hora: string }
  | { tipo: 'cancelarQual'; agendamentos: Agendamento[] }
  | { tipo: 'cancelarConfirmar'; agendamento: Agendamento }
  | { tipo: 'humano'; ate: number };

interface Conversa {
  etapa: Etapa;
  cliente?: { id: string; nome: string };
  atualizadaEm: number;
  naoEntendidas: number;
}

/** Minúsculas, sem acento e sem pontuação nas pontas, para comparar respostas. */
const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Qual opção a cliente escolheu: pelo número ou pelo começo do nome da opção
 * ("ajuste", "ja fazer"). Devolve o índice, ou null se não der para saber.
 */
function escolha(texto: string, lista: string[]): number | null {
  const t = normalizar(texto);
  if (/^\d+$/.test(t)) {
    const n = Number(t);
    return n >= 1 && n <= lista.length ? n - 1 : null;
  }
  if (t.length < 3) return null;
  const achadas = lista
    .map((o, i) => ({ o: normalizar(o), i }))
    .filter(({ o }) => o.startsWith(t) || o.split(' ').includes(t));
  return achadas.length === 1 ? achadas[0].i : null;
}

const PALAVRAS_HUMANO = ['atendente', 'falar com a dona rosa', 'dona rosa'];
const PALAVRAS_MENU = ['menu', 'voltar', 'recomecar', 'inicio'];
const OPCOES_DO_CANCELAMENTO = ['Sim, cancelar', 'Não, manter'];

/**
 * Roteiro de atendimento pelo WhatsApp (SPEC-04): identifica a cliente pelo número,
 * coleta o serviço e marca um pedido de horário usando os mesmos serviços do backend
 * que o app usa. Opções numeradas; nada de preço, prazo ou confirmação inventada.
 */
@Injectable()
export class AgenteService {
  private readonly logger = new Logger('Agente');
  private readonly conversas = new Map<string, Conversa>();
  /** Uma mensagem de cada vez: duas mensagens seguidas não atropelam a conversa. */
  private readonly fila = new FilaExclusiva();

  constructor(
    private readonly canal: CanalDeMensagens,
    private readonly clientes: CustomersService,
    private readonly servicos: ServicesService,
    private readonly disponibilidade: AvailabilityService,
    private readonly agendamentos: AppointmentsService,
    private readonly relogio: Relogio,
  ) {}

  receber(mensagem: MensagemRecebida): Promise<void> {
    return this.fila.executar(async () => {
      const telefone = normalizarTelefone(mensagem.telefone);
      const respostas: string[] = [];
      try {
        await this.tratar(telefone, mensagem, respostas);
      } catch (erro) {
        // Sem o conteúdo da mensagem no log (SPEC-04, seção 9).
        this.logger.error(
          `Falha ao atender uma conversa: ${(erro as Error).message}`,
        );
        respostas.push(textos.problema);
      }
      for (const texto of respostas)
        await this.canal.enviar(mensagem.telefone, texto);
    });
  }

  /** A Dona Rosa respondeu pelo celular: o robô não fala por cima dela. */
  donaRosaEscreveu(telefone: string): void {
    const chave = normalizarTelefone(telefone);
    const conversa = this.conversas.get(chave);
    this.conversas.set(chave, {
      cliente: conversa?.cliente,
      etapa: { tipo: 'humano', ate: this.agora() + PAUSA_HUMANA },
      atualizadaEm: this.agora(),
      naoEntendidas: 0,
    });
  }

  private agora(): number {
    return this.relogio.agora().getTime();
  }

  private async tratar(
    telefone: string,
    mensagem: MensagemRecebida,
    respostas: string[],
  ): Promise<void> {
    let conversa = this.conversas.get(telefone);
    if (conversa?.etapa.tipo === 'humano') {
      if (this.agora() < conversa.etapa.ate) return;
      conversa = undefined;
      this.conversas.delete(telefone);
    }
    if (mensagem.temAudio && !mensagem.texto.trim()) {
      respostas.push(textos.audio);
      return;
    }
    const texto = normalizar(mensagem.texto);
    if (PALAVRAS_HUMANO.includes(texto)) {
      this.passarParaDonaRosa(telefone, conversa, respostas);
      return;
    }

    if (
      conversa &&
      conversa.etapa.tipo !== 'menu' &&
      this.agora() - conversa.atualizadaEm > VALIDADE_DA_CONVERSA
    ) {
      respostas.push(textos.recomecar);
      conversa = undefined;
    }
    if (!conversa) {
      const querCancelar = texto === 'cancelar';
      const nova = await this.iniciar(
        telefone,
        respostas,
        !!respostas.length,
        !querCancelar,
      );
      if (querCancelar && nova.cliente)
        await this.perguntarQualCancelar(nova, respostas);
      return;
    }
    conversa.atualizadaEm = this.agora();

    if (PALAVRAS_MENU.includes(texto) && conversa.cliente) {
      this.irPara(conversa, { tipo: 'menu' });
      respostas.push(textos.menu);
      return;
    }
    if (texto === 'cancelar' && conversa.cliente) {
      await this.perguntarQualCancelar(conversa, respostas);
      return;
    }

    const entendeu = await this.seguir(telefone, conversa, mensagem, respostas);
    if (entendeu) {
      conversa.naoEntendidas = 0;
      return;
    }
    conversa.naoEntendidas += 1;
    if (conversa.naoEntendidas >= 2) {
      respostas.length = 0;
      this.passarParaDonaRosa(telefone, conversa, respostas);
    }
  }

  private async iniciar(
    telefone: string,
    respostas: string[],
    recomecando: boolean,
    mostrarMenu = true,
  ): Promise<Conversa> {
    const cliente = await this.clientes.buscarPorTelefone(telefone);
    const conversa: Conversa = {
      etapa: { tipo: cliente ? 'menu' : 'nome' },
      cliente: cliente ? { id: cliente.id, nome: cliente.nome } : undefined,
      atualizadaEm: this.agora(),
      naoEntendidas: 0,
    };
    this.conversas.set(telefone, conversa);
    if (!cliente) {
      respostas.push(textos.pedirNome);
      return conversa;
    }
    const linhas = [
      recomecando ? '' : textos.saudacao(cliente.nome),
      mostrarMenu ? textos.menu : '',
    ].filter(Boolean);
    if (linhas.length) respostas.push(linhas.join('\n'));
    return conversa;
  }

  private irPara(conversa: Conversa, etapa: Etapa): void {
    conversa.etapa = etapa;
  }

  private passarParaDonaRosa(
    telefone: string,
    conversa: Conversa | undefined,
    respostas: string[],
  ): void {
    this.conversas.set(telefone, {
      cliente: conversa?.cliente,
      etapa: { tipo: 'humano', ate: this.agora() + PAUSA_HUMANA },
      atualizadaEm: this.agora(),
      naoEntendidas: 0,
    });
    respostas.push(textos.chamarDonaRosa);
  }

  /** Avança uma etapa. Devolve false quando a resposta não foi entendida. */
  private async seguir(
    telefone: string,
    conversa: Conversa,
    mensagem: MensagemRecebida,
    respostas: string[],
  ): Promise<boolean> {
    const etapa = conversa.etapa;
    const texto = mensagem.texto.trim();

    switch (etapa.tipo) {
      case 'nome': {
        const nome = texto.replace(/\s+/g, ' ');
        if (!/\p{L}{2,}/u.test(nome)) {
          respostas.push(textos.nomeInvalido);
          return false;
        }
        const cliente = await this.clientes.cadastrar({ nome, telefone });
        conversa.cliente = { id: cliente.id, nome: cliente.nome };
        this.irPara(conversa, { tipo: 'menu' });
        respostas.push(
          `${textos.boasVindasNova(cliente.nome)}\n${textos.menu}`,
        );
        return true;
      }

      case 'menu': {
        const i = escolha(texto, OPCOES_DO_MENU);
        if (i === 0) {
          const servicos = await this.servicos.listar({ somenteAtivos: true });
          if (!servicos.length) {
            this.passarParaDonaRosa(telefone, conversa, respostas);
            return true;
          }
          this.irPara(conversa, { tipo: 'servico', servicos });
          respostas.push(textos.servicos(this.nomesDosServicos(servicos)));
          return true;
        }
        if (i === 1) {
          await this.mostrarMeusHorarios(conversa, respostas);
          return true;
        }
        if (i === 2) {
          this.passarParaDonaRosa(telefone, conversa, respostas);
          return true;
        }
        respostas.push(`${textos.naoEntendi}\n${textos.menu}`);
        return false;
      }

      case 'servico': {
        const nomes = this.nomesDosServicos(etapa.servicos);
        const i = escolha(texto, nomes);
        if (i === null) {
          respostas.push(`${textos.naoEntendi}\n${textos.servicos(nomes)}`);
          return false;
        }
        if (i === etapa.servicos.length) {
          // "Outro serviço": sem um serviço do catálogo não dá para marcar sozinho.
          this.passarParaDonaRosa(telefone, conversa, respostas);
          return true;
        }
        this.irPara(conversa, {
          tipo: 'descricao',
          servico: etapa.servicos[i],
        });
        respostas.push(textos.descricao);
        return true;
      }

      case 'descricao': {
        if (!texto && !mensagem.temFoto) {
          respostas.push(textos.descricao);
          return false;
        }
        const descricao = [
          texto,
          mensagem.temFoto ? '(enviou foto pelo WhatsApp)' : '',
        ]
          .filter(Boolean)
          .join(' ');
        const { tiposVisitaDisponiveis } =
          await this.disponibilidade.obterConfiguracoes();
        if (tiposVisitaDisponiveis.length === 1) {
          await this.mostrarDias(
            telefone,
            conversa,
            {
              servico: etapa.servico,
              descricao,
              tipoVisita: tiposVisitaDisponiveis[0],
            },
            respostas,
          );
          return true;
        }
        this.irPara(conversa, {
          tipo: 'tipo',
          servico: etapa.servico,
          descricao,
          tipos: tiposVisitaDisponiveis,
        });
        respostas.push(
          textos.tipos(this.nomesDosTipos(tiposVisitaDisponiveis)),
        );
        return true;
      }

      case 'tipo': {
        const nomes = this.nomesDosTipos(etapa.tipos);
        const i = escolha(texto, nomes);
        if (i === null) {
          respostas.push(`${textos.naoEntendi}\n${textos.tipos(nomes)}`);
          return false;
        }
        await this.mostrarDias(
          telefone,
          conversa,
          {
            servico: etapa.servico,
            descricao: etapa.descricao,
            tipoVisita: etapa.tipos[i],
          },
          respostas,
        );
        return true;
      }

      case 'dia': {
        const { lista, pagina } = this.paginaDeDias(etapa.dias, etapa.pagina);
        const i = escolha(texto, lista);
        if (i === null) {
          respostas.push(`${textos.naoEntendi}\n${textos.dias(lista)}`);
          return false;
        }
        if (i === pagina.length) {
          etapa.pagina += 1;
          respostas.push(
            textos.dias(this.paginaDeDias(etapa.dias, etapa.pagina).lista),
          );
          return true;
        }
        const dia = pagina[i];
        this.irPara(conversa, {
          tipo: 'horario',
          pedido: etapa.pedido,
          dia,
          pagina: 0,
        });
        respostas.push(
          textos.horarios(dia.data, this.paginaDeHorarios(dia, 0).lista),
        );
        return true;
      }

      case 'horario': {
        const { lista, pagina } = this.paginaDeHorarios(
          etapa.dia,
          etapa.pagina,
        );
        const i = escolha(texto, lista);
        if (i === null) {
          respostas.push(
            `${textos.naoEntendi}\n${textos.horarios(etapa.dia.data, lista)}`,
          );
          return false;
        }
        if (i === pagina.length) {
          etapa.pagina += 1;
          respostas.push(
            textos.horarios(
              etapa.dia.data,
              this.paginaDeHorarios(etapa.dia, etapa.pagina).lista,
            ),
          );
          return true;
        }
        this.irPara(conversa, {
          tipo: 'confirmar',
          pedido: etapa.pedido,
          data: etapa.dia.data,
          hora: pagina[i],
        });
        respostas.push(
          this.resumo(conversa, etapa.pedido, etapa.dia.data, pagina[i]),
        );
        return true;
      }

      case 'confirmar': {
        const lista = ['Sim, pode marcar', 'Escolher outro horário'];
        const i =
          escolha(texto, lista) ?? (normalizar(texto) === 'nao' ? 1 : null);
        if (i === null) {
          respostas.push(
            `${textos.naoEntendi}\n${this.resumo(conversa, etapa.pedido, etapa.data, etapa.hora)}`,
          );
          return false;
        }
        if (i === 1) {
          await this.mostrarDias(telefone, conversa, etapa.pedido, respostas);
          return true;
        }
        await this.registrar(telefone, conversa, etapa, respostas);
        return true;
      }

      case 'cancelarQual': {
        const lista = etapa.agendamentos.map((a) => this.linhaDoHorario(a));
        const i = escolha(texto, lista);
        if (i === null) {
          respostas.push(`${textos.naoEntendi}\n${textos.qualCancelar(lista)}`);
          return false;
        }
        const agendamento = etapa.agendamentos[i];
        this.irPara(conversa, { tipo: 'cancelarConfirmar', agendamento });
        respostas.push(
          textos.confirmarCancelamento(
            agendamento.data,
            agendamento.horaInicio,
            OPCOES_DO_CANCELAMENTO,
          ),
        );
        return true;
      }

      case 'cancelarConfirmar': {
        const { agendamento } = etapa;
        const i =
          escolha(texto, OPCOES_DO_CANCELAMENTO) ??
          (normalizar(texto) === 'nao' ? 1 : null);
        if (i === null) {
          respostas.push(
            `${textos.naoEntendi}\n${textos.confirmarCancelamento(agendamento.data, agendamento.horaInicio, OPCOES_DO_CANCELAMENTO)}`,
          );
          return false;
        }
        this.irPara(conversa, { tipo: 'menu' });
        if (i === 1) {
          respostas.push(`${textos.cancelamentoDesistido}\n${textos.menu}`);
          return true;
        }
        await this.agendamentos.cancelar(agendamento.id);
        respostas.push(
          textos.cancelado(agendamento.data, agendamento.horaInicio),
        );
        return true;
      }

      case 'humano':
        return true;
    }
  }

  private async perguntarQualCancelar(
    conversa: Conversa,
    respostas: string[],
  ): Promise<void> {
    const proximos = await this.proximosHorarios(conversa.cliente!.id);
    if (!proximos.length) {
      this.irPara(conversa, { tipo: 'menu' });
      respostas.push(`${textos.semHorarioMarcado}\n${textos.menu}`);
      return;
    }
    this.irPara(conversa, { tipo: 'cancelarQual', agendamentos: proximos });
    respostas.push(
      textos.qualCancelar(proximos.map((a) => this.linhaDoHorario(a))),
    );
  }

  /** Pedidos ainda de pé da cliente, de hoje em diante, do mais próximo ao mais distante. */
  private async proximosHorarios(clienteId: string): Promise<Agendamento[]> {
    const hoje = this.relogio.agoraEmFortaleza().data;
    return (await this.agendamentos.historicoDoCliente(clienteId))
      .filter(
        (a) =>
          a.data >= hoje &&
          (a.status === 'solicitado' || a.status === 'confirmado'),
      )
      .sort((a, b) =>
        (a.data + a.horaInicio).localeCompare(b.data + b.horaInicio),
      );
  }

  /** "segunda-feira, 7 de dezembro, às 08:00 · Barra de calça". */
  private linhaDoHorario(a: Agendamento): string {
    return `${dataPorExtenso(a.data)}, às ${a.horaInicio} · ${a.servico}`;
  }

  private async registrar(
    telefone: string,
    conversa: Conversa,
    etapa: Extract<Etapa, { tipo: 'confirmar' }>,
    respostas: string[],
  ): Promise<void> {
    const cliente = conversa.cliente!;
    try {
      await this.agendamentos.criar(
        {
          clienteId: cliente.id,
          servicoId: etapa.pedido.servico.id,
          data: etapa.data,
          horaInicio: etapa.hora,
          tipoVisita: etapa.pedido.tipoVisita,
          descricao: etapa.pedido.descricao,
        },
        'whatsapp',
      );
    } catch (erro) {
      if (erro instanceof ConflitoError) {
        respostas.push(textos.horarioOcupado);
        await this.mostrarDias(telefone, conversa, etapa.pedido, respostas);
        return;
      }
      this.logger.error(`Pedido não registrado: ${(erro as Error).message}`);
      respostas.push(textos.naoRegistrou);
      return;
    }
    this.conversas.delete(telefone);
    respostas.push(
      textos.pedidoRegistrado(cliente.nome, etapa.data, etapa.hora),
    );
  }

  private async mostrarDias(
    telefone: string,
    conversa: Conversa,
    pedido: Pedido,
    respostas: string[],
  ): Promise<void> {
    const hoje = this.relogio.agoraEmFortaleza().data;
    const { diasMaximosFuturo } =
      await this.disponibilidade.obterConfiguracoes();
    const dias = await this.disponibilidade.diasComHorarioLivre(
      hoje,
      somarDias(hoje, diasMaximosFuturo),
      pedido.servico.id,
    );
    if (!dias.length) {
      respostas.push(textos.semHorario);
      this.passarParaDonaRosa(telefone, conversa, respostas);
      return;
    }
    this.irPara(conversa, { tipo: 'dia', pedido, dias, pagina: 0 });
    respostas.push(textos.dias(this.paginaDeDias(dias, 0).lista));
  }

  private async mostrarMeusHorarios(
    conversa: Conversa,
    respostas: string[],
  ): Promise<void> {
    const proximos = await this.proximosHorarios(conversa.cliente!.id);
    if (!proximos.length) {
      respostas.push(`${textos.semHorarioMarcado}\n${textos.menu}`);
      return;
    }
    respostas.push(
      textos.meusHorarios(
        proximos.map(
          (a) =>
            this.linhaDoHorario(a) +
            (a.status === 'solicitado'
              ? ' (aguardando confirmação)'
              : ' (confirmado)'),
        ),
      ),
    );
  }

  private nomesDosServicos(servicos: Servico[]): string[] {
    return [...servicos.map((s) => s.nome), 'Outro serviço'];
  }

  private nomesDosTipos(tipos: TipoVisita[]): string[] {
    return tipos.map((t) => NOMES_DOS_TIPOS[t]);
  }

  private paginaDeDias(dias: DiaLivre[], pagina: number) {
    const inicio = pagina * DIAS_POR_PAGINA;
    const itens = dias.slice(inicio, inicio + DIAS_POR_PAGINA);
    const lista = itens.map((d) => dataPorExtenso(d.data));
    if (inicio + DIAS_POR_PAGINA < dias.length) lista.push('Ver outros dias');
    return { pagina: itens, lista };
  }

  private paginaDeHorarios(dia: DiaLivre, pagina: number) {
    const inicio = pagina * HORARIOS_POR_PAGINA;
    const itens = dia.horarios.slice(inicio, inicio + HORARIOS_POR_PAGINA);
    const lista = [...itens];
    if (inicio + HORARIOS_POR_PAGINA < dia.horarios.length)
      lista.push('Ver mais horários');
    return { pagina: itens, lista };
  }

  private resumo(
    conversa: Conversa,
    pedido: Pedido,
    data: string,
    hora: string,
  ): string {
    const linha = `${conversa.cliente!.nome} · ${pedido.servico.nome} · ${TIPO_NO_RESUMO[pedido.tipoVisita]}`;
    return textos.resumo(linha, data, hora, [
      'Sim, pode marcar',
      'Escolher outro horário',
    ]);
  }
}
