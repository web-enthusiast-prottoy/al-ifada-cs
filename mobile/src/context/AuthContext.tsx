import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  ApiError, apiRequest, flushPendingLogout, getStoredToken, setStoredToken, setUnauthorizedHandler, signOutStoredSession,
} from "@/lib/api";
import type { DashboardMetrics, DashboardResponse, MemberProfile } from "@/lib/types";

interface AuthContextValue {
  bootstrapping: boolean;
  startupError: boolean;
  retryStartup: () => void;
  token: string | null;
  member: MemberProfile | null;
  metrics: DashboardMetrics | null;
  accessRestricted: string | null;
  login: (phone: string, password: string) => Promise<void>;
  register: (payload: Record<string, unknown>) => Promise<void>;
  logout: () => Promise<void>;
  refreshDashboard: () => Promise<void>;
  updateLocalMember: (patch: Partial<MemberProfile>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [bootstrapping, setBootstrapping] = useState(true);
  const [startupError, setStartupError] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [member, setMember] = useState<MemberProfile | null>(null);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [accessRestricted, setAccessRestricted] = useState<string | null>(null);
  const activeToken = useRef<string | null>(null);
  const restoring = useRef(false);

  const resetSession = useCallback(() => {
    activeToken.current = null;
    setToken(null);
    setMember(null);
    setMetrics(null);
    setAccessRestricted(null);
    setStartupError(false);
  }, []);

  const loadDashboard = useCallback(async (session: string) => {
    const data = await apiRequest<DashboardResponse>("/api/v1/member/dashboard", { token: session });
    if (activeToken.current !== session) return;
    if (!data?.member) throw new ApiError("সদস্যের তথ্য লোড করা যায়নি।", 0);
    setMember(data.member);
    setMetrics(data.metrics ?? null);
    setAccessRestricted(data.access ?? null);
    setStartupError(false);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((failedToken) => {
      if (activeToken.current === failedToken) resetSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [resetSession]);

  const restoreSession = useCallback(async () => {
    if (restoring.current) return;
    restoring.current = true;
    try {
      void flushPendingLogout();
      const stored = await getStoredToken();
      if (!stored) return;
      activeToken.current = stored;
      setToken(stored);
      await loadDashboard(stored);
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) setStartupError(true);
    } finally {
      restoring.current = false;
      setBootstrapping(false);
    }
  }, [loadDashboard]);

  useEffect(() => {
    const timer = setTimeout(() => void restoreSession(), 0);
    return () => clearTimeout(timer);
  }, [restoreSession]);

  const retryStartup = useCallback(() => {
    if (restoring.current) return;
    setBootstrapping(true);
    setStartupError(false);
    void restoreSession();
  }, [restoreSession]);

  const setSession = useCallback(async (session: string) => {
    await setStoredToken(session);
    activeToken.current = session;
    setToken(session);
    setStartupError(false);
    void flushPendingLogout();
    try {
      await loadDashboard(session);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) throw error;
      if (activeToken.current === session) setStartupError(true);
    }
  }, [loadDashboard]);

  const login = useCallback(async (phone: string, password: string) => {
    const data = await apiRequest<{ token: string; user: MemberProfile }>("/api/v1/auth/login", {
      method: "POST", body: { phone: phone.trim(), password, client: "member-app" }, token: null, skipAuthRedirect: true,
    });
    if (data?.user?.role !== "MEMBER" || !data.token) {
      throw new Error("এই মোবাইল অ্যাপ শুধুমাত্র সদস্যদের জন্য। প্রশাসনিক কাজের জন্য ওয়েবসাইট ব্যবহার করুন।");
    }
    await setSession(data.token);
  }, [setSession]);

  const register = useCallback(async (payload: Record<string, unknown>) => {
    const data = await apiRequest<{ token?: string }>("/api/v1/auth/register", {
      method: "POST", body: payload, token: null, skipAuthRedirect: true,
    });
    if (!data?.token) throw new Error("নিবন্ধন সম্পন্ন হয়েছে। অনুগ্রহ করে লগইন করুন।");
    await setSession(data.token);
  }, [setSession]);

  const logout = useCallback(async () => {
    const session = activeToken.current;
    try {
      if (session) await signOutStoredSession(session);
    } catch {
      if (session) {
        void apiRequest("/api/v1/auth/logout", { method: "POST", token: session, skipAuthRedirect: true })
          .catch(() => undefined);
      }
    } finally {
      resetSession();
    }
  }, [resetSession]);

  const refreshDashboard = useCallback(async () => {
    const session = activeToken.current;
    if (session) await loadDashboard(session);
  }, [loadDashboard]);

  const updateLocalMember = useCallback((patch: Partial<MemberProfile>) => {
    setMember((previous) => previous ? { ...previous, ...patch } : previous);
  }, []);

  return (
    <AuthContext.Provider value={{
      bootstrapping, startupError, retryStartup, token, member, metrics, accessRestricted, login, register, logout,
      refreshDashboard, updateLocalMember,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
