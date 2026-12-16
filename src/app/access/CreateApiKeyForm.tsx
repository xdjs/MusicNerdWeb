"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { API_KEY_NAME_MAX } from "@/lib/apiKeys/types";
import type { useCreateApiKey } from "./useCreateApiKey";

type Form = Pick<ReturnType<typeof useCreateApiKey>, "name" | "setName" | "canCreate" | "create" | "isPending">;

/** Name a new API key and create it. */
export default function CreateApiKeyForm({ form }: { form: Form }) {
  return (
    <form
      className="flex flex-col gap-2 sm:flex-row sm:items-end"
      onSubmit={event => { event.preventDefault(); if (form.canCreate) form.create(); }}
    >
      <label className="flex-1 space-y-1.5 text-sm font-medium">
        <span>Key name</span>
        <Input
          value={form.name}
          onChange={event => form.setName(event.target.value)}
          maxLength={API_KEY_NAME_MAX}
          placeholder="e.g. Production server"
          className="min-h-11 border"
        />
      </label>
      <Button type="submit" className="min-h-11" disabled={!form.canCreate}>
        {form.isPending ? "Creating…" : "Create key"}
      </Button>
    </form>
  );
}
