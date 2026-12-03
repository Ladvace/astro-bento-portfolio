import type { ImageMetadata } from "astro";
import sharp from "sharp";

const cache = new Map<string, Promise<string>>();

export function pixelPlaceholder(
  src: ImageMetadata,
  width = 16,
): Promise<string> {
  const path = (src as ImageMetadata & { fsPath?: string }).fsPath;
  if (!path) throw new Error(`No file path for image ${src.src}`);

  const key = `${path}|${width}`;
  let uri = cache.get(key);
  if (!uri) {
    uri = sharp(path)
      .resize(width)
      .png()
      .toBuffer()
      .then((buf) => `data:image/png;base64,${buf.toString("base64")}`);
    cache.set(key, uri);
  }
  return uri;
}
