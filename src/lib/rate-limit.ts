import { createHmac } from "node:crypto";
import type { APIContext } from "astro";
import { getSecret } from "astro:env/server";
import { eq, getDb, RateLimit, lte, sql } from "./db";
import { DATABASE_AUTH_TOKEN } from "./db-env";

const PRUNE_CHANCE = 0.02;

let tableReady: Promise<unknown> | undefined;

const ensureTable = (): Promise<unknown> => {
  const db = getDb();
  tableReady ??= db
    .batch([
      db.run(
        sql`CREATE TABLE IF NOT EXISTS "RateLimit" ("key" text PRIMARY KEY, "count" integer NOT NULL, "resetAt" integer NOT NULL)`,
      ),
      db.run(
        sql`CREATE INDEX IF NOT EXISTS "RateLimit_resetAt" ON "RateLimit" ("resetAt")`,
      ),
    ])
    .catch((error: unknown) => {
      tableReady = undefined;
      throw error;
    });
  return tableReady;
};

// The fixed fallback only applies to a local database without a token. With
// it, stored keys can be reversed by anyone who reads the table.
const HASH_SECRET =
  getSecret("RATE_LIMIT_SECRET") || DATABASE_AUTH_TOKEN || "rate-limit";

const hashKey = (key: string): string =>
  createHmac("sha256", HASH_SECRET).update(key).digest("hex");

export const createRateLimiter = (
  name: string,
  limit: number,
  windowMs: number,
) => {
  const bucketKey = (key: string): string => hashKey(`${name}:${key}`);

  const allow = async (key: string): Promise<boolean> => {
    await ensureTable();
    const now = Date.now();
    const db = getDb();
    if (Math.random() < PRUNE_CHANCE) {
      await db.delete(RateLimit).where(lte(RateLimit.resetAt, now));
    }
    const [bucket] = await db
      .insert(RateLimit)
      .values({
        key: bucketKey(key),
        count: 1,
        resetAt: now + windowMs,
      })
      .onConflictDoUpdate({
        target: RateLimit.key,
        set: {
          count: sql`CASE WHEN ${RateLimit.resetAt} <= ${now} THEN 1 ELSE ${RateLimit.count} + 1 END`,
          resetAt: sql`CASE WHEN ${RateLimit.resetAt} <= ${now} THEN ${now + windowMs} ELSE ${RateLimit.resetAt} END`,
        },
      })
      .returning({ count: RateLimit.count });
    return bucket.count <= limit;
  };

  const refund = async (key: string): Promise<void> => {
    await getDb()
      .update(RateLimit)
      .set({ count: sql`MAX(${RateLimit.count} - 1, 0)` })
      .where(eq(RateLimit.key, bucketKey(key)));
  };

  return Object.assign(allow, { refund });
};

const IPV4_MAPPED_PREFIX = "::ffff:";

const UNKNOWN_CLIENT = "unknown";

const networkKey = (address: string): string => {
  const withoutZone = address.split("%")[0].toLowerCase();
  if (!withoutZone.includes(":")) return withoutZone;
  if (withoutZone.startsWith(IPV4_MAPPED_PREFIX) && withoutZone.includes(".")) {
    return withoutZone.slice(IPV4_MAPPED_PREFIX.length);
  }

  const [head, tail] = withoutZone.split("::");
  const headGroups = head ? head.split(":") : [];
  const tailGroups = tail ? tail.split(":") : [];
  const missing = 8 - headGroups.length - tailGroups.length;
  const groups =
    tail === undefined
      ? headGroups
      : [
          ...headGroups,
          ...Array(Math.max(0, missing)).fill("0"),
          ...tailGroups,
        ];

  return `${groups
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ""))
    .join(":")}::/64`;
};

export const clientKey = (
  context: Pick<APIContext, "clientAddress" | "request">,
): string => {
  let address: string | null = null;
  try {
    address = context.clientAddress || null;
  } catch {}
  address ??= context.request.headers.get("x-nf-client-connection-ip");
  return address ? networkKey(address) : UNKNOWN_CLIENT;
};
