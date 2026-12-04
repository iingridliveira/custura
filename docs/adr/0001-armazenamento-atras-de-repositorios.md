# ADR 0001 — Armazenamento atrás de repositórios (Google Sheets no MVP)

- **Status:** aceito
- **Data:** 2026-12-03

## Contexto

Os requisitos (`specs/requisitos-sistema-costura-TDD.md`, seções 1, 9 e 14) pedem Google Sheets como
armazenamento provisório e a possibilidade de migrar para PostgreSQL sem reescrever regras de
negócio, painel Web ou aplicativo Mobile. Os testes não podem depender de uma planilha real.

## Decisão

- Cada aba da planilha corresponde a um repositório abstrato no backend
  (`ClientesRepository`, `ServicosRepository`, `ExpedientesRepository`, `BloqueiosRepository`,
  `ConfiguracoesRepository`, `AgendamentosRepository`), todos derivados de
  `backend/src/common/repositorio.ts`.
- O contrato é mínimo (`listar`, `buscarPorId`, `salvar`, `remover`). Filtros e regras ficam nos
  serviços de negócio, não no armazenamento: uma planilha precisa ler a aba inteira de qualquer forma.
- `backend/src/storage/storage.module.ts` é o único lugar que escolhe a implementação.
- Existe uma implementação em memória (`storage/memoria/`), usada nos testes e no desenvolvimento
  local, e uma no Google Sheets (`storage/google-sheets/`). Ambas passam no mesmo teste de
  contrato (`storage/contrato-repositorio.spec.ts`).
- O adaptador do Sheets localiza colunas pelo nome do cabeçalho (a ordem não importa e colunas
  extras da costureira são preservadas), grava com `valueInputOption=RAW` (o Sheets não converte
  telefone nem hora) e usa só `google-auth-library` + chamadas HTTP, em vez do pacote `googleapis`.
- Planilha configurada pela metade impede o backend de iniciar: cair para memória em silêncio
  faria dados sumirem.
- Datas e horas são gravadas como texto local de America/Fortaleza (`AAAA-MM-DD` e `HH:mm`), que é
  o que aparece legível na planilha. Só `criadoEm` é um instante ISO 8601.

## Consequências

- Trocar Sheets por PostgreSQL = escrever novos repositórios e mudar o `StorageModule`.
- Sem `GOOGLE_SHEETS_SPREADSHEET_ID`, os dados do backend somem ao reiniciar.
- Cada operação lê a aba inteira (o limite gratuito da API é de 60 leituras por minuto por
  usuário). Serve para o volume de um ateliê; um cache curto pode entrar se necessário.
- Quando o Google responde 429 (cota estourada), o adaptador espera até cerca de 30 s antes de
  desistir com 503, então uma requisição pode demorar. Cada falha vai para o log com a causa.
- Com muito volume, o "lê tudo e filtra" fica lento; esse é um dos gatilhos para migrar
  para PostgreSQL (seção 10 dos requisitos).
