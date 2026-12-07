-- Artist stories (xdjs/MusicNerdWeb#1724), ported from Music Nerd TV's nuggets; additive.
-- One set per artist. A `stories_generate` job (new research job kind) replaces the whole set
-- in one transaction. Apply before the MusicNerdAPI stories endpoints deploy.
BEGIN;
SET LOCAL lock_timeout = '5s';
--> statement-breakpoint
CREATE TABLE "artist_stories" (
	"id" uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4() NOT NULL,
	"artist_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"kind" text NOT NULL,
	"headline" text NOT NULL,
	"text" text NOT NULL,
	"source_url" text,
	"source_title" text,
	"image_url" text,
	"image_focus_x" numeric,
	"image_focus_y" numeric,
	"image_credit" text,
	"kicker" text,
	"recommended_artist_name" text,
	"recommended_artist_id" uuid,
	"recommended_artist_url" text,
	"cta_label" text,
	"cta_url" text,
	"cta_provider" text,
	"generated_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT (now() AT TIME ZONE 'utc'::text) NOT NULL,
	CONSTRAINT "artist_stories_artist_position" UNIQUE("artist_id","position"),
	CONSTRAINT "artist_stories_kind_check" CHECK ("artist_stories"."kind" in ('artist', 'discovery', 'support')),
	CONSTRAINT "artist_stories_source_check" CHECK ("artist_stories"."kind" = 'support' or ("artist_stories"."source_url" is not null and "artist_stories"."source_title" is not null)),
	CONSTRAINT "artist_stories_cta_check" CHECK ("artist_stories"."kind" <> 'support' or ("artist_stories"."cta_label" is not null and "artist_stories"."cta_url" is not null and "artist_stories"."cta_provider" is not null))
);
--> statement-breakpoint
ALTER TABLE "artist_stories" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "artist_research_jobs" DROP CONSTRAINT "artist_research_jobs_kind_check";
--> statement-breakpoint
ALTER TABLE "artist_stories" ADD CONSTRAINT "artist_stories_artist_id_artists_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artists"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "artist_stories" ADD CONSTRAINT "artist_stories_recommended_artist_id_artists_id_fk" FOREIGN KEY ("recommended_artist_id") REFERENCES "public"."artists"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "artist_research_jobs" ADD CONSTRAINT "artist_research_jobs_kind_check" CHECK ("artist_research_jobs"."kind" in ('social_ingest', 'caption_extract', 'lore_refresh', 'source_search', 'latest_refresh', 'source_extract', 'question_research', 'spotify_match', 'interview_prepare', 'catalog_match', 'unit_sync', 'stories_generate'));
--> statement-breakpoint
CREATE POLICY "mnweb_select_artist_stories" ON "artist_stories" AS PERMISSIVE FOR SELECT TO "mnweb" USING (true);
--> statement-breakpoint
CREATE POLICY "mnweb_insert_artist_stories" ON "artist_stories" AS PERMISSIVE FOR INSERT TO "mnweb" WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY "mnweb_update_artist_stories" ON "artist_stories" AS PERMISSIVE FOR UPDATE TO "mnweb" USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY "mnweb_delete_artist_stories" ON "artist_stories" AS PERMISSIVE FOR DELETE TO "mnweb" USING (true);
--> statement-breakpoint
REVOKE ALL ON public.artist_stories FROM PUBLIC, anon, authenticated, mnweb;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.artist_stories TO mnweb;
--> statement-breakpoint
COMMIT;
