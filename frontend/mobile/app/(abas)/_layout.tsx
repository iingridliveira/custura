import Feather from '@expo/vector-icons/Feather';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { cores, fontes } from '@/tema/tokens';

type Icone = ComponentProps<typeof Feather>['name'];

function IconeDaAba({ nome, ativo }: { nome: Icone; ativo: boolean }) {
  return <Feather name={nome} size={23} color={ativo ? cores.rosaProfundo : cores.cinza} />;
}

const icone = (nome: Icone) =>
  function Icone({ focused }: { focused: boolean }) {
    return <IconeDaAba nome={nome} ativo={focused} />;
  };

/** Navegação inferior da SPEC-02 (seção 5): Início, Agenda, Clientes, Serviços e Ajustes. */
export default function LayoutDasAbas() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: cores.rosaProfundo,
        tabBarInactiveTintColor: cores.cinza,
        tabBarStyle: {
          backgroundColor: cores.branco,
          borderTopColor: cores.borda,
          minHeight: 64,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontFamily: fontes.textoMedio, fontSize: 13 },
        tabBarAllowFontScaling: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', tabBarIcon: icone('home') }} />
      <Tabs.Screen name="agenda" options={{ title: 'Agenda', tabBarIcon: icone('calendar') }} />
      <Tabs.Screen name="clientes" options={{ title: 'Clientes', tabBarIcon: icone('users') }} />
      <Tabs.Screen name="servicos" options={{ title: 'Serviços', tabBarIcon: icone('scissors') }} />
      <Tabs.Screen name="ajustes" options={{ title: 'Ajustes', tabBarIcon: icone('sliders') }} />
    </Tabs>
  );
}
