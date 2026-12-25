import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import sharp from "sharp";
import { NAV, navCurrent } from "../src/lib/site.mjs";
import { PROJECTS, PROJECT_GROUPS, STATUS_LABEL, projectUrl } from "../src/lib/projects.mjs";
import { ACHIEVEMENTS } from "../src/lib/profile.mjs";
import { createSearchEntry, filterSearchIndex } from "../src/lib/search.mjs";

const publicDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public");

test("navigation marks the section a page belongs to", () => {
  assert.deepEqual(NAV.map((n) => n.label), ["Home", "Projects", "Research", "Field Manual", "About", "Contact"]);
  const cases = {
    "/": "/",
    "/projects/": "/projects/",
    "/projects/apisec/": "/projects/",
    "/writeups/": "/writeups/",
    "/notes/htb-writeup/active/": "/writeups/",
    "/category/htb-writeup/": "/writeups/",
    "/tags": "/writeups/",
    "/notes/": "/notes/",
    "/notes/field-manual/": "/notes/",
    "/notes/field-manual/03-exploitation/web-exploitation/": "/notes/",
    "/category/field-manual/": "/notes/",
    "/about/": "/about/",
    "/contact": "/contact/",
    "/404.html": null,
  };
  for (const [path, expected] of Object.entries(cases)) assert.equal(navCurrent(path), expected, path);
});

test("every project has a complete, honest case study", () => {
  const slugs = new Set();
  const groups = new Set(PROJECT_GROUPS.map((g) => g.key));
  for (const p of PROJECTS) {
    assert.match(p.slug, /^[a-z0-9-]+$/, p.name);
    assert.ok(!slugs.has(p.slug), `duplicate slug ${p.slug}`);
    slugs.add(p.slug);
    assert.equal(projectUrl(p), `/projects/${p.slug}/`);
    assert.ok(groups.has(p.group), `${p.slug}: unknown group`);
    assert.ok(STATUS_LABEL[p.statusState], `${p.slug}: unknown status`);
    assert.match(p.repo, /^https:\/\/github\.com\/f4zzie\/[\w.-]+$/, `${p.slug}: repository`);
    for (const field of ["name", "kind", "summary", "status", "problem"]) assert.ok(p[field]?.trim(), `${p.slug}: ${field}`);
    for (const field of ["stack", "objectives", "decisions", "security", "implementation", "limits"]) assert.ok(p[field]?.length > 0, `${p.slug}: ${field}`);
    assert.ok(p.architecture?.text && p.architecture.flow?.length > 1, `${p.slug}: architecture`);
    for (const e of p.evidence) assert.match(e.href, /^https:\/\/github\.com\/f4zzie\//, `${p.slug}: evidence link`);
  }
});

test("project screenshots exist, have alt text and their declared size", async () => {
  for (const p of PROJECTS) {
    for (const s of p.shots) {
      const file = join(publicDir, s.src);
      assert.ok(existsSync(file), `${p.slug}: missing ${s.src}`);
      assert.ok(s.alt.length > 30, `${p.slug}: alt text for ${s.src}`);
      const meta = await sharp(file).metadata();
      assert.equal(meta.width, s.width, `${s.src} width`);
      assert.equal(meta.height, s.height, `${s.src} height`);
    }
  }
});

test("achievements derive their counts from the published archive", () => {
  const note = (id, category, tags = []) => ({ id, data: { category, tags } });
  const archive = [
    note("ctf-writeup/a", "CTF Writeup", ["perfectroot"]),
    note("ctf-writeup/b", "CTF Writeup", ["PerfectRoot"]),
    note("picoctf-web/c", "picoCTF - Web Exploitation"),
    note("picoctf-re/d", "picoCTF - Reverse Engineering"),
    note("htb-writeup/active", "HTB Writeup"),
  ];
  const titles = ACHIEVEMENTS(archive).map((a) => a.title);
  assert.ok(titles.includes("perfectRoot CTF: 2 writeups"));
  assert.ok(titles.includes("2 picoCTF writeups across 2 tracks"));
  assert.ok(titles.includes("1 Hack The Box writeup"));
  assert.equal(ACHIEVEMENTS([]).length, 2, "sections with no published writeups are left out");
});

test("search handles partial words, special characters and empty results", () => {
  const index = [
    createSearchEntry({ id: "binary-exploitation/rop", data: { title: "ROP fundamentals", category: "Binary Exploitation", tags: ["pwn"], description: "Return-oriented programming" }, body: "Use pwntools: rop = ROP(elf); rop.call('system', [next(elf.search(b'/bin/sh'))]). C++ vtables too. Cost: $0." }),
    createSearchEntry({ id: "field-manual/web", data: { title: "Web Exploitation", category: "Field Manual", tags: ["sqli"], description: "SQL injection and SSTI" }, body: "{{7*7}} and ' OR 1=1-- -" }),
  ];
  const ids = (q) => filterSearchIndex(index, { q }).map((e) => e.id);
  assert.deepEqual(ids("pwnto"), ["binary-exploitation/rop"], "partial word");
  assert.deepEqual(ids("exploit"), ["field-manual/web", "binary-exploitation/rop"], "partial word ranks title matches first");
  assert.deepEqual(ids("C++"), ["binary-exploitation/rop"]);
  assert.deepEqual(ids("$0"), ["binary-exploitation/rop"]);
  assert.deepEqual(ids("ROP(elf);"), ["binary-exploitation/rop"]);
  assert.deepEqual(ids("{{7*7}}"), ["field-manual/web"]);
  assert.deepEqual(ids("' OR 1=1"), ["field-manual/web"]);
  assert.deepEqual(ids('"unbalanced'), [], "an unclosed quote is a literal term");
  assert.deepEqual(ids("zzzz-no-such-term"), []);
  assert.deepEqual(ids("   "), ["binary-exploitation/rop", "field-manual/web"], "blank query lists everything");
});
