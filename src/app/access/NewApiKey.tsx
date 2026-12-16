"use client";

import { Button } from "@/components/ui/button";
import { useCopy } from "@/hooks/useCopy";
import type { CreatedApiKey } from "@/lib/apiKeys/types";

/** A key just made, shown this once: copy it, then Done hides it for good. */
export default function NewApiKey({ created, onDone }: { created: CreatedApiKey; onDone: () => void }) {
  const { copied, copy } = useCopy(created.key);

  return (
    <div role="status" className="space-y-3 rounded-lg border border-highlightpink/40 bg-highlightpink/[0.06] p-4">
      <p className="text-sm">
        <strong className="font-semibold">{created.apiKey.name}</strong>
        {" "}
        <span className="text-muted-foreground">is ready. Copy it now: it won’t be shown again.</span>
      </p>
      <pre className="rounded-lg border bg-muted p-4 font-mono text-sm break-all whitespace-pre-wrap">{created.key}</pre>
      <div className="flex flex-wrap gap-2">
        <Button onClick={copy}>{copied ? "Copied" : "Copy key"}</Button>
        <Button variant="outline" onClick={onDone}>Done</Button>
      </div>
    </div>
  );
}
