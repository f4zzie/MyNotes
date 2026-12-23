# f4zzie.dev — security research vault

[![Site check](https://github.com/f4zzie/MyNotes/actions/workflows/site-check.yml/badge.svg)](https://github.com/f4zzie/MyNotes/actions/workflows/site-check.yml)
[![Deploy](https://github.com/f4zzie/MyNotes/actions/workflows/deploy-site.yml/badge.svg)](https://github.com/f4zzie/MyNotes/actions/workflows/deploy-site.yml)

The Obsidian vault and Astro site behind **[f4zzie.dev](https://f4zzie.dev/)**: Hack The Box and CTF
writeups, malware-analysis and reverse-engineering notes, and a CPTS-style penetration-testing field
manual.

## What is here

| Section | What it is | Where |
|---|---|---|
| **Featured writeups** | End-to-end writeups promoted with `status: official`, written to a consistent standard (recon, exploitation, why it works, remediation). Start with [HTB Active](https://f4zzie.dev/notes/htb-writeup/active/): anonymous SMB → Group Policy Preferences password → Kerberoasting. | `pending/htb-writeup/active.md` |
| **Writeups** | CTF writeups (picoCTF, perfectRoot, other events), HTB machines, malware-analysis reports | `pending/<category>/` → `/writeups` |
| **Field manual** | Reference notes for internal penetration testing, phase by phase, plus exam and report playbooks. These are study notes, not original research. | `pending/field-manual/` → `/notes` |
| **Safaricom CTF** | Team writeups with "why it works" and "how to defend" sections. Kept in the repo, not built into the site. | `safaricomCTF/` |

The site lists every note whose frontmatter does not say `published: false`. Counts shown on the
site (writeups, field-manual pages, categories) are computed in one place, `getSiteStats()` in
`site/src/lib/notes.mjs`, so every page agrees.

## How a note becomes a page

```mermaid
flowchart LR
    A[Work a lab or challenge] --> B[Write the note in Obsidian<br/>pending/&lt;category&gt;/]
    B --> C{Frontmatter}
    C -- published: false --> D[Stays in the vault only]
    C -- published, archive --> E[Page + listing + search + RSS]
    C -- status: official --> F[Also featured on the homepage]
    E --> G[npm test + build checks]
    F --> G
    G -- links, routes, images ok<br/>no flag values --> H[GitHub Pages: f4zzie.dev]
    G -- any problem --> I[Build fails]
```

Frontmatter used by the site:

```yaml
title: "Active — Hack The Box Writeup"
description: "One sentence for listings and search results."
category: "HTB Writeup"
tags: [hackthebox, active-directory, kerberoasting]
date: 2026-10-25
published: true          # false keeps the note out of the site
status: official         # optional: features the note on the homepage
image: "/images/cover.png"
```

## Publication rules

- **No flags.** Flag values are replaced with `flag{REDACTED}` (or the event's own prefix).
  `site/scripts/no-flags.test.mjs` fails if any tracked text file contains an unredacted flag, and
  the post-build check fails if a flag appears in any generated page or in the search index.
- **Retired machines only.** Hack The Box writeups are published only for retired machines. The
  Facts and WingData writeups are set to `published: false` until their status is confirmed.
- **Authorised targets only.** Everything here comes from CTF platforms, training labs or systems
  the author is authorised to test.

Older commits in this repository still contain flag values from before these rules; history has
not been rewritten.

## Working on the site

```bash
cd site
npm ci
npm test              # publication, search, links and no-flag checks
npm run build         # builds, then checks every route, link, image and the no-flag rule
npm run preview
```

Screenshots live in `images/` and are embedded as `![[filename.png|Descriptive alt text]]`; the build
copies the images a published note uses into the site.

Pull requests run [Site check](.github/workflows/site-check.yml). Pushing to `main` deploys to
GitHub Pages through [deploy-site.yml](.github/workflows/deploy-site.yml).

## Layout

```
pending/            notes that the site builds from
  field-manual/     CPTS-style reference notes (/notes)
  htb-writeup/      Hack The Box writeups
  ctf-writeup/      CTF event writeups
  malware-analysis/ static-analysis notes
  binary-exploitation/, picoctf-*/, reverse-engineering/
safaricomCTF/       team writeups, not published to the site
images/             screenshots used by notes
site/               Astro site, tests and build checks
templates/          Obsidian note templates
```

## Contact

[f4zzie.dev](https://f4zzie.dev/) · [GitHub @f4zzie](https://github.com/f4zzie) · [X @f4zzi3](https://x.com/f4zzi3)

No licence has been chosen for this content yet, so all rights are reserved by the author.
