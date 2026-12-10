-- API keys (xdjs/MusicNerdWeb#1724): long-lived keys for partner servers; additive. A key acts
-- as the user who made it. Only the key's SHA-256 is stored (key_hash); revoking sets
-- revoked_at. Written and read by MusicNerdAPI. Apply before the API keys endpoints deploy.
BEGIN;
SET LOCAL lock_timeout = '5s';
--> statement-breakpoint
CREATE TABLE "api_keys" (
	"id" uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"key_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "api_keys_key_hash" UNIQUE("key_hash")
);
--> statement-breakpoint
ALTER TABLE "api_keys" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "api_keys" ADD CONSTRAINT "api_keys_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "api_keys_user_id" ON "api_keys" USING btree ("user_id");
--> statement-breakpoint
CREATE POLICY "mnweb_select_api_keys" ON "api_keys" AS PERMISSIVE FOR SELECT TO "mnweb" USING (true);
--> statement-breakpoint
CREATE POLICY "mnweb_insert_api_keys" ON "api_keys" AS PERMISSIVE FOR INSERT TO "mnweb" WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY "mnweb_update_api_keys" ON "api_keys" AS PERMISSIVE FOR UPDATE TO "mnweb" USING (true) WITH CHECK (true);
--> statement-breakpoint
REVOKE ALL ON public.api_keys FROM PUBLIC, anon, authenticated, mnweb;
GRANT SELECT, INSERT, UPDATE ON public.api_keys TO mnweb;
--> statement-breakpoint
COMMIT;
