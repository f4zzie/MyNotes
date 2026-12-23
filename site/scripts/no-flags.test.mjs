import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { findFlags } from "./flags.mjs";

const repo = join(import.meta.dirname, "..", "..");

test("detector finds real flags and ignores placeholders and code templates", () => {
  assert.equal(findFlags("safctf{this_is_a_fake_test_value}").length, 1);
  assert.equal(findFlags("r00t{s0me_real_value}").length, 1);
  for (const ok of ["picoCTF{<redacted>}", "safctf{REDACTED}", "flag{...}", "csd{…}", "f'picoCTF{{{x}}}'", "picoCTF{%s}", "picoCTF{&#x3C;redacted>}", "picoCTF{&lt;redacted&gt;}"]) {
    assert.equal(findFlags(ok).length, 0, ok);
  }
});

test("no tracked text file publishes a CTF flag", () => {
  const files = execFileSync("git", ["-C", repo, "ls-files", "*.md", "*.txt", "*.json", "*.mjs", "*.astro"], { encoding: "utf8" })
    .split("\n").filter((f) => f && !f.endsWith("no-flags.test.mjs"));
  const offenders = files.filter((f) => findFlags(readFileSync(join(repo, f), "utf8")).length);
  assert.deepEqual(offenders, [], "redact these files with flag{REDACTED}");
});
