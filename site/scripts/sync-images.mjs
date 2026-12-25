/**
 * Copies the vault's approved images into public/images so /images/<name> resolves.
 * Sources: ../images and "Pasted image *.png" at the repo root (spaces become underscores).
 * Only files listed in published-assets.json are copied; see scripts/assets.mjs.
 * Runs on predev/prebuild.
 */
import { copyFileSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkSources, loadAssets, vaultImages } from "./assets.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const dest = join(here, "..", "public", "images");
const assets = loadAssets();
const images = vaultImages();

const errors = checkSources(images, assets);
if (errors.length) {
  for (const error of errors) console.error(`[sync-images] ${error}`);
  process.exit(1);
}

// public/images is generated (and git-ignored), so an image that lost its approval goes too.
rmSync(dest, { recursive: true, force: true });
const approved = [...images].filter(([path]) => path in assets.approved);
for (const [path, file] of approved) {
  const to = join(dest, path.slice("images/".length));
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(file, to);
}
console.log(`[sync-images] ${approved.length} approved images copied to public/images`);
const held = [...images.keys()].filter((path) => !(path in assets.approved));
if (held.length) console.log(`[sync-images] not published, never approved: ${held.join(", ")}`);

// Rasterise the branded OG card (og-default.svg -> og-default.png).
// Social scrapers (Slack, X, Discord, iMessage) need a raster image; SITE.ogImage
// points at /og-default.png. Best-effort: if sharp is unavailable, we fall back
// silently and the SVG still ships.
const pubDir = join(here, "..", "public");
const ogSvg = join(pubDir, "og-default.svg");
const ogPng = join(pubDir, "og-default.png");
if (existsSync(ogSvg)) {
  try {
    const { default: sharp } = await import("sharp");
    await sharp(ogSvg, { density: 144 }).resize(1200, 630).png().toFile(ogPng);
    console.log("[sync-images] og-default.png generated");
  } catch (e) {
    console.warn("[sync-images] og-default.png skipped (sharp unavailable):", e.message);
  }
}
