import {
  Lora_400Regular_Italic,
  Lora_500Medium,
  Lora_600SemiBold,
} from '@expo-google-fonts/lora';
import {
  NunitoSans_400Regular,
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
} from '@expo-google-fonts/nunito-sans';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProvedorDeAviso } from '@/components/Aviso';
import { cores, fontes } from '@/tema/tokens';

void SplashScreen.preventAutoHideAsync();

export default function LayoutRaiz() {
  // Se a fonte falhar, segue com a do sistema em vez de travar na abertura.
  const [carregadas, erro] = useFonts({
    Lora_400Regular_Italic,
    Lora_500Medium,
    Lora_600SemiBold,
    NunitoSans_400Regular,
    NunitoSans_600SemiBold,
    NunitoSans_700Bold,
  });

  useEffect(() => {
    if (carregadas || erro) void SplashScreen.hideAsync();
  }, [carregadas, erro]);

  if (!carregadas && !erro) return null;

  return (
    <SafeAreaProvider>
      <ProvedorDeAviso>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: cores.creme },
            headerShadowVisible: false,
            headerTintColor: cores.rosaProfundo,
            headerTitleStyle: { fontFamily: fontes.titulo, color: cores.vinho },
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: { backgroundColor: cores.creme },
          }}
        >
          <Stack.Screen name="(abas)" options={{ headerShown: false }} />
          <Stack.Screen name="agendamento/[id]" options={{ title: 'Agendamento' }} />
          <Stack.Screen
            name="agendamento/novo"
            options={{ title: 'Novo agendamento', presentation: 'modal' }}
          />
          <Stack.Screen name="cliente/[id]" options={{ title: 'Cliente' }} />
          <Stack.Screen
            name="cliente/novo"
            options={{ title: 'Nova cliente', presentation: 'modal' }}
          />
          <Stack.Screen name="servico/[id]" options={{ title: 'Serviço' }} />
          <Stack.Screen name="semana/[dia]" options={{ title: 'Semana padrão' }} />
          <Stack.Screen name="dia/[data]" options={{ title: 'Horário do dia' }} />
          <Stack.Screen
            name="bloqueio/novo"
            options={{ title: 'Bloquear horário', presentation: 'modal' }}
          />
        </Stack>
      </ProvedorDeAviso>
    </SafeAreaProvider>
  );
}
