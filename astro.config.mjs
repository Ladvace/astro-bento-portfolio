import { defineConfig, envField } from "astro/config";
import sitemap from "@astrojs/sitemap";
import netlify from "@astrojs/netlify";
import { cacheNetlify } from "@astrojs/netlify/cache";
import robotsTxt from "astro-robots-txt";
import UnoCSS from "@unocss/astro";
import icon from "astro-icon";

import solidJs from "@astrojs/solid-js";
import { remarkReadingTime } from "./src/lib/remark-reading-time.mjs";

import svelte from "@astrojs/svelte";

import { unified } from "@astrojs/markdown-remark";
import { existsSync, readdirSync } from "node:fs";
import { DATA_DIR, env } from "./src/lib/data-source.mjs";

const envSiteUrl = env.SITE_URL ?? "https://gianmarcocavallo.com/";
const site = envSiteUrl.endsWith("/") ? envSiteUrl : `${envSiteUrl}/`;
const siteNoTrailingSlash = site.endsWith("/") ? site.slice(0, -1) : site;

const hasDatabase = Boolean(env.TURSO_DATABASE_URL || env.ASTRO_DB_REMOTE_URL);

const blogDir = `${DATA_DIR}/blog`;
const hasBlogPosts =
  existsSync(blogDir) &&
  readdirSync(blogDir, { recursive: true }).some(
    (file) =>
      String(file).endsWith(".md") &&
      !String(file).split("/").pop().startsWith("_"),
  );

// https://astro.build/config
export default defineConfig({
  site,
  integrations: [
    sitemap({
      filter: (page) =>
        !page.includes("/guestbook/login") &&
        (hasDatabase || !new URL(page).pathname.startsWith("/guestbook")) &&
        (hasBlogPosts || !new URL(page).pathname.startsWith("/blog")),
    }),
    robotsTxt({
      sitemap: `${siteNoTrailingSlash}/sitemap-index.xml`,
    }),
    solidJs(),
    UnoCSS({ injectReset: true }),
    icon(),
    svelte(),
  ],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkReadingTime],
    }),
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: "hover",
  },
  env: {
    schema: Object.fromEntries(
      [
        "GUESTBOOK_ADMIN_SECRET",
        "RATE_LIMIT_SECRET",
        "TURSO_DATABASE_URL",
        "TURSO_AUTH_TOKEN",
        "ASTRO_DB_REMOTE_URL",
        "ASTRO_DB_APP_TOKEN",
      ].map((name) => [
        name,
        envField.string({
          context: "server",
          access: "secret",
          optional: true,
        }),
      ]),
    ),
  },
  output: "server",
  adapter: netlify({ middlewareMode: "edge" }),
  cache: {
    provider: cacheNetlify(),
  },
  vite: {
    assetsInclude: "**/*.riv",
  },
});
