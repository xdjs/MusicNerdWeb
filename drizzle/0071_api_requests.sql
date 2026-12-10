-- API requests (xdjs/MusicNerdWeb#1724): one row per MusicNerdAPI call, recording which
-- endpoint was called and by whom (user_id is null for anonymous calls); additive. Written
-- by MusicNerdAPI's proxy. Apply before that proxy deploys.
BEGIN;
SET LOCAL lock_timeout = '5s';
--> statement-breakpoint
CREATE TABLE "api_requests" (
	"id" uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4() NOT NULL,
	"method" text NOT NULL,
	"path" text NOT NULL,
	"user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "api_requests" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "api_requests" ADD CONSTRAINT "api_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "api_requests_created_at" ON "api_requests" USING btree ("created_at");
--> statement-breakpoint
CREATE INDEX "api_requests_user_id" ON "api_requests" USING btree ("user_id");
--> statement-breakpoint
CREATE POLICY "mnweb_select_api_requests" ON "api_requests" AS PERMISSIVE FOR SELECT TO "mnweb" USING (true);
--> statement-breakpoint
CREATE POLICY "mnweb_insert_api_requests" ON "api_requests" AS PERMISSIVE FOR INSERT TO "mnweb" WITH CHECK (true);
--> statement-breakpoint
REVOKE ALL ON public.api_requests FROM PUBLIC, anon, authenticated, mnweb;
GRANT SELECT, INSERT ON public.api_requests TO mnweb;
--> statement-breakpoint
COMMIT;
