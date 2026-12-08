import { router } from 'expo-router';
import { useState } from 'react';
import { api } from '@/api/api';
import { useAviso } from '@/components/Aviso';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { FormularioDeCliente } from '@/features/clientes/FormularioDeCliente';

export default function NovaCliente() {
  const avisar = useAviso();
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string>();

  return (
    <Tela bordas={['bottom']}>
      {erro && !/telefone/i.test(erro) ? <Texto variante="auxiliar">{erro}</Texto> : null}
      <FormularioDeCliente
        acao="Cadastrar cliente"
        salvando={salvando}
        erroDoServidor={erro}
        onSalvar={async (dados) => {
          setSalvando(true);
          setErro(undefined);
          try {
            await api.clientes.cadastrar(dados);
            avisar(`${dados.nome} cadastrada`);
            router.back();
          } catch (e) {
            setErro((e as Error).message);
          } finally {
            setSalvando(false);
          }
        }}
      />
    </Tela>
  );
}
