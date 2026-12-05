import type { Cliente } from '@/api/tipos';

const semAcento = (texto: string) =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const soDigitos = (texto: string) => texto.replace(/\D/g, '');

/** Ordena por nome e filtra por nome (sem acento) ou por qualquer trecho do telefone. */
export function filtrarClientes(clientes: Cliente[], busca: string): Cliente[] {
  const ordenados = [...clientes].sort((a, b) =>
    semAcento(a.nome).localeCompare(semAcento(b.nome)),
  );
  const termo = busca.trim();
  if (!termo) return ordenados;
  const digitos = soDigitos(termo);
  const nome = semAcento(termo);
  return ordenados.filter(
    (c) =>
      semAcento(c.nome).includes(nome) ||
      (digitos.length >= 3 && soDigitos(c.telefone).includes(digitos)),
  );
}

/** +5585999990001 → (85) 99999-0001. Outros formatos ficam como vieram. */
export function formatarTelefone(telefone: string): string {
  const m = /^\+55(\d{2})(\d{4,5})(\d{4})$/.exec(telefone);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : telefone;
}
