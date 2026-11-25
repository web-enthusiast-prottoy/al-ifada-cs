import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  apiRequest,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from "@/lib/api";
import type { DashboardMetrics, DashboardResponse, MemberProfile } from "@/lib/types";

interface AuthContextValue {
  bootstrapping: boolean;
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
  const [token, setToken] = useState<string | null>(null);
  const [member, setMember] = useState<MemberProfile | null>(null);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [accessRestricted, setAccessRestricted] = useState<string | null>(null);

  const resetSession = useCallback(async () => {
    await clearStoredToken();
    setToken(null);
    setMember(null);
    setMetrics(null);
    setAccessRestricted(null);
  }, []);

  const loadDashboard = useCallback(async (activeToken: string) => {
    const data = await apiRequest<DashboardResponse>("/api/v1/member/dashboard", {
      token: activeToken,
    });
    setMember(data.member);
    setMetrics(data.metrics ?? null);
    setAccessRestricted(data.access ?? null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null);
      setMember(null);
      setMetrics(null);
      setAccessRestricted(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        const stored = await getStoredToken();
        if (!stored) return;
        setToken(stored);
        await loadDashboard(stored);
      } catch {
        await clearStoredToken();
        if (active) {
          setToken(null);
          setMember(null);
          setMetrics(null);
        }
      } finally {
        if (active) setBootstrapping(false);
      }
    }
    void bootstrap();
    return () => {
      active = false;
    };
  }, [loadDashboard]);

  const login = useCallback(
    async (phone: string, password: string) => {
      const data = await apiRequest<{
        success: boolean;
        token: string;
        user: MemberProfile;
      }>("/api/v1/auth/login", {
        method: "POST",
        body: { phone: phone.trim(), password },
        token: null,
        skipAuthRedirect: true,
      });

      if (data.user.role !== "MEMBER") {
        throw new Error(
          "এই মোবাইল অ্যাপ শুধুমাত্র সদস্যদের জন্য। প্রশাসনিক কাজের জন্য ওয়েবসাইট ব্যবহার করুন।",
        );
      }

      await setStoredToken(data.token);
      setToken(data.token);
      await loadDashboard(data.token);
    },
    [loadDashboard],
  );

  const register = useCallback(
    async (payload: Record<string, unknown>) => {
      const data = await apiRequest<{
        success: boolean;
        token?: string;
        user?: MemberProfile;
      }>("/api/v1/auth/register", {
        method: "POST",
        body: payload,
        token: null,
        skipAuthRedirect: true,
      });

      if (!data.token) {
        throw new Error("নিবন্ধন সম্পন্ন হয়েছে। অনুগ্রহ করে লগইন করুন।");
      }

      await setStoredToken(data.token);
      setToken(data.token);
      await loadDashboard(data.token);
    },
    [loadDashboard],
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest("/api/v1/auth/logout", {
        method: "POST",
        skipAuthRedirect: true,
      });
    } catch {
      // Clear local session regardless of network reachability
    } finally {
      await resetSession();
    }
  }, [resetSession]);

  const refreshDashboard = useCallback(async () => {
    if (!token) return;
    await loadDashboard(token);
  }, [loadDashboard, token]);

  const updateLocalMember = useCallback((patch: Partial<MemberProfile>) => {
    setMember((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        bootstrapping,
        token,
        member,
        metrics,
        accessRestricted,
        login,
        register,
        logout,
        refreshDashboard,
        updateLocalMember,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
