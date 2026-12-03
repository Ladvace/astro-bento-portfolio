// @unocss-include
import externalLinkSvg from "../icons/pixel-external-link.svg?raw";

export type GuestbookEntry = {
  id: number;
  name: string;
  message: string;
  website: string | null;
  parentId: number | null;
  heartCount: number | null;
  createdAt: Date | string;
};

export const ENTRIES_PER_PAGE = 10;

export const parsePageParam = (value: string | null): number => {
  const page = Number(value ?? "1");
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
};

export const jsonResponse = (
  body: unknown,
  status: number,
  headers: Record<string, string> = {},
): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });

export const errorResponse = (error: string, status: number): Response =>
  jsonResponse({ error }, status);

export const GUESTBOOK_DISABLED_ERROR = "The guestbook isn't set up";

export const ALREADY_HEARTED_STATUS = 409;

export const HONEYPOT_FIELD = "fax";

// Readable by page scripts to skip the session check for visitors. It grants
// nothing: the HttpOnly session cookie is what the server checks.
export const OWNER_HINT_COOKIE = "guestbook-owner";

export const replyLabel = (replyCount: number): string => {
  if (replyCount === 0) return "Reply";
  return replyCount === 1 ? "1 reply" : `${replyCount} replies`;
};

export const messagesLabel = (messageCount: number): string =>
  messageCount === 1 ? "1 message" : `${messageCount} messages`;

const AVATAR_COLORS = [
  "bg-violet-500",
  "bg-sky-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-indigo-500",
  "bg-teal-500",
  "bg-orange-500",
] as const;

export const getInitials = (fullName: string): string =>
  fullName
    .split(" ")
    .map((word) => word[0] || "")
    .join("")
    .toUpperCase()
    .slice(0, 2);

export const formatTimeAgo = (createdAt: Date | string): string => {
  const daysAgo = Math.floor(
    (Date.now() - new Date(createdAt).getTime()) / 86400000,
  );
  if (daysAgo <= 0) return "today";
  if (daysAgo === 1) return "yesterday";
  if (daysAgo < 30) return `${daysAgo}d ago`;
  if (daysAgo < 365) return `${Math.floor(daysAgo / 30)}mo ago`;
  return `${Math.floor(daysAgo / 365)}y ago`;
};

export const rotationFromSeed = (seed: number): number =>
  (((seed * 7) % 6) - 3) * 0.4;

export const avatarColorForSeed = (seed: number): string =>
  AVATAR_COLORS[
    ((seed % AVATAR_COLORS.length) + AVATAR_COLORS.length) %
      AVATAR_COLORS.length
  ];

export const GUESTBOOK_NAME_CLASS = "font-semibold text-white text-sm";
export const GUESTBOOK_NAME_LINK_CLASS = `group ${GUESTBOOK_NAME_CLASS} hover:text-primary-400 transition-colors`;

export const GUESTBOOK_INPUT_CLASS =
  "w-full px-3 py-2 bg-darkslate-700 border border-darkslate-500 rounded-lg text-white text-sm placeholder:text-darkslate-400 focus:outline-none focus:border-primary-500/60 transition-colors";

export const PIXEL_HEART_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="12" viewBox="0 0 7 6" class="heart-svg block" shape-rendering="crispEdges" style="image-rendering:pixelated" fill="currentColor"><rect x="1" y="0" width="2" height="1"/><rect x="4" y="0" width="2" height="1"/><rect x="0" y="1" width="7" height="1"/><rect x="0" y="2" width="7" height="1"/><rect x="1" y="3" width="5" height="1"/><rect x="2" y="4" width="3" height="1"/><rect x="3" y="5" width="1" height="1"/></svg>`;

export const PIXEL_EXTERNAL_LINK_SVG = externalLinkSvg
  .trim()
  .replace(
    "<svg ",
    '<svg width="11" height="11" aria-hidden="true" class="inline-block ml-1.5 opacity-60 group-hover:opacity-100 transition-opacity" ',
  );
