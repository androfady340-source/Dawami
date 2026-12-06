import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import type { WorkspaceMembership } from "@/lib/workspace.functions";

const STORAGE_KEY = "dawami_active_company";

interface ActiveCompanyValue {
  active: WorkspaceMembership;
  memberships: WorkspaceMembership[];
  setActiveCompany: (companyId: string) => void;
}

const ActiveCompanyContext = createContext<ActiveCompanyValue | null>(null);

export function rememberActiveCompany(companyId: string) {
  try {
    window.localStorage.setItem(STORAGE_KEY, companyId);
  } catch {
    // storage unavailable — selection just won't persist
  }
}

/** Only rendered inside the client-only signed-in area, so reading storage on init is safe. */
export function ActiveCompanyProvider({
  memberships,
  children,
}: {
  memberships: WorkspaceMembership[];
  children: ReactNode;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const setActiveCompany = useCallback((companyId: string) => {
    rememberActiveCompany(companyId);
    setSelectedId(companyId);
  }, []);

  const value = useMemo<ActiveCompanyValue>(() => {
    // The app layout only renders when there is at least one membership.
    const selected = memberships.find((m) => m.companyId === selectedId);
    const active = (selected ?? memberships.find((m) =>
      m.status === "active" && (m.subscriptionStatus === "active" || m.subscriptionStatus === "trial"),
    ) ?? memberships[0]) as WorkspaceMembership;
    return { active, memberships, setActiveCompany };
  }, [memberships, selectedId, setActiveCompany]);

  return <ActiveCompanyContext.Provider value={value}>{children}</ActiveCompanyContext.Provider>;
}

export function useActiveCompany(): ActiveCompanyValue {
  const ctx = useContext(ActiveCompanyContext);
  if (!ctx) throw new Error("useActiveCompany must be used inside ActiveCompanyProvider");
  return ctx;
}
