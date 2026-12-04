-- Reproducible seed for the Kickstarter platform's urlmap row (an artist's Kickstarter profile).
-- Accepts profile links and campaign links (/projects/<creator>/<campaign>); either is stored as the
-- creator's profile. Idempotent: a no-op if the row exists. Apply after the `kickstarter` column
-- (drizzle/0069_kickstarter_link.sql) and the code that whitelists it are live, e.g.
--   supabase db query --linked --file drizzle/seed/kickstarter_urlmap.sql

INSERT INTO urlmap (
  site_name, site_url, example, app_string_format, regex,
  platform_type_list, is_monetized, is_web3_site,
  card_platform_name, card_description, color_hex, site_image,
  is_iframe_enabled, is_embed_enabled, "order"
)
SELECT
  'kickstarter',
  'kickstarter.com',
  'https://www.kickstarter.com/profile/ARTIST_NAME',
  'https://www.kickstarter.com/profile/%@',
  '^https?://(?:www\.)?kickstarter\.com/(?:profile|projects)/([^/?#]+)',
  ARRAY['social']::platform_type[],
  true,
  false,
  'Kickstarter',
  'Back their projects on %@',
  '#05CE78',
  '/siteIcons/kickstarter_icon.svg',
  false,
  false,
  (SELECT coalesce(max("order"), 0) + 1 FROM urlmap)
WHERE NOT EXISTS (SELECT 1 FROM urlmap WHERE site_name = 'kickstarter');

-- Rows seeded before campaign links were accepted.
UPDATE urlmap SET regex = '^https?://(?:www\.)?kickstarter\.com/(?:profile|projects)/([^/?#]+)'
WHERE site_name = 'kickstarter';
