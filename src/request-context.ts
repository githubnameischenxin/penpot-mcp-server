import { AsyncLocalStorage } from 'node:async_hooks';

interface RequestContext {
  accessToken?: string;
}

const requestContextStorage = new AsyncLocalStorage<RequestContext>();
const sessionAccessTokens = new Map<string, string>();

function normalizeHeaderValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

export function extractBearerToken(
  authorizationHeader: string | string[] | undefined
): string | undefined {
  const value = normalizeHeaderValue(authorizationHeader)?.trim();
  if (!value) {
    return undefined;
  }

  const match = /^Bearer\s+(.+)$/i.exec(value);
  return match?.[1]?.trim() || undefined;
}

export function getSessionId(sessionIdHeader: string | string[] | undefined): string | undefined {
  return normalizeHeaderValue(sessionIdHeader)?.trim() || undefined;
}

export function runWithRequestAccessToken<T>(accessToken: string | undefined, fn: () => T): T {
  return requestContextStorage.run({ accessToken }, fn);
}

export function getRequestAccessToken(): string | undefined {
  return requestContextStorage.getStore()?.accessToken;
}

export function storeSessionAccessToken(sessionId: string, accessToken: string): void {
  sessionAccessTokens.set(sessionId, accessToken);
}

export function getSessionAccessToken(sessionId: string | undefined): string | undefined {
  if (!sessionId) {
    return undefined;
  }
  return sessionAccessTokens.get(sessionId);
}

export function deleteSessionAccessToken(sessionId: string): void {
  sessionAccessTokens.delete(sessionId);
}
