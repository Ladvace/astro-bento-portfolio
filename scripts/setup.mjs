import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const repoRoot = process.cwd();

const defaults = {
  site: { url: "https://gianmarcocavallo.com/" },
  author: {
    firstName: "Gianmarco",
    lastName: "Cavallo",
    fullName: "Gianmarco Cavallo",
    jobTitle: "Full Stack Developer",
  },
  location: {
    countryName: "Italy",
    countryCode: "IT",
    timezone: "Europe/Rome",
  },
  links: {
    github: "https://github.com/Ladvace",
    repo: "https://github.com/Ladvace/astro-bento-portfolio",
    linkedin: "https://www.linkedin.com/in/gianmarco-cavallo/",
    medium: "https://ladvace.medium.com/",
    dribbble: "https://dribbble.com/Ladvace_Jace",
    behance: "https://www.behance.net/Ladvace",
  },
  visitedCountries: [
    "France",
    "China",
    "Italy",
    "Sri Lanka",
    "Uzbekistan",
    "Turkey",
    "Greece",
    "Malta",
    "Hungary",
    "Portugal",
    "Morocco",
    "Spain",
    "Netherlands",
    "Belgium",
  ],
  works: { detailPages: false, descriptions: false },
};

function toCsvArray(value) {
  if (!value?.trim()) return [];
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function generateSiteConfigFile(domain, siteConfig) {
  return `export const DOMAIN = ${JSON.stringify(domain)};

export const SITE = ${JSON.stringify(siteConfig, null, 2)};
`;
}

async function updateDotEnv(envPath, updates) {
  let current = "";
  if (existsSync(envPath)) current = await readFile(envPath, "utf8");

  const lines = current.length ? current.split(/\r?\n/) : [];
  const seen = new Set();

  const updatedLines = lines.map((line) => {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) return line;

    const key = m[1];
    if (!(key in updates)) return line;

    seen.add(key);
    return `${key}=${updates[key]}`;
  });

  for (const [key, value] of Object.entries(updates)) {
    if (!seen.has(key)) updatedLines.push(`${key}=${value}`);
  }

  await writeFile(
    envPath,
    updatedLines.filter((l) => l !== undefined).join("\n") + "\n",
    "utf8",
  );
}

async function main() {
  const r = readline.createInterface({ input, output });
  const askOnce = async (q, defaultValue) => {
    const prompt = defaultValue ? `${q} [${defaultValue}]: ` : `${q}: `;
    const answer = (await r.question(prompt)).trim();
    return answer.length ? answer : defaultValue;
  };

  let siteUrl;
  let domain;
  while (!domain) {
    const answer = await askOnce(
      "Site URL (used for sitemap/robots)",
      defaults.site.url,
    );
    siteUrl = /^https?:\/\//i.test(answer) ? answer : `https://${answer}`;
    try {
      domain = new URL(siteUrl).hostname;
    } catch {
      console.log(`"${answer}" is not a valid URL. Try again.`);
    }
  }
  const normalizedSiteUrl = siteUrl.endsWith("/") ? siteUrl : `${siteUrl}/`;

  const fullName = await askOnce("Author full name", defaults.author.fullName);
  const firstName = await askOnce(
    "Author first name",
    defaults.author.firstName,
  );
  const lastName = await askOnce("Author last name", defaults.author.lastName);
  const jobTitle = await askOnce(
    "Job title (schema + card title)",
    defaults.author.jobTitle,
  );
  const countryName = await askOnce(
    "Country name",
    defaults.location.countryName,
  );
  const countryCode = await askOnce(
    "Country code (2 letters)",
    defaults.location.countryCode,
  );
  const timezone = await askOnce("Timezone (IANA)", defaults.location.timezone);
  const email = await askOnce("Contact email", `contact@${domain}`);

  const github = await askOnce("GitHub URL", defaults.links.github);
  const repo = await askOnce("Portfolio repo URL", defaults.links.repo);
  const linkedin = await askOnce("LinkedIn URL", defaults.links.linkedin);
  const medium = await askOnce("Medium URL", defaults.links.medium);
  const dribbble = await askOnce("Dribbble URL", defaults.links.dribbble);
  const behance = await askOnce("Behance URL", defaults.links.behance);

  const visitedCountriesCsv = await askOnce(
    "Visited countries (comma-separated)",
    defaults.visitedCountries.join(", "),
  );

  const siteConfig = {
    site: { domain, url: normalizedSiteUrl },
    author: {
      firstName,
      lastName,
      fullName,
      shortName: firstName,
      jobTitle,
    },
    location: {
      countryName,
      countryCode,
      timezone,
    },
    links: {
      github,
      repo,
      linkedin,
      medium,
      dribbble,
      behance,
      email,
    },
    visitedCountries: [...new Set(toCsvArray(visitedCountriesCsv))],
    works: defaults.works,
  };

  const siteConfigPath = path.join(repoRoot, "src", "site-config.ts");
  await writeFile(
    siteConfigPath,
    generateSiteConfigFile(domain, siteConfig),
    "utf8",
  );

  const envPath = path.join(repoRoot, ".env");
  await updateDotEnv(envPath, { SITE_URL: normalizedSiteUrl });

  r.close();

  // eslint-disable-next-line no-console
  console.log("Setup complete.");
  // eslint-disable-next-line no-console
  console.log("Next: run `pnpm dev`.");
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
