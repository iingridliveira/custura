import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

type Estado<T> =
  | { fase: 'carregando'; dados?: T }
  | { fase: 'pronto'; dados: T }
  | { fase: 'erro'; erro: Error; dados?: T };

/**
 * Busca dados sempre que a tela ganha foco, para refletir o que mudou em outra tela.
 * Mantém os dados anteriores enquanto recarrega, para a tela não piscar.
 */
export function useCarregar<T>(buscar: () => Promise<T>, deps: unknown[] = []) {
  const [estado, setEstado] = useState<Estado<T>>({ fase: 'carregando' });
  const pedido = useRef(0);
  // A função de busca muda a cada render; o que decide recarregar são as `deps`.
  const buscarAtual = useRef(buscar);
  useEffect(() => {
    buscarAtual.current = buscar;
  });
  const chave = JSON.stringify(deps);

  const recarregar = useCallback(async () => {
    const meu = ++pedido.current;
    setEstado((e) => ({ fase: 'carregando', dados: e.dados }));
    try {
      const dados = await buscarAtual.current();
      if (meu === pedido.current) setEstado({ fase: 'pronto', dados });
    } catch (erro) {
      if (meu === pedido.current)
        setEstado((e) => ({ fase: 'erro', erro: erro as Error, dados: e.dados }));
    }
    // `chave` é proposital: trocar de dia ou de id precisa gerar outra função e recarregar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  useFocusEffect(
    useCallback(() => {
      void recarregar();
    }, [recarregar]),
  );

  return { ...estado, recarregar };
}
