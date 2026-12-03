import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { AstroCookies } from "astro";
import { getSecret } from "astro:env/server";
import { OWNER_HINT_COOKIE } from "./guestbook";

const COOKIE_NAME = "guestbook-admin";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const MIN_SECRET_LENGTH = 32;

// A missing or short secret disables admin access entirely.
const readSecret = (): string | undefined => {
  const secret = getSecret("GUESTBOOK_ADMIN_SECRET");
  return secret && secret.length >= MIN_SECRET_LENGTH ? secret : undefined;
};

const sha256 = (value: string): Buffer =>
  createHash("sha256").update(value).digest();

const safeEqual = (a: string, b: string): boolean =>
  timingSafeEqual(sha256(a), sha256(b));

const sessionValue = (secret: string, expiresAt: number): string =>
  `${expiresAt}.${createHmac("sha256", secret)
    .update(`guestbook-admin-session:${expiresAt}`)
    .digest("hex")}`;

const nowInSeconds = (): number => Math.floor(Date.now() / 1000);

export const isGuestbookAdmin = (cookies: AstroCookies): boolean => {
  const secret = readSecret();
  const session = cookies.get(COOKIE_NAME)?.value;
  if (secret === undefined || session === undefined) return false;

  const expiresAt = Number(session.split(".")[0]);
  return (
    Number.isSafeInteger(expiresAt) &&
    expiresAt > nowInSeconds() &&
    safeEqual(session, sessionValue(secret, expiresAt))
  );
};

export const logInAdmin = (
  cookies: AstroCookies,
  candidate: string,
): boolean => {
  const secret = readSecret();
  if (!secret || !safeEqual(candidate, secret)) return false;

  const options = {
    secure: import.meta.env.PROD,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  } as const;
  const expiresAt = nowInSeconds() + SESSION_MAX_AGE_SECONDS;
  cookies.set(COOKIE_NAME, sessionValue(secret, expiresAt), {
    ...options,
    httpOnly: true,
  });
  cookies.set(OWNER_HINT_COOKIE, "1", options);
  return true;
};

export const logOutAdmin = (cookies: AstroCookies): void => {
  cookies.delete(COOKIE_NAME, { path: "/" });
  cookies.delete(OWNER_HINT_COOKIE, { path: "/" });
};
