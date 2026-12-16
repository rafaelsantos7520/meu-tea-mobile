import axios, { AxiosError } from 'axios';
import { Platform } from 'react-native';

function resolveBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) {
    if (Platform.OS === 'web') {
      return 'http://127.0.0.1:8000/api/v1';
    }
    return configured.replace(/\/+$/, '');
  }

  return Platform.OS === 'android'
    ? 'http://10.0.2.2:8000/api/v1'
    : 'http://127.0.0.1:8000/api/v1';
}

let currentToken: string | null = null;

export function setAuthToken(token: string | null): void {
  currentToken = token;
}

export function getAuthToken(): string | null {
  return currentToken;
}

export const apiClient = axios.create({
  baseURL: resolveBaseUrl(),
  timeout: 45000,
  headers: {
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (currentToken) {
    config.headers.Authorization = `Bearer ${currentToken}`;
  }
  return config;
});

interface LaravelErrorBody {
  message?: string;
  errors?: Record<string, string[]>;
}

export function extractApiError(error: unknown, fallback = 'Ocorreu um erro. Tente novamente.'): string {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<LaravelErrorBody>;
    if (axiosError.code === 'ECONNABORTED') {
      return 'O servidor demorou para responder (timeout). Tente novamente em instantes.';
    }
    if (!axiosError.response) {
      return 'Não foi possível conectar ao servidor. Verifique sua internet ou se a API Laravel está rodando.';
    }

    const data = axiosError.response.data;
    if (data?.errors) {
      const firstField = Object.values(data.errors)[0];
      if (Array.isArray(firstField) && firstField[0]) {
        return firstField[0];
      }
    }

    if (data?.message) {
      return data.message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
