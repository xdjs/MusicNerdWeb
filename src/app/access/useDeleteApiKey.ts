"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { deleteApiKey } from "@/lib/apiKeys/deleteApiKey";
import { API_KEYS_QUERY_KEY, type ApiKey } from "@/lib/apiKeys/types";

/** Delete for one key: asks once inline, then revokes it and refreshes the list. */
export function useDeleteApiKey(apiKey: ApiKey) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [confirming, setConfirming] = useState(false);
  const { mutate, isPending } = useMutation({
    mutationFn: () => deleteApiKey(apiKey.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: API_KEYS_QUERY_KEY }),
    onError: error => toast({ title: `Could not delete ${apiKey.name}`, description: error.message, variant: "destructive" }),
  });

  return { confirming, ask: () => setConfirming(true), keep: () => setConfirming(false), remove: () => mutate(), isPending };
}
