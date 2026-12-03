export const WARM_WHITE = "#f5efe0";

export function isFestive(date = new Date()): boolean {
  const forced = new URLSearchParams(location.search).get("xmas");
  if (forced !== null) return forced !== "0";
  return (
    date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 6)
  );
}

export function onLayoutChange(update: () => void): void {
  let timer: number | undefined;
  window.addEventListener("resize", () => {
    clearTimeout(timer);
    timer = window.setTimeout(update, 150);
  });
  document.addEventListener("astro:page-load", update);
}
