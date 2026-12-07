import { Capacitor } from '@capacitor/core';

import { getToken, removeToken } from './tokenStorage';
import type { PaginationMeta } from './types';

const fallbackBase = Capacitor.isNativePlatform() ? 'http://10.0.2.2:8080/api' : 'http://localhost:8080/api';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? fallbackBase).replace(/\/$/, '');

const API_ORIGIN = new URL(API_BASE_URL).origin;

// Backend image URLs are web-root relative, so the SPA must resolve them against the API host.
export function assetUrl(path: string | null | undefined): string | null {
  if (!path) {
    return null;
  }
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly errors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: object | FormData;
  auth?: boolean;
}

interface Envelope<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    errors?: Record<string, string[]>;
  };
  meta?: { pagination?: PaginationMeta };
}

export interface Page<T> {
  items: T;
  pagination?: PaginationMeta;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const page = await requestPage<T>(path, options);
  return page.items;
}

export async function requestProfileImage(): Promise<Blob> {
  const token = await getToken();
  if (!token) {
    throw new ApiError(401, 'unauthorized', 'Sign in to view your profile photo.');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/profile/image`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        'X-Cafebara-Client': Capacitor.isNativePlatform() ? 'mobile' : 'web',
        'X-Cafebara-App': 'customer',
      },
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(0, 'network_error', 'Cannot reach the Cafébara server.');
  }

  if (!response.ok) {
    if (response.status === 401) {
      await removeToken();
      window.dispatchEvent(new CustomEvent('cafebara:unauthorized'));
    }
    throw new ApiError(response.status, 'image_error', 'Could not load your profile photo.');
  }
  return response.blob();
}

export async function requestPage<T>(path: string, options: RequestOptions = {}): Promise<Page<T>> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Cafebara-Client': Capacitor.isNativePlatform() ? 'mobile' : 'web',
    'X-Cafebara-App': 'customer',
  };
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (options.body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.auth !== false) {
    const token = await getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : isFormData ? (options.body as FormData) : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, 'network_error', 'Cannot reach the Cafébara server.');
  }

  let envelope: Envelope<T>;
  try {
    envelope = (await response.json()) as Envelope<T>;
  } catch {
    throw new ApiError(response.status, 'invalid_response', 'Unexpected server response.');
  }

  if (!response.ok || !envelope.success) {
    const error = envelope.error;
    const apiError = new ApiError(
      response.status,
      error?.code ?? 'request_failed',
      error?.code === 'forbidden'
        ? 'Your access has changed. Please contact an administrator.'
        : (error?.message ?? 'Request failed.'),
      error?.errors ?? {},
    );
    if (response.status === 401 && options.auth !== false) {
      await removeToken();
      window.dispatchEvent(new CustomEvent('cafebara:unauthorized'));
    }
    throw apiError;
  }

  if (envelope.data === undefined) {
    throw new ApiError(response.status, 'invalid_response', 'Missing response data.');
  }

  return { items: envelope.data, pagination: envelope.meta?.pagination };
}

export function firstError(error: unknown): string {
  if (error instanceof ApiError) {
    const errors = Object.values(error.errors).flat();
    return errors[0] ?? error.message;
  }
  return error instanceof Error ? error.message : 'Something went wrong.';
}
