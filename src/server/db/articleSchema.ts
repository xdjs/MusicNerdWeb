import { sql } from "drizzle-orm";
import {
  pgSchema,
  pgPolicy,
  uuid,
  text,
  jsonb,
  integer,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { artists, artistVaultSources } from "./schema";

const archive = pgSchema("mn_private");
const time = (name: string) =>
  timestamp(name, { withTimezone: true, mode: "string" }).notNull().defaultNow();
const access = () => [
  pgPolicy("mnweb_read", { for: "select", to: ["mnweb"], using: sql`true` }),
  pgPolicy("mnweb_add", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
];

export const articleQueue = archive
  .table(
    "article_queue",
    {
      id: uuid("id").primaryKey().defaultRandom(),
      artistId: uuid("artist_id")
        .notNull()
        .references(() => artists.id, { onDelete: "cascade" }),
      url: text("url").notNull(),
      currentDigest: text("current_digest"),
      requested: jsonb("requested").notNull().default([]),
      status: text("status").notNull().default("pending"),
      attempts: integer("attempts").notNull().default(0),
      lease: uuid("lease"),
      dueAt: time("due_at"),
      updatedAt: time("updated_at"),
    },
    t => [
      unique().on(t.artistId, t.url),
      ...access(),
      pgPolicy("mnweb_claim", {
        for: "update",
        to: ["mnweb"],
        using: sql`true`,
        withCheck: sql`true`,
      }),
    ],
  )
  .enableRLS();

export const articleEditions = archive
  .table(
    "article_editions",
    {
      id: uuid("id").primaryKey().defaultRandom(),
      queueId: uuid("queue_id")
        .notNull()
        .references(() => articleQueue.id, { onDelete: "cascade" }),
      digest: text("digest").notNull(),
      finalUrl: text("final_url").notNull(),
      title: text("title").notNull(),
      byline: text("byline"),
      publishedAt: text("published_at"),
      capturedAt: time("captured_at"),
      body: text("body").notNull(),
      subjects: jsonb("subjects").notNull().default([]),
      proof: text("proof").notNull(),
      vaultId: uuid("vault_id").references(() => artistVaultSources.id, { onDelete: "cascade" }),
      vaultHash: text("vault_hash"),
    },
    t => [unique().on(t.queueId, t.digest), ...access()],
  )
  .enableRLS();
