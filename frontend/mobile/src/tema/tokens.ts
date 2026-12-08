/**
 * Tokens visuais do Ateliê da Dona Rosa (specs/SPEC-02-design-atelie-da-dona-rosa.md).
 *
 * Contraste conferido (WCAG): o rosa antigo da spec (#B76E79) dá só 3,8:1 com texto branco,
 * abaixo dos 4,5:1 de texto comum. Por isso ele fica para marca, traços e ícones grandes, e
 * botões e links usam `rosaProfundo` (5,8:1). O mesmo vale para o verde sálvia: o tom da spec
 * (2,4:1) só preenche; texto e ícone usam `salviaTinta` (5,9:1).
 */
export const cores = {
  // Da spec
  rosa: '#B76E79',
  rosaClaro: '#E8B7BE',
  creme: '#FFF9F5',
  branco: '#FFFFFF',
  vinho: '#4A2632',
  cinza: '#766B6B',
  salvia: '#9BAA91',
  borda: '#E9DAD7',
  // Derivados para contraste e estados
  rosaProfundo: '#93525D',
  rosaVeu: '#F8E9EB',
  salviaTinta: '#55664B',
  salviaVeu: '#EEF2EA',
  ambarTinta: '#7A5200',
  ambarVeu: '#FBEFD9',
  erro: '#A12A1F',
  erroVeu: '#FBE9E6',
  riscado: '#D9C3BF',
} as const;

export const fontes = {
  titulo: 'Lora_600SemiBold',
  tituloMedio: 'Lora_500Medium',
  tituloItalico: 'Lora_400Regular_Italic',
  texto: 'NunitoSans_400Regular',
  textoMedio: 'NunitoSans_600SemiBold',
  textoForte: 'NunitoSans_700Bold',
} as const;

/** Escala de tipos em pontos. Nada abaixo de 14 no celular. */
export const tamanhos = {
  auxiliar: 14,
  corpo: 16,
  destaque: 18,
  subtitulo: 20,
  titulo: 26,
  display: 32,
} as const;

export const espacos = {
  xs: 4,
  s: 8,
  m: 12,
  l: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/** Raios diferentes por hierarquia: controles mais firmes, superfícies mais macias. */
export const raios = {
  controle: 10,
  superficie: 16,
  pilula: 999,
} as const;

/** Área de toque mínima confortável (Android recomenda 48 dp). */
export const toqueMinimo = 48;
