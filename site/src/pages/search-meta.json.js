import { getArchiveNotes } from "../lib/notes.mjs";
import { buildSearchIndex } from "../lib/search.mjs";

// The search index without note bodies (titles, descriptions, tags, categories): small enough
// for the global search to answer instantly while the full-text index loads.
export async function GET() {
  const notes = await getArchiveNotes();
  const meta = buildSearchIndex(notes).map(({ text, ...entry }) => entry);
  return new Response(JSON.stringify(meta), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
