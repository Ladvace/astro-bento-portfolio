import { normalizePathname } from "./nav-path";

type PlaygroundProject = {
  title: string;
  description: string;
  slug: string;
  tags: string[];
  date: string;
};

export const PLAYGROUND_PROJECTS: PlaygroundProject[] = [
  {
    title: "Rive rifle animation",
    description: "An interactive rifle animation made with Rive",
    slug: "/rifle-1",
    tags: ["Rive"],
    date: "2026-04-03",
  },
  {
    title: "GSAP futuristic SVG scroll",
    description:
      "A scroll-driven animation built with GSAP and custom futuristic SVGs",
    slug: "/future-scroll",
    tags: ["GSAP", "SVG"],
    date: "2026-04-03",
  },
  {
    title: "Glowing stars text",
    description:
      "A grid of tiny lights that flicker and pulse to spell out “hello”, inspired by the Next.js website",
    slug: "/glowing-stars",
    tags: ["SolidJS", "Canvas"],
    date: "2026-04-03",
  },
  {
    title: "Turbulence clip-path header",
    description:
      "Header tabs revealed with an animated clip-path and an SVG turbulence filter",
    slug: "/turbulence-header",
    tags: ["SVG", "CSS"],
    date: "2026-04-03",
  },
  {
    title: "League of Legends card carousel",
    description: "An animated carousel of League of Legends champion cards",
    slug: "/carousel",
    tags: ["SolidJS", "Motion"],
    date: "2026-04-03",
  },
  {
    title: "Sliding images loader",
    description:
      "An intro loader where columns of images slide past each other and zoom into a full-screen photo, inspired by camillemormal.com",
    slug: "/sliding-images-loader",
    tags: ["SolidJS", "Motion"],
    date: "2026-04-03",
  },
  {
    title: "Wireframe globe",
    description:
      "Rotating canvas wireframe sphere with latitude and longitude lines",
    slug: "/wireframe-globe",
    tags: ["Canvas", "SolidJS"],
    date: "2026-04-03",
  },
  {
    title: "Morph & pixel wipe",
    description:
      "SVG morph wipes and a staggered pixel-grid cover/reveal, built with GSAP",
    slug: "/morph-wipe",
    tags: ["GSAP", "SVG"],
    date: "2026-04-16",
  },
  {
    title: "Fanned cards",
    description:
      "Three fanned cards with the middle one zooming in and settling on load",
    slug: "/fanned-cards",
    tags: ["SolidJS", "Motion"],
    date: "2026-08-01",
  },
  {
    title: "Nine-slice frame",
    description:
      "The fanned-card frame as a resizable container — corners stay exact at any size",
    slug: "/nine-slice",
    tags: ["SVG", "CSS"],
    date: "2026-08-04",
  },
  {
    title: "Avatar turntable",
    description:
      "My 3D avatar rendered in Blender as 24 frames, looped as a stepped CSS spritesheet",
    slug: "/avatar-turntable",
    tags: ["Blender", "CSS"],
    date: "2026-08-08",
  },
  {
    title: "Avatar scroll",
    description:
      "The Blender avatar as a Three.js glass shader, walked from the right edge to centre",
    slug: "/avatar-scroll",
    tags: ["Blender", "Three.js"],
    date: "2026-08-09",
  },
  {
    title: "Dither lab",
    description:
      "Live palette and Bayer tuning for the dithered avatar, sharing the batch script's dither code",
    slug: "/dither-lab",
    tags: ["Canvas", "Tweakpane"],
    date: "2026-08-08",
  },
];

export function findPlaygroundProject(pathname: string): PlaygroundProject {
  const slug = normalizePathname(pathname).replace(/^\/playground/, "");
  const project = PLAYGROUND_PROJECTS.find((entry) => entry.slug === slug);
  if (!project) throw new Error(`No playground project for ${pathname}`);
  return project;
}
