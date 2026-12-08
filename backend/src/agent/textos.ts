/**
 * Tudo o que o robô escreve fica aqui, para a Dona Rosa poder ajustar o tom num lugar só.
 * Regra da SPEC-04: nenhum texto fala de preço, prazo ou promete que um serviço pode ser feito.
 */

const DIAS = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];
const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

/** "segunda-feira, 7 de dezembro". */
export function dataPorExtenso(data: string): string {
  const d = new Date(`${data}T12:00:00Z`);
  return `${DIAS[d.getUTCDay()]}, ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
}

export const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0];

/** Lista numerada, uma opção por linha. */
export const opcoes = (lista: string[]) =>
  lista.map((o, i) => `${i + 1}. ${o}`).join('\n');

export const OPCOES_DO_MENU = [
  'Marcar um horário',
  'Ver meus horários',
  'Falar com a Dona Rosa',
];

export const textos = {
  saudacao: (nome: string) =>
    `Olá, ${primeiroNome(nome)}! Aqui é o atendimento do Ateliê da Dona Rosa. 🧵`,
  boasVindasNova: (nome: string) => `Prazer, ${primeiroNome(nome)}! 🧵`,
  pedirNome:
    'Olá! Aqui é o atendimento do Ateliê da Dona Rosa. 🧵\n' +
    'É a primeira vez que você fala com a gente. Qual é o seu nome?',
  nomeInvalido: 'Não entendi o seu nome. Qual é o seu nome?',
  menu: `O que você quer fazer? Responda com o número:\n${opcoes(OPCOES_DO_MENU)}`,
  recomecar: 'Oi de novo! Vamos recomeçar.',
  naoEntendi: 'Não entendi. Responda com o número de uma das opções:',
  audio: 'Ainda não consigo ouvir áudio. Pode escrever, por favor?',
  servicos: (nomes: string[]) =>
    `O que você precisa? Responda com o número:\n${opcoes(nomes)}`,
  descricao:
    'Conte em poucas palavras o que é a peça e o que precisa fazer. ' +
    'Se quiser, mande uma foto.',
  tipos: (nomes: string[]) => `Você quer:\n${opcoes(nomes)}`,
  dias: (lista: string[]) =>
    `Estes dias têm horário livre. Responda com o número:\n${opcoes(lista)}`,
  horarios: (data: string, lista: string[]) =>
    `Horários livres em ${dataPorExtenso(data)}:\n${opcoes(lista)}`,
  resumo: (linha: string, data: string, hora: string, lista: string[]) =>
    `Confere?\n${linha}\n${dataPorExtenso(data)}, às ${hora}\n${opcoes(lista)}`,
  pedidoRegistrado: (nome: string, data: string, hora: string) =>
    `Pronto, ${primeiroNome(nome)}! Seu pedido para ${dataPorExtenso(data)}, às ${hora}, foi registrado. ` +
    'A Dona Rosa vai confirmar e você recebe uma mensagem aqui.',
  horarioOcupado: 'Ah, esse horário acabou de ser ocupado. Escolha outro.',
  semHorario: 'Não encontrei horário livre nos próximos dias.',
  naoRegistrou:
    'Não consegui registrar agora. Tente de novo em alguns minutos ou escreva "atendente".',
  problema:
    'Estou com um problema para consultar a agenda agora. ' +
    'Tente de novo em alguns minutos ou escreva "atendente".',
  semHorarioMarcado: 'Você não tem horário marcado.',
  meusHorarios: (linhas: string[]) =>
    `Seus próximos horários:\n${linhas.map((l) => `• ${l}`).join('\n')}\n` +
    'Para cancelar, escreva "cancelar". Para remarcar, escreva "atendente" que a Dona Rosa ajuda.',
  qualCancelar: (lista: string[]) =>
    `Qual horário você quer cancelar? Responda com o número:\n${opcoes(lista)}`,
  confirmarCancelamento: (data: string, hora: string, lista: string[]) =>
    `Cancelar ${dataPorExtenso(data)}, às ${hora}?\n${opcoes(lista)}`,
  cancelado: (data: string, hora: string) =>
    `Pronto! Seu horário de ${dataPorExtenso(data)}, às ${hora} foi cancelado.`,
  cancelamentoDesistido: 'Tudo bem, seu horário continua marcado.',
  chamarDonaRosa:
    'Vou chamar a Dona Rosa para te responder. Ela responde assim que puder, por aqui mesmo.',
};
