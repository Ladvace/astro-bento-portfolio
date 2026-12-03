export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatWorkYears(work: {
  year: number;
  endYear?: number;
  current?: boolean;
}): string {
  if (work.current) return `${work.year} – Now`;
  if (work.endYear && work.endYear !== work.year)
    return `${work.year} – ${work.endYear}`;
  return String(work.year);
}

export const PIXEL = 2;

export const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));
