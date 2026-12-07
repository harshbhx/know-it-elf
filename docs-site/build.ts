// Builds the docs site (dist/docs) from the same Markdown that GitHub shows:
// README.md, DESIGN.md, AGENTS.md and docs/*.md. One source, two readers.
//
//   npx tsx docs-site/build.ts          (also runs as part of `npm run build`)
//
// Pages use the same design system as the game (DESIGN.md, after Airbnb's):
// a white canvas, ink type, real gift photos, the search pill and one red.
// Mermaid diagrams are inlined from the SVGs in docs/diagrams (made by
// scripts/browser/render_diagrams.py); code is highlighted at build time, so
// pages ship almost no JavaScript.
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, normalize, posix } from "node:path";
import { Marked, type Tokens } from "marked";
import { createHighlighter, type ThemeRegistration } from "shiki";
import { parse as parseYaml } from "yaml";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Wordmark } from "../src/art/Art.tsx";
import { Icon } from "../src/components/Icon.tsx";
import type { IconName } from "../src/lib/icons.ts";

const REPO = "https://github.com/harshbhx/know-it-elf";
const SITE = "https://elf.byharsh.cv";
const OUT = "dist/docs";
const BASE = "/docs";

interface Page {
  slug: string;
  file: string;
  title: string;
  group: string;
  /** A gift from the deck whose photo stands for the page. */
  photo: string;
  icon: IconName;
  blurb: string;
}

const PAGES: Page[] = [
  { slug: "", file: "README.md", title: "Overview", group: "Start here", photo: "w05", icon: "gift", blurb: "What Know-It-Elf is, how a round works and how to run it." },
  { slug: "game-design", file: "docs/GAME-DESIGN.md", title: "Game design", group: "The game", photo: "w10", icon: "sparkle", blurb: "Rules, scoring, the elves, solo mode, awards and wish cards." },
  { slug: "design-system", file: "DESIGN.md", title: "Design system", group: "The game", photo: "w12", icon: "checklist", blurb: "Airbnb's system, made ours: a white canvas, photo-first cards, one red, tokens, type and motion." },
  { slug: "architecture", file: "docs/ARCHITECTURE.md", title: "Architecture", group: "Engineering", photo: "p24", icon: "server", blurb: "Netlify Server, the WebSocket protocol, restarts, Blobs and the AI." },
  { slug: "decisions", file: "docs/DECISIONS.md", title: "Decisions", group: "Engineering", photo: "w02", icon: "info", blurb: "The choices that shaped the game, and what each one cost." },
  { slug: "edge-cases", file: "docs/EDGE-CASES.md", title: "Edge cases", group: "Engineering", photo: "p12", icon: "warning", blurb: "Everything that can go wrong at a party, and what happens." },
  { slug: "testing", file: "docs/TESTING.md", title: "Testing", group: "Engineering", photo: "w13", icon: "success", blurb: "Unit, end-to-end, browser tours and chaos checks." },
  { slug: "security", file: "docs/SECURITY-REVIEW.md", title: "Security review", group: "Engineering", photo: "s13", icon: "lock", blurb: "How we attacked the game, what got through, and the fixes." },
  { slug: "deploy", file: "docs/DEPLOY.md", title: "Deploy", group: "Running it", photo: "v11", icon: "restart", blurb: "Netlify setup, the custom domain and what to do during judging." },
  { slug: "accessibility", file: "docs/ACCESSIBILITY.md", title: "Accessibility", group: "Running it", photo: "c03", icon: "hold", blurb: "Who can play, what is checked on every push, and the gaps we know about." },
  { slug: "privacy", file: "docs/PRIVACY.md", title: "Privacy", group: "Running it", photo: "e07", icon: "lock", blurb: "What we keep, for how long, and what the AI sees." },
  { slug: "contributing", file: "AGENTS.md", title: "Contributing", group: "Running it", photo: "s01", icon: "checklist", blurb: "Commands, rules and invariants for people and coding agents." },
];

const urlFor = (slug: string) => (slug ? `${BASE}/${slug}/` : `${BASE}/`);
const svg = (el: React.ReactElement) => renderToStaticMarkup(el);
const icon = (name: IconName, size = 18) => svg(React.createElement(Icon, { name, size }));
const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** HTML without its tags. Repeats until nothing changes, so "<scr<b>ipt>" can't turn into a tag. */
function stripTags(html: string, gap = ""): string {
  let text = html;
  let previous: string;
  do {
    previous = text;
    text = text.replace(/<[^>]*>/g, gap);
  } while (text !== previous);
  return text;
}

/** Links to the game's own site aren't external, whatever follows the host. */
function isOwnSite(href: string): boolean {
  try {
    return new URL(href).origin === new URL(SITE).origin;
  } catch {
    return false;
  }
}

/** GitHub's heading slugs, so links like ARCHITECTURE.md#restarts keep working. */
function slugify(text: string): string {
  return stripTags(text.toLowerCase())
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s/g, "-");
}

// ── Code highlighting ───────────────────────────────────────────────────
// A light theme on surface-soft, in the system's own inks: Ribbon for keywords,
// Tinsel green for strings, muted for comments.
const THEME: ThemeRegistration = {
  name: "know-it-elf-light",
  type: "light",
  colors: { "editor.background": "#F7F7F7", "editor.foreground": "#222222" },
  tokenColors: [
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: "#6A6A6A", fontStyle: "italic" } },
    { scope: ["keyword", "storage", "storage.type", "keyword.control", "keyword.operator.new", "constant.language"], settings: { foreground: "#C4122F" } },
    { scope: ["string", "string.quoted", "string.template", "markup.inline.raw"], settings: { foreground: "#075A3E" } },
    { scope: ["constant.numeric", "constant.other", "support.constant"], settings: { foreground: "#7B0051" } },
    { scope: ["entity.name.function", "support.function", "meta.function-call"], settings: { foreground: "#222222", fontStyle: "bold" } },
    { scope: ["entity.name.type", "entity.name.class", "support.type", "support.class", "entity.other.inherited-class"], settings: { foreground: "#3B5BDB" } },
    { scope: ["entity.name.tag", "punctuation.definition.tag"], settings: { foreground: "#C13515" } },
    { scope: ["entity.other.attribute-name", "support.type.property-name", "meta.object-literal.key"], settings: { foreground: "#007A87" } },
    { scope: ["variable", "variable.other", "meta.definition.variable"], settings: { foreground: "#222222" } },
    { scope: ["punctuation", "meta.brace", "keyword.operator"], settings: { foreground: "#6A6A6A" } },
    { scope: ["markup.heading", "entity.name.section"], settings: { foreground: "#C4122F", fontStyle: "bold" } },
    { scope: ["variable.parameter"], settings: { foreground: "#3F3F3F" } },
  ],
};
const LANGS = ["ts", "tsx", "js", "bash", "json", "toml", "yaml", "css", "html", "markdown", "python"] as const;
const highlighter = await createHighlighter({ themes: [THEME], langs: [...LANGS] });

function highlight(code: string, lang: string): string {
  const alias: Record<string, string> = { sh: "bash", shell: "bash", typescript: "ts", md: "markdown", py: "python" };
  const name = alias[lang] ?? lang;
  const known = (LANGS as readonly string[]).includes(name);
  return highlighter.codeToHtml(code, { lang: known ? name : "text", theme: THEME.name! });
}

// ── Diagrams ────────────────────────────────────────────────────────────
const diagramId = (source: string) => createHash("sha1").update(source.trim()).digest("hex").slice(0, 10);
const DIAGRAM_KIND: Record<string, string> = { flowchart: "Flowchart", stateDiagram: "State diagram", "stateDiagram-v2": "State diagram", sequenceDiagram: "Sequence diagram" };
const missingDiagrams: string[] = [];
function diagram(source: string, near: string): string {
  const id = diagramId(source);
  const file = `docs/diagrams/${id}.svg`;
  const kind = DIAGRAM_KIND[source.trim().split(/\s/)[0] ?? ""] ?? "Diagram";
  if (!existsSync(file)) {
    missingDiagrams.push(`${near} (${id})`);
    return `<pre class="diagram-missing"><code>${escapeHtml(source)}</code></pre>`;
  }
  const markup = readFileSync(file, "utf8").replace(/^<svg /, `<svg role="img" aria-label="${kind}: ${escapeHtml(near)}" `);
  return `<figure class="diagram">${markup}</figure>`;
}

// ── Callouts (GitHub alert syntax) ──────────────────────────────────────
const CALLOUTS: Record<string, { title: string; icon: IconName }> = {
  NOTE: { title: "Note", icon: "info" },
  TIP: { title: "Tip", icon: "sparkle" },
  IMPORTANT: { title: "Important", icon: "seal" },
  WARNING: { title: "Warning", icon: "warning" },
  CAUTION: { title: "Caution", icon: "warning" },
};
function callouts(markdown: string): string {
  return markdown.replace(/^> \[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\n((?:>.*\n?)*)/gm, (_m, kind: string, body: string) => {
    const c = CALLOUTS[kind]!;
    const inner = body.replace(/^> ?/gm, "");
    return `<div class="callout ${kind.toLowerCase()}"><p class="callout-title">${icon(c.icon)} ${c.title}</p>\n\n${inner}\n</div>\n`;
  });
}

// ── Links ───────────────────────────────────────────────────────────────
const bySource = new Map(PAGES.map((p) => [p.file, p]));
function rewriteHref(href: string, from: string): string {
  if (/^(https?:|mailto:|#)/.test(href)) return href;
  const [path, hash] = href.split("#") as [string, string | undefined];
  const resolved = normalize(join(dirname(from), path)).split("\\").join("/");
  const page = bySource.get(resolved);
  if (page) return `${urlFor(page.slug)}${hash ? `#${hash}` : ""}`;
  if (resolved.startsWith("docs/images/")) return `${BASE}/images/${posix.basename(resolved)}`;
  return `${REPO}/blob/main/${resolved}${hash ? `#${hash}` : ""}`;
}

// ── Markdown → HTML ─────────────────────────────────────────────────────
interface Heading {
  depth: number;
  text: string;
  id: string;
}
interface Rendered {
  html: string;
  headings: Heading[];
  title: string;
  description: string;
  sections: { heading: string; id: string; text: string }[];
}

async function render(page: Page): Promise<Rendered> {
  let source = readFileSync(page.file, "utf8");
  source = source.replace(/^---\n[\s\S]*?\n---\n/, ""); // DESIGN.md front matter
  const titleMatch = source.match(/^# (.+)$/m);
  const title = page.slug === "" ? "Know-It-Elf docs" : (titleMatch?.[1] ?? page.title);
  source = source.replace(/^# .+\n/m, ""); // the page head renders the title
  if (page.slug === "") {
    source = source.replace(/^<p align="center">[\s\S]*?<\/p>\n+/, ""); // GitHub's banner; the docs home has its own hero
    source = source.replace(/^\*\*Play it:[\s\S]*?\n\n/m, ""); // the hero has these links
    source = source.replace(/^\[!\[.*\n+/gm, ""); // GitHub's badges come from other hosts, which the site's CSP blocks
  }
  // The README's film GIFs are for GitHub; on the site they'd cost bandwidth for pictures the docs don't need.
  source = source.replace(/<!-- github-only -->[\s\S]*?<!-- \/github-only -->\n*/g, "");
  source = callouts(source);

  const headings: Heading[] = [];
  const used = new Map<string, number>();
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, token: Tokens.Heading) {
        const inner = this.parser.parseInline(token.tokens);
        let id = slugify(token.text);
        const n = used.get(id) ?? 0;
        used.set(id, n + 1);
        if (n > 0) id = `${id}-${n}`;
        if (token.depth <= 3) headings.push({ depth: token.depth, text: stripTags(inner), id });
        return `<h${token.depth} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true" tabindex="-1">#</a>${inner}</h${token.depth}>\n`;
      },
      code(token: Tokens.Code) {
        const lang = (token.lang ?? "").split(/\s/)[0] ?? "";
        if (lang === "mermaid") return diagram(token.text, `${page.title}`);
        const label = lang && lang !== "text" ? `<span class="code-lang">${escapeHtml(lang)}</span>` : "";
        return `<div class="code">${label}<button class="copy" type="button" aria-label="Copy code">${icon("copy", 16)}<span>Copy</span></button>${highlight(token.text, lang)}</div>\n`;
      },
      link(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, token: Tokens.Link) {
        const href = rewriteHref(token.href, page.file);
        const external = /^https?:/.test(href) && !isOwnSite(href);
        const inner = this.parser.parseInline(token.tokens);
        return `<a href="${escapeHtml(href)}"${external ? ' rel="noopener"' : ""}>${inner}${external ? `<span class="ext">${icon("external", 13)}</span>` : ""}</a>`;
      },
      image(token: Tokens.Image) {
        const src = rewriteHref(token.href, page.file);
        return `<img src="${escapeHtml(src)}" alt="${escapeHtml(token.text)}" loading="lazy" decoding="async">`;
      },
      table(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, token: Tokens.Table) {
        const cell = (c: Tokens.TableCell, tag: "th" | "td", i: number) => {
          const align = token.align[i];
          return `<${tag}${align ? ` style="text-align:${align}"` : ""}>${this.parser.parseInline(c.tokens)}</${tag}>`;
        };
        const head = `<tr>${token.header.map((c, i) => cell(c, "th", i)).join("")}</tr>`;
        const body = token.rows.map((r) => `<tr>${r.map((c, i) => cell(c, "td", i)).join("")}</tr>`).join("\n");
        return `<div class="table"><table><thead>${head}</thead><tbody>${body}</tbody></table></div>\n`;
      },
    },
  });
  let html = await marked.parse(source);
  html = html.replace(/<h2 id="contents">[\s\S]*?<\/h2>\s*<ul>[\s\S]*?<\/ul>\s*/, "");
  const contents = headings.findIndex((h) => h.id === "contents");
  if (contents >= 0) headings.splice(contents, 1);
  html = html.replace(/<p><img ([^>]+)><\/p>/g, '<figure class="shot"><img $1></figure>');
  // Raw HTML in the Markdown (like the README's side-by-side screenshots) needs its paths fixed too.
  html = html.replace(/(<img[^>]*\ssrc=")(?!https?:|\/)([^"]+)"/g, (_m, pre: string, src: string) => `${pre}${rewriteHref(src, page.file)}" loading="lazy"`);

  // Plain text per section, for search.
  const sections: Rendered["sections"] = [];
  const parts = html.split(/<h[23] id="/);
  const intro = parts.shift() ?? "";
  sections.push({ heading: page.title, id: "", text: plain(intro).slice(0, 280) });
  for (const part of parts) {
    const id = part.slice(0, part.indexOf('"'));
    const head = part.slice(part.indexOf("</a>") + 4, part.search(/<\/h[23]>/));
    sections.push({ heading: plain(head), id, text: plain(part.slice(part.search(/<\/h[23]>/))).slice(0, 280) });
  }
  const description = plain(intro).slice(0, 180) || page.blurb;
  return { html, headings, title, description, sections };
}

function plain(html: string): string {
  // &amp; is decoded last, so "&amp;lt;" stays "&lt;" instead of becoming "<".
  return stripTags(html.replace(/<svg[\s\S]*?<\/svg>/g, " "), " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

// ── Design system extras: a token gallery from DESIGN.md's front matter ──
function tokenGallery(): string {
  const fm = readFileSync("DESIGN.md", "utf8").match(/^---\n([\s\S]*?)\n---\n/)![1]!;
  const d = parseYaml(fm) as {
    colors: Record<string, string>;
    typography: Record<string, { fontFamily: string; fontSize: string; fontWeight: number; lineHeight: number }>;
    rounded: Record<string, string>;
    spacing: Record<string, string>;
  };
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const swatches = Object.entries(d.colors)
    .map(([name, hex]) => {
      const onDark = lum(hex) < 0.3;
      return `<li class="swatch"><span class="chip-color" style="background:${hex};color:${onDark ? "#FFFFFF" : "#222222"}">Aa</span><span class="sw-name">${name}</span><code>${hex}</code></li>`;
    })
    .join("");
  const type = Object.entries(d.typography)
    .map(([name, t]) => `<li><span class="ts-sample" style="font-family:var(--font-${name});font-size:min(${t.fontSize},2.4rem);font-weight:${t.fontWeight};line-height:${t.lineHeight}">${name === "score-display" ? "VHXC 29" : name.startsWith("display") ? "Find out who really knows you" : name === "code" ? "sha256(e02:7f3a9c51)" : name.startsWith("button") ? "Lock in my ranking" : "Pottery class for two"}</span><span class="ts-meta"><b>${name}</b>: ${t.fontSize}, weight ${t.fontWeight}, line height ${t.lineHeight}</span></li>`)
    .join("");
  const radii = Object.entries(d.rounded)
    .map(([name, v]) => `<li><span class="rd" style="border-radius:${v === "9999px" ? "999px" : v}"></span><b>${name}</b> <code>${v}</code></li>`)
    .join("");
  const spacing = Object.entries(d.spacing)
    .sort((a, b) => parseFloat(a[1]) - parseFloat(b[1]))
    .map(([name, v]) => `<li><span class="sp" style="width:${v}"></span><b>${name}</b> <code>${v}</code></li>`)
    .join("");
  return `<section class="gallery" aria-label="Tokens at a glance">
<h2 id="tokens-at-a-glance"><a class="anchor" href="#tokens-at-a-glance" aria-hidden="true" tabindex="-1">#</a>Tokens at a glance</h2>
<p>Generated from the front matter of <code>DESIGN.md</code>, the same source as <code>src/styles/tokens.css</code>.</p>
<h3>Color</h3><ul class="swatches">${swatches}</ul>
<h3>Type</h3><ul class="type-scale">${type}</ul>
<div class="gallery-row"><div><h3>Radius</h3><ul class="radii">${radii}</ul></div><div><h3>Spacing</h3><ul class="spacing">${spacing}</ul></div></div>
</section>`;
}

// ── Layout ──────────────────────────────────────────────────────────────
function sidebar(current: Page): string {
  const groups = [...new Set(PAGES.map((p) => p.group))];
  return groups
    .map(
      (g) =>
        `<p class="ds-group">${g}</p><ul>${PAGES.filter((p) => p.group === g)
          .map((p) => `<li><a href="${urlFor(p.slug)}"${p === current ? ' aria-current="page"' : ""}>${icon(p.icon, 17)}<span>${p.title}</span></a></li>`)
          .join("")}</ul>`,
    )
    .join("");
}

function toc(headings: Heading[]): string {
  const items = headings.filter((h) => h.depth === 2 || h.depth === 3);
  if (items.length < 2) return "";
  return `<aside class="toc" aria-label="On this page"><p class="toc-title">On this page</p><ul>${items
    .map((h) => `<li class="d${h.depth}"><a href="#${h.id}">${h.text}</a></li>`)
    .join("")}</ul></aside>`;
}

const photo = (id: string, size = 480) => `/gifts/${id}-${size}.webp`;

function hero(): string {
  const items = PAGES.filter((p) => p.slug)
    .map(
      (p) =>
        `<li><a href="${urlFor(p.slug)}"><span class="photo"><img src="${photo(p.photo)}" alt="" loading="lazy" decoding="async" width="480" height="480"></span><b>${p.title}</b><span class="blurb">${p.blurb}</span></a></li>`,
    )
    .join("");
  const mosaic = ["e02", "t07", "w08", "c10", "v01", "e11"].map((id) => `<img src="${photo(id)}" alt="" width="480" height="480">`).join("");
  return `<section class="hero">
<div class="hero-copy"><h1>Know-It-Elf docs</h1>
<p class="lead">A holiday party game where you secretly rank the gifts you'd actually want, and your friends and an AI elf try to guess them. Here's how it plays, how it's built on Netlify Server, and how it stays up at a real party.</p>
<p class="hero-cta"><a class="btn-primary" href="/">Play the game</a><a class="btn-outline" href="${urlFor("architecture")}">${icon("server", 18)} Read the architecture</a></p></div>
<div class="hero-art" aria-hidden="true">${mosaic}</div>
</section>
<h2 class="index-title">Every page</h2>
<ul class="index" aria-label="All pages">${items}</ul>`;
}

function layout(page: Page, r: Rendered, prev?: Page, next?: Page): string {
  const isHome = page.slug === "";
  const head = isHome
    ? hero()
    : `<header class="page-head"><img class="page-photo" src="${photo(page.photo)}" alt="" width="64" height="64"><div><p class="page-group">${escapeHtml(page.group)}</p><h1>${escapeHtml(r.title)}</h1></div></header>`;
  const pn = `<nav class="pn" aria-label="Previous and next">${prev ? `<a class="pn-prev" href="${urlFor(prev.slug)}"><span>Previous</span><b>${prev.title}</b></a>` : "<span></span>"}${next ? `<a class="pn-next" href="${urlFor(next.slug)}"><span>Next</span><b>${next.title}</b></a>` : "<span></span>"}</nav>`;
  const extra = page.slug === "design-system" ? tokenGallery() : "";
  const pageTitle = isHome ? "Know-It-Elf docs" : `${r.title}, Know-It-Elf docs`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escapeHtml(pageTitle)}</title>
<meta name="description" content="${escapeHtml(page.blurb)}">
<meta name="theme-color" content="#FFFFFF">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="canonical" href="${SITE}${urlFor(page.slug)}">
<meta property="og:title" content="${escapeHtml(pageTitle)}">
<meta property="og:description" content="${escapeHtml(page.blurb)}">
<meta property="og:image" content="${SITE}/og.png">
<meta property="og:url" content="${SITE}${urlFor(page.slug)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="${BASE}/fonts/figtree-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${BASE}/docs.css">
<script src="${BASE}/docs.js" defer></script>
</head>
<body${isHome ? ' class="home"' : ""}>
<a class="skip" href="#content">Skip to content</a>
<header class="dh">
  <button class="menu" type="button" aria-label="Open the docs menu" aria-controls="sidebar" aria-expanded="false">${icon("menu", 22)}</button>
  <a class="brand" href="${BASE}/">${svg(React.createElement(Wordmark))}<span class="badge">Docs</span></a>
  <div class="search" role="search">
    <label class="sr-only" for="q">Search the docs</label>
    <span class="search-icon">${icon("search", 18)}</span>
    <input id="q" type="search" role="combobox" placeholder="Search the docs" autocomplete="off" spellcheck="false" aria-autocomplete="list" aria-haspopup="listbox" aria-controls="results" aria-expanded="false">
    <kbd>/</kbd>
    <ul id="results" class="results" role="listbox" hidden></ul>
  </div>
  <nav class="dh-links" aria-label="Site"><a class="gh" href="${REPO}" aria-label="Source on GitHub"><span>GitHub</span></a><a class="play" href="/">Play the game</a></nav>
</header>
<div class="dl">
  <nav id="sidebar" class="ds" aria-label="Docs">${sidebar(page)}</nav>
  <main id="content" class="da">
    ${head}
    <article class="prose">
${extra}${r.html}
    </article>
    <p class="edit"><a href="${REPO}/blob/main/${page.file}">${icon("external", 14)} Edit this page on GitHub</a></p>
    ${pn}
  </main>
  ${toc(r.headings)}
</div>
<footer class="df"><div class="df-inner"><p>© 2026 Harsh Bhanushali. Made for Netlify Unwrapped 2026. MIT licence.</p><ul aria-label="More"><li><a href="/">Play</a></li><li><a href="/how">How it's built</a></li><li><a href="/how#photos">Photo credits</a></li><li><a href="${REPO}">Source</a></li></ul></div></footer>
</body>
</html>
`;
}

// ── Build ───────────────────────────────────────────────────────────────
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const index: { title: string; heading: string; url: string; text: string }[] = [];
for (const [i, page] of PAGES.entries()) {
  const r = await render(page);
  const html = layout(page, r, PAGES[i - 1], PAGES[i + 1]);
  const dir = page.slug ? join(OUT, page.slug) : OUT;
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
  for (const s of r.sections) {
    index.push({ title: page.title, heading: s.heading, url: `${urlFor(page.slug)}${s.id ? `#${s.id}` : ""}`, text: s.text });
  }
}
writeFileSync(join(OUT, "search.json"), JSON.stringify(index));

// Styles: the generated tokens first, then the docs layer.
writeFileSync(join(OUT, "docs.css"), `${readFileSync("src/styles/tokens.css", "utf8")}\n${readFileSync("docs-site/docs.css", "utf8")}`);
copyFileSync("docs-site/docs.js", join(OUT, "docs.js"));
cpSync("docs/images", join(OUT, "images"), { recursive: true, filter: (src) => !/[\\/]readme([\\/]|$)/.test(src) });
mkdirSync(join(OUT, "fonts"), { recursive: true });
for (const [pkg, file] of [
  ["@fontsource-variable/figtree", "figtree-latin-wght-normal.woff2"],
  ["@fontsource/jetbrains-mono", "jetbrains-mono-latin-500-normal.woff2"],
] as const) {
  copyFileSync(`node_modules/${pkg}/files/${file}`, join(OUT, "fonts", file));
}

if (missingDiagrams.length > 0) {
  console.warn(`docs: ${missingDiagrams.length} diagram(s) not rendered yet: ${missingDiagrams.join(", ")}. Run scripts/browser/render_diagrams.py.`);
  if (process.argv.includes("--strict")) process.exit(1);
}
console.log(`docs: wrote ${PAGES.length} pages and ${index.length} search entries to ${OUT}`);
