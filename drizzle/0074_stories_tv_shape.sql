-- Stories in Music Nerd TV's shape (xdjs/MusicNerdWeb#1724, Sweetman 2026-12-10): a track's or album's
-- stories are one artist story, one track or album story (or a second artist story when there is
-- nothing on it: TV's "context" nugget) and one discovery story. So an artist story may now carry a
-- track or album key; a track story still needs a track key, an album story an album key and no track.
-- Apply with 0073, right before promoting MusicNerdAPI#145 + #147.
BEGIN;
SET LOCAL lock_timeout = '5s';
--> statement-breakpoint
ALTER TABLE "stories" DROP CONSTRAINT "stories_level_check";--> statement-breakpoint
ALTER TABLE "stories" ADD CONSTRAINT "stories_level_check" CHECK (("stories"."kind" <> 'track' or "stories"."track_key" is not null) and ("stories"."kind" <> 'album' or ("stories"."album_key" is not null and "stories"."track_key" is null)));--> statement-breakpoint
COMMIT;
