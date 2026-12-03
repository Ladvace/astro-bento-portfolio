import {
  getDb,
  Guestbook as GuestbookTable,
  eq,
  inArray,
  sql,
} from "../../lib/db";
import type { APIRoute } from "astro";
import { HAS_DATABASE } from "../../lib/db-env";
import {
  ALREADY_HEARTED_STATUS,
  errorResponse,
  GUESTBOOK_DISABLED_ERROR,
  jsonResponse,
} from "../../lib/guestbook";
import { clientKey, createRateLimiter } from "../../lib/rate-limit";

const MAX_IDS_PER_REQUEST = 200;

const allowReaction = createRateLimiter("reaction", 30, 60 * 1000);
const allowHeartForEntry = createRateLimiter("heart", 1, 24 * 60 * 60 * 1000);

export const GET: APIRoute = async ({ url }) => {
  if (!HAS_DATABASE) return errorResponse(GUESTBOOK_DISABLED_ERROR, 503);

  const entryIds = [
    ...new Set(
      (url.searchParams.get("ids") ?? "")
        .split(",")
        .map(Number)
        .filter((entryId) => Number.isInteger(entryId) && entryId > 0),
    ),
  ];
  if (entryIds.length === 0 || entryIds.length > MAX_IDS_PER_REQUEST) {
    return errorResponse("Invalid ids", 400);
  }

  try {
    const rows = await getDb()
      .select({ id: GuestbookTable.id, heartCount: GuestbookTable.heartCount })
      .from(GuestbookTable)
      .where(inArray(GuestbookTable.id, entryIds));

    return jsonResponse(
      Object.fromEntries(rows.map((row) => [row.id, row.heartCount ?? 0])),
      200,
      { "Cache-Control": "no-store" },
    );
  } catch (error) {
    console.error("Error fetching reactions:", error);
    return errorResponse("Failed to fetch reactions", 500);
  }
};

export const POST: APIRoute = async (context) => {
  const { request } = context;
  if (!HAS_DATABASE) return errorResponse(GUESTBOOK_DISABLED_ERROR, 503);

  try {
    const data = await request.json().catch(() => null);
    const entryId = Number(data?.id);

    if (!Number.isInteger(entryId) || entryId <= 0) {
      return errorResponse("Invalid id", 400);
    }

    const visitor = clientKey(context);
    if (!(await allowReaction(visitor))) {
      return errorResponse("Too many reactions. Slow down a little.", 429);
    }

    const db = getDb();
    const [existing] = await db
      .select({ heartCount: GuestbookTable.heartCount })
      .from(GuestbookTable)
      .where(eq(GuestbookTable.id, entryId))
      .limit(1);
    if (!existing) return errorResponse("Message not found", 404);

    const heartKey = `${visitor}:${entryId}`;
    if (!(await allowHeartForEntry(heartKey))) {
      return jsonResponse(
        {
          error: "Already hearted from this network today.",
          heartCount: existing.heartCount ?? 0,
        },
        ALREADY_HEARTED_STATUS,
      );
    }

    const [updated] = await db
      .update(GuestbookTable)
      .set({
        heartCount: sql`COALESCE(${GuestbookTable.heartCount}, 0) + 1`,
      })
      .where(eq(GuestbookTable.id, entryId))
      .returning({
        id: GuestbookTable.id,
        heartCount: GuestbookTable.heartCount,
      })
      .catch(async (error: unknown) => {
        await allowHeartForEntry.refund(heartKey).catch(() => {});
        throw error;
      });

    if (!updated) return errorResponse("Message not found", 404);

    return jsonResponse(updated, 200);
  } catch (error) {
    console.error("Error updating reaction:", error);
    return errorResponse("Failed to react", 500);
  }
};
