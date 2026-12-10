import { customType, vector, pgSchema, pgTable, primaryKey, pgPolicy, check, bigint, text, boolean, uuid, timestamp, date, jsonb, numeric, index, uniqueIndex, foreignKey, integer, pgEnum, unique } from "drizzle-orm/pg-core"
import { relations, sql } from "drizzle-orm"

export const platformType = pgEnum("platform_type", ['social', 'web3', 'listen'])
export const claimStatus = pgEnum("claim_status", ['pending', 'approved', 'rejected'])
export const sourceStatus = pgEnum("source_status", ['pending', 'approved', 'rejected'])


export const aiprompts = pgTable("aiprompts", {
	promptId: uuid("prompt_id").defaultRandom().notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }),
	promptBeforeName: text("prompt_before_name"),
	isActive: boolean("is_active").default(false).notNull(),
	promptAfterName: text("prompt_after_name"),
}, (table) => [
	pgPolicy("mnweb_delete_aiprompts", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_aiprompts", { as: "permissive", for: "insert", to: ["mnweb"] }),
	pgPolicy("mnweb_select_aiprompts", { as: "permissive", for: "select", to: ["mnweb"] }),
	pgPolicy("mnweb_update_aiprompts", { as: "permissive", for: "update", to: ["mnweb"] }),
]);

export const history = pgTable("history", {
	guildId: text("guild_id").notNull(),
	userId: text("user_id").notNull(),
	postedAt: timestamp("posted_at", { withTimezone: true, mode: 'string' }).notNull(),
	topArtist: text("top_artist"),
	topTrack: text("top_track"),
	trackId: text("track_id"),
}, (table) => [
	pgPolicy("mn_bot_history_ins", { as: "permissive", for: "insert", to: ["mn_bot"], withCheck: sql`true`  }),
	pgPolicy("mn_bot_history_sel", { as: "permissive", for: "select", to: ["mn_bot"] }),
	pgPolicy("mn_bot_history_upd", { as: "permissive", for: "update", to: ["mn_bot"] }),
]);

export const botPrompts = pgTable("bot_prompts", {
	slow: jsonb().notNull(),
	moderate: jsonb(),
	busy: jsonb(),
	prompts: text().notNull(),
	funFact: text("fun_fact"),
	shaming: jsonb(),
	trackFact: text("track_fact"),
	emoji: jsonb(),
}, (table) => [
	pgPolicy("mn_bot_bot_prompts_sel", { as: "permissive", for: "select", to: ["mn_bot"], using: sql`true` }),
]);

export const wrapGuilds = pgTable("wrap_guilds", {
	guildId: text("guild_id").notNull(),
	startedAt: timestamp("started_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	localTime: text("local_time"),
	posted: boolean(),
	wrapUp: jsonb("wrap_up"),
	shame: jsonb(),
	wrapTracks: jsonb("wrap_tracks"),
	wrapArtists: jsonb("wrap_artists"),
	interval: numeric(),
	channel: text(),
}, (table) => [
	pgPolicy("mn_bot_wrap_guilds_del", { as: "permissive", for: "delete", to: ["mn_bot"], using: sql`true` }),
	pgPolicy("mn_bot_wrap_guilds_ins", { as: "permissive", for: "insert", to: ["mn_bot"] }),
	pgPolicy("mn_bot_wrap_guilds_sel", { as: "permissive", for: "select", to: ["mn_bot"] }),
	pgPolicy("mn_bot_wrap_guilds_upd", { as: "permissive", for: "update", to: ["mn_bot"] }),
]);

export const userTracks = pgTable("user_tracks", {
	guildId: text("guild_id").notNull(),
	userId: text("user_id").notNull(),
	username: text(),
	tracks: jsonb().default([]),
	topTrack: text("top_track"),
	topArtist: text("top_artist"),
	lastUpdated: timestamp("last_updated", { withTimezone: true, mode: 'string' }),
	artists: jsonb().default([]).notNull(),
}, (table) => [
	index("idx_user_tracks_guild_id").using("btree", table.guildId.asc().nullsLast().op("text_ops")),
	index("idx_user_tracks_user_id").using("btree", table.userId.asc().nullsLast().op("text_ops")),
	pgPolicy("mn_bot_user_tracks_ins", { as: "permissive", for: "insert", to: ["mn_bot"], withCheck: sql`true`  }),
	pgPolicy("mn_bot_user_tracks_sel", { as: "permissive", for: "select", to: ["mn_bot"] }),
	pgPolicy("mn_bot_user_tracks_upd", { as: "permissive", for: "update", to: ["mn_bot"] }),
]);

export const users = pgTable("users", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	email: text(),
	username: text(),
	usernameNeedsConfirmation: boolean("username_needs_confirmation").default(false).notNull(),
	usernamePromptedAt: timestamp("username_prompted_at", { withTimezone: true, mode: "string" }),
	wallet: text(),  // Nullable for Privy users who haven't linked a wallet
	privyUserId: text("privy_user_id"),  // Privy authentication identifier
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
	legacyId: text("legacy_id"),
	isAdmin: boolean("is_admin").default(false).notNull(),
	isWhiteListed: boolean("is_white_listed").default(false).notNull(),
	isSuperAdmin: boolean("is_super_admin").default(false).notNull(),
	isHidden: boolean("is_hidden").default(false).notNull(),
	legacyLinkDismissed: boolean("legacy_link_dismissed").default(false).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	acceptedUgcCount: bigint("accepted_ugc_count", { mode: "number" }),
}, (table) => [
	uniqueIndex("users_public_username_unique").on(sql`lower(btrim(${table.username}))`).where(sql`nullif(btrim(${table.username}), '') is not null and ${table.username} !~ '[^[:space:]@]+@[^[:space:]@]+' and lower(btrim(${table.username})) is distinct from lower(btrim(${table.wallet}))`),
	unique("users_wallet_key").on(table.wallet),
	unique("users_privy_user_id_key").on(table.privyUserId),
	pgPolicy("mnweb_delete_users", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_users", { as: "permissive", for: "insert", to: ["mnweb"] }),
	pgPolicy("mnweb_select_users", { as: "permissive", for: "select", to: ["mnweb"] }),
	pgPolicy("mnweb_update_users", { as: "permissive", for: "update", to: ["mnweb"] }),
]);

export const artists = pgTable("artists", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	legacyId: text("legacy_id"),
	bandcamp: text(),
	facebook: text(),
	x: text(),
	soundcloud: text(),
	notes: text(),
	patreon: text(),
	name: text(),
	instagram: text(),
	youtube: text(),
	youtubechannel: text(),
	lcname: text(),
	soundcloudId: integer("soundcloudID"),
	spotify: text(),
	twitch: text(),
	imdb: text(),
	musicbrainz: text(),
	wikidata: text(),
	mixcloud: text(),
	facebookId: text("facebookID"),
	discogs: text(),
	tiktok: text(),
	tiktokId: text("tiktokID"),
	jaxsta: text(),
	famousbirthdays: text(),
	songexploder: text(),
	colorsxstudios: text(),
	bandsintown: text(),
	linktree: text(),
	onlyfans: text(),
	wikipedia: text(),
	audius: text(),
	zora: text(),
	catalog: text(),
	opensea: text(),
	foundation: text(),
	lastfm: text(),
	linkedin: text(),
	soundxyz: text(),
	mirror: text(),
	glassnode: text(),
	collectsNfTs: boolean("collectsNFTs"),
	spotifyusername: text(),
	bandcampfan: text(),
	tellie: text(),
	wallets: text().array(),
	ens: text(),
	lens: text(),
	addedBy: uuid("added_by"),
	cameo: text(),
	farcaster: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
	supercollector: text(),
	bio: text(),
	customImage: text("custom_image"),
	headerImagePosition: jsonb("header_image_position").$type<{ imageUrl: string; y: number }>(),
	linkOrder: jsonb("link_order").$type<import("@/lib/artist/artistProfileLinks").ArtistLinkOrder>(),
	webmapdata: jsonb(),
	nodePfp: jsonb("node_pfp"),
	deezer: text(),
	subvert: text(),
	bluesky: text(),
	inprocess: text(),
	kickstarter: text(),
}, (table) => [
	index("artists_added_by_created_at_idx").using("btree", table.addedBy.asc().nullsLast().op("timestamptz_ops"), table.createdAt.asc().nullsLast().op("timestamptz_ops")),
	index("artists_lcname_btree_idx").using("btree", table.lcname.asc().nullsLast().op("text_ops")),
	index("artists_lcname_trgm_gin").using("gin", table.lcname.asc().nullsLast().op("gin_trgm_ops")),
	index("artists_lcname_trgm_idx").using("gist", table.lcname.asc().nullsLast().op("gist_trgm_ops")),
	index("artists_name_trgm_idx").using("gist", table.name.asc().nullsLast().op("gist_trgm_ops")),
	uniqueIndex("artists_spotify_uniq").using("btree", table.spotify.asc().nullsLast().op("text_ops")).where(sql`(spotify IS NOT NULL)`),
	uniqueIndex("artists_deezer_uniq").using("btree", table.deezer.asc().nullsLast().op("text_ops")).where(sql`(deezer IS NOT NULL)`),
	index("artists_music_bandcamp_owner_idx").on(sql`lower(ltrim(btrim(${table.bandcamp}), '@'))`),
	index("artists_music_subvert_owner_idx").on(sql`lower(ltrim(btrim(${table.subvert}), '@'))`),
	index("artists_music_supercollector_owner_idx").on(sql`regexp_replace(lower(ltrim(btrim(${table.supercollector}), '@')), '[.]eth$', '')`),
	index("artists_music_soundcloud_owner_idx").on(sql`lower(ltrim(btrim(${table.soundcloud}), '@'))`),
	index("artists_music_audius_owner_idx").on(sql`lower(ltrim(btrim(${table.audius}), '@'))`),
	index("artists_music_mixcloud_owner_idx").on(sql`lower(ltrim(btrim(${table.mixcloud}), '@'))`),
	index("idx_artists_added_by").using("btree", table.addedBy.asc().nullsLast().op("uuid_ops")),
	index("idx_artists_name").using("btree", table.name.asc().nullsLast().op("text_ops")),
	index("idx_artists_name_gin").using("gin", sql`to_tsvector('english'::regconfig, name)`),
	index("idx_artists_created_at").using("btree", table.createdAt.desc().nullsLast()),
	foreignKey({
			columns: [table.addedBy],
			foreignColumns: [users.id],
			name: "artists_added_by_fkey"
		}),
	pgPolicy("Allow webmapdata_editor to see all rows", { as: "permissive", for: "select", to: ["webmapdata_editor"], using: sql`true` }),
	pgPolicy("Allow webmapdata_editor to update webmapdata column", { as: "permissive", for: "update", to: ["webmapdata_editor"] }),
	pgPolicy("mnweb_delete_artists", { as: "permissive", for: "delete", to: ["mnweb"] }),
	pgPolicy("mnweb_insert_artists", { as: "permissive", for: "insert", to: ["mnweb"] }),
	pgPolicy("mnweb_select_artists", { as: "permissive", for: "select", to: ["mnweb"] }),
	pgPolicy("mnweb_update_artists", { as: "permissive", for: "update", to: ["mnweb"] }),
]);

export const ugcresearch = pgTable("ugcresearch", {
	origin: text("origin").default("unknown").notNull(),
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
	artistUri: text("artist_uri"),
	accepted: boolean().default(false),
	ugcUrl: text("ugc_url"),
	siteName: text("site_name"),
	siteUsername: text("site_username"),
	artistId: uuid("artist_id"),
	dateProcessed: timestamp("date_processed", { mode: 'string' }),
	name: text(),
	userId: uuid("user_id"),
}, (table) => [
	index("idx_ugcresearch_user_id").using("btree", table.userId.asc().nullsLast().op("uuid_ops")),
	index("ugcresearch_user_created_at_idx").using("btree", table.userId.asc().nullsLast().op("timestamp_ops"), table.createdAt.asc().nullsLast().op("timestamp_ops")),
	index("idx_ugcresearch_date_processed").using("btree", table.dateProcessed.desc().nullsLast()),
	foreignKey({
			columns: [table.artistId],
			foreignColumns: [artists.id],
			name: "ugcresearch_artist_id_fkey"
		}),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "ugcresearch_user_id_fkey"
		}),
	pgPolicy("mnweb_delete_ugcresearch", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_ugcresearch", { as: "permissive", for: "insert", to: ["mnweb"] }),
	pgPolicy("mnweb_select_ugcresearch", { as: "permissive", for: "select", to: ["mnweb"] }),
	pgPolicy("mnweb_update_ugcresearch", { as: "permissive", for: "update", to: ["mnweb"] }),
]);

export const featured = pgTable("featured", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	featuredArtist: uuid("featured_artist"),
	featuredCollector: uuid("featured_collector"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }),
}, (table) => [
	foreignKey({
			columns: [table.featuredArtist],
			foreignColumns: [artists.id],
			name: "featured_featured_artist_fkey"
		}),
	foreignKey({
			columns: [table.featuredCollector],
			foreignColumns: [artists.id],
			name: "featured_featured_collector_fkey"
		}),
	pgPolicy("mnweb_delete_featured", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_featured", { as: "permissive", for: "insert", to: ["mnweb"] }),
	pgPolicy("mnweb_select_featured", { as: "permissive", for: "select", to: ["mnweb"] }),
	pgPolicy("mnweb_update_featured", { as: "permissive", for: "update", to: ["mnweb"] }),
]);

export const urlmap = pgTable("urlmap", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	siteUrl: text("site_url").notNull(),
	siteName: text("site_name").notNull(),
	example: text().notNull(),
	appStringFormat: text("app_string_format").notNull(),
	order: integer(),
	isIframeEnabled: boolean("is_iframe_enabled").default(false).notNull(),
	isEmbedEnabled: boolean("is_embed_enabled").default(false).notNull(),
	cardDescription: text("card_description"),
	cardPlatformName: text("card_platform_name"),
	isWeb3Site: boolean("is_web3_site").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`),
	siteImage: text("site_image"),
	regex: text().default('""').notNull(),
	regexMatcher: text("regex_matcher"),
	isMonetized: boolean("is_monetized").default(false).notNull(),
	regexOptions: text("regex_options").array(),
	colorHex: text("color_hex").default('#000000'),
	platformTypeList: platformType("platform_type_list").array().default(["social"]),
}, (table) => [
	unique("urlmap_siteurl_key").on(table.siteUrl),
	unique("urlmap_sitename_key").on(table.siteName),
	unique("urlmap_example_key").on(table.example),
	unique("urlmap_appstringformat_key").on(table.appStringFormat),
	pgPolicy("mnweb_delete_urlmap", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_urlmap", { as: "permissive", for: "insert", to: ["mnweb"] }),
	pgPolicy("mnweb_select_urlmap", { as: "permissive", for: "select", to: ["mnweb"] }),
	pgPolicy("mnweb_update_urlmap", { as: "permissive", for: "update", to: ["mnweb"] }),
]);

export const artistClaims = pgTable("artist_claims", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	artistId: uuid("artist_id").notNull(),
	status: claimStatus().default('pending').notNull(),
	referenceCode: text("reference_code"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
}, (table) => [
	// Partial unique index: only one active (pending or approved) claim per artist at a time.
	// Rejected claims are preserved for audit history (and may coexist freely).
	uniqueIndex("artist_claims_artist_id_active_uniq")
		.using("btree", table.artistId.asc().nullsLast().op("uuid_ops"))
		.where(sql`status IN ('pending', 'approved')`),
	index("idx_artist_claims_user_id").using("btree", table.userId.asc().nullsLast().op("uuid_ops")),
	index("idx_artist_claims_artist_id").using("btree", table.artistId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
		columns: [table.userId],
		foreignColumns: [users.id],
		name: "artist_claims_user_id_fkey"
	}),
	foreignKey({
		columns: [table.artistId],
		foreignColumns: [artists.id],
		name: "artist_claims_artist_id_fkey"
	}),
	pgPolicy("mnweb_delete_artist_claims", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_artist_claims", { as: "permissive", for: "insert", to: ["mnweb"] }),
	pgPolicy("mnweb_select_artist_claims", { as: "permissive", for: "select", to: ["mnweb"] }),
	pgPolicy("mnweb_update_artist_claims", { as: "permissive", for: "update", to: ["mnweb"] }),
]);

// Immutable identity-transfer audit; UUIDs deliberately survive account deletion.
export const accountMergeEvents = pgTable("account_merge_events", {
	sourceUserId: uuid("source_user_id").primaryKey().notNull(),
	targetUserId: uuid("target_user_id").notNull(),
	activityCount: integer("activity_count").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	check("account_merge_distinct_users", sql`${table.sourceUserId} <> ${table.targetUserId}`),
	check("account_merge_nonnegative_count", sql`${table.activityCount} >= 0`),
	pgPolicy("mnweb_select_account_merges", { for: "select", to: ["mnweb"], using: sql`true` }),
]).enableRLS();

// Raw actor metadata is private to Admin; artist reviewers receive only safe contributor names.
// Append-only under the application role, except the audited account-merge function.
export const artistActivityEvents = pgTable("artist_activity_events", {
    id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    actorKind: text("actor_kind").notNull(),
    action: text().notNull(),
    trigger: text().notNull(),
    // IDs are retained after source/job deletion; no private payload snapshots.
    sourceId: uuid("source_id"),
    parentActivityId: uuid("parent_activity_id"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, table => [
    check("artist_activity_actor_kind", sql`${table.actorKind} in ('user', 'system', 'unknown')`),
    index("artist_activity_created_at").on(table.createdAt.desc(), table.id),
    index("artist_activity_artist_created_at").on(table.artistId, table.createdAt.desc()),
    index("artist_activity_actor_created_at").on(table.actorUserId, table.createdAt.desc()),
    pgPolicy("mnweb_select_artist_activity", { for: "select", to: ["mnweb"], using: sql`true` }),
    pgPolicy("mnweb_insert_artist_activity", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
]).enableRLS();

export const artistVaultSources = pgTable("artist_vault_sources", {
    publication: text().default('inherit').notNull(),
    origin: text().default('unknown').notNull(),
    activityId: uuid("activity_id").references(() => artistActivityEvents.id, { onDelete: "set null" }),
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	artistId: uuid("artist_id").notNull(),
	url: text().notNull(),
	title: text(),
	snippet: text(),
	type: text(),
	status: sourceStatus().default('pending').notNull(),
	fileName: text("file_name"),
	fileSize: integer("file_size"),
	filePath: text("file_path"),
	contentType: text("content_type"),
	extractedText: text("extracted_text"),
	ogImage: text("og_image"),
	// Verified recording identity captured during ingestion. Nullable when provider
	// metadata is absent or ambiguous; never guessed from an episode title.
	podcastEpisodeKey: text("podcast_episode_key"),
	podcastShowTitle: text("podcast_show_title"),
	podcastEpisodeTitle: text("podcast_episode_title"),
	// When the SOURCE says it was published — not when we scraped it. Nullable:
	// many pages never say, and a guessed date is worse than none, because it
	// would let the knowledge doc confidently scope a claim to the wrong era.
	// See migration 0015.
	publishedAt: date("published_at"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
}, (table) => [
    check("artist_vault_sources_publication_check", sql`${table.publication} in ('inherit', 'public', 'private')`),
	index("idx_artist_vault_sources_artist_id").using("btree", table.artistId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
		columns: [table.artistId],
		foreignColumns: [artists.id],
		name: "artist_vault_sources_artist_id_fkey"
	}).onDelete("cascade"),
	pgPolicy("mnweb_delete_artist_vault_sources", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_artist_vault_sources", { as: "permissive", for: "insert", to: ["mnweb"] }),
	pgPolicy("mnweb_select_artist_vault_sources", { as: "permissive", for: "select", to: ["mnweb"] }),
	pgPolicy("mnweb_update_artist_vault_sources", { as: "permissive", for: "update", to: ["mnweb"] }),
]);

/**
 * What the artist has told us directly, which outranks anything we read.
 *
 * The knowledge document is regenerated whenever their sources change, so a
 * correction typed into the document would be destroyed the next time they
 * added one. These live outside it and are re-injected into every rebuild —
 * the same durability the source rejections already have.
 */
export const artistDocCorrections = pgTable("artist_doc_corrections", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	artistId: uuid("artist_id").notNull(),
	/** The claim as it appeared. Keyed by TEXT, not position: a rebuild reorders
	 *  and renumbers everything, but the wording largely survives. */
	claim: text().notNull(),
	/** The artist's replacement. Null for `kind: 'wrong'`. */
	correction: text(),
	/** 'wrong' — not true / not them. 'fix' — replaced with their own wording. */
	kind: text().default('wrong').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
}, (table) => [
	index("idx_artist_doc_corrections_artist_id").using("btree", table.artistId.asc().nullsLast().op("uuid_ops")),
	uniqueIndex("artist_doc_corrections_artist_claim_uniq").on(table.artistId, table.claim),
	foreignKey({
		columns: [table.artistId],
		foreignColumns: [artists.id],
		name: "artist_doc_corrections_artist_id_fkey"
	}).onDelete("cascade"),
	// Real expressions, not empty ones — see migration 0016 and the cautionary
	// precedent in 0010.
	pgPolicy("mnweb_select_artist_doc_corrections", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_artist_doc_corrections", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
	pgPolicy("mnweb_update_artist_doc_corrections", { as: "permissive", for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
	pgPolicy("mnweb_delete_artist_doc_corrections", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
]);

export const artistBioVersions = pgTable("artist_bio_versions", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	artistId: uuid("artist_id").notNull(),
	bioText: text("bio_text").notNull(),
	isPinned: boolean("is_pinned").default(false).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
}, (table) => [
	index("idx_artist_bio_versions_artist_id").using("btree", table.artistId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
		columns: [table.artistId],
		foreignColumns: [artists.id],
		name: "artist_bio_versions_artist_id_fkey"
	}).onDelete("cascade"),
	pgPolicy("mnweb_select_artist_bio_versions", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_artist_bio_versions", { as: "permissive", for: "insert", to: ["mnweb"] }),
	pgPolicy("mnweb_update_artist_bio_versions", { as: "permissive", for: "update", to: ["mnweb"] }),
	pgPolicy("mnweb_delete_artist_bio_versions", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
]);

// Post-claim onboarding: the artist knowledgebase doc (one current doc per artist).
export const artistDocs = pgTable("artist_docs", {
	loreSummary: jsonb("lore_summary"),
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	artistId: uuid("artist_id").notNull(),
	content: text().notNull(),
	// The numbered citation source list synthesizeArtistDoc built for this content's
	// [n] markers — DocSource[] (id/kind/label/url), see artistDocService.ts. Defaults
	// to an empty array so pre-citation-era rows (and any row inserted without an
	// explicit value) read back as [] rather than null.
	sources: jsonb().default([]).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
}, (table) => [
	unique("artist_docs_artist_id_key").on(table.artistId),
	foreignKey({
		columns: [table.artistId],
		foreignColumns: [artists.id],
		name: "artist_docs_artist_id_fkey"
	}).onDelete("cascade"),
	pgPolicy("mnweb_select_artist_docs", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_artist_docs", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
	pgPolicy("mnweb_update_artist_docs", { as: "permissive", for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
	pgPolicy("mnweb_delete_artist_docs", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
]);

// Raw interview answers — the artist's own words, never lost to doc regeneration.
// answer NULL = explicitly skipped (counts as asked; returns to the follow-up bank).
export const artistInterviewAnswers = pgTable("artist_interview_answers", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	artistId: uuid("artist_id").notNull(),
	questionKey: text("question_key").notNull(),
	question: text().notNull(),
	answer: text(),
	source: text().notNull(),
	/** Which sitting this question was offered in. Nullable for rows that
	 *  predate 0022; a null reads as 1, which is what every such row is. */
	sitting: integer(),
	/** When this question was put to the artist. Unlike `createdAt`, this does
	 *  not move when the answer arrives; it is the material cutoff for the
	 *  sitting. */
	offeredAt: timestamp("offered_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
}, (table) => [
	unique("artist_interview_answers_artist_question_uniq").on(table.artistId, table.questionKey),
	index("idx_artist_interview_answers_artist_id").using("btree", table.artistId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
		columns: [table.artistId],
		foreignColumns: [artists.id],
		name: "artist_interview_answers_artist_id_fkey"
	}).onDelete("cascade"),
	pgPolicy("mnweb_select_artist_interview_answers", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_artist_interview_answers", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
	pgPolicy("mnweb_update_artist_interview_answers", { as: "permissive", for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
	pgPolicy("mnweb_delete_artist_interview_answers", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
]);

/** Private preparation, never interview testimony. Claim changes invalidate the saved plan. */
export const artistOnboardingInterviewPlans = pgTable("artist_onboarding_interview_plans", {
  artistId: uuid("artist_id").primaryKey().references(() => artists.id, { onDelete: "cascade" }),
  claimId: uuid("claim_id").references(() => artistClaims.id, { onDelete: "cascade" }),
  questions: jsonb().$type<{ key: string; question: string; sourceUrls: string[] }[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).defaultNow().notNull(),
}, table => [
  check("artist_onboarding_interview_plans_questions", sql`jsonb_typeof(${table.questions}) = 'array' and jsonb_array_length(${table.questions}) between 1 and 3`),
  pgPolicy("mnweb_onboarding_interview_plans", { as: "permissive", for: "all", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
]).enableRLS();

// Step confirmations: "the artist saw and confirmed it", not "data exists".
// Written ONLY by explicit artist actions in the onboarding chat.
export const artistOnboardingSteps = pgTable("artist_onboarding_steps", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	artistId: uuid("artist_id").notNull(),
	step: text().notNull(),
	confirmedAt: timestamp("confirmed_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
}, (table) => [
	unique("artist_onboarding_steps_artist_step_uniq").on(table.artistId, table.step),
	index("idx_artist_onboarding_steps_artist_id").using("btree", table.artistId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
		columns: [table.artistId],
		foreignColumns: [artists.id],
		name: "artist_onboarding_steps_artist_id_fkey"
	}).onDelete("cascade"),
	pgPolicy("mnweb_select_artist_onboarding_steps", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_artist_onboarding_steps", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
	pgPolicy("mnweb_delete_artist_onboarding_steps", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
	// No UPDATE policy: confirmation rows are insert-once, delete-on-revoke.
]);

export const exclusionReason = pgEnum("exclusion_reason", [
  "conflict",       // platform ID already mapped to different artist
  "name_mismatch",  // Deezer name doesn't match MusicNerd name
  "too_ambiguous",  // name too generic, can't confidently match
]);

export const confidenceLevel = pgEnum("confidence_level", ["high", "medium", "low", "manual"]);

export const artistIdMappings = pgTable("artist_id_mappings", {
  id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
  artistId: uuid("artist_id").notNull(),
  platform: text().notNull(),
  platformId: text("platform_id").notNull(),
  confidence: confidenceLevel().notNull(),
  source: text().notNull(),
  reasoning: text(),
  apiKeyHash: text("api_key_hash"),
  resolvedAt: timestamp("resolved_at", { withTimezone: true, mode: 'string' }).default(sql`now()`).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`now()`).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`now()`).notNull(),
}, (table) => [
  unique("artist_id_mappings_artist_platform_uniq").on(table.artistId, table.platform),
  unique("artist_id_mappings_platform_id_uniq").on(table.platform, table.platformId),
  foreignKey({ columns: [table.artistId], foreignColumns: [artists.id], name: "artist_id_mappings_artist_id_fkey" }),
  index("idx_artist_id_mappings_platform_artist").using("btree", table.platform.asc().nullsLast(), table.artistId.asc().nullsLast()),
  index("idx_artist_id_mappings_confidence").using("btree", table.confidence.asc().nullsLast()),
  pgPolicy("mnweb_select_artist_id_mappings", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
  pgPolicy("mnweb_insert_artist_id_mappings", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
  pgPolicy("mnweb_update_artist_id_mappings", { as: "permissive", for: "update", to: ["mnweb"], using: sql`true` }),
]);

export const artistMappingExclusions = pgTable("artist_mapping_exclusions", {
  id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
  artistId: uuid("artist_id").notNull(),
  platform: text().notNull(),
  reason: exclusionReason().notNull(),
  details: text(),
  apiKeyHash: text("api_key_hash"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`now()`).notNull(),
}, (table) => [
  unique("artist_mapping_exclusions_artist_platform_uniq").on(table.artistId, table.platform),
  foreignKey({ columns: [table.artistId], foreignColumns: [artists.id], name: "artist_mapping_exclusions_artist_id_fkey" }).onDelete("cascade"),
  index("idx_artist_mapping_exclusions_platform").using("btree", table.platform.asc().nullsLast()),
  pgPolicy("mnweb_select_artist_mapping_exclusions", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
  pgPolicy("mnweb_insert_artist_mapping_exclusions", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
  pgPolicy("mnweb_update_artist_mapping_exclusions", { as: "permissive", for: "update", to: ["mnweb"], using: sql`true` }),
  // No DELETE policy for mnweb — exclusions are cleared via direct DB access, not the app role
]);

// Post-claim onboarding: ingested social posts (Instagram today). A scraped
// feed includes posts authored by OTHER people where the artist is a
// collaborator — `owner_username` + `is_own_post` are load-bearing, never
// attribute a foreign-owner caption to the artist. UNIQUE(artist, platform,
// platform_post_id) makes re-ingest idempotent (ON CONFLICT DO UPDATE).
export const artistSocialPosts = pgTable("artist_social_posts", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	artistId: uuid("artist_id").notNull(),
	platform: text().notNull(),
	platformPostId: text("platform_post_id").notNull(),
	ownerUsername: text("owner_username").notNull(),
	isOwnPost: boolean("is_own_post").notNull(),
	caption: text(),
	url: text().notNull(),
	postedAt: timestamp("posted_at", { withTimezone: true, mode: 'string' }),
	likeCount: integer("like_count"),
	commentCount: integer("comment_count"),
	playCount: integer("play_count"),
	hashtags: text().array().default([]).notNull(),
	mentions: text().array().default([]).notNull(),
	coauthors: text().array().default([]).notNull(),
	musicTitle: text("music_title"),
	musicArtist: text("music_artist"),
	raw: jsonb(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
}, (table) => [
	unique("artist_social_posts_artist_platform_post_uniq").on(table.artistId, table.platform, table.platformPostId),
	index("idx_artist_social_posts_artist_id").using("btree", table.artistId.asc().nullsLast().op("uuid_ops")),
	index("idx_artist_social_posts_own").using("btree", table.artistId.asc().nullsLast(), table.isOwnPost.asc().nullsLast()),
	foreignKey({
		columns: [table.artistId],
		foreignColumns: [artists.id],
		name: "artist_social_posts_artist_id_fkey"
	}).onDelete("cascade"),
	pgPolicy("mnweb_select_artist_social_posts", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_artist_social_posts", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
	pgPolicy("mnweb_update_artist_social_posts", { as: "permissive", for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
	pgPolicy("mnweb_delete_artist_social_posts", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
]);

// Long research work that outlives the request that asked for it. See
// drizzle/0021 for why status and cursor exist rather than "are there rows yet".
export const artistResearchJobs = pgTable("artist_research_jobs", {
    activityId: uuid("activity_id").references(() => artistActivityEvents.id, { onDelete: "set null" }),
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	artistId: uuid("artist_id").notNull(),
	/** 'social_ingest' = fetch the feed; 'caption_extract' = read the captions. */
	kind: text().notNull(),
	status: text().default("pending").notNull(),
	/** How far the work got — for extraction, the next caption batch. */
	cursor: integer().default(0).notNull(),
	total: integer(),
	/** Lease: a claimed job whose lease expired is claimable again. */
	claimedAt: timestamp("claimed_at", { withTimezone: true, mode: 'string' }),
	attempts: integer().default(0).notNull(),
	lastError: text("last_error"),
	/** Scratch the job owns — the Apify run id, so a killed request cannot
	 *  orphan a run we can never find again. */
	state: jsonb().default({}).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
}, (table) => [
	check("artist_research_jobs_kind_check", sql`${table.kind} in ('social_ingest', 'caption_extract', 'lore_refresh', 'source_search', 'latest_refresh', 'source_extract', 'question_research', 'spotify_match', 'interview_prepare', 'catalog_match', 'unit_sync', 'stories_generate')`),
	check("artist_research_jobs_status_check", sql`${table.status} in ('pending','running','done','failed') or (${table.status} = 'queued' and ${table.kind} = 'source_extract' and coalesce(${table.state}->>'version','') = '2' and coalesce(${table.state}->>'autoSourceId','') <> '')`),
	uniqueIndex("artist_research_jobs_one_live").on(table.artistId, table.kind).where(sql`${table.status} in ('pending', 'running')`),
	uniqueIndex("artist_research_jobs_auto_source_live").on(table.artistId, sql`(${table.state}->>'autoSourceId')`)
		.where(sql`${table.kind} = 'source_extract' and ${table.state}->>'version' = '2' and ${table.status} in ('queued','pending','running')`),
	uniqueIndex("artist_research_jobs_catalog_single_worker").on(table.kind).where(sql`${table.kind} = 'catalog_match' and ${table.status} = 'running'`),
	index("artist_research_jobs_catalog_anchor").on(table.artistId, sql`(${table.state}->'anchor')`).where(sql`${table.kind} = 'catalog_match'`),
	index("artist_research_jobs_question_created").on(table.createdAt).where(sql`${table.kind} = 'question_research'`),
	index("artist_research_jobs_claimable").using("btree", table.status.asc().nullsLast(), table.claimedAt.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
		columns: [table.artistId],
		foreignColumns: [artists.id],
		name: "artist_research_jobs_artist_id_fkey"
	}).onDelete("cascade"),
	pgPolicy("mnweb_select_artist_research_jobs", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_artist_research_jobs", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
	pgPolicy("mnweb_update_artist_research_jobs", { as: "permissive", for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
	pgPolicy("mnweb_delete_artist_research_jobs", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
]);

// An artist's stories (#1724), ported from Music Nerd TV's nuggets. Stories are only
// ever added; reads order them newest first by created_at, then by kind.
export const artistStories = pgTable("artist_stories", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
	/** 'artist' | 'discovery' | 'support' (support is always last). The cta is
	 *  "Play" on a discovery story and the support link on a support story. */
	kind: text().notNull(),
	headline: text().notNull(),
	text: text().notNull(),
	sourceUrl: text("source_url"),
	sourceTitle: text("source_title"),
	imageUrl: text("image_url"),
	ctaLabel: text("cta_label"),
	ctaUrl: text("cta_url"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
}, (table) => [
	index("artist_stories_artist_id").using("btree", table.artistId.asc().nullsLast().op("uuid_ops")),
	check("artist_stories_kind_check", sql`${table.kind} in ('artist', 'discovery', 'support')`),
	check("artist_stories_source_check", sql`${table.kind} = 'support' or (${table.sourceUrl} is not null and ${table.sourceTitle} is not null)`),
	check("artist_stories_cta_check", sql`${table.kind} <> 'support' or (${table.ctaLabel} is not null and ${table.ctaUrl} is not null)`),
	pgPolicy("mnweb_select_artist_stories", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_artist_stories", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
	pgPolicy("mnweb_update_artist_stories", { as: "permissive", for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
	pgPolicy("mnweb_delete_artist_stories", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
]);

// Album and track stories (#1724, 2026-12-10 R&D): one table per level, next to
// artist_stories. Music Nerd has no album or track catalog, so a story is keyed by
// its artist and the title the client sent. Stories are only ever added.
export const albumStories = pgTable("album_stories", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
	/** The album's title as the client sent it. */
	albumTitle: text("album_title").notNull(),
	/** The title, trimmed and lowercased: what reads look up. */
	albumKey: text("album_key").notNull(),
	/** 'album' | 'discovery' | 'support'. */
	kind: text().notNull(),
	headline: text().notNull(),
	text: text().notNull(),
	sourceUrl: text("source_url"),
	sourceTitle: text("source_title"),
	imageUrl: text("image_url"),
	ctaLabel: text("cta_label"),
	ctaUrl: text("cta_url"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
}, (table) => [
	index("album_stories_artist_album").using("btree", table.artistId.asc().nullsLast().op("uuid_ops"), table.albumKey.asc().nullsLast().op("text_ops")),
	check("album_stories_kind_check", sql`${table.kind} in ('album', 'discovery', 'support')`),
	check("album_stories_source_check", sql`${table.kind} = 'support' or (${table.sourceUrl} is not null and ${table.sourceTitle} is not null)`),
	check("album_stories_cta_check", sql`${table.kind} <> 'support' or (${table.ctaLabel} is not null and ${table.ctaUrl} is not null)`),
	pgPolicy("mnweb_select_album_stories", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_album_stories", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
]);

export const trackStories = pgTable("track_stories", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
	/** The track's title as the client sent it. */
	trackTitle: text("track_title").notNull(),
	/** The title, trimmed and lowercased: what reads look up. */
	trackKey: text("track_key").notNull(),
	/** The album the client said the track is on, if it said. */
	albumTitle: text("album_title"),
	/** 'track' | 'discovery' | 'support'. */
	kind: text().notNull(),
	headline: text().notNull(),
	text: text().notNull(),
	sourceUrl: text("source_url"),
	sourceTitle: text("source_title"),
	imageUrl: text("image_url"),
	ctaLabel: text("cta_label"),
	ctaUrl: text("cta_url"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
}, (table) => [
	index("track_stories_artist_track").using("btree", table.artistId.asc().nullsLast().op("uuid_ops"), table.trackKey.asc().nullsLast().op("text_ops")),
	check("track_stories_kind_check", sql`${table.kind} in ('track', 'discovery', 'support')`),
	check("track_stories_source_check", sql`${table.kind} = 'support' or (${table.sourceUrl} is not null and ${table.sourceTitle} is not null)`),
	check("track_stories_cta_check", sql`${table.kind} <> 'support' or (${table.ctaLabel} is not null and ${table.ctaUrl} is not null)`),
	pgPolicy("mnweb_select_track_stories", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_track_stories", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
]);

// One row per MusicNerdAPI request (xdjs/MusicNerdWeb#1724): which endpoint was
// called and by whom, so we can see what is used and by which users. user_id is
// null for anonymous calls. Written by MusicNerdAPI's proxy; nothing reads it in
// the app.
export const apiRequests = pgTable("api_requests", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	method: text().notNull(),
	path: text().notNull(),
	userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`now()`).notNull(),
}, (table) => [
	index("api_requests_created_at").on(table.createdAt),
	index("api_requests_user_id").on(table.userId),
	pgPolicy("mnweb_select_api_requests", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_api_requests", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
]);

// Public Ask About results are private to the server database role until the
// API has revalidated the currently eligible originals on each replay.
export const artistQuestionAnswers = pgTable("artist_question_answers", {
	jobId: uuid("job_id").notNull().references(() => artistResearchJobs.id, { onDelete: "cascade" }),
	artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
	questionHash: text("question_hash").notNull(),
	status: text().notNull(),
	claimToken: uuid("claim_token").notNull(),
	claimUntil: timestamp("claim_until", { withTimezone: true, mode: "string" }).notNull(),
	attempts: integer().default(0).notNull(),
	result: jsonb(),
	failureStage: text("failure_stage"),
	failureDiagnostics: jsonb("failure_diagnostics").default(sql`'[]'::jsonb`).notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: "string" }).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).default(sql`now()`).notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).default(sql`now()`).notNull(),
}, (table) => [
	primaryKey({ columns: [table.jobId, table.questionHash] }),
	check("artist_question_answers_hash", sql`${table.questionHash} ~ '^[a-f0-9]{64}$'`),
	check("artist_question_answers_status", sql`${table.status} in ('waiting','drafting','verified','failed')`),
	check("artist_question_answers_attempts", sql`${table.attempts} between 0 and 3`),
	check("artist_question_answers_diagnostics", sql`case when jsonb_typeof(${table.failureDiagnostics}) = 'array' then jsonb_array_length(${table.failureDiagnostics}) <= 3 and octet_length(${table.failureDiagnostics}::text) <= 2048 else false end`),
	check("artist_question_answers_result", sql`(${table.status} = 'verified' and jsonb_typeof(${table.result}) = 'object') or (${table.status} <> 'verified' and ${table.result} is null)`),
	index("artist_question_answers_expiry").on(table.expiresAt),
	pgPolicy("mnweb_select_artist_question_answers", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_artist_question_answers", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
	pgPolicy("mnweb_update_artist_question_answers", { as: "permissive", for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
	pgPolicy("mnweb_delete_artist_question_answers", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
]);

// What an artist's own captions say: role credits and statements, extracted once
// per ingest by socialCredits.ts and read by questionGenerator + artistDocService.
// Every row cites the post it came from and carries the verified quote.
export const artistSocialCredits = pgTable("artist_social_credits", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	artistId: uuid("artist_id").notNull(),
	platform: text().default("instagram").notNull(),
	/** 'credit' = a person given a role; 'statement' = the artist on their own work. */
	kind: text().notNull(),
	subject: text(),
	isHandle: boolean("is_handle").default(false).notNull(),
	/** The artist crediting themselves. Keep the fact, never draw the edge. */
	isSelf: boolean("is_self").default(false).notNull(),
	label: text().notNull(),
	quote: text().notNull(),
	sourceUrl: text("source_url").notNull(),
	postedAt: timestamp("posted_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
}, (table) => [
	index("idx_artist_social_credits_artist").using("btree", table.artistId.asc().nullsLast(), table.kind.asc().nullsLast()),
	foreignKey({
		columns: [table.artistId],
		foreignColumns: [artists.id],
		name: "artist_social_credits_artist_id_fkey"
	}).onDelete("cascade"),
	pgPolicy("mnweb_select_artist_social_credits", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_artist_social_credits", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
	pgPolicy("mnweb_update_artist_social_credits", { as: "permissive", for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
	pgPolicy("mnweb_delete_artist_social_credits", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
]);

// One row per artist+platform — the scraped profile itself (follower count, bio, avatar).
export const artistSocialProfiles = pgTable("artist_social_profiles", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	artistId: uuid("artist_id").notNull(),
	platform: text().notNull(),
	handle: text().notNull(),
	followersCount: integer("followers_count"),
	bio: text(),
	avatarUrl: text("avatar_url"),
	scrapedAt: timestamp("scraped_at", { withTimezone: true, mode: 'string' }).default(sql`(now() AT TIME ZONE 'utc'::text)`).notNull(),
}, (table) => [
	unique("artist_social_profiles_artist_platform_uniq").on(table.artistId, table.platform),
	index("idx_artist_social_profiles_artist_id").using("btree", table.artistId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
		columns: [table.artistId],
		foreignColumns: [artists.id],
		name: "artist_social_profiles_artist_id_fkey"
	}).onDelete("cascade"),
	pgPolicy("mnweb_select_artist_social_profiles", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_artist_social_profiles", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
	pgPolicy("mnweb_update_artist_social_profiles", { as: "permissive", for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
	pgPolicy("mnweb_delete_artist_social_profiles", { as: "permissive", for: "delete", to: ["mnweb"], using: sql`true` }),
]);

// Relations
export const artistsRelations = relations(artists, ({one, many}) => ({
	user: one(users, {
		fields: [artists.addedBy],
		references: [users.id]
	}),
	idMappings: many(artistIdMappings),
	mappingExclusions: many(artistMappingExclusions),
	ugcresearches: many(ugcresearch),
	featureds_featuredArtist: many(featured, {
		relationName: "featured_featuredArtist_artists_id"
	}),
	featureds_featuredCollector: many(featured, {
		relationName: "featured_featuredCollector_artists_id"
	}),
	artistClaims: many(artistClaims),
	artistVaultSources: many(artistVaultSources),
	artistBioVersions: many(artistBioVersions),
	artistDocs: many(artistDocs),
	artistInterviewAnswers: many(artistInterviewAnswers),
	artistOnboardingSteps: many(artistOnboardingSteps),
	artistSocialPosts: many(artistSocialPosts),
	artistSocialProfiles: many(artistSocialProfiles),
}));

export const artistBioVersionsRelations = relations(artistBioVersions, ({one}) => ({
	artist: one(artists, {
		fields: [artistBioVersions.artistId],
		references: [artists.id]
	}),
}));

export const usersRelations = relations(users, ({many}) => ({
	artists: many(artists),
	ugcresearches: many(ugcresearch),
	artistClaims: many(artistClaims),
}));

export const ugcresearchRelations = relations(ugcresearch, ({one}) => ({
	artist: one(artists, {
		fields: [ugcresearch.artistId],
		references: [artists.id]
	}),
	user: one(users, {
		fields: [ugcresearch.userId],
		references: [users.id]
	}),
}));

export const featuredRelations = relations(featured, ({one}) => ({
	artist_featuredArtist: one(artists, {
		fields: [featured.featuredArtist],
		references: [artists.id],
		relationName: "featured_featuredArtist_artists_id"
	}),
	artist_featuredCollector: one(artists, {
		fields: [featured.featuredCollector],
		references: [artists.id],
		relationName: "featured_featuredCollector_artists_id"
	}),
}));

export const artistClaimsRelations = relations(artistClaims, ({one}) => ({
	user: one(users, {
		fields: [artistClaims.userId],
		references: [users.id]
	}),
	artist: one(artists, {
		fields: [artistClaims.artistId],
		references: [artists.id]
	}),
}));

export const artistVaultSourcesRelations = relations(artistVaultSources, ({one}) => ({
	artist: one(artists, {
		fields: [artistVaultSources.artistId],
		references: [artists.id]
	}),
}));

export const artistIdMappingsRelations = relations(artistIdMappings, ({one}) => ({
	artist: one(artists, {
		fields: [artistIdMappings.artistId],
		references: [artists.id],
	}),
}));

export const artistMappingExclusionsRelations = relations(artistMappingExclusions, ({one}) => ({
	artist: one(artists, {
		fields: [artistMappingExclusions.artistId],
		references: [artists.id],
	}),
}));

export const artistDocsRelations = relations(artistDocs, ({one}) => ({
	artist: one(artists, { fields: [artistDocs.artistId], references: [artists.id] }),
}));

export const artistInterviewAnswersRelations = relations(artistInterviewAnswers, ({one}) => ({
	artist: one(artists, { fields: [artistInterviewAnswers.artistId], references: [artists.id] }),
}));

export const artistOnboardingStepsRelations = relations(artistOnboardingSteps, ({one}) => ({
	artist: one(artists, { fields: [artistOnboardingSteps.artistId], references: [artists.id] }),
}));

export const artistSocialPostsRelations = relations(artistSocialPosts, ({one}) => ({
	artist: one(artists, { fields: [artistSocialPosts.artistId], references: [artists.id] }),
}));

export const artistSocialProfilesRelations = relations(artistSocialProfiles, ({one}) => ({
	artist: one(artists, { fields: [artistSocialProfiles.artistId], references: [artists.id] }),
}));

// Self-maintenance is activity, never a credited UGC contribution.
export const artistSelfEdits = pgTable("artist_self_edits", {
    id: uuid().defaultRandom().primaryKey(),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: 'cascade' }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
    siteName: text("site_name").notNull(),
    oldValue: text("old_value"),
    newValue: text("new_value").notNull(),
    submittedUrl: text("submitted_url").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`clock_timestamp()`).notNull(),
}, table => [
    index("artist_self_edits_user_time_idx").on(table.userId, table.createdAt.desc(), table.id.desc()),
    index("artist_self_edits_time_idx").on(table.createdAt.desc()),
    check("artist_self_edits_changed", sql`${table.oldValue} IS DISTINCT FROM ${table.newValue}`),
    check("artist_self_edits_nonempty", sql`length(${table.newValue}) > 0`),
    pgPolicy("mnweb_select_artist_self_edits", { for: 'select', to: ['mnweb'], using: sql`true` }),
    pgPolicy("mnweb_reassign_artist_self_edits", { for: 'update', to: ['mnweb'], using: sql`true`, withCheck: sql`true` }),
    pgPolicy("mnweb_insert_artist_self_edits", { for: 'insert', to: ['mnweb'], withCheck: sql`true` }),
]).enableRLS();

// Prospective original retention. The writer's transaction captures old eligible
// evidence; API authorization and current parent eligibility govern every read.
export const artistVaultSourceVersions = pgTable("artist_vault_source_versions", {
    sourceId: uuid("source_id").notNull().references(() => artistVaultSources.id, { onDelete: "cascade" }),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    fingerprint: text().notNull(),
    snapshot: jsonb().$type<Record<string, unknown>>().notNull(),
    capturedAt: timestamp("captured_at", { withTimezone: true, mode: "string" }).defaultNow().notNull(),
}, (table) => [
    primaryKey({ columns: [table.sourceId, table.fingerprint] }),
    index("artist_vault_source_versions_artist").on(table.artistId),
    check("artist_vault_source_versions_fingerprint", sql`${table.fingerprint} ~ '^[a-f0-9]{64}$'`),
    check("artist_vault_source_versions_identity", sql`coalesce(${table.snapshot}->>'id' = ${table.sourceId}::text
        AND ${table.snapshot}->>'artistId' = ${table.artistId}::text
        AND ${table.snapshot}->>'kind' = 'vault' AND ${table.snapshot}->>'version' = '1', false)`),
    pgPolicy("mnweb_select_artist_vault_source_versions", { for: "select", to: ["mnweb"], using: sql`true` }),
    pgPolicy("mnweb_insert_artist_vault_source_versions", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
]).enableRLS();

// Prospective original retention. The writer's transaction captures old eligible
// evidence; API authorization and current parent eligibility govern every read.
export const artistSocialPostVersions = pgTable("artist_social_post_versions", {
    sourceId: uuid("source_id").notNull().references(() => artistSocialPosts.id, { onDelete: "cascade" }),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    fingerprint: text().notNull(),
    snapshot: jsonb().$type<Record<string, unknown>>().notNull(),
    capturedAt: timestamp("captured_at", { withTimezone: true, mode: "string" }).defaultNow().notNull(),
}, (table) => [
    primaryKey({ columns: [table.sourceId, table.fingerprint] }),
    index("artist_social_post_versions_artist").on(table.artistId),
    check("artist_social_post_versions_fingerprint", sql`${table.fingerprint} ~ '^[a-f0-9]{64}$'`),
    check("artist_social_post_versions_identity", sql`coalesce(${table.snapshot}->>'id' = ${table.sourceId}::text
        AND ${table.snapshot}->>'artistId' = ${table.artistId}::text
        AND ${table.snapshot}->>'kind' = 'social' AND ${table.snapshot}->>'version' = '1', false)`),
    pgPolicy("mnweb_select_artist_social_post_versions", { for: "select", to: ["mnweb"], using: sql`true` }),
    pgPolicy("mnweb_insert_artist_social_post_versions", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
]).enableRLS();


// Question discoveries are separate from approved Lore and profile Links.
// Application code rechecks the artist claim under the artist row lock on review.
export const artistResearchCandidates = pgTable("artist_research_candidates", {
    id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    url: text().notNull(),
    destination: text().notNull(),
    platform: text(),
    platformId: text("platform_id"),
    reason: text().notNull(),
    identity: text().default("unresolved").notNull(),
    curation: text().default("pending").notNull(),
    sourceId: uuid("source_id").references(() => artistVaultSources.id, { onDelete: "set null" }),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewActivityId: uuid("review_activity_id").references(() => artistActivityEvents.id, { onDelete: "set null" }),
    reviewedRevision: text("reviewed_revision"),
    currentRevision: text("current_revision"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).defaultNow().notNull(),
}, table => [
    unique("artist_research_candidates_artist_url").on(table.artistId, table.url),
    unique("artist_research_candidates_artist_id").on(table.artistId, table.id),
    index("artist_research_candidates_review").on(table.artistId, table.curation, table.id),
    check("artist_research_candidates_url", sql`char_length(${table.url}) between 1 and 2048 AND ${table.url} ~ '^https?://'`),
    check("artist_research_candidates_destination", sql`${table.destination} = 'lore' OR (${table.destination} = 'link' AND ${table.platform} IS NOT NULL AND ${table.platformId} IS NOT NULL)`),
    check("artist_research_candidates_reason", sql`${table.reason} IN ('reporting','release_date','credits','social_caption','spoken_content')`),
    check("artist_research_candidates_identity", sql`${table.identity} IN ('confirmed','unresolved','wrong_artist')`),
    check("artist_research_candidates_curation", sql`${table.curation} IN ('pending','approved','declined','wrong_artist','incorrect')`),
    pgPolicy("mnweb_select_artist_research_candidates", { for: "select", to: ["mnweb"], using: sql`true` }),
    pgPolicy("mnweb_insert_artist_research_candidates", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
    pgPolicy("mnweb_update_artist_research_candidates", { for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
    pgPolicy("mnweb_delete_artist_research_candidates", { for: "delete", to: ["mnweb"], using: sql`true` }),
]).enableRLS();

// Immutable selected originals; no raw provider response or visitor conversation.
export const artistResearchEvidence = pgTable("artist_research_evidence", {
    id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
    candidateId: uuid("candidate_id").notNull(),
    artistId: uuid("artist_id").notNull(),
    revision: text().notNull(),
    title: text(),
    originalText: text("original_text").notNull(),
    provenance: jsonb().$type<Record<string, unknown>>().notNull(),
    retrievedAt: timestamp("retrieved_at", { withTimezone: true, mode: "string" }).defaultNow().notNull(),
}, table => [
    unique("artist_research_evidence_candidate_revision").on(table.candidateId, table.revision),
    foreignKey({ columns: [table.artistId, table.candidateId], foreignColumns: [artistResearchCandidates.artistId, artistResearchCandidates.id], name: "artist_research_evidence_candidate_artist" }).onDelete("cascade"),
    index("artist_research_evidence_latest").on(table.candidateId, table.retrievedAt, table.id),
    index("artist_research_evidence_artist").on(table.artistId),
    check("artist_research_evidence_revision", sql`${table.revision} ~ '^[a-f0-9]{64}$'`),
    check("artist_research_evidence_text", sql`char_length(btrim(${table.originalText})) > 0 AND char_length(${table.originalText}) <= 50000 AND char_length(coalesce(${table.title},'')) <= 500`),
    check("artist_research_evidence_provenance", sql`jsonb_typeof(${table.provenance}) = 'object' AND octet_length(${table.provenance}::text) <= 16384 AND coalesce(${table.provenance}->>'kind' IN ('original_text','caption','provider_transcript'), false)`),
    pgPolicy("mnweb_select_artist_research_evidence", { for: "select", to: ["mnweb"], using: sql`true` }),
    pgPolicy("mnweb_insert_artist_research_evidence", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
]).enableRLS();

// Explicit artist instructions, independent of answer history and generated summaries.
export const artistInterviewBoundaries = pgTable("artist_interview_boundaries", {
    id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    requestId: uuid("request_id").notNull(),
    wording: text().notNull(),
    scope: text().notNull(),
    sitting: integer().notNull(),
    originAnswerId: uuid("origin_answer_id").references(() => artistInterviewAnswers.id, { onDelete: "set null" }),
    originQuestionKey: text("origin_question_key").notNull(),
    originQuestion: text("origin_question").notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    activityId: uuid("activity_id").references(() => artistActivityEvents.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).defaultNow().notNull(),
    retractedAt: timestamp("retracted_at", { withTimezone: true, mode: "string" }),
    retractedBy: uuid("retracted_by").references(() => users.id, { onDelete: "set null" }),
    retractionActivityId: uuid("retraction_activity_id").references(() => artistActivityEvents.id, { onDelete: "set null" }),
}, table => [
    unique("artist_interview_boundaries_request").on(table.artistId, table.requestId),
    index("artist_interview_boundaries_active").on(table.artistId, table.sitting).where(sql`${table.retractedAt} is null`),
    index("artist_interview_boundaries_origin").on(table.originAnswerId),
    index("artist_interview_boundaries_creator").on(table.createdBy),
    index("artist_interview_boundaries_retractor").on(table.retractedBy),
    index("artist_interview_boundaries_activity").on(table.activityId),
    index("artist_interview_boundaries_retraction_activity").on(table.retractionActivityId),
    check("artist_interview_boundaries_scope", sql`${table.scope} in ('sitting','until_retracted') AND ${table.sitting} > 0`),
    check("artist_interview_boundaries_wording", sql`char_length(btrim(${table.wording})) > 0 AND char_length(${table.wording}) <= 4000 AND char_length(${table.originQuestionKey}) between 1 and 500 AND char_length(${table.originQuestion}) between 1 and 8000`),
    pgPolicy("mnweb_select_artist_interview_boundaries", { for: "select", to: ["mnweb"], using: sql`true` }),
    pgPolicy("mnweb_insert_artist_interview_boundaries", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
    pgPolicy("mnweb_retract_artist_interview_boundaries", { for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
]).enableRLS();

/** Explicit API interview sittings; profile reads never create one. */
export const artistInterviewSessions = pgTable("artist_interview_sessions", {
    id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    requestId: uuid("request_id").notNull(),
    sitting: integer().notNull(),
    state: text().default("active").notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).defaultNow().notNull(),
    closedAt: timestamp("closed_at", { withTimezone: true, mode: "string" }),
}, table => [
    unique("artist_interview_sessions_request").on(table.artistId, table.requestId),
    unique("artist_interview_sessions_sitting").on(table.artistId, table.sitting),
    unique("artist_interview_sessions_identity").on(table.id, table.artistId),
    uniqueIndex("artist_interview_sessions_active").on(table.artistId).where(sql`${table.state} = 'active'`),
    index("artist_interview_sessions_creator").on(table.createdBy),
    check("artist_interview_sessions_state", sql`${table.sitting} > 0 AND ((${table.state} = 'active' AND ${table.closedAt} IS NULL) OR (${table.state} = 'finished' AND ${table.closedAt} IS NOT NULL))`),
    pgPolicy("mnweb_read_interview_sessions", { for: "select", to: ["mnweb"], using: sql`true` }),
    pgPolicy("mnweb_create_interview_sessions", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
    pgPolicy("mnweb_close_interview_sessions", { for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
]).enableRLS();

/** Private immutable original references for a question; not a public activity payload. */
export const artistInterviewQuestionEvidence = pgTable("artist_interview_question_evidence", {
    answerId: uuid("answer_id").primaryKey().references(() => artistInterviewAnswers.id, { onDelete: "cascade" }),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id").notNull(),
    ordinal: integer().notNull(),
    memorySnapshotId: text("memory_snapshot_id").notNull(),
    evidenceReferences: jsonb("evidence_references").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).defaultNow().notNull(),
}, table => [
    foreignKey({ columns: [table.sessionId, table.artistId], foreignColumns: [artistInterviewSessions.id, artistInterviewSessions.artistId], name: "interview_evidence_session_artist" }).onDelete("cascade"),
    unique("artist_interview_evidence_ordinal").on(table.sessionId, table.ordinal),
    index("artist_interview_evidence_artist").on(table.artistId),
    check("artist_interview_evidence_valid", sql`${table.ordinal} between 1 and 3 AND ${table.memorySnapshotId} ~ '^[a-f0-9]{64}$' AND jsonb_typeof(${table.evidenceReferences}) = 'array' AND jsonb_array_length(${table.evidenceReferences}) between 1 and 3 AND char_length(${table.evidenceReferences}::text) <= 16000`),
    pgPolicy("mnweb_read_interview_evidence", { for: "select", to: ["mnweb"], using: sql`true` }),
    pgPolicy("mnweb_create_interview_evidence", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
]).enableRLS();

// Private exact artist wording. Shared API edits retain original/current revisions
// atomically; current claimant/admin authorization is required for every read.
export const artistInterviewAnswerVersions = pgTable("artist_interview_answer_versions", {
    answerId: uuid("answer_id").notNull().references(() => artistInterviewAnswers.id, { onDelete: "cascade" }),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    revision: text().notNull(),
    snapshot: jsonb().$type<Record<string, unknown>>().notNull(),
    note: text(),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    capturedAt: timestamp("captured_at", { withTimezone: true, mode: "string" }).defaultNow().notNull(),
}, (table) => [
    primaryKey({ columns: [table.answerId, table.revision], name: "artist_interview_answer_versions_answer_revision" }),
    index("artist_interview_answer_versions_artist").on(table.artistId),
    check("artist_interview_answer_versions_revision", sql`${table.revision} ~ '^[a-f0-9]{64}$'`),
    check("artist_interview_answer_versions_identity", sql`coalesce(${table.snapshot}->>'id' = ${table.answerId}::text AND ${table.snapshot}->>'artistId' = ${table.artistId}::text AND jsonb_typeof(${table.snapshot}->'answer') = 'string', false)`),
    check("artist_interview_answer_versions_note", sql`${table.note} IS NULL OR char_length(${table.note}) <= 400`),
    pgPolicy("mnweb_select_artist_interview_answer_versions", { for: "select", to: ["mnweb"], using: sql`true` }),
    pgPolicy("mnweb_insert_artist_interview_answer_versions", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
]).enableRLS();

// Durable provider originals shared by profile Latest and public API research.
export const artistLatestProviderSnapshots = pgTable("artist_latest_provider_snapshots", {
  artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  accountId: text("account_id").notNull(),
  items: jsonb("items").notNull().default(sql`'[]'::jsonb`),
  checkedAt: timestamp("checked_at", { withTimezone: true, mode: "string" }),
  lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  status: text("status").notNull(),
}, (table) => [
  primaryKey({ columns: [table.artistId, table.provider] }),
  check("artist_latest_provider_snapshots_provider", sql`${table.provider} in ('spotify','deezer','inprocess')`),
  check("artist_latest_provider_snapshots_account", sql`length(${table.accountId}) between 1 and 2048`),
  check("artist_latest_provider_snapshots_status", sql`${table.status} in ('checked','failed')`),
  check("artist_latest_provider_snapshots_items", sql`jsonb_typeof(${table.items}) = 'array' and jsonb_array_length(${table.items}) <= 50 and octet_length(${table.items}::text) <= 400000`),
  pgPolicy("mnweb_select_artist_latest_provider_snapshots", { for: "select", to: ["mnweb"], using: sql`true` }),
  pgPolicy("mnweb_insert_artist_latest_provider_snapshots", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
  pgPolicy("mnweb_update_artist_latest_provider_snapshots", { for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
]).enableRLS();


/** Private exact public-request digests and short planning leases; never raw history. */
export const artistQuestionRequests = pgTable("artist_question_requests", {
  artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
  requestHash: text("request_hash").notNull(),
  token: uuid().notNull(),
  leaseUntil: timestamp("lease_until", { withTimezone: true, mode: 'string' }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).notNull(),
  jobId: uuid("job_id").references(() => artistResearchJobs.id, { onDelete: "cascade" }),
  questionHash: text("question_hash"),
  reusable: boolean().default(false).notNull(),
  answerIntent: text("answer_intent"),
  routing: jsonb().default({}).notNull(),
}, table => [
  primaryKey({ columns: [table.artistId,table.requestHash] }),
  check("artist_question_requests_hash", sql`${table.requestHash} ~ '^[a-f0-9]{64}$'`),
  check("artist_question_requests_binding", sql`(${table.jobId} is null and ${table.questionHash} is null and not ${table.reusable}) or (${table.jobId} is not null and ${table.questionHash} is not null and ${table.questionHash} ~ '^[a-f0-9]{64}$')`),
  check("artist_question_requests_intent", sql`${table.answerIntent} is null or length(${table.answerIntent}) between 1 and 500`),
  check("artist_question_requests_routing", sql`jsonb_typeof(${table.routing}) = 'object' and octet_length(${table.routing}::text)<=16000`),
  index("artist_question_requests_expiry").on(table.expiresAt),
  pgPolicy("mnweb_select_artist_question_requests", { for: "select", to: ["mnweb"], using: sql`true` }),
  pgPolicy("mnweb_insert_artist_question_requests", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
  pgPolicy("mnweb_update_artist_question_requests", { for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
  pgPolicy("mnweb_delete_artist_question_requests", { for: "delete", to: ["mnweb"], using: sql`true` }),
]).enableRLS();

/** Ephemeral visitor admissions, never artist activity or raw visitor identity. */
export const questionPlanningAdmissions = pgTable("question_planning_admissions", {
  visitorKey: text("visitor_key").notNull(),
  admittedAt: timestamp("admitted_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
}, table => [
  check("question_planning_admissions_key", sql`${table.visitorKey} ~ '^[a-f0-9]{64}$'`),
  index("question_planning_admissions_visitor_time").on(table.visitorKey, table.admittedAt),
  index("question_planning_admissions_time").on(table.admittedAt),
  pgPolicy("mnweb_select_question_planning_admissions", { for: "select", to: ["mnweb"], using: sql`true` }),
  pgPolicy("mnweb_insert_question_planning_admissions", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
  pgPolicy("mnweb_delete_question_planning_admissions", { for: "delete", to: ["mnweb"], using: sql`true` }),
]).enableRLS();

/** Exact, private identity assessment; pending curation never becomes approval. */
export const artistSourceAssessments = pgTable('artist_source_assessments', {
    sourceId: uuid('source_id').primaryKey().references(() => artistVaultSources.id, { onDelete: 'cascade' }),
    artistId: uuid('artist_id').notNull().references(() => artists.id, { onDelete: 'cascade' }),
    activityId: uuid('activity_id').notNull().references(() => artistActivityEvents.id, { onDelete: 'cascade' }),
    snapshot: jsonb().notNull(),
    assessedAt: timestamp('assessed_at', { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, table => [
    index('artist_source_assessments_artist').on(table.artistId),
    pgPolicy('mnweb_source_assessments', { for: 'all', to: ['mnweb'], using: sql`true`, withCheck: sql`true` }),
]).enableRLS();

/** Private drafts; only the versioned publicAbout projection is eligible for public reads. */
export const artistDirectoryPreparations = pgTable('artist_directory_preparations', {
    artistId: uuid('artist_id').primaryKey().references(() => artists.id, { onDelete: 'cascade' }),
    activityId: uuid('activity_id').notNull().references(() => artistActivityEvents.id, { onDelete: 'cascade' }),
    jobId: uuid('job_id').notNull().references(() => artistResearchJobs.id, { onDelete: 'cascade' }),
    status: text().notNull(),
    document: text(),
    about: text(),
    startingBio: text('starting_bio'),
    publicAbout: jsonb('public_about'),
    manifest: jsonb().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, table => [
    check('artist_directory_preparations_status', sql`${table.status} in ('ready','insufficient')`),
    check('artist_directory_preparations_ready', sql`${table.status} <> 'ready' or (${table.document} is not null and ${table.about} is not null)`),
    pgPolicy('mnweb_directory_preparations', { for: 'all', to: ['mnweb'], using: sql`true`, withCheck: sql`true` }),
]).enableRLS();

/** Private shared cooldown for server-side provider credentials. */
export const providerRequestCooldowns = pgTable("provider_request_cooldowns", {
    providerKey: text("provider_key").primaryKey().notNull(),
    blockedUntil: timestamp("blocked_until", { withTimezone: true, mode: 'string' }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, () => [
    pgPolicy("mnweb_select_provider_request_cooldowns", { as: "permissive", for: "select", to: ["mnweb"], using: sql`true` }),
    pgPolicy("mnweb_insert_provider_request_cooldowns", { as: "permissive", for: "insert", to: ["mnweb"], withCheck: sql`true` }),
    pgPolicy("mnweb_update_provider_request_cooldowns", { as: "permissive", for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
]);

/** Private account scan progress; targeted post reads never advance this checkpoint. */
export const artistSocialRefreshes = pgTable("artist_social_refreshes", {
  artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
  platform: text("platform").notNull(),
  accountHandle: text("account_handle").notNull(),
  scope: text("scope").default("profile").notNull(),
  coveredThrough: timestamp("covered_through", { withTimezone: true, mode: "string" }),
  checkedAt: timestamp("checked_at", { withTimezone: true, mode: "string" }).notNull(),
  scanStartedAt: timestamp("scan_started_at", { withTimezone: true, mode: "string" }).notNull(),
  status: text("status").notNull(),
  itemCount: integer("item_count").notNull(),
  runId: text("run_id").notNull(),
  scanReference: jsonb("scan_reference").default(sql`'{}'::jsonb`).notNull(),
}, table => [
  primaryKey({ columns: [table.artistId, table.platform, table.accountHandle, table.scope] }),
  check("artist_social_refreshes_platform", sql`${table.platform} in ('instagram','tiktok','x')`),
  check("artist_social_refreshes_handle", sql`${table.accountHandle} ~ '^[a-z0-9_.]{1,64}$'`),
  check("artist_social_refreshes_status", sql`${table.status} in ('complete','limited')`),
  check("artist_social_refreshes_complete", sql`${table.status} <> 'complete' or ${table.coveredThrough} is not null`),
  check("artist_social_refreshes_scope", sql`${table.scope} in ('latest','profile') and (${table.scope} <> 'latest' or ${table.platform} = 'instagram')`),
  check("artist_social_refreshes_reference", sql`jsonb_typeof(${table.scanReference}) = 'object'`),
  check("artist_social_refreshes_count", sql`${table.itemCount} >= 0`),
  check("artist_social_refreshes_run", sql`length(btrim(${table.runId})) > 0`),
  check("artist_social_refreshes_dates", sql`${table.checkedAt} >= ${table.scanStartedAt} and (${table.coveredThrough} is null or ${table.coveredThrough} <= ${table.scanStartedAt})`),
  pgPolicy("mnweb_select_artist_social_refreshes", { for: "select", to: ["mnweb"], using: sql`true` }),
  pgPolicy("mnweb_insert_artist_social_refreshes", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
  pgPolicy("mnweb_update_artist_social_refreshes", { for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
  pgPolicy("mnweb_delete_artist_social_refreshes", { for: "delete", to: ["mnweb"], using: sql`true` }),
]).enableRLS();

// Private human-review reports. Application auth scopes every read and mutation.
export const artistBioCorrections = pgTable("artist_bio_corrections", {
  id: uuid().defaultRandom().primaryKey(),
  artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id),
  reason: text().notNull(),
  details: text().notNull(),
  sourceUrl: text("source_url"),
  bioSnapshot: text("bio_snapshot").notNull(),
  status: text().default("pending").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).defaultNow().notNull(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true, mode: "string" }),
  reviewedBy: uuid("reviewed_by").references(() => users.id),
}, table => [
  index("artist_bio_corrections_user_created").on(table.userId, table.createdAt),
  index("artist_bio_corrections_status_created").on(table.status, table.createdAt),
  check("artist_bio_corrections_reason", sql`${table.reason} in ('wrong_artist','incorrect','outdated','other')`),
  check("artist_bio_corrections_status", sql`${table.status} in ('pending','resolved','dismissed')`),
  check("artist_bio_corrections_bounds", sql`length(${table.details}) <= 2000 and length(${table.bioSnapshot}) between 1 and 12000 and (${table.sourceUrl} is null or length(${table.sourceUrl}) <= 2048)`),
  check("artist_bio_corrections_review", sql`(${table.status} = 'pending' and ${table.reviewedAt} is null and ${table.reviewedBy} is null) or (${table.status} <> 'pending' and ${table.reviewedAt} is not null and ${table.reviewedBy} is not null)`),
  pgPolicy("mnweb_bio_corrections", { for: "all", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
]).enableRLS();


// Private historical evidence. Only the reviewed SECURITY DEFINER function writes;
// mnweb/browser roles have no table access. Snapshot IDs deliberately have no FKs.
export const catalogLinkDisconnects = pgSchema("musicnerd_private").table("catalog_link_disconnects", {
  id: uuid("id").defaultRandom().primaryKey().notNull(),
  artistId: uuid("artist_id").notNull(),
  platform: text("platform").notNull(),
  oldValue: text("old_value").notNull(),
  mappingSnapshot: jsonb("mapping_snapshot"),
  actorUserId: uuid("actor_user_id").notNull(),
  claimId: uuid("claim_id"),
  authorizationMode: text("authorization_mode").notNull(),
  disconnectedAt: timestamp("disconnected_at", {withTimezone: true, mode: "string"}).default(sql`clock_timestamp()`).notNull(),
}, (table) => [
  check("catalog_link_disconnects_platform_check", sql`${table.platform} IN ('spotify', 'deezer')`),
  check("catalog_link_disconnects_old_value_check", sql`length(btrim(${table.oldValue})) > 0`),
  check("catalog_link_disconnects_authorization_mode_check", sql`${table.authorizationMode} IN ('owner', 'contributor')`),
  check("catalog_disconnect_mapping_snapshot", sql`${table.mappingSnapshot} IS NULL OR (jsonb_typeof(${table.mappingSnapshot}) = 'object' AND ${table.mappingSnapshot}->>'artist_id' = ${table.artistId}::text AND ${table.mappingSnapshot}->>'platform' = ${table.platform} AND ${table.mappingSnapshot}->>'platform_id' = ${table.oldValue} AND ${table.mappingSnapshot}->>'id' IS NOT NULL)`),
]).enableRLS();

// Evidence is never part of the public artist/history row shape.
export const mnPrivate = pgSchema("mn_private");
export const artistBioProvenance = mnPrivate.table("artist_bio_provenance", {
    artistId: uuid("artist_id").primaryKey().references(() => artists.id, { onDelete: "cascade" }),
    provenance: jsonb("provenance").notNull(),
}, table => [check("artist_bio_provenance_object", sql`jsonb_typeof(${table.provenance})='object'`), pgPolicy("mnweb_artist_bio_provenance", { for: "all", to: ["mnweb"], using: sql`true`, withCheck: sql`true` })]).enableRLS();

export const artistBioVersionProvenance = mnPrivate.table("artist_bio_version_provenance", {
    versionId: uuid("version_id").primaryKey().references(() => artistBioVersions.id, { onDelete: "cascade" }),
    provenance: jsonb("provenance").notNull(),
}, table => [check("artist_bio_version_provenance_object", sql`jsonb_typeof(${table.provenance})='object'`), pgPolicy("mnweb_artist_bio_version_provenance", { for: "all", to: ["mnweb"], using: sql`true`, withCheck: sql`true` })]).enableRLS();

// URL policy approval is exact-byte and versioned; it does not approve source content.
const receiptBytea = customType<{data: Buffer; driverData: Buffer}>({dataType() { return 'bytea'; }});
const receiptUrl = customType<{data: string; driverData: string}>({dataType() { return 'text COLLATE "C"'; }});
export const publicUrlReceipts = mnPrivate.table("public_url_receipts", {
    urlHash: receiptBytea("url_hash").notNull(),
    url: receiptUrl("url").notNull(),
    policyVersion: integer("policy_version").notNull(),
}, table => [
    primaryKey({name: "public_url_receipts_pkey", columns: [table.urlHash, table.policyVersion]}),
    check("public_url_receipts_hash_length", sql`octet_length(${table.urlHash})=32`),
    check("public_url_receipts_policy_positive", sql`${table.policyVersion} > 0`),
    pgPolicy("mnweb_public_url_receipts_select", {for: "select", to: ["mnweb"], using: sql`true`}),
    pgPolicy("mnweb_public_url_receipts_insert", {for: "insert", to: ["mnweb"], withCheck: sql`true`}),
]).enableRLS();

// Exact reviewed legacy exception; application writes cannot create or refresh it.
export const legacyBioPublications = mnPrivate.table("legacy_bio_publications", {
    artistId: uuid("artist_id").primaryKey().references(() => artists.id, {onDelete: "cascade"}),
    claimId: uuid("claim_id").notNull().references(() => artistClaims.id, {onDelete: "cascade"}),
    bioHash: text("bio_hash").notNull(),
}, table => [
    check("legacy_bio_publications_hash", sql`${table.bioHash} ~ '^[a-f0-9]{64}$'`),
    pgPolicy("mnweb_legacy_bio_publications_select", {for: "select", to: ["mnweb"], using: sql`true`}),
]).enableRLS();

const tsvector = customType<{data: string; driverData: string}>({dataType() { return 'tsvector'; }});

// Page-level text units for grounded chat retrieval; written by the API unit_sync job.
export const sourceUnits = pgTable("source_units", {
	id: uuid().default(sql`extensions.uuid_generate_v4()`).primaryKey().notNull(),
	sourceKind: text("source_kind").notNull(),
	sourceId: uuid("source_id").notNull(),
	artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
	sourceRevision: text("source_revision").notNull(),
	unitIndex: integer("unit_index").notNull(),
	locator: text().notNull(),
	title: text(),
	url: text(),
	text: text().notNull(),
	textHash: text("text_hash").notNull(),
	tokens: integer().notNull(),
	ocr: boolean().default(false).notNull(),
	ingestVersion: integer("ingest_version").notNull(),
	search: tsvector().generatedAlwaysAs(sql`to_tsvector('english', coalesce(title, '') || ' ' || text)`).notNull(),
	embedding: vector("embedding", { dimensions: 1536 }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).default(sql`(now() at time zone 'utc')`).notNull(),
}, table => [
	unique("source_units_source_unit").on(table.sourceKind, table.sourceId, table.unitIndex),
	index("source_units_artist").using("btree", table.artistId, table.sourceKind, table.sourceId),
	index("source_units_search").using("gin", table.search),
	index("source_units_embedding").using("hnsw", table.embedding.op("vector_cosine_ops")),
	check("source_units_source_kind", sql`${table.sourceKind} IN ('vault','social','evidence')`),
	pgPolicy("mnweb_select_source_units", { for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_source_units", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
	pgPolicy("mnweb_update_source_units", { for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
	pgPolicy("mnweb_delete_source_units", { for: "delete", to: ["mnweb"], using: sql`true` }),
]).enableRLS();

// OAuth for the Music Nerd MCP (MusicNerdAPI `/api/oauth`, #1696). Server-only; tokens are stored as SHA-256 hex.
// One row per registered client (dynamic client registration); `id` is the OAuth `client_id`.
export const oauthClients = pgTable("oauth_clients", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	name: text().notNull(),
	redirectUris: text("redirect_uris").array().notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).default(sql`now()`).notNull(),
}, table => [
	check("oauth_clients_name", sql`char_length(${table.name}) BETWEEN 1 AND 200`),
	pgPolicy("mnweb_select_oauth_clients", { for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_oauth_clients", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
]).enableRLS();

// One row per connection (a member approving a client); deleting it revokes every token issued under it.
export const oauthGrants = pgTable("oauth_grants", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	clientId: uuid("client_id").notNull().references(() => oauthClients.id, { onDelete: "cascade" }),
	userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).default(sql`now()`).notNull(),
	lastUsedAt: timestamp("last_used_at", { withTimezone: true, mode: "string" }),
}, table => [
	index("oauth_grants_user").using("btree", table.userId, table.createdAt.desc()),
	index("oauth_grants_client").using("btree", table.clientId),
	pgPolicy("mnweb_select_oauth_grants", { for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_oauth_grants", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
	pgPolicy("mnweb_update_oauth_grants", { for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
	pgPolicy("mnweb_delete_oauth_grants", { for: "delete", to: ["mnweb"], using: sql`true` }),
]).enableRLS();

// Authorization codes, access and refresh tokens under a grant. Codes and refresh tokens are single use
// (`used_at`); refresh tokens have no expiry and last until the grant is deleted.
export const oauthTokens = pgTable("oauth_tokens", {
	hash: text().primaryKey().notNull(),
	kind: text().notNull(),
	grantId: uuid("grant_id").notNull().references(() => oauthGrants.id, { onDelete: "cascade" }),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: "string" }),
	usedAt: timestamp("used_at", { withTimezone: true, mode: "string" }),
	codeChallenge: text("code_challenge"),
	redirectUri: text("redirect_uri"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).default(sql`now()`).notNull(),
}, table => [
	index("oauth_tokens_grant").using("btree", table.grantId),
	check("oauth_tokens_hash", sql`${table.hash} ~ '^[0-9a-f]{64}$'`),
	check("oauth_tokens_kind", sql`${table.kind} IN ('code','access','refresh')`),
	check("oauth_tokens_expiry", sql`(${table.kind} = 'refresh') = (${table.expiresAt} IS NULL)`),
	check("oauth_tokens_code", sql`(${table.kind} = 'code') = (${table.codeChallenge} IS NOT NULL AND ${table.redirectUri} IS NOT NULL)`),
	pgPolicy("mnweb_select_oauth_tokens", { for: "select", to: ["mnweb"], using: sql`true` }),
	pgPolicy("mnweb_insert_oauth_tokens", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
	pgPolicy("mnweb_update_oauth_tokens", { for: "update", to: ["mnweb"], using: sql`true`, withCheck: sql`true` }),
	pgPolicy("mnweb_delete_oauth_tokens", { for: "delete", to: ["mnweb"], using: sql`true` }),
]).enableRLS();
