type EventData = Record<string, string | number | boolean>;

declare global {
  interface Window {
    umami?: { track: (name: string, data?: EventData) => void };
  }
}

const LABEL_MAX_LENGTH = 60;

export function track(name: string, data?: EventData) {
  try {
    window.umami?.track(name, data);
  } catch {}
}

function trackWhenReady(name: string, data?: EventData) {
  if (window.umami || document.readyState === "complete") {
    track(name, data);
    return;
  }
  window.addEventListener("load", () => track(name, data), { once: true });
}

function linkLabel(link: HTMLAnchorElement) {
  const label =
    link.getAttribute("aria-label") || link.textContent?.trim() || "";
  return label.replace(/\s+/g, " ").slice(0, LABEL_MAX_LENGTH);
}

function trackLinkClick(link: HTMLAnchorElement) {
  const url = new URL(link.href, window.location.href);

  if (url.protocol === "mailto:") {
    track("email-click");
    return;
  }
  if (url.origin === window.location.origin) {
    if (url.pathname === "/rss.xml") track("rss-click");
    return;
  }
  if (url.protocol === "http:" || url.protocol === "https:") {
    track("outbound-link", {
      host: url.hostname.replace(/^www\./, ""),
      url: `${url.origin}${url.pathname}`,
      label: linkLabel(link),
    });
  }
}

function handleClick(event: MouseEvent) {
  if (event.type === "auxclick" && event.button !== 1) return;
  const target = event.target as Element | null;

  const tracked = target?.closest<HTMLElement>("[data-track]");
  if (tracked?.dataset.track) {
    const label = tracked.dataset.trackLabel;
    track(tracked.dataset.track, label ? { label } : undefined);
    return;
  }

  const link = target?.closest<HTMLAnchorElement>("a[href]");
  if (link) trackLinkClick(link);
}

let readObserver: IntersectionObserver | null = null;

function observeArticleEnd() {
  const marker = document.querySelector<HTMLElement>("[data-track-read]");
  if (!marker) return;
  readObserver = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    track("blog-read-complete", { post: marker.dataset.trackRead ?? "" });
    readObserver?.disconnect();
    readObserver = null;
  });
  readObserver.observe(marker);
}

function trackPageEvents() {
  if (document.querySelector("[data-not-found]")) {
    trackWhenReady("not-found", {
      path: window.location.pathname,
      referrer: document.referrer
        ? new URL(document.referrer).hostname
        : "direct",
    });
  }
  observeArticleEnd();
}

export function initAnalytics() {
  document.addEventListener("astro:page-load", trackPageEvents);
  document.addEventListener("astro:before-swap", () => {
    readObserver?.disconnect();
    readObserver = null;
  });

  document.addEventListener("click", handleClick, { capture: true });
  document.addEventListener("auxclick", handleClick, { capture: true });

  document.addEventListener("themechange", (event) => {
    const theme = (event as CustomEvent<{ theme: string }>).detail?.theme;
    if (theme) track("theme-change", { theme });
  });
}
