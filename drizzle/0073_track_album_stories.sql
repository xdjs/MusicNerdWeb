-- Album and track stories (xdjs/MusicNerdWeb#1724, 2026-12-10 R&D): one table per level, next to
-- artist_stories. Music Nerd has no album or track catalog, so a story is keyed by its artist and the
-- title the client sent (`*_key` is that title trimmed and lowercased). Stories are only ever added,
-- so mnweb gets select and insert only. Numbered 0073 because 0072 is the api_keys migration.
-- No `position` (Sweetman, 2026-12-10): stories are read newest first by `created_at`, then by kind
-- (artist/album/track, discovery, support), so this also drops `artist_stories.position`. Apply after
-- the MusicNerdAPI release that stops writing `position` (MusicNerdAPI#145 and #147): the API before
-- it inserts `position` and would fail.
BEGIN;
SET LOCAL lock_timeout = '5s';
--> statement-breakpoint
CREATE TABLE "album_stories" (
	"id" uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4() NOT NULL,
	"artist_id" uuid NOT NULL,
	"album_title" text NOT NULL,
	"album_key" text NOT NULL,
	"kind" text NOT NULL,
	"headline" text NOT NULL,
	"text" text NOT NULL,
	"source_url" text,
	"source_title" text,
	"image_url" text,
	"cta_label" text,
	"cta_url" text,
	"created_at" timestamp with time zone DEFAULT (now() AT TIME ZONE 'utc'::text) NOT NULL,
	CONSTRAINT "album_stories_kind_check" CHECK ("album_stories"."kind" in ('album', 'discovery', 'support')),
	CONSTRAINT "album_stories_source_check" CHECK ("album_stories"."kind" = 'support' or ("album_stories"."source_url" is not null and "album_stories"."source_title" is not null)),
	CONSTRAINT "album_stories_cta_check" CHECK ("album_stories"."kind" <> 'support' or ("album_stories"."cta_label" is not null and "album_stories"."cta_url" is not null))
);
--> statement-breakpoint
ALTER TABLE "album_stories" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE TABLE "track_stories" (
	"id" uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4() NOT NULL,
	"artist_id" uuid NOT NULL,
	"track_title" text NOT NULL,
	"track_key" text NOT NULL,
	"album_title" text,
	"kind" text NOT NULL,
	"headline" text NOT NULL,
	"text" text NOT NULL,
	"source_url" text,
	"source_title" text,
	"image_url" text,
	"cta_label" text,
	"cta_url" text,
	"created_at" timestamp with time zone DEFAULT (now() AT TIME ZONE 'utc'::text) NOT NULL,
	CONSTRAINT "track_stories_kind_check" CHECK ("track_stories"."kind" in ('track', 'discovery', 'support')),
	CONSTRAINT "track_stories_source_check" CHECK ("track_stories"."kind" = 'support' or ("track_stories"."source_url" is not null and "track_stories"."source_title" is not null)),
	CONSTRAINT "track_stories_cta_check" CHECK ("track_stories"."kind" <> 'support' or ("track_stories"."cta_label" is not null and "track_stories"."cta_url" is not null))
);
--> statement-breakpoint
ALTER TABLE "track_stories" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "artist_stories" DROP CONSTRAINT "artist_stories_artist_position";
--> statement-breakpoint
ALTER TABLE "artist_stories" DROP COLUMN "position";
--> statement-breakpoint
CREATE INDEX "artist_stories_artist_id" ON "artist_stories" USING btree ("artist_id");
--> statement-breakpoint
CREATE INDEX "album_stories_artist_album" ON "album_stories" USING btree ("artist_id","album_key");
--> statement-breakpoint
CREATE INDEX "track_stories_artist_track" ON "track_stories" USING btree ("artist_id","track_key");
--> statement-breakpoint
ALTER TABLE "album_stories" ADD CONSTRAINT "album_stories_artist_id_artists_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artists"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "track_stories" ADD CONSTRAINT "track_stories_artist_id_artists_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artists"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE POLICY "mnweb_select_album_stories" ON "album_stories" AS PERMISSIVE FOR SELECT TO "mnweb" USING (true);
--> statement-breakpoint
CREATE POLICY "mnweb_insert_album_stories" ON "album_stories" AS PERMISSIVE FOR INSERT TO "mnweb" WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY "mnweb_select_track_stories" ON "track_stories" AS PERMISSIVE FOR SELECT TO "mnweb" USING (true);
--> statement-breakpoint
CREATE POLICY "mnweb_insert_track_stories" ON "track_stories" AS PERMISSIVE FOR INSERT TO "mnweb" WITH CHECK (true);
--> statement-breakpoint
REVOKE ALL ON public.album_stories FROM PUBLIC, anon, authenticated, mnweb;
GRANT SELECT, INSERT ON public.album_stories TO mnweb;
REVOKE ALL ON public.track_stories FROM PUBLIC, anon, authenticated, mnweb;
GRANT SELECT, INSERT ON public.track_stories TO mnweb;
--> statement-breakpoint
COMMIT;
