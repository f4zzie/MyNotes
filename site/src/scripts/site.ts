// Site-wide behaviour, bundled once by Astro and loaded on every page.
// Each feature checks for its own markup, so a page without it pays nothing.
import { filterSearchIndex, normalizeSearch, parseSearchQuery } from "../lib/search.mjs";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- theme ---------- */
function setTheme(theme: "light" | "dark") {
  document.documentElement.setAttribute("data-theme", theme);
  try { localStorage.setItem("theme", theme); } catch { /* storage blocked: theme lasts for this page */ }
  syncThemeButton();
}
function syncThemeButton() {
  const button = document.getElementById("theme-toggle");
  if (!button) return;
  const light = document.documentElement.getAttribute("data-theme") === "light";
  button.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", light ? "#f3f0e8" : "#121311");
}
document.getElementById("theme-toggle")?.addEventListener("click", () => {
  setTheme(document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light");
});
syncThemeButton();

/* ---------- mobile navigation ---------- */
const menuButton = document.getElementById("menu-toggle");
const mobileNav = document.getElementById("mobile-nav");
function setMenu(open: boolean) {
  if (!menuButton || !mobileNav) return;
  mobileNav.hidden = !open;
  document.documentElement.classList.toggle("menu-open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
const closeMenu = () => setMenu(false);
if (menuButton && mobileNav) {
  const isOpen = () => !mobileNav.hidden;
  const inMenu = (target: EventTarget | null) => target instanceof Node && (mobileNav.contains(target) || menuButton.contains(target));
  menuButton.addEventListener("click", () => {
    setMenu(!isOpen());
    if (isOpen()) { mobileNav.scrollTop = 0; mobileNav.querySelector("a")?.focus(); }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) { closeMenu(); menuButton.focus(); }
  });
  // Not a modal: Tab may leave it, and then it must not cover what now has focus. There is no
  // next element when the window itself loses focus, and the menu stays open for that.
  const onFocusOut = (event: FocusEvent) => { if (isOpen() && event.relatedTarget && !inMenu(event.relatedTarget)) closeMenu(); };
  mobileNav.addEventListener("focusout", onFocusOut);
  menuButton.addEventListener("focusout", onFocusOut);
  document.addEventListener("pointerdown", (event) => { if (isOpen() && !inMenu(event.target)) closeMenu(); });
  // Widening the window past the desktop breakpoint, or coming back to a cached page.
  window.matchMedia("(min-width: 960px)").addEventListener("change", closeMenu);
  window.addEventListener("pagehide", closeMenu);
}

/* ---------- global search (Ctrl/Cmd+K or /) ---------- */
type Entry = { id?: string; url: string; title: string; description?: string; category?: string; section?: string; tags?: string[]; metadata?: string; text?: string; group?: string; keywords?: string };

const dialog = document.getElementById("search-dialog") as HTMLDialogElement | null;
const trigger = document.getElementById("search-open");
if (dialog && trigger && typeof dialog.showModal === "function") {
  const input = dialog.querySelector<HTMLInputElement>("#sd-input")!;
  const list = dialog.querySelector<HTMLElement>("#sd-list")!;
  const status = dialog.querySelector<HTMLElement>("#sd-status")!;
  const destinations: Entry[] = JSON.parse(document.getElementById("sd-destinations")?.textContent || "[]")
    .map((d: Entry) => ({ ...d, metadata: normalizeSearch(`${d.title} ${d.description || ""} ${d.keywords || ""}`), text: normalizeSearch(`${d.title} ${d.description || ""} ${d.keywords || ""}`), tags: [] }));
  let notes: Entry[] = [];
  let level: "none" | "meta" | "full" = "none";
  let active = 0;
  let results: Entry[] = [];

  const load = (url: string) => fetch(url, { cache: "force-cache" }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
  function ensureIndex() {
    if (level !== "none") return;
    level = "meta";
    load("/search-meta.json")
      .then((meta: Entry[]) => { if (level === "meta") { notes = meta.map((m) => ({ ...m, text: m.metadata })); render(); } })
      .catch(() => {});
    // Full text (headings, commands, body) arrives in the background and replaces the metadata.
    load("/search-index.json")
      .then((full: Entry[]) => { notes = full; level = "full"; render(); })
      .catch(() => { status.textContent = "Full-text search could not load; matching titles, tags and descriptions."; });
  }

  const label = (e: Entry) => e.group || (e.section === "notes" ? "Field Manual" : "Research");
  function render() {
    const q = input.value;
    const groups = parseSearchQuery(q);
    list.replaceChildren();
    if (!groups.length) {
      results = destinations.filter((d) => d.group === "Pages").slice(0, 5);
    } else {
      const pages = filterSearchIndex(destinations.map((d) => ({ ...d, category: d.group || "" })), { q }).slice(0, 6);
      const found = filterSearchIndex(notes, { q }).slice(0, 12);
      results = [...pages, ...found];
    }
    if (!results.length) {
      const empty = document.createElement("div");
      empty.className = "sd-empty";
      empty.append(`No matches for “${q.trim()}”. Try a shorter word, or browse `);
      for (const [i, [href, text]] of [["/writeups/", "Research"], ["/notes/", "the Field Manual"], ["/tags/", "tags"]].entries()) {
        const a = document.createElement("a"); a.href = href; a.textContent = text;
        empty.append(a, i < 1 ? ", " : i < 2 ? " or " : ".");
      }
      list.append(empty);
      status.textContent = "No results";
      return;
    }
    let lastGroup = "";
    let ul: HTMLUListElement | null = null;
    results.forEach((entry, i) => {
      const group = groups.length ? label(entry) : "Go to";
      if (group !== lastGroup) {
        const h = document.createElement("p"); h.className = "sd-group"; h.textContent = group; h.setAttribute("role", "presentation");
        ul = document.createElement("ul"); ul.className = "sd-results"; ul.setAttribute("role", "group"); ul.setAttribute("aria-label", group);
        list.append(h, ul); lastGroup = group;
      }
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = entry.url; a.id = `sd-opt-${i}`; a.setAttribute("role", "option");
      a.setAttribute("aria-selected", String(i === active));
      const t = document.createElement("span"); t.className = "t"; t.textContent = entry.title;
      const d = document.createElement("span"); d.className = "d";
      d.textContent = [entry.category && !entry.group ? entry.category : "", entry.description || ""].filter(Boolean).join(" · ");
      a.append(t, d);
      a.addEventListener("mousemove", () => select(i));
      li.append(a); ul!.append(li);
    });
    input.setAttribute("aria-activedescendant", `sd-opt-${active}`);
    status.textContent = groups.length ? `${results.length} results${level === "full" ? "" : ", full text loading"}` : "";
  }
  function select(i: number) {
    active = Math.max(0, Math.min(results.length - 1, i));
    list.querySelectorAll("[role=option]").forEach((el, n) => el.setAttribute("aria-selected", String(n === active)));
    input.setAttribute("aria-activedescendant", `sd-opt-${active}`);
    document.getElementById(`sd-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }
  function open() {
    closeMenu();
    if (!dialog!.open) dialog!.showModal();
    ensureIndex();
    active = 0; render();
    input.select();
  }
  trigger.addEventListener("click", (event) => { event.preventDefault(); open(); });
  input.addEventListener("input", () => { active = 0; render(); });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") { event.preventDefault(); select(active + 1); }
    else if (event.key === "ArrowUp") { event.preventDefault(); select(active - 1); }
    else if (event.key === "Enter") {
      event.preventDefault();
      const target = results[active];
      if (target) location.href = target.url;
    }
  });
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => trigger.focus());
  document.addEventListener("keydown", (event) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((event.target as HTMLElement)?.tagName) || (event.target as HTMLElement)?.isContentEditable;
    if ((event.key === "k" || event.key === "K") && (event.ctrlKey || event.metaKey)) { event.preventDefault(); open(); }
    else if (event.key === "/" && !typing && !dialog.open) { event.preventDefault(); open(); }
  });
}

/* ---------- code blocks: language label and copy button ---------- */
for (const pre of document.querySelectorAll<HTMLPreElement>(".prose pre")) {
  if (pre.parentElement?.classList.contains("code-block")) continue;
  const wrap = document.createElement("div");
  wrap.className = "code-block";
  const bar = document.createElement("div");
  bar.className = "code-bar";
  const lang = document.createElement("span");
  const name = pre.dataset.language && pre.dataset.language !== "plaintext" ? pre.dataset.language : "text";
  lang.textContent = name;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "copy-btn";
  button.textContent = "Copy";
  button.setAttribute("aria-label", `Copy ${name} code`);
  button.addEventListener("click", async () => {
    const text = pre.querySelector("code")?.innerText ?? pre.innerText;
    try {
      await navigator.clipboard.writeText(text.replace(/\n$/, ""));
      button.textContent = "Copied"; button.dataset.copied = "true";
    } catch {
      button.textContent = "Select and copy";
    }
    window.setTimeout(() => { button.textContent = "Copy"; delete button.dataset.copied; }, 1800);
  });
  bar.append(lang, button);
  pre.replaceWith(wrap);
  wrap.append(bar, pre);
}

/* ---------- article: contents scrollspy and reading progress ---------- */
const tocLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>(".toc-rail .toc-list a"));
if (tocLinks.length && "IntersectionObserver" in window) {
  const byId = new Map(tocLinks.map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
  const headings = Array.from(byId.keys()).map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
  const visible = new Set<string>();
  const observer = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id);
    const first = headings.find((h) => visible.has(h.id)) ||
      [...headings].reverse().find((h) => h.getBoundingClientRect().top < 120);
    tocLinks.forEach((a) => a.classList.toggle("is-active", Boolean(first) && a === byId.get(first!.id)));
  }, { rootMargin: "-70px 0px -65% 0px" });
  headings.forEach((h) => observer.observe(h));
}

const bar = document.getElementById("read-progress");
const article = document.querySelector<HTMLElement>("[data-article-body]");
if (bar && article) {
  let ticking = false;
  const update = () => {
    const rect = article.getBoundingClientRect();
    const total = rect.height - window.innerHeight;
    const done = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1;
    bar.style.transform = `scaleX(${done})`;
    ticking = false;
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

export { reduceMotion };
