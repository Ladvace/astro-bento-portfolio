import { getDb, Guestbook as GuestbookTable, eq, or } from "../../lib/db";
import type { APIRoute } from "astro";
import { HAS_DATABASE } from "../../lib/db-env";
import { invalidateGuestbook } from "../../lib/guestbook-cache";
import { isGuestbookAdmin } from "../../lib/guestbook-auth";
import {
  errorResponse,
  GUESTBOOK_DISABLED_ERROR,
  HONEYPOT_FIELD,
  jsonResponse,
} from "../../lib/guestbook";
import { clientKey, createRateLimiter } from "../../lib/rate-limit";
import { SITE } from "../../site-config";

const allowPost = createRateLimiter("post", 5, 10 * 60 * 1000);

const isHttpUrl = (value: string): boolean => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

const trimmedText = (value: unknown, maxLength: number): string =>
  typeof value === "string" ? value.trim().slice(0, maxLength) : "";

export const POST: APIRoute = async (context) => {
  const { request, cache, cookies } = context;
  if (!HAS_DATABASE) return errorResponse(GUESTBOOK_DISABLED_ERROR, 503);

  try {
    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("Invalid request body", 400);
    }
    const fields = body as Record<string, unknown>;
    const { name, message, website, parentId } = fields;
    if (trimmedText(fields[HONEYPOT_FIELD], 1)) {
      return errorResponse("Invalid request body", 400);
    }

    const messageText = trimmedText(message, 1000);
    const db = getDb();

    let author: {
      name: string;
      website: string | undefined;
      parentId?: number;
    };

    if (parentId !== undefined && parentId !== null) {
      if (!isGuestbookAdmin(cookies)) {
        return errorResponse("Log in to reply", 401);
      }
      if (!messageText) return errorResponse("Message is required", 400);
      if (
        typeof parentId !== "number" ||
        !Number.isInteger(parentId) ||
        parentId <= 0
      ) {
        return errorResponse("Invalid parentId", 400);
      }

      const [parent] = await db
        .select({ parentId: GuestbookTable.parentId })
        .from(GuestbookTable)
        .where(eq(GuestbookTable.id, parentId))
        .limit(1);

      if (!parent) return errorResponse("Message not found", 404);
      if (parent.parentId !== null) {
        return errorResponse("Replies can't be replied to", 400);
      }

      author = { name: SITE.author.fullName, website: SITE.site.url, parentId };
    } else {
      const nameText = trimmedText(name, 100);
      if (!nameText || !messageText) {
        return errorResponse("Name and message are required", 400);
      }

      const websiteUrl = trimmedText(website, 200) || undefined;
      if (websiteUrl && !isHttpUrl(websiteUrl)) {
        return errorResponse(
          "Website must start with http:// or https://",
          400,
        );
      }

      if (!(await allowPost(clientKey(context)))) {
        return errorResponse(
          "Too many messages. Try again in a few minutes.",
          429,
        );
      }

      author = { name: nameText, website: websiteUrl };
    }

    const [created] = await db
      .insert(GuestbookTable)
      .values({
        ...author,
        message: messageText,
        createdAt: new Date(),
      })
      .returning();
    await invalidateGuestbook(cache);

    return jsonResponse(created, 201);
  } catch (error) {
    console.error("Error creating guestbook entry:", error);
    return errorResponse("Failed to create guestbook entry", 500);
  }
};

export const DELETE: APIRoute = async ({ url, cache, cookies }) => {
  if (!HAS_DATABASE) return errorResponse(GUESTBOOK_DISABLED_ERROR, 503);
  if (!isGuestbookAdmin(cookies)) return errorResponse("Log in to delete", 401);

  const entryId = Number(url.searchParams.get("id"));
  if (!Number.isInteger(entryId) || entryId <= 0) {
    return errorResponse("Invalid id", 400);
  }

  try {
    const deleted = await getDb()
      .delete(GuestbookTable)
      .where(
        or(
          eq(GuestbookTable.id, entryId),
          eq(GuestbookTable.parentId, entryId),
        ),
      )
      .returning({ id: GuestbookTable.id });

    if (deleted.length === 0) return errorResponse("Message not found", 404);
    await invalidateGuestbook(cache);

    return jsonResponse({ deleted: deleted.map((row) => row.id) }, 200);
  } catch (error) {
    console.error("Error deleting guestbook entry:", error);
    return errorResponse("Failed to delete guestbook entry", 500);
  }
};
