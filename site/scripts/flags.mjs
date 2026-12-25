// Detects CTF flag values that must never be published.
// A flag counts as redacted when its body is a placeholder such as REDACTED, <redacted> or "...".
export const FLAG_PREFIXES = ["safctf", "picoCTF", "r00t", "csd", "HTB", "THM", "flag", "FLAG", "CTF"];
const FLAG = new RegExp(`\\b(${FLAG_PREFIXES.join("|")})\\{([^{}\\s]{3,200})\\}`, "g");
// Placeholders may appear HTML-escaped in built pages (&lt; or &#x3C; for "<").
const PLACEHOLDER = /^(REDACTED|\.{3}|…|(?:<|&lt;|&#x3C;|&#60;)[^<>]*(?:>|&gt;|&#x3E;|&#62;)|x+|X+|\*+|_+|\?+|FLAG|flag|example|EXAMPLE)$/i;
// Template text in code samples (format strings, shell variables) is not a flag.
const CODEISH = /[%${}()'"\\`]/;

export function findFlags(text) {
  const hits = [];
  for (const match of text.matchAll(FLAG)) {
    const body = match[2];
    if (PLACEHOLDER.test(body) || CODEISH.test(body)) continue;
    // Report the format and position only, never the value.
    hits.push({ prefix: match[1], index: match.index });
  }
  return hits;
}

// ---------------------------------------------------------------------------------------
// Flags that are "redacted" but still recoverable: encoded, reversed, split, cut short,
// XORed, or printed as the key and ciphertext that decrypt to them.
// Hits carry the kind and line only. Nothing here may ever print or return a value.
// ---------------------------------------------------------------------------------------
const P = FLAG_PREFIXES.join("|");
const DECODED = new RegExp(`(${P})\\{([\\x21-\\x7e]*)`);
const PARTIAL = new RegExp(`(?<![A-Za-z0-9])(${P})\\{([A-Za-z0-9_!@-]{3,})(?:$|\\s|\\.{3}|…|\`|"|')`);
const TAIL = /(?:\.{3}|…)[A-Za-z0-9_!@-]{4,}\}/;
const rot13 = (s) => s.replace(/[a-z]/gi, (c) => String.fromCharCode(c.charCodeAt(0) + (c.toLowerCase() < "n" ? 13 : -13)));
const reverse = (s) => [...s].reverse().join("");
const latin = (bytes) => Buffer.from(bytes).toString("latin1");

export const decodeEntities = (s) => s
  .replace(/&#x([\da-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&(lt|gt|quot|apos|lbrace|lcub|rbrace|rcub|lowbar);/g, (_, n) => ({ lt: "<", gt: ">", quot: '"', apos: "'", lbrace: "{", lcub: "{", rbrace: "}", rcub: "}", lowbar: "_" })[n])
  .replace(/&amp;/g, "&");
const decodeUrl = (s) => s.replace(/%([\da-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
const decodeEscapes = (s) => s
  .replace(/\\u\{?([\da-f]{4})\}?/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
  .replace(/\\x([\da-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
  .replace(/\\([0-3][0-7]{2})/g, (_, o) => String.fromCharCode(parseInt(o, 8)))
  .replace(/\\([{}_])/g, "$1");

function base32(token) {
  let bits = "";
  for (const c of token.replace(/=+$/, "")) bits += "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0");
  return latin((bits.match(/.{8}/g) || []).map((b) => parseInt(b, 2)));
}

// True when decoded text holds a flag, or the start of one, that is not a placeholder.
function holdsFlag(text, minimum = 1) {
  for (const s of [text, reverse(text), rot13(text)]) {
    const m = DECODED.exec(s);
    if (!m) continue;
    const body = m[2].split("}")[0];
    if (body.length >= minimum && !PLACEHOLDER.test(body)) return true;
  }
  return false;
}

const TOKEN = /[A-Za-z0-9+/_-]{10,}={0,2}/g;
function decodings(token) {
  const out = [];
  for (let skip = 0; skip < 4 && token.length - skip >= 10; skip++) out.push(Buffer.from(token.slice(skip).replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("latin1"));
  if (/^[A-Z2-7]{16,}=*$/.test(token)) out.push(base32(token));
  if (/^(?:0x)?[\da-f]{10,}$/i.test(token)) out.push(Buffer.from(token.replace(/^0x/i, ""), "hex").toString("latin1"));
  return out;
}
function tokenHides(text, depth, minimum = 1) {
  for (const [token] of text.matchAll(TOKEN)) {
    for (const decoded of decodings(token)) {
      if (holdsFlag(decoded, minimum) || (depth > 1 && tokenHides(decoded, depth - 1))) return true;
    }
  }
  return false;
}

// A one-byte XOR of flag text is as good as the flag, since the notes give the key.
function xorHides(bytes, starts = bytes.length) {
  for (let at = 0; at < Math.min(starts, bytes.length); at++) {
    for (const prefix of FLAG_PREFIXES) {
      const want = `${prefix}{`;
      const key = bytes[at] ^ want.charCodeAt(0);
      if (!key || at + want.length + 3 > bytes.length) continue;
      let i = 0;
      while (i < want.length && (bytes[at + i] ^ key) === want.charCodeAt(i)) i++;
      if (i < want.length) continue;
      const rest = [...bytes.slice(at + i, at + i + 6)].map((b) => b ^ key);
      if (rest.every((c) => c > 0x20 && c < 0x7f)) return true;
    }
  }
  return false;
}

const HEX_RUN = /(?:\b[\da-f]{2}\b[ :,]{0,2}){4,}|(?:\b[\da-f]{8}\b ?){2,}(?:[\da-f]{2,8}\b)?|\b(?:0x)?(?:[\da-f]{2}){8,}\b/gi;
const hexBytes = (line) => [...line.replace(/^\s*(?:0x)?[\da-f]{4,8}:?\s+(?=[\da-f]{2,8}\b)/i, "").matchAll(HEX_RUN)]
  .flatMap((m) => [...Buffer.from(m[0].replace(/0x|[^\da-f]/gi, ""), "hex")]);

function numbersHide(line) {
  const binary = line.match(/(?:\b[01]{8}\b\s*){5,}/)?.[0];
  if (binary) {
    const text = latin(binary.match(/[01]{8}/g).map((b) => parseInt(b, 2)));
    if (holdsFlag(text) || tokenHides(text, 3)) return true;
  }
  const decimal = line.match(/(?:\b\d{2,3}\b[\s,]+){6,}\d{2,3}\b/)?.[0];
  return Boolean(decimal) && holdsFlag(latin(decimal.match(/\d+/g).map((n) => Number(n) & 255)));
}

// A list of numbers that is a flag multiplied, shifted or XORed by one constant.
function sequenceHides(values) {
  return FLAG_PREFIXES.some((prefix) => {
    const want = [...`${prefix}{`].map((c) => c.charCodeAt(0));
    if (values.length < want.length + 3) return false;
    const [first] = values;
    return [
      first > 0 && first % want[0] === 0 && ((v, c) => v === c * (first / want[0])),
      (v, c) => v - c === first - want[0],
      (v, c) => (v ^ c) === (first ^ want[0]),
    ].some((rule) => rule && want.every((c, i) => rule(values[i], c)));
  });
}

// A ciphertext printed in the same note as its repeating XOR key.
function repeatingKeyHides(bytes, keys) {
  return keys.some((key) => holdsFlag(latin(bytes.slice(0, 40).map((b, i) => b ^ key[i % key.length])), 3));
}

export function findHiddenFlags(text) {
  const hits = [];
  const seen = new Set();
  const add = (kind, line) => { if (!seen.has(`${kind}:${line}`)) { seen.add(`${kind}:${line}`); hits.push({ kind, line: line + 1 }); } };
  const lines = text.split(/\r?\n/);
  // "abc" + "def" in a code sample is one string.
  const joined = lines.map((line) => line.replace(/(["'`])\s*\+\s*\1/g, ""));
  const fernetKey = /(?<![A-Za-z0-9_-])[A-Za-z0-9_-]{43}=(?![A-Za-z0-9_=-])/.test(text);

  const xorKeys = [...new Set([...text.matchAll(/(["'`])([\x21-\x7e]{2,40}?)\1/g)].map((m) => m[2]))].filter((k) => !k.includes("{")).flatMap((k) => [
    [...Buffer.from(k, "latin1")], ...(/^(?:0x)?(?:[\da-f]{2}){2,}$/i.test(k) ? [[...Buffer.from(k.replace(/^0x/i, ""), "hex")]] : [])])
    // Zero padding XORed with a key is only the key again.
    .filter((k) => !holdsFlag(latin(Array.from({ length: 40 }, (_, i) => k[i % k.length])), 0));
  // A cipher call with its key, IV or ciphertext written out as literals can simply be run.
  const literalInputs = joined.flatMap((line, i) => (/fromhex\(\s*["'][\da-f]{32,}/i.test(line)
    || (/fromhex\(\s*$/.test(line) && /^\s*["'][\da-f]{32,}/i.test(joined[i + 1] || "")) ? [i] : []));
  // A key and an IV alone are harmless; a longer literal, or a third one, is the ciphertext.
  const quotedHex = (i) => (/["']([\da-f]{32,})["']/i.exec(joined[i] || "")?.[1].length || 0);
  const literalSize = (i) => { let size = quotedHex(i); for (let j = i + 1; quotedHex(j) && !/fromhex/.test(joined[j]); j++) size += quotedHex(j); return size; };
  const runnable = /\b(?:AES|DES3?|ARC4|ChaCha20)\.new\(|\bCipher\(/.test(text)
    && (literalInputs.length > 2 || (literalInputs.length > 1 && literalInputs.some((i) => literalSize(i) > 64)));

  joined.forEach((line, i) => {
    if (runnable && literalInputs.includes(i)) add("key-and-ciphertext", i);
    for (const [kind, view] of [["html-encoded", decodeEntities(line)], ["url-encoded", decodeUrl(line)], ["escaped", decodeEscapes(line)], ["reversed", reverse(line)], ["rot13", rot13(line)]]) {
      if (view !== line && findFlags(view).length > findFlags(line).length) add(kind, i);
    }
    // Reversed output padded with junk no longer has a word boundary before the prefix.
    const backwards = DECODED.exec(reverse(line));
    if (backwards?.[2].includes("}") && !PLACEHOLDER.test(backwards[2].split("}")[0]) && !CODEISH.test(backwards[2].split("}")[0])) add("reversed", i);
    if (tokenHides(line, 3)) add("encoded", i);
    // The first piece may decode to the bare prefix; it is a split flag if more pieces follow.
    else if (tokenHides(line, 1, 0) && [line, joined[i + 1], joined[i + 2]].filter(Boolean).join(" ").match(TOKEN).length > 1) add("split", i);
    if (numbersHide(line)) add("encoded", i);

    const bytes = hexBytes(line);
    if (bytes.length >= 4 && holdsFlag(latin(bytes))) add("encoded", i);
    if (bytes.length >= 8 && (sequenceHides(bytes) || repeatingKeyHides(bytes, xorKeys))) add("xor", i);
    for (const [list] of line.matchAll(/(?:\d{1,6}\s*,\s*){6,}\d{1,6}/g)) if (sequenceHides(list.split(",").map(Number))) add("encoded", i);
    const run = [...bytes, ...(bytes.length ? hexBytes(joined[i + 1] || "") : [])];
    if (run.length >= 7 && xorHides(run, bytes.length)) add("xor", i);
    for (const [, , quoted] of line.matchAll(/(["'`])([\x21-\x7e]{7,80}?)\1/g)) {
      if (xorHides(Buffer.from(quoted, "latin1"), 1)) add("xor", i);
    }

    const partial = PARTIAL.exec(line);
    if (partial && !PLACEHOLDER.test(partial[2])) add("partial", i);
    if (TAIL.test(line) && /flag/i.test(line)) add("partial", i);

    if (/\bgAAAA[A-Za-z0-9_-]{60,}/.test(line) && fernetKey) add("key-and-ciphertext", i);
    if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(line) && /^[A-Za-z0-9+/]{40,}/.test((lines[i + 1] || "").trim())) add("private-key", i);
    if (/\b(?:pk|priv\w*|secret\w*)\b(?:\s+key)?['"]?\s*[=:]\s*['"`]?0x[\da-f]{64}\b/i.test(line)) add("private-key", i);

    // Hack The Box flags are bare 32-digit hex beside user.txt or root.txt.
    if (/\b[\da-f]{32}\b/.test(line) && !/md5|ntlm|hash|:[\da-f]{32}/i.test(line)
      && lines.slice(Math.max(0, i - 2), i + 1).some((near) => /\b(?:user|root)(?:\.txt\b|\s+flag\b)|^\|\s*(?:user|root)\s*\|/i.test(near))) add("htb-flag", i);

    // "username" and "password" just above a redacted flag are the flag when it is made of them.
    if (/^\W*(?:user(?:name)?|pass(?:word)?)\W*\s*[:=]\s*\W*(?!\W*(?:redacted|\.{3}|…|x{3}))\w{3,}/i.test(line)
      && lines.slice(i + 1, i + 5).some((near) => new RegExp(`(?:${P})\\{(?:<|&lt;)?(?:redacted|\\.{3}|…)`, "i").test(near))) add("answer-beside-flag", i);
  });
  return hits;
}

// What a reader or a scraper sees in a built page: attributes, and text with highlighting
// markup removed (a code sample's string is otherwise cut into spans).
export function findHiddenFlagsInHtml(html) {
  const text = html.replace(/<br\b[^>]*>|<\/(?:p|li|div|pre|td|tr|h[1-6])>/gi, "\n").replace(/<[^>]*>/g, "");
  return [...findHiddenFlags(decodeEntities(text)), ...findHiddenFlags(html).filter((hit) => !["partial", "answer-beside-flag"].includes(hit.kind))];
}
