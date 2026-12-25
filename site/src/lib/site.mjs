// Central site metadata + category presentation. Reused across pages for SEO.
export const SITE = {
  name: "f4zzie.dev",
  author: "f4zzie",
  title: "f4zzie.dev | Application security, API security and security research",
  description:
    "f4zzie builds software, investigates how applications can be abused, and engineers security controls that can be tested and verified. Projects, Hack The Box and CTF research, and a penetration-testing field manual.",
  // The one-line positioning used on the homepage and in structured data; it matches the GitHub profile.
  statement: "I build software, investigate how applications can be abused, and engineer security controls that can be tested and verified.",
  role: "Student working towards application and API security engineering",
  now: "Preparing for HTB CPTS.",
  url: "https://f4zzie.dev",
  ogImage: "/og-default.png",
  twitter: "@f4zzi3",
  github: "https://github.com/f4zzie",
  repo: "https://github.com/f4zzie/MyNotes",
  x: "https://x.com/f4zzi3",
  htb: "https://app.hackthebox.com/profile/1381395",
  email: "contact@f4zzie.dev",
  keywords: [
    "application security",
    "API security",
    "penetration testing",
    "Hack The Box",
    "CTF writeups",
    "malware analysis",
    "reverse engineering",
    "binary exploitation",
    "Active Directory",
    "CPTS",
  ],
};

// Primary destinations, in navigation order. `match` lists the URL prefixes that make an
// item current, so an article under /notes/ highlights the section it is listed in.
export const NAV = [
  { href: "/", label: "Home" },
  { href: "/projects/", label: "Projects" },
  { href: "/writeups/", label: "Research" },
  { href: "/notes/", label: "Field Manual" },
  { href: "/about/", label: "About" },
  { href: "/contact/", label: "Contact" },
];

// Which primary destination a path belongs to. Every article lives under /notes/<id>/, so
// the path decides between Research (writeups) and the Field Manual (notes/field-manual).
export function navCurrent(pathname) {
  const p = String(pathname || "/").replace(/\/?$/, "/");
  if (p === "/") return "/";
  if (p.startsWith("/projects/")) return "/projects/";
  if (p === "/notes/" || p.startsWith("/notes/field-manual/") || p === "/category/field-manual/") return "/notes/";
  if (p.startsWith("/notes/") || p.startsWith("/writeups/") || p.startsWith("/category/") || ["/tags/", "/archives/", "/categories/"].includes(p)) return "/writeups/";
  if (p.startsWith("/about/")) return "/about/";
  if (p.startsWith("/contact/")) return "/contact/";
  return null;
}

// category display name -> { color, slug, blurb } — colors carried over from
// the previous React build's categoryMeta.ts so the brand is unchanged.
export const CATEGORY_META = {
  "Malware Analysis": {
    color: "#14b8a6",
    blurb: "Static analysis, PE headers, Windows APIs, strings, and process-injection tradecraft.",
  },
  "Binary Exploitation": {
    color: "#f59e0b",
    blurb: "Stack and heap exploitation, ROP, format strings, protections, pwndbg and pwntools.",
  },
  "Reverse Engineering": {
    color: "#8b5cf6",
    blurb: "Crackmes, cipher challenges, x86 assembly, Ghidra, Cutter and x64dbg workflows.",
  },
  "HTB Writeup": {
    color: "#84cc16",
    blurb: "Hack The Box machine and Sherlock attack chains: recon, exploitation, and root.",
  },
  "CTF Writeup": {
    color: "#ef4444",
    blurb: "Capture-the-flag solutions across pwn, web, forensics, and crypto categories.",
  },
  "Field Manual": {
    color: "#14b8a6",
    blurb: "CPTS and internal pentesting field manual: phase-by-phase checklists, commands, and the reasoning behind them.",
  },
  Resources: {
    color: "#0ea5e9",
    blurb: "Curated tools, platforms, and learning references for offensive security.",
  },
  "picoCTF - Binary Exploitation": {
    color: "#f97316",
    blurb: "picoCTF pwn challenges with full exploitation walkthroughs.",
  },
  "picoCTF - Reverse Engineering": {
    color: "#a855f7",
    blurb: "picoCTF reverse-engineering challenge writeups.",
  },
  "picoCTF - Web Exploitation": {
    color: "#06b6d4",
    blurb: "picoCTF web-exploitation challenge writeups.",
  },
  "picoCTF - General Skills": {
    color: "#22c55e",
    blurb: "picoCTF general-skills challenge writeups.",
  },
  "picoCTF - Blockchain": {
    color: "#eab308",
    blurb: "picoCTF blockchain and smart-contract challenge writeups.",
  },
};

export function categoryColor(name) {
  return CATEGORY_META[name]?.color || "#2dd4bf";
}
export function categoryBlurb(name) {
  return CATEGORY_META[name]?.blurb || "";
}
export function slugifyCategory(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
