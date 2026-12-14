import { QueryClient } from "@tanstack/react-query";

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        gcTime: 5 * 60_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

/** Central key factory so realtime handlers and pages agree on cache identity. */
export const keys = {
  me: ["me"] as const,
  bootstrap: ["bootstrap"] as const,
  conversations: ["conversations"] as const,
  conversation: (id: string) => ["conversation", id] as const,
  messages: (id: string) => ["messages", id] as const,
  pinned: (id: string) => ["pinned", id] as const,
  contacts: ["contacts"] as const,
  notifications: ["notifications"] as const,
  saved: ["saved"] as const,
  search: (q: string, conversationId?: string | null) =>
    ["search", q, conversationId ?? "all"] as const,
  adminReports: (status: string) => ["admin-reports", status] as const,
};
