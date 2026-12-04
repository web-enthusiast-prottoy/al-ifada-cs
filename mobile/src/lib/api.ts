import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const TOKEN_KEY = "acs_member_token";
const SAVED_PHONE_KEY = "acs_saved_phone";
const LOGOUT_KEY = "acs_pending_logout";

const defaultHost = Platform.OS === "android" ? "http://10.0.2.2:3000" : "http://127.0.0.1:3000";
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || defaultHost).replace(/\/+$/, "");

let onUnauthorizedHandler: ((token: string) => void) | null = null;
let tokenWrites = Promise.resolve();
let logoutRequest: Promise<void> | null = null;

export function setUnauthorizedHandler(handler: ((token: string) => void) | null) {
  onUnauthorizedHandler = handler;
}

function readToken(key: string) {
  if (Platform.OS === "web") {
    return Promise.resolve(typeof localStorage !== "undefined" ? localStorage.getItem(key) : null);
  }
  return SecureStore.getItemAsync(key);
}

async function writeToken(key: string, token: string | null) {
  if (Platform.OS === "web") {
    if (typeof localStorage === "undefined") return;
    if (token) localStorage.setItem(key, token);
    else localStorage.removeItem(key);
    return;
  }
  if (token) await SecureStore.setItemAsync(key, token);
  else await SecureStore.deleteItemAsync(key);
}

function queueTokenWrite(operation: () => Promise<void>) {
  const written = tokenWrites.then(operation);
  tokenWrites = written.catch(() => undefined);
  return written;
}

export async function getStoredToken() {
  await tokenWrites;
  return readToken(TOKEN_KEY);
}

export function setStoredToken(token: string) {
  return queueTokenWrite(() => writeToken(TOKEN_KEY, token));
}

function clearStoredToken(token: string) {
  return queueTokenWrite(async () => {
    if (await readToken(TOKEN_KEY) === token) await writeToken(TOKEN_KEY, null);
  });
}

export function flushPendingLogout() {
  if (!logoutRequest) {
    logoutRequest = (async () => {
      await tokenWrites;
      const token = await readToken(LOGOUT_KEY);
      if (!token) return;
      await apiRequest("/api/v1/auth/logout", { method: "POST", token, skipAuthRedirect: true });
      await queueTokenWrite(async () => {
        if (await readToken(LOGOUT_KEY) === token) await writeToken(LOGOUT_KEY, null);
      });
    })().catch(() => undefined).finally(() => { logoutRequest = null; });
  }
  return logoutRequest;
}

export async function signOutStoredSession(token: string) {
  await queueTokenWrite(async () => {
    if (await readToken(TOKEN_KEY) === token) await writeToken(TOKEN_KEY, null);
    await writeToken(LOGOUT_KEY, token);
  });
  void flushPendingLogout();
}

export async function getSavedPhone(): Promise<string | null> {
  if (Platform.OS === "web") {
    return typeof localStorage !== "undefined" ? localStorage.getItem(SAVED_PHONE_KEY) : null;
  }
  return SecureStore.getItemAsync(SAVED_PHONE_KEY);
}

export async function setSavedPhone(phone: string | null): Promise<void> {
  if (Platform.OS === "web") {
    if (typeof localStorage === "undefined") return;
    if (phone) localStorage.setItem(SAVED_PHONE_KEY, phone);
    else localStorage.removeItem(SAVED_PHONE_KEY);
    return;
  }
  if (phone) await SecureStore.setItemAsync(SAVED_PHONE_KEY, phone);
  else await SecureStore.deleteItemAsync(SAVED_PHONE_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    formData?: FormData;
    token?: string | null;
    skipAuthRedirect?: boolean;
  } = {},
): Promise<T> {
  const token = options.token !== undefined ? options.token : await getStoredToken();
  const headers: Record<string, string> = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.formData ? 45_000 : 15_000);
  let response: Response;
  let data: unknown;
  try {
    response = await fetch(API_BASE_URL + path, {
      method: options.method ?? "GET", headers, body, signal: controller.signal,
    });
    data = await response.json().catch(() => null);
  } catch {
    throw new ApiError("সার্ভারের সাথে সংযোগ করা যাচ্ছে না। আবার চেষ্টা করুন।", 0);
  } finally {
    clearTimeout(timeout);
  }

  if (response.status === 401 && token && !options.skipAuthRedirect) {
    await clearStoredToken(token).catch(() => undefined);
    onUnauthorizedHandler?.(token);
  }

  if (!response.ok) {
    const message =
      data && typeof data === "object" && "error" in data && typeof data.error === "string"
        ? data.error
        : "সার্ভারের সাথে সংযোগ করা যাচ্ছে না। আবার চেষ্টা করুন।";
    throw new ApiError(message, response.status);
  }

  return data as T;
}
