import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { findFlags, findHiddenFlags, findHiddenFlagsInHtml } from "./flags.mjs";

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

// Every value below is made up. The real ones that taught the detector these shapes are not here.
const FAKE = "csd{n0t_a_real_flag_42}";
const b64 = (text) => Buffer.from(text).toString("base64");
const hex = (bytes, gap = "") => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join(gap);
const xor = (text, key) => Buffer.from([...text].map((c, i) => c.charCodeAt(0) ^ key.charCodeAt(i % key.length)));
const pieces = b64(FAKE).match(/.{1,11}/g);

const RECOVERABLE = {
  "base64": `The service returned: ${b64(FAKE)}`,
  "base64 inside hex": hex(Buffer.from(b64(FAKE))),
  "base64 inside base64": b64(`payload=${b64(FAKE)}`),
  "hex with spaces": hex(Buffer.from(FAKE), " "),
  "calldata": `input: 0x76fe1e92${"0".repeat(62)}20${hex(Buffer.from(FAKE))}${"0".repeat(20)}`,
  "binary": [...FAKE].map((c) => c.charCodeAt(0).toString(2).padStart(8, "0")).join(" "),
  "character codes": [...FAKE].map((c) => c.charCodeAt(0)).join(", "),
  "character codes times seven": `vals=[${[...FAKE].map((c) => c.charCodeAt(0) * 7).join(",")}]`,
  "URL encoding": "GET /?answer=csd%7Bn0t_a_real_flag_42%7D",
  "HTML entities": "csd&#123;n0t_a_real_flag_42&#x7d;",
  "escapes": "csd\\x7bn0t_a_real_flag_42\\x7d",
  "reversed": `Output: ${[...FAKE].reverse().join("")}`,
  "reversed with junk": `Output: ${[...FAKE].reverse().join("").replace("_24", "_24junk")}junk`,
  "rot13": "cvpbPGS{a0g_n_erny_synt_42}",
  "split over lines": pieces.map((piece) => `- \`${piece}\``).join("\n"),
  "split in code": `s = "${b64(FAKE).slice(0, 14)}" + "${b64(FAKE).slice(14)}"`,
  "hexdump XORed with one byte": `2110 ${hex(xor(FAKE, "B")).match(/.{1,8}/g).join(" ")}`,
  "XORed string": `Encoded strings: "${xor("csd{n0treal42x}", "B").toString("latin1").slice(0, 10)}"`,
  "XOR with the key in the note": `key: \`S3cr3t\`\nciphertext: ${hex(xor(FAKE, "S3cr3t"))}`,
  "cut short": "you only recover `csd{n0t_a_real`\nand then an error",
  "ending only": "the flag ends in ..._flag_42}",
  "Fernet token and key": `key=b'${"k".repeat(43)}='\ntoken=b'gAAAAAB${"x".repeat(80)}'`,
  "AES call with its inputs": `key = bytes.fromhex("${"ab".repeat(16)}")\niv = bytes.fromhex("${"cd".repeat(16)}")\nct = bytes.fromhex(\n  "${"ef".repeat(16)}"\n  "${"01".repeat(16)}"\n  "${"23".repeat(16)}")\nAES.new(key, AES.MODE_CBC, iv).decrypt(ct)`,
  "credentials that make the flag": "USERNAME: someone\nPASSWORD: something\n\nThe flag is csd{REDACTED}",
  "Hack The Box flag": `cat user.txt\n${"0123456789abcdef".repeat(2)}`,
  "wallet key": `const pk = '0x${"1f".repeat(32)}';`,
};

test("hidden-flag detector recognises every way a published note has leaked one", () => {
  for (const [shape, text] of Object.entries(RECOVERABLE)) {
    const hits = findHiddenFlags(text);
    assert.ok(hits.length, `missed: ${shape}`);
    // Kind and line only: a report must never repeat what it found.
    for (const hit of hits) assert.deepEqual(Object.keys(hit), ["kind", "line"], shape);
  }
  assert.ok(findHiddenFlagsInHtml(`<code><span>${b64(FAKE).slice(0, 8)}</span><span>${b64(FAKE).slice(8)}</span></code>`).length, "missed: split by syntax highlighting");
});

test("hidden-flag detector leaves redactions and ordinary technical text alone", () => {
  const fine = {
    "redacted value": "`Y3Nk[redacted: decodes to the flag]=`\n\ncsd{REDACTED}",
    "encoded placeholder": b64("csd{REDACTED}"),
    "redacted credentials": "USERNAME: [redacted]\nPASSWORD: [redacted]\nThe flag is csd{REDACTED}",
    "decoded example of a prefix": "`59 → 'Y' 33 → '3' 4e → 'N' 6b → 'k' ...`",
    "first numbers of a list": "`784, 735, 693, ...`",
    "malware hash": "MD5: d41d8cd98f00b204e9800998ecf8427e",
    "ordinary base64": b64("The quick brown fox jumps over the lazy dog, twice over."),
    "zero padding": `.bss 0x404060: ${"00000000 ".repeat(6)}\n\`S3cr3t\` and \`r00t{REDACTED}\``,
    "AES key and IV without the ciphertext": `key = bytes.fromhex("${"ab".repeat(16)}")\niv = bytes.fromhex("${"cd".repeat(16)}")\nAES.new(key, AES.MODE_CBC, iv)`,
    "wallet placeholder": "const pk = '0x<player private key>';",
    "address": "to: 0x52908400098527886E0F7030069857D2E4169EE7",
    "code that prints flags": "print(f\"picoCTF{{{body}}}\")",
  };
  for (const [shape, text] of Object.entries(fine)) assert.deepEqual(findHiddenFlags(text), [], `false alarm: ${shape}`);
});

test("no tracked text file publishes a flag that can be recovered", () => {
  const files = execFileSync("git", ["-C", repo, "ls-files", "*.md", "*.txt", "*.json", "*.mjs", "*.astro"], { encoding: "utf8" })
    .split("\n").filter((f) => f && !f.endsWith("no-flags.test.mjs") && existsSync(join(repo, f)));
  const offenders = files.flatMap((f) => findHiddenFlags(readFileSync(join(repo, f), "utf8")).map((hit) => `${f}:${hit.line} (${hit.kind})`));
  assert.deepEqual(offenders, [], "these lines still give the flag away; redact the value, keep the method");
});
