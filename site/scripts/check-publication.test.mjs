import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSearchIndex, createSearchEntry } from "../src/lib/search.mjs";
import { checkPublication } from "./check-publication.mjs";

const origin = "https://f4zzie.dev";
const encode = (value) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

function fixture(t) {
  const root = existsSync("/tmp/opencode") ? "/tmp/opencode" : tmpdir();
  const dir = mkdtempSync(join(root, "publication-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const put = (path, contents) => {
    const file = join(dir, path);
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, contents);
  };
  const sources = [
    { id: "field-manual", body: "A body-only DCOnly command.", data: { title: "Manual", category: "Field Manual", tags: ["shared"] } },
    { id: "htb-writeup/active", body: "A separate writeup body.", data: { title: "Active", category: "HTB", tags: ["shared"] } },
  ];
  const index = buildSearchIndex(sources);
  const image = Buffer.from("redacted screenshot fixture");
  const baseline = {
    publishedIds: sources.map((source) => source.id),
    activeImages: [{ src: "/images/htb-active-cover.png", sha256: createHash("sha256").update(image).digest("hex") }],
    sharedTags: [{ tag: "shared", notes: 1, writeups: 1 }],
  };
  for (const entry of index) {
    put(`notes/${entry.id}/index.html`, `<link rel="canonical" href="${origin}${entry.url}"><header><a href="/${entry.section}/?tag=shared">shared</a></header><p id="body">Body</p>${entry.section === "writeups" ? '<a href="/images/htb-active-cover.png"><img src="/images/htb-active-cover.png" loading="lazy"></a>' : ""}`);
  }
  for (const section of ["notes", "writeups"]) {
    const rows = sources.filter((source) => createSearchEntry(source).section === section).map((source) => {
      const entry = createSearchEntry({ ...source, body: "" });
      return `<a href="${entry.url}" data-id="${entry.id}" data-entry="${encode(JSON.stringify(entry))}">${entry.title}</a>`;
    });
    put(`${section}/index.html`, rows.join(""));
  }
  put("tags/index.html", '<a href="/notes/?tag=shared">shared (Field Manual) <b>1</b></a><a href="/writeups/?tag=shared">shared (Research) <b>1</b></a>');
  put("images/htb-active-cover.png", image);
  put("search-index.json", JSON.stringify(index));
  put("rss.xml", `<rss><channel>${index.map((entry) => `<item><link>${origin}${entry.url}</link></item>`).join("")}</channel></rss>`);
  put("sitemap-index.xml", `<sitemapindex><sitemap><loc>${origin}/sitemap-0.xml</loc></sitemap></sitemapindex>`);
  put("sitemap-0.xml", `<urlset>${index.map((entry) => `<url><loc>${origin}${entry.url}</loc></url>`).join("")}</urlset>`);
  const assets = { approved: { "images/htb-active-cover.png": baseline.activeImages[0].sha256 }, blocked: {} };
  return { dir, put, index, options: { baseline, sources, origin, assets } };
}

test("built-publication guard verifies routes, full bodies, isolated listings, tags, feeds, assets, and screenshot bytes", (t) => {
  const { dir, options } = fixture(t);
  const result = checkPublication(dir, options);
  assert.deepEqual(result.errors, []);
  assert.equal(result.notes, 2);
  assert.deepEqual(result.sharedTags, options.baseline.sharedTags);
});

test("built-publication guard rejects omitted search bodies and changed original URLs", (t) => {
  const { dir, put, index, options } = fixture(t);
  index[0].text = index[0].metadata;
  index[1].url = "/writeups/active/";
  put("search-index.json", JSON.stringify(index));
  const result = checkPublication(dir, options);
  assert.ok(result.errors.some((error) => error.detail.includes("omitted or truncated")));
  assert.ok(result.errors.some((error) => error.check.includes("htb-writeup/active")));
});

test("built-publication guard rejects cross-section listings and missing shared-tag links", (t) => {
  const { dir, put, index, options } = fixture(t);
  put("notes/index.html", `<a href="${index[1].url}" data-id="${index[1].id}" data-entry="${encode(JSON.stringify(index[1]))}">Active</a>`);
  put("tags/index.html", '<a href="/notes/?tag=shared">shared (Field Manual) <b>2</b></a>');
  const result = checkPublication(dir, options);
  assert.ok(result.errors.some((error) => error.check.startsWith("isolated notes")));
  assert.ok(result.errors.some((error) => error.check.startsWith("every tag")));
});

test("built-publication guard rejects feed omissions and altered redacted screenshots", (t) => {
  const { dir, put, options } = fixture(t);
  put("rss.xml", "<rss><channel></channel></rss>");
  put("sitemap-0.xml", "<urlset></urlset>");
  put("images/htb-active-cover.png", "replacement image");
  const result = checkPublication(dir, options);
  assert.ok(result.errors.some((error) => error.check.startsWith("RSS")));
  assert.ok(result.errors.some((error) => error.check.startsWith("sitemap")));
  assert.ok(result.errors.some((error) => error.check.startsWith("Active's")));
});

test("built-publication guard checks non-section routes, local anchors, scripts, and encoded image assets", (t) => {
  const { dir, put, options } = fixture(t);
  put("index.html", '<a href="/category/missing/">category</a><a href="/notes/field-manual/#absent">anchor</a><script src="/missing.js"></script><img src="/images/Pasted%20image.png">');
  const result = checkPublication(dir, options);
  assert.equal(result.errors.filter((error) => error.check.startsWith("internal URL: /")).length, 4);
});

const failures = (dir, options, check) => checkPublication(dir, options).errors.filter((error) => error.check.startsWith(check)).map((error) => error.detail).join("\n");

test("built-publication guard rejects unapproved, swapped, unused and blocked files, even renamed", (t) => {
  const { dir, put, options } = fixture(t);
  const secret = Buffer.from("a screenshot that shows a password");
  put("images/holiday.png", secret);
  put("cv.pdf", "a file nobody approved");
  assert.match(failures(dir, options, "only approved"), /images\/holiday\.png is not an approved asset/);
  assert.match(failures(dir, options, "only approved"), /cv\.pdf is not an approved asset/);

  // Approving the path does not help once the content itself is blocked.
  const hash = createHash("sha256").update(secret).digest("hex");
  options.assets.blocked[hash] = "shows lab credentials";
  options.assets.approved["images/holiday.png"] = hash;
  assert.match(failures(dir, options, "only approved"), /holiday\.png is blocked content/);
  // Nor does giving it the extension of a file type that needs no approval.
  put("notes.txt", secret);
  assert.match(failures(dir, options, "only approved"), /notes\.txt is blocked content/);

  options.assets.blocked = {};
  assert.match(failures(dir, options, "only approved"), /holiday\.png is published but no page uses it/);
  put("images/htb-active-cover.png", "replacement image");
  assert.match(failures(dir, options, "only approved"), /htb-active-cover\.png is not the file that was approved/);
});

test("built-publication guard finds a recoverable flag in pages, scripts and data files", (t) => {
  const encoded = Buffer.from(["picoCTF", "{made_up_for_this_test}"].join("")).toString("base64");
  const places = {
    "index.html": `<pre><span>echo</span> <span>'${encoded.slice(0, 9)}</span><span>${encoded.slice(9)}'</span></pre>`, // cut up by highlighting
    "app.js": `const answer = "${encoded}";`,
    "search-meta.json": JSON.stringify({ list: [{ text: encoded }] }),
    "extra.xml": `<description>${encoded}</description>`,
  };
  for (const [path, contents] of Object.entries(places)) {
    const { dir, put, options } = fixture(t);
    assert.equal(failures(dir, options, "no recoverable"), "", "clean fixture");
    put(path, contents);
    const detail = failures(dir, options, "no recoverable");
    assert.ok(detail.includes(`${path} (encoded)`), path);
    assert.ok(!detail.includes(encoded), "the report must not repeat the value");
  }
});
