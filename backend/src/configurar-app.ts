import { INestApplication } from '@nestjs/common';
import { ErrosDeDominioFilter } from './common/erros.filter';

/**
 * Páginas abertas neste computador (ex.: o app Mobile rodando no navegador pelo Expo).
 * Enquanto a API não tiver autenticação, nenhuma outra origem é liberada.
 */
const ORIGEM_LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

/** Configuração compartilhada entre o servidor real e os testes de API. */
export function configurarApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new ErrosDeDominioFilter());
  app.enableCors({ origin: ORIGEM_LOCAL });
}
