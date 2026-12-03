import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const dotEnv = existsSync(".env") ? parseEnv(readFileSync(".env", "utf8")) : {};
export const env = { ...dotEnv, ...process.env };

export const IS_DEMO = env.DEMO === "true";
export const DATA_DIR = IS_DEMO ? "./src/data/demo" : "./src/data";
