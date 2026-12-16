"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import ApiKeyRow from "./ApiKeyRow";
import CreateApiKeyForm from "./CreateApiKeyForm";
import NewApiKey from "./NewApiKey";
import { useApiKeys } from "./useApiKeys";
import { useCreateApiKey } from "./useCreateApiKey";

/**
 * The signed-in user's long-lived API keys for servers (#1761): make one,
 * shown once; list them by name; delete one, which stops it at once.
 */
export default function ApiKeys() {
  const { data, isLoading, isError, refetch } = useApiKeys();
  const form = useCreateApiKey();

  return (
    <Card>
      <CardHeader>
        <CardTitle>API keys</CardTitle>
        <CardDescription>
          For servers: a key acts as you and lasts until you delete it. Send it in the <code className="font-mono">x-api-key</code> header.{" "}
          <a href="https://docs.musicnerd.net/authentication" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">How to use a key</a>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {form.created ? <NewApiKey created={form.created} onDone={form.dismiss} /> : <CreateApiKeyForm form={form} />}
        {isLoading ? (
          <p className="py-6 text-center text-muted-foreground">Loading API keys…</p>
        ) : isError ? (
          <div className="py-6 text-center">
            <p className="mb-4 text-muted-foreground">Could not load your API keys.</p>
            <Button onClick={() => refetch()}>Try again</Button>
          </div>
        ) : data?.length ? (
          <ul>{data.map(apiKey => <ApiKeyRow key={apiKey.id} apiKey={apiKey} />)}</ul>
        ) : (
          <p className="py-6 text-center text-muted-foreground">No API keys yet.</p>
        )}
      </CardContent>
    </Card>
  );
}
