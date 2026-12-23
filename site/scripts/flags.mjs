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
