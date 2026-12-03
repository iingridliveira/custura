import { INestApplication } from '@nestjs/common';
import { ErrosDeDominioFilter } from './common/erros.filter';

/** Configuração compartilhada entre o servidor real e os testes de API. */
export function configurarApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new ErrosDeDominioFilter());
}
