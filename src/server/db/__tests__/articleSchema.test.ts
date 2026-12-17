import { getTableConfig } from "drizzle-orm/pg-core";
import { articleQueue, articleEditions, articlePassages, articleImages } from "../schema";

it("keeps the article archive private and immutable outside the work queue", () => {
  const tables = [articleQueue, articleEditions, articlePassages, articleImages].map(t =>
    getTableConfig(t),
  );
  expect(tables.map(t => t.name)).toEqual([
    "article_queue",
    "article_editions",
    "article_passages",
    "article_images",
  ]);
  for (const table of tables) {
    expect(table.schema).toBe("mn_private");
    expect(table.enableRLS).toBe(true);
    expect(table.policies.map(p => p.for)).toEqual(
      table.name === "article_queue" ? ["select", "insert", "update"] : ["select", "insert"],
    );
    expect(table.policies.every(p => JSON.stringify(p.to) === '["mnweb"]')).toBe(true);
    expect(table.foreignKeys.every(f => f.onDelete === "cascade")).toBe(true);
  }
  expect(articleQueue.currentDigest.name).toBe("current_digest");
  expect(articleImages.content.getSQLType()).toBe("bytea");
  expect(articlePassages.terms.getSQLType()).toBe("tsvector");
});
