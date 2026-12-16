"use client";

import { useQuery } from "@tanstack/react-query";
import { usePrivy } from "@privy-io/react-auth";
import { fetchApiKeys } from "@/lib/apiKeys/fetchApiKeys";
import { API_KEYS_QUERY_KEY } from "@/lib/apiKeys/types";

/** The signed-in user's live API keys, loaded once Privy is ready and they are signed in. */
export function useApiKeys() {
  const { ready, authenticated } = usePrivy();
  return useQuery({ queryKey: API_KEYS_QUERY_KEY, queryFn: fetchApiKeys, enabled: ready && authenticated });
}
