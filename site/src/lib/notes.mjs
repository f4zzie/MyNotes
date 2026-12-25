import { getCollection } from "astro:content";
import { isFieldManualId, tagListings } from "./publish.mjs";

export { tagListings } from "./publish.mjs";

function sortNotes(notes) {
  return notes
    .map((n) => ({
      ...n,
      url: `/notes/${n.id}/`, // id is "<category-folder>/<slug>"
    }))
    .sort((a, b) => {
      const da = a.data.date ? +a.data.date : 0;
      const db = b.data.date ? +b.data.date : 0;
      if (db !== da) return db - da;
      return a.data.title.localeCompare(b.data.title);
    });
}

// Every published note (137). Note routes, categories, tags, archives, RSS
// and the sitemap are built from this.
export async function getArchiveNotes() {
  const all = await getCollection("notes", ({ data }) => data.published !== false);
  return sortNotes(all);
}

export function isFieldManual(note) {
  return isFieldManualId(note.id);
}

// Section a note is listed in: the field manual (/notes) or writeups (/writeups).
export function sectionOf(note) {
  return isFieldManual(note)
    ? { key: "notes", label: "Field Manual", url: "/notes/" }
    : { key: "writeups", label: "Research", url: "/writeups/" };
}

// Section listing that holds the most notes with this tag (tags rarely span both).
export function tagListingUrl(notes, tag) {
  const sections = tagListings(notes, tag).sort((a, b) => b.count - a.count || b.key.localeCompare(a.key));
  return sections[0]?.url || `/writeups/?tag=${encodeURIComponent(tag.toLowerCase())}`;
}

// Notes section: the CPTS field manual (hub + all pages below it).
export async function getFieldManualNotes() {
  return (await getArchiveNotes()).filter(isFieldManual);
}

// Writeups section: every published note outside the field manual.
export async function getWriteupNotes() {
  return (await getArchiveNotes()).filter((n) => !isFieldManual(n));
}

// Single source of truth for every count shown on the site. All figures come from the
// published archive (frontmatter `published` not false); "featured" is the subset that is
// explicitly promoted with `status: official`.
export async function getSiteStats() {
  const archive = await getArchiveNotes();
  const fieldManual = archive.filter(isFieldManual);
  return {
    published: archive.length,
    writeups: archive.length - fieldManual.length,
    fieldManual: fieldManual.length,
    featured: archive.filter((n) => n.data.status === "official").length,
    categories: new Set(archive.map((n) => n.data.category)).size,
    tags: new Set(archive.flatMap((n) => n.data.tags || [])).size,
  };
}

export function plural(count, one, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}

// Official notes are promoted explicitly in frontmatter with status: official.
// Only the curated homepage uses this subset.
export async function getNotes() {
  const archive = await getArchiveNotes();
  return archive.filter((n) => n.data.status === "official");
}

// Folder hubs: pending/<dir>/index.md gets the id "<dir>" from Astro's glob
// loader, so it is served at /notes/<dir>/ (the folder route).
export function isSectionIndex(note) {
  return /(^|[\\/])index\.md$/i.test(note.filePath || "");
}

// Hub notes that contain this note, outermost first (used for breadcrumbs).
export function ancestorNotes(notes, note) {
  const byId = new Map(notes.map((n) => [n.id, n]));
  const segments = note.id.split("/");
  const out = [];
  for (let i = 1; i < segments.length; i++) {
    const parent = byId.get(segments.slice(0, i).join("/"));
    if (parent) out.push(parent);
  }
  return out;
}

// Everything below a hub, grouped by the next path segment (e.g. phase folder).
// Returns [{ key, hub, items }] where `hub` is the sub-folder's index note (if
// any) and `items` are its descendants, ordered by path so numbered folders and
// nested sub-hubs keep their vault order. Loose files directly under the hub
// are grouped under key null.
export function sectionGroups(notes, hub) {
  const prefix = `${hub.id}/`;
  const groups = new Map();
  for (const n of notes) {
    if (!n.id.startsWith(prefix)) continue;
    const rest = n.id.slice(prefix.length);
    const [head, ...tail] = rest.split("/");
    const isFolder = tail.length > 0 || isSectionIndex(n);
    const key = isFolder ? head : null;
    if (!groups.has(key)) groups.set(key, { key, hub: null, items: [] });
    const g = groups.get(key);
    if (isFolder && tail.length === 0) g.hub = n;
    else g.items.push({ note: n, depth: Math.max(0, tail.length - 1) });
  }
  for (const g of groups.values()) g.items.sort((a, b) => a.note.id.localeCompare(b.note.id));
  return [...groups.values()].sort((a, b) =>
    a.key === null ? 1 : b.key === null ? -1 : a.key.localeCompare(b.key)
  );
}

export function groupByCategory(notes) {
  const map = new Map();
  for (const n of notes) {
    if (!map.has(n.data.category)) map.set(n.data.category, []);
    map.get(n.data.category).push(n);
  }
  return map;
}

// Related notes: same category first, then shared tags, capped.
export function relatedNotes(notes, current, limit = 4) {
  const others = notes.filter((n) => n.id !== current.id);
  const score = (n) => {
    let s = n.data.category === current.data.category ? 5 : 0;
    const t = new Set(current.data.tags || []);
    for (const tag of n.data.tags || []) if (t.has(tag)) s += 1;
    return s;
  };
  return others
    .map((n) => ({ n, s: score(n) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.n);
}

// Field-manual pages in vault order (hub first, then numbered phase folders), used for the
// documentation sidebar and previous/next links.
export function manualOrder(notes) {
  return notes.filter(isFieldManual).sort((a, b) => a.id.localeCompare(b.id));
}

// Neighbours of a note in a sequence (by id).
export function neighbours(sequence, note) {
  const i = sequence.findIndex((n) => n.id === note.id);
  return { prev: i > 0 ? sequence[i - 1] : null, next: i >= 0 && i < sequence.length - 1 ? sequence[i + 1] : null };
}

// Rough reading time from the markdown body (code counts like prose).
export function readingMinutes(note) {
  const words = String(note.body || "").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

// "01-information-gathering" -> { n: "01", name } for display in the manual's navigation.
export function phaseLabel(key) {
  const m = /^(\d+)-/.exec(key || "");
  return m ? m[1] : "";
}
