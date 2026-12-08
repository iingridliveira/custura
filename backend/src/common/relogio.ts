import { Injectable } from '@nestjs/common';
import { dataHoraEmFortaleza } from './fuso-horario';

/** Fonte do horário atual. Injetada para os testes não dependerem do relógio real. */
export abstract class Relogio {
  abstract agora(): Date;

  /** Data e hora atuais em America/Fortaleza. */
  agoraEmFortaleza(): { data: string; hora: string } {
    return dataHoraEmFortaleza(this.agora());
  }
}

@Injectable()
export class RelogioDoSistema extends Relogio {
  agora(): Date {
    return new Date();
  }
}

export class RelogioFixo extends Relogio {
  private instante: Date;

  constructor(iso: string) {
    super();
    this.instante = new Date(iso);
  }

  agora(): Date {
    return new Date(this.instante);
  }

  ajustar(iso: string): void {
    this.instante = new Date(iso);
  }
}
