// Projects shown on /projects and the homepage. Each entry describes what the repository
// actually does today; keep `status` honest when a project changes.
export const PROJECTS = [
  {
    name: "APIsec",
    kind: "Security tool",
    repo: "https://github.com/f4zzie/apisecurity",
    summary:
      "Self-hosted API reconnaissance and inventory platform. Discovers endpoints from crawling, JavaScript, OpenAPI, Postman, HAR and Burp, records provenance for each one, and enforces one scope policy on every outbound connection.",
    stack: ["Python", "FastAPI", "Go", "React"],
    status: "Reconnaissance and inventory work; vulnerability checks are planned, not implemented.",
    featured: true,
  },
  {
    name: "Soko Bei",
    kind: "Application",
    repo: "https://github.com/f4zzie/soko-bei",
    summary:
      "Crowdsourced Kenyan market prices: a Ktor API on Cassandra and MongoDB with OTP and JWT authentication, and an offline-first Android app.",
    stack: ["Kotlin", "Ktor", "Jetpack Compose", "Cassandra"],
    status: "Working, with CI.",
    featured: true,
  },
  {
    name: "AgriTrack",
    kind: "Application",
    repo: "https://github.com/f4zzie/agri_app",
    summary:
      "Farmer-to-buyer marketplace with CSRF protection, ownership checks in every query, hashed reset tokens and login throttling.",
    stack: ["PHP", "MariaDB", "Docker"],
    status: "Working, with CI.",
    featured: true,
  },
  {
    name: "Kite",
    kind: "Compiler",
    repo: "https://github.com/f4zzie/CompilerLanguage",
    summary:
      "A statically typed teaching language with a C++20 compiler and stack bytecode VM, built by a team of three; the parser is fuzz-tested.",
    stack: ["C++20", "CMake"],
    status: "Complete (v1.0.1).",
    featured: true,
  },
  {
    name: "Uzima",
    kind: "Application",
    repo: "https://github.com/f4zzie/uzima",
    summary: "Desktop management system for a borehole-drilling business: exact pricing and VAT, payments with reversals, role-based permissions.",
    stack: ["Java 21", "JavaFX", "H2/MySQL"],
    status: "Rebuild in progress.",
    featured: false,
  },
  {
    name: "setup-ad-tools",
    kind: "Tooling",
    repo: "https://github.com/f4zzie/setup-ad-tools",
    summary: "Installer for an Active Directory assessment toolkit on Linux, with per-phase logging and verification.",
    stack: ["Bash", "Python"],
    status: "Tested on Arch Linux x86_64.",
    featured: false,
  },
];
