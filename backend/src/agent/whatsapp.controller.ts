import { Controller, Get } from '@nestjs/common';
import {
  AtendimentoWhatsApp,
  StatusDoWhatsApp,
} from './whatsapp/atendimento-whatsapp';

@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly atendimento: AtendimentoWhatsApp) {}

  /** Para Ajustes > WhatsApp no app. A pausa do robô muda em PATCH /agenda/configuracoes. */
  @Get('status')
  status(): Promise<StatusDoWhatsApp> {
    return this.atendimento.status();
  }
}
