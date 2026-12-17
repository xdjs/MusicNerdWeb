import { sql } from "drizzle-orm";
import {
  pgSchema,
  pgPolicy,
  uuid,
  text,
  integer,
  primaryKey,
  customType,
  index,
} from "drizzle-orm/pg-core";
import { articleEditions } from "./articleSchema";
const archive = pgSchema("mn_private");
const bytes = customType<{ data: Buffer }>({ dataType: () => "bytea" });
const vector = customType<{ data: string }>({ dataType: () => "tsvector" });
const access = () => [
  pgPolicy("mnweb_read", { for: "select", to: ["mnweb"], using: sql`true` }),
  pgPolicy("mnweb_add", { for: "insert", to: ["mnweb"], withCheck: sql`true` }),
];

const edition = () =>
  uuid("edition_id")
    .notNull()
    .references(() => articleEditions.id, { onDelete: "cascade" });

export const articlePassages = archive
  .table(
    "article_passages",
    {
      editionId: edition(),
      ordinal: integer("ordinal").notNull(),
      locator: text("locator").notNull(),
      body: text("body").notNull(),
      terms: vector("terms").generatedAlwaysAs(sql`to_tsvector('simple'::regconfig, body)`),
    },
    t => [
      primaryKey({ columns: [t.editionId, t.ordinal] }),
      index("article_passages_terms").using("gin", t.terms),
      ...access(),
    ],
  )
  .enableRLS();

export const articleImages = archive
  .table(
    "article_images",
    {
      editionId: edition(),
      ordinal: integer("ordinal").notNull(),
      url: text("url").notNull(),
      finalUrl: text("final_url"),
      caption: text("caption"),
      credit: text("credit"),
      status: text("status").notNull(),
      mime: text("mime"),
      digest: text("digest"),
      content: bytes("content"),
    },
    t => [primaryKey({ columns: [t.editionId, t.ordinal] }), ...access()],
  )
  .enableRLS();
