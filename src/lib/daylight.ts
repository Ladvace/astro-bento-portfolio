import { dayOfYear, utcOffsetMinutes } from "./timezone";

const EARTH_TILT = 23.44;
const DEFAULT_LATITUDE = 40;

const LATITUDE_BY_ZONE: [RegExp, number][] = [
  [/Argentina|Sao_Paulo|Santiago|Montevideo|Asuncion/, -30],
  [/Lima|La_Paz/, -14],
  [/Bogota|Caracas|Guayaquil|Panama|Jakarta|Singapore|Kuala_Lumpur/, 3],
  [/Johannesburg|Maputo|Harare|Windhoek/, -26],
  [/Auckland/, -40],
  [/^Australia\//, -30],
  [/^Europe\//, 47],
  [/^Africa\//, 10],
  [/^Asia\//, 30],
];

interface DaylightHour {
  isDay: boolean;
  height: number;
}

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

function estimateLatitude(timezone: string): number {
  return (
    LATITUDE_BY_ZONE.find(([pattern]) => pattern.test(timezone))?.[1] ??
    DEFAULT_LATITUDE
  );
}

function daylightSavingHours(timezone: string, date: Date): number {
  const year = date.getUTCFullYear();
  const standard = Math.min(
    utcOffsetMinutes(timezone, new Date(Date.UTC(year, 0, 1))),
    utcOffsetMinutes(timezone, new Date(Date.UTC(year, 6, 1))),
  );
  return (utcOffsetMinutes(timezone, date) - standard) / 60;
}

export function daylightCurve(
  timezone: string,
  date: Date,
  peakHeight = 6,
): DaylightHour[] {
  const latitudeDegrees = estimateLatitude(timezone);
  const latitude = toRadians(latitudeDegrees);
  const declination = toRadians(
    EARTH_TILT *
      Math.sin((2 * Math.PI * (284 + dayOfYear(timezone, date))) / 365),
  );
  const highestSun = Math.sin(
    toRadians(Math.min(90, 90 - Math.abs(latitudeDegrees) + EARTH_TILT)),
  );
  const shift = daylightSavingHours(timezone, date);

  return Array.from({ length: 24 }, (_, hour) => {
    const hourAngle = toRadians(15 * (hour + 0.5 - shift - 12));
    const sunHeight =
      Math.sin(latitude) * Math.sin(declination) +
      Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle);
    const isDay = sunHeight > 0;
    const scaled = Math.round((peakHeight * Math.abs(sunHeight)) / highestSun);
    const height = Math.min(peakHeight, Math.max(1, scaled));
    return { isDay, height };
  });
}
