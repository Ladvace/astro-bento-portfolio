import { normalizePathname } from "./nav-path";
import { PLAYGROUND_PROJECTS } from "./playground";

export type OgCard = {
  eyebrow: string;
  title: string;
};

export const STATIC_OG_CARDS: Record<string, OgCard> = {
  "/blog": { eyebrow: "blog", title: "Blog" },
  "/works": { eyebrow: "works", title: "Selected works" },
  "/design-works": { eyebrow: "design", title: "Design works" },
  "/travel": { eyebrow: "travel", title: "Countries I've visited" },
  "/guestbook": { eyebrow: "guestbook", title: "Sign the guestbook" },
  "/evolution": { eyebrow: "evolution", title: "How this site evolved" },
  "/playground": { eyebrow: "playground", title: "Playground" },
  ...Object.fromEntries(
    PLAYGROUND_PROJECTS.map((project) => [
      `/playground${project.slug}`,
      { eyebrow: "playground", title: project.title },
    ]),
  ),
};

const COLLECTION_PREFIXES = ["/blog/", "/works/"];

const DEFAULT_OG_IMAGE = "/og/index.png";

export function ogImagePath(pathname: string): string {
  const path = normalizePathname(pathname);
  const generated =
    path in STATIC_OG_CARDS ||
    COLLECTION_PREFIXES.some((prefix) => path.startsWith(prefix));
  return generated ? `/og${path}.png` : DEFAULT_OG_IMAGE;
}
