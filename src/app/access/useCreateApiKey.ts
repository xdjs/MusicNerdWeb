"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { createApiKey } from "@/lib/apiKeys/createApiKey";
import { API_KEYS_QUERY_KEY, type CreatedApiKey } from "@/lib/apiKeys/types";

/**
 * The create-a-key form: the name being typed, and the key just made, held
 * only until Done because it can't be shown again.
 */
export function useCreateApiKey() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [created, setCreated] = useState<CreatedApiKey | null>(null);
  const { mutate, isPending } = useMutation({
    mutationFn: () => createApiKey(name.trim()),
    onSuccess: made => {
      setCreated(made);
      setName("");
      queryClient.invalidateQueries({ queryKey: API_KEYS_QUERY_KEY });
    },
    onError: error => toast({ title: "Could not create the API key", description: error.message, variant: "destructive" }),
  });

  return {
    name,
    setName,
    canCreate: name.trim().length > 0 && !isPending,
    create: () => mutate(),
    isPending,
    created,
    dismiss: () => setCreated(null),
  };
}
