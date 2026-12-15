"use client";

import { Button } from "@/components/ui/button";
import { formatShortDate } from "@/lib/oauth/formatShortDate";
import type { ApiKey } from "@/lib/apiKeys/types";
import { useDeleteApiKey } from "./useDeleteApiKey";

/** One live key by name and creation date, with Delete that asks once inline. */
export default function ApiKeyRow({ apiKey }: { apiKey: ApiKey }) {
  const { confirming, ask, keep, remove, isPending } = useDeleteApiKey(apiKey);

  return (
    <li className="flex flex-col gap-3 border-b py-4 last:border-b-0">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words font-semibold">{apiKey.name}</p>
          <p className="text-[13px] text-muted-foreground">{`Created ${formatShortDate(apiKey.createdAt)}`}</p>
        </div>
        {!confirming && (
          <Button variant="outline" className="min-h-11 shrink-0" aria-label={`Delete ${apiKey.name}`} onClick={ask}>Delete</Button>
        )}
      </div>
      {confirming && (
        <div className="flex flex-col gap-3">
          <p className="text-sm">{`Delete ${apiKey.name}? Anything using it stops working at once.`}</p>
          <div className="flex gap-2 sm:justify-end">
            <Button variant="outline" className="min-h-11 flex-1 sm:flex-none" disabled={isPending} onClick={keep}>Keep</Button>
            <Button variant="destructive" className="min-h-11 flex-1 sm:flex-none" disabled={isPending} aria-label={`Confirm delete ${apiKey.name}`} onClick={remove}>
              Delete
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
