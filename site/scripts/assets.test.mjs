import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { checkSources, loadAssets, sha256, vaultImages } from "./assets.mjs";

const hash = (text) => createHash("sha256").update(text).digest("hex");

test("source images are held to the approved list: missing, changed and blocked files are errors", (t) => {
  const repo = mkdtempSync(join(tmpdir(), "assets-test-"));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  mkdirSync(join(repo, "images"));
  writeFileSync(join(repo, "images", "fine.png"), "fine");
  writeFileSync(join(repo, "Pasted image 1.png"), "unreviewed");
  const images = vaultImages(repo);
  assert.deepEqual([...images.keys()].sort(), ["images/Pasted_image_1.png", "images/fine.png"]);

  // An unreviewed image is simply not on the list: no error, and nothing copies it.
  assert.deepEqual(checkSources(images, { approved: { "images/fine.png": hash("fine") }, blocked: {} }), []);
  const errors = checkSources(images, {
    approved: { "images/fine.png": hash("an earlier version"), "images/gone.png": hash("gone") },
    blocked: { [hash("unreviewed")]: "shows a flag" },
  }).join("\n");
  assert.match(errors, /fine\.png changed since it was approved/);
  assert.match(errors, /gone\.png is approved but missing/);
  assert.match(errors, /Pasted_image_1\.png is blocked content/);
});

test("the vault has no blocked image, and every approved one is the file that was reviewed", () => {
  const assets = loadAssets();
  assert.ok(Object.keys(assets.blocked).length >= 8, "the block list must not be emptied");
  assert.deepEqual(checkSources(vaultImages(), assets), []);
  for (const [path, approved] of Object.entries(assets.approved)) {
    if (path.startsWith("images/") || approved === null) continue;
    assert.equal(sha256(join(import.meta.dirname, "..", "public", path)), approved, path);
  }
});
