"use server";

import sharp from "sharp";

export async function getImageBuffer(imageUrl: string) {
  const response = await fetch(imageUrl, {
    headers: {
      Accept: "image/webp,image/png,image/jpeg,image/*",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch image: ${response.statusText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const metadata = await sharp(buffer).metadata();

  let image = sharp(buffer);

  if (metadata.format === "webp") {
    image = image.webp({ lossless: true });
  }

  const pngBuffer = await image.toFormat("png", { palette: true }).toBuffer();

  return `data:image/png;base64,${pngBuffer.toString("base64")}`;
}
