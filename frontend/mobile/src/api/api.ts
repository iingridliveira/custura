import { Platform } from 'react-native';
import { criarApi } from './cliente-api';

/**
 * Endereço da API. Defina EXPO_PUBLIC_API_URL em frontend/mobile/.env para usar outro
 * (por exemplo o IP do computador na rede, num celular de verdade).
 * Sem ela: o emulador Android enxerga o computador em 10.0.2.2; web e iOS em 127.0.0.1.
 */
export const ENDERECO_API =
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === 'android' ? 'http://10.0.2.2:3000/api' : 'http://127.0.0.1:3000/api');

export const api = criarApi(ENDERECO_API);
