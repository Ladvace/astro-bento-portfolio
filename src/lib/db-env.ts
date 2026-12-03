import { getSecret } from "astro:env/server";

const readEnv = (...keys: string[]): string | undefined =>
  keys.map((key) => getSecret(key)).find(Boolean);

export const DATABASE_URL = readEnv(
  "TURSO_DATABASE_URL",
  "ASTRO_DB_REMOTE_URL",
);
export const DATABASE_AUTH_TOKEN = readEnv(
  "TURSO_AUTH_TOKEN",
  "ASTRO_DB_APP_TOKEN",
);

export const HAS_DATABASE = DATABASE_URL !== undefined;
