-- IF NOT EXISTS (deviates from Drizzle's default): production migrations are applied by hand
-- before the release (docs/releases.md), so this must be safe to run again.
ALTER TABLE "artists" ADD COLUMN IF NOT EXISTS "kickstarter" text;
