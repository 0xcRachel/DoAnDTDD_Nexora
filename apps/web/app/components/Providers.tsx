import { QueryClientProvider } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { makeQueryClient } from "~/lib/query";
import { useThemeStore, watchSystemTheme } from "~/lib/theme";
import type { Bootstrap, Me, RealtimeConfig } from "~/lib/types";

interface SessionValue {
  app: Bootstrap["app"];
  features: Record<string, boolean>;
  realtime: RealtimeConfig | null;
  user: Me | null;
  setUser: (user: Me | null) => void;
}

const SessionContext = createContext<SessionValue | null>(null);

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (value === null) throw new Error("useSession must be used inside <Providers>.");
  return value;
}

export function useMe(): Me | null {
  return useSession().user;
}

export function useFeatures(): Record<string, boolean> {
  return useSession().features;
}

export function Providers({ bootstrap, children }: { bootstrap: Bootstrap | null; children: ReactNode }) {
  const [queryClient] = useState(() => makeQueryClient());
  const [user, setUser] = useState<Me | null>(bootstrap?.user ?? null);

  const bootstrapUserId = bootstrap?.user?.id ?? null;
  const serverTheme = bootstrap?.user?.settings.theme ?? null;

  useEffect(() => {
    setUser((current) => (current?.id === bootstrapUserId ? current : (bootstrap?.user ?? null)));
  }, [bootstrapUserId, bootstrap?.user]);

  useEffect(() => {
    useThemeStore.getState().hydrate();
    return watchSystemTheme();
  }, []);

  // The account preference is the source of truth once it lands. It is also
  // cached locally so the next cold start paints from the right palette before
  // this bootstrap request finishes.
  useEffect(() => {
    if (!serverTheme) return;
    const store = useThemeStore.getState();
    if (!store.hydrated) {
      store.hydrate();
      if (useThemeStore.getState().theme !== serverTheme) {
        useThemeStore.getState().setTheme(serverTheme, false);
      }
      return;
    }
    if (store.theme !== serverTheme) store.setTheme(serverTheme);
  }, [serverTheme]);

  const value = useMemo<SessionValue>(
    () => ({
      app: bootstrap?.app ?? { name: "NEXORA", locale: "vi", max_upload_bytes: 20 * 1024 * 1024 },
      features: bootstrap?.features ?? {},
      realtime: bootstrap?.realtime ?? null,
      user,
      setUser,
    }),
    [bootstrap, user],
  );

  return (
    <SessionContext.Provider value={value}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </SessionContext.Provider>
  );
}
