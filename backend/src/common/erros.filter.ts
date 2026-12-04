import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ConflitoError,
  DadosInvalidosError,
  ErroDeArmazenamento,
  ErroDeDominio,
  NaoEncontradoError,
} from './erros';

/** Traduz os erros de domínio em respostas HTTP com mensagem em português. */
@Catch(ErroDeDominio)
export class ErrosDeDominioFilter implements ExceptionFilter {
  catch(erro: ErroDeDominio, host: ArgumentsHost): void {
    const status =
      erro instanceof DadosInvalidosError
        ? HttpStatus.BAD_REQUEST
        : erro instanceof NaoEncontradoError
          ? HttpStatus.NOT_FOUND
          : erro instanceof ConflitoError
            ? HttpStatus.CONFLICT
            : erro instanceof ErroDeArmazenamento
              ? HttpStatus.SERVICE_UNAVAILABLE
              : HttpStatus.UNPROCESSABLE_ENTITY;
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(status)
      .json({ mensagem: erro.message });
  }
}
