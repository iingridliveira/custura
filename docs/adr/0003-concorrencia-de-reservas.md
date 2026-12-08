# ADR 0003 — Concorrência de reservas com fila no processo

- **Status:** aceito (provisório, válido enquanto houver um único processo do backend)
- **Data:** 2026-12-03

## Contexto

Google Sheets não tem transações. Se duas pessoas pedirem o mesmo horário ao mesmo tempo, "ler a
agenda e depois gravar" deixa as duas reservas passarem. Um teste reproduziu isso antes da
correção (`appointments.service.spec.ts`, "impede que duas reservas simultâneas…").

## Decisão

- Toda operação que verifica a agenda e grava (criar, remarcar, cancelar, reativar) passa por uma
  `FilaExclusiva` (`backend/src/common/fila-exclusiva.ts`) dentro do `AppointmentsService`.
- A validação final da disponibilidade acontece dentro da fila, imediatamente antes da gravação.
- Se a gravação falhar, o erro é propagado e nada é confirmado ao cliente.

## Consequências

- Garante exclusividade **apenas com uma instância do backend** e desde que ninguém edite a aba
  `Agendamentos` à mão no mesmo momento.
- Rodar mais de uma instância exige uma trava compartilhada (por exemplo `SELECT … FOR UPDATE` ou
  restrição de exclusão no PostgreSQL). Esse é o gatilho para antecipar a migração.
- A "reserva temporária" citada nos requisitos (segurar o horário enquanto o cliente confirma)
  ainda não foi implementada: o horário só é tomado na confirmação.
