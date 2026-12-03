import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import {
  customType,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import { count, desc, isNull } from "drizzle-orm";
import { DATABASE_AUTH_TOKEN, DATABASE_URL } from "./db-env";
import { ENTRIES_PER_PAGE } from "./guestbook";

export { eq, inArray, lte, or, sql } from "drizzle-orm";

const isoDate = customType<{ data: Date; driverData: string }>({
  dataType: () => "text",
  toDriver: (value) => value.toISOString(),
  fromDriver: (value) => new Date(/Z$/.test(value) ? value : `${value}Z`),
});

export const Guestbook = sqliteTable("Guestbook", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  message: text("message").notNull(),
  website: text("website"),
  parentId: integer("parentId"),
  heartCount: integer("heartCount"),
  createdAt: isoDate("createdAt").notNull(),
});

export const RateLimit = sqliteTable("RateLimit", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: integer("resetAt").notNull(),
});

let client: ReturnType<typeof drizzle> | undefined;

export const getDb = () => {
  if (!DATABASE_URL) {
    throw new Error(
      "Missing database URL. Set TURSO_DATABASE_URL (or ASTRO_DB_REMOTE_URL).",
    );
  }
  client ??= drizzle(
    createClient({ url: DATABASE_URL, authToken: DATABASE_AUTH_TOKEN }),
  );
  return client;
};

export const getGuestbookPage = async (page: number) => {
  const db = getDb();
  const isTopLevel = isNull(Guestbook.parentId);
  const [[{ total }], entries] = await Promise.all([
    db.select({ total: count() }).from(Guestbook).where(isTopLevel),
    db
      .select()
      .from(Guestbook)
      .where(isTopLevel)
      .orderBy(desc(Guestbook.createdAt))
      .limit(ENTRIES_PER_PAGE)
      .offset((page - 1) * ENTRIES_PER_PAGE),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / ENTRIES_PER_PAGE));
  return { total, entries, totalPages };
};
