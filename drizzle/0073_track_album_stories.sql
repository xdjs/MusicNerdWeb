-- Album and track stories (xdjs/MusicNerdWeb#1724), in one table renamed from artist_stories to
-- stories (Sweetman, 2026-12-10). An album or track story is a row with the title the client sent
-- and its key (the title trimmed and lowercased): Music Nerd has no album or track catalog. A track
-- story may also carry its album. kind says the level: 'artist' has no keys, 'album' an album key,
-- 'track' a track key. Rows, grants, RLS and the foreign key carry over; their names are renamed.
-- No `position` (Sweetman, 2026-12-10): stories are read newest first by `created_at`, then by kind
-- (artist/album/track, discovery, support).
-- Numbered 0073 because 0072 is the api_keys migration.
-- Apply right before promoting MusicNerdAPI#145 and #147, which read and write `stories` without
-- `position`: the API before them reads `artist_stories` and would fail.
BEGIN;
SET LOCAL lock_timeout = '5s';
--> statement-breakpoint
ALTER TABLE "artist_stories" DROP CONSTRAINT "artist_stories_artist_position";--> statement-breakpoint
ALTER TABLE "artist_stories" DROP COLUMN "position";--> statement-breakpoint
ALTER TABLE "artist_stories" RENAME TO "stories";--> statement-breakpoint
ALTER TABLE "stories" RENAME CONSTRAINT "artist_stories_pkey" TO "stories_pkey";--> statement-breakpoint
ALTER TABLE "stories" RENAME CONSTRAINT "artist_stories_artist_id_artists_id_fk" TO "stories_artist_id_artists_id_fk";--> statement-breakpoint
ALTER TABLE "stories" RENAME CONSTRAINT "artist_stories_source_check" TO "stories_source_check";--> statement-breakpoint
ALTER TABLE "stories" RENAME CONSTRAINT "artist_stories_cta_check" TO "stories_cta_check";--> statement-breakpoint
ALTER TABLE "stories" DROP CONSTRAINT "artist_stories_kind_check";--> statement-breakpoint
ALTER POLICY "mnweb_select_artist_stories" ON "stories" RENAME TO "mnweb_select_stories";--> statement-breakpoint
ALTER POLICY "mnweb_insert_artist_stories" ON "stories" RENAME TO "mnweb_insert_stories";--> statement-breakpoint
ALTER POLICY "mnweb_update_artist_stories" ON "stories" RENAME TO "mnweb_update_stories";--> statement-breakpoint
ALTER POLICY "mnweb_delete_artist_stories" ON "stories" RENAME TO "mnweb_delete_stories";--> statement-breakpoint
ALTER TABLE "stories" ADD COLUMN "album_title" text;--> statement-breakpoint
ALTER TABLE "stories" ADD COLUMN "album_key" text;--> statement-breakpoint
ALTER TABLE "stories" ADD COLUMN "track_title" text;--> statement-breakpoint
ALTER TABLE "stories" ADD COLUMN "track_key" text;--> statement-breakpoint
ALTER TABLE "stories" ADD CONSTRAINT "stories_kind_check" CHECK ("stories"."kind" in ('artist', 'album', 'track', 'discovery', 'support'));--> statement-breakpoint
ALTER TABLE "stories" ADD CONSTRAINT "stories_level_check" CHECK ("stories"."kind" not in ('artist', 'album', 'track') or "stories"."kind" = case when "stories"."track_key" is not null then 'track' when "stories"."album_key" is not null then 'album' else 'artist' end);--> statement-breakpoint
CREATE INDEX "stories_artist_track_album" ON "stories" USING btree ("artist_id" uuid_ops,"track_key" text_ops,"album_key" text_ops,"created_at" timestamptz_ops);--> statement-breakpoint
COMMIT;
