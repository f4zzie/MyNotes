// Profile facts for the homepage and About page. Everything here is public already: it
// matches the GitHub profile README (github.com/f4zzie) or is computed from published
// content, so a count can never drift from what the site actually lists.

export const FOCUS_AREAS = [
  { title: "Broken access control in APIs", body: "Broken object- and function-level authorisation, and how to test for it reliably." },
  { title: "Egress control in security tooling", body: "SSRF, scope enforcement and DNS rebinding in tools that send traffic on an operator's behalf." },
  { title: "Authentication and session design", body: "One-time codes, refresh-token rotation and reuse detection, and token storage on mobile." },
  { title: "Serverless access rules", body: "Firestore and Storage rules as the only enforcement point, tested on the emulator." },
  { title: "Active Directory attack paths", body: "Internal penetration-testing methodology, written up as a phase-by-phase field manual." },
  { title: "Detection engineering", body: "Whether an attack leaves the telemetry a rule needs, and measuring the rules that miss." },
];

// Tools grouped by area, as listed on the GitHub profile ("tools I've used in the work above").
export const SKILLS = [
  { area: "Languages", items: "Python, Go, Kotlin, Java, PHP, C++, TypeScript, Dart, Bash, SQL" },
  { area: "Offensive security", items: "Burp Suite, Nmap, Impacket, John the Ripper, pwntools, pwndbg, Ghidra" },
  { area: "Building", items: "FastAPI, Ktor, Jetpack Compose, Flutter, JavaFX, React, Astro" },
  { area: "Testing", items: "pytest, JUnit, Testcontainers, Firebase Emulator Suite, PHPUnit, Vitest" },
  { area: "Data", items: "PostgreSQL, MariaDB/MySQL, Cassandra, MongoDB, SQLite, Firebase" },
  { area: "Delivery", items: "Docker, GitHub Actions, Gitleaks, Semgrep" },
];

// Education, shown on the About page. Only facts already public in the project repositories are
// filled in. Set `institution`, `programme` or `expected` to a string to show it; null rows are
// left off the page, so nothing is guessed at.
export const EDUCATION = {
  status: "Currently a student, working towards application and API security engineering.",
  institution: null,
  programme: null,
  expected: null,
  coursework: [
    { course: "Database Systems course", slug: "agritrack", note: "began as a group project; the current version extends it" },
    { course: "Compiler course", slug: "kite", note: "a student team project" },
  ],
};

const count = (archive, test) => archive.filter(test).length;
const n = (value, one, many = `${one}s`) => `${value} ${value === 1 ? one : many}`;

// Achievements and CTF participation. Counts come from the published archive.
export function ACHIEVEMENTS(archive) {
  const perfectRoot = count(archive, (n) => (n.data.tags || []).some((t) => t.toLowerCase() === "perfectroot"));
  const pico = archive.filter((n) => n.data.category.startsWith("picoCTF"));
  const picoTracks = new Set(pico.map((n) => n.data.category)).size;
  const htb = count(archive, (n) => n.data.category === "HTB Writeup");
  return [
    {
      when: "2026",
      title: "Top 10, I&M Bank Inter-University Cybersecurity CTF",
      body: "Competed with Team k0mrads.",
    },
    {
      when: "CTF",
      title: "Safaricom CTF team writeups",
      body: "Nine challenges solved for 2,550 points, written up as beginner walkthroughs with a 'how to defend' section each. Kept in the repository, not on this site.",
      href: "https://github.com/f4zzie/MyNotes/tree/main/safaricomCTF",
    },
    perfectRoot > 0 && {
      when: "CTF",
      title: `perfectRoot CTF: ${n(perfectRoot, "writeup")}`,
      body: "Challenge writeups from perfectRoot CTF events, with the commands and reasoning for each step.",
      href: "/writeups/?tag=perfectroot",
    },
    pico.length > 0 && {
      when: "picoCTF",
      title: `${n(pico.length, "picoCTF writeup")} across ${n(picoTracks, "track")}`,
      body: "Binary exploitation, reverse engineering, web, blockchain and general skills.",
      href: "/writeups/?q=picoCTF",
    },
    htb > 0 && {
      when: "HTB",
      title: n(htb, "Hack The Box writeup"),
      body: "Retired machines and Sherlocks only, including the end-to-end Active writeup.",
      href: "/category/htb-writeup/",
    },
  ].filter(Boolean);
}
