import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const TOKEN_KEY = "acs_member_token";
const SAVED_PHONE_KEY = "acs_saved_phone";

const defaultHost = Platform.OS === "android" ? "http://10.0.2.2:3000" : "http://127.0.0.1:3000";
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || defaultHost).replace(/\/+$/, "");

let onUnauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorizedHandler = handler;
}

export async function getStoredToken(): Promise<string | null> {
  if (Platform.OS === "web") {
    return typeof localStorage !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function setStoredToken(token: string): Promise<void> {
  if (Platform.OS === "web") {
    if (typeof localStorage !== "undefined") localStorage.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearStoredToken(): Promise<void> {
  if (Platform.OS === "web") {
    if (typeof localStorage !== "undefined") localStorage.removeItem(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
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

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? "GET",
    headers,
    body,
  });

  const data = await response.json().catch(() => null);

  if (response.status === 401 && !options.skipAuthRedirect) {
    await clearStoredToken();
    onUnauthorizedHandler?.();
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
