// Know-It-Elf docs: search, copy buttons, the mobile menu and the "On this page" rail.
// Plain JavaScript, no framework; everything degrades to plain links without it.
(() => {
  "use strict";

  // ── Search ───────────────────────────────────────────────────────
  const input = document.getElementById("q");
  const list = document.getElementById("results");
  let index = null;
  let selected = -1;

  const load = () =>
    (index ??= fetch("/docs/search.json")
      .then((r) => r.json())
      .catch(() => []));

  const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const mark = (text, words) => {
    let out = escapeHtml(text);
    for (const w of words) out = out.replace(new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"), "<mark>$1</mark>");
    return out;
  };
  const snippet = (text, words) => {
    const lower = text.toLowerCase();
    const at = Math.max(0, Math.min(...words.map((w) => lower.indexOf(w)).filter((i) => i >= 0), text.length) - 40);
    return (at > 0 ? "…" : "") + text.slice(at, at + 150) + (text.length > at + 150 ? "…" : "");
  };

  function close() {
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    selected = -1;
  }

  function select(i) {
    const items = [...list.querySelectorAll("li[role=option]")];
    if (items.length === 0) return;
    selected = (i + items.length) % items.length;
    items.forEach((li, n) => li.setAttribute("aria-selected", String(n === selected)));
    input.setAttribute("aria-activedescendant", items[selected].id);
    items[selected].scrollIntoView({ block: "nearest" });
  }

  async function search() {
    const q = input.value.trim().toLowerCase();
    if (q.length < 2) return close();
    const words = q.split(/\s+/).filter(Boolean);
    const entries = await load();
    const scored = [];
    for (const e of entries) {
      const head = `${e.title} ${e.heading}`.toLowerCase();
      const body = e.text.toLowerCase();
      if (!words.every((w) => head.includes(w) || body.includes(w))) continue;
      let score = 0;
      for (const w of words) score += head.includes(w) ? 10 : 1;
      if (e.heading.toLowerCase().startsWith(words[0])) score += 5;
      scored.push([score, e]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    const top = scored.slice(0, 8).map(([, e]) => e);
    list.innerHTML = top.length
      ? top
          .map(
            (e, i) =>
              `<li role="option" id="r${i}" aria-selected="false"><a href="${e.url}"><span class="r-page">${escapeHtml(e.title)}</span><span class="r-head">${mark(e.heading, words)}</span><span class="r-text">${mark(snippet(e.text, words), words)}</span></a></li>`,
          )
          .join("")
      : `<li class="empty">Nothing found for “${escapeHtml(q)}”. Holly is still looking.</li>`;
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
    selected = -1;
  }

  if (input && list) {
    input.addEventListener("focus", load, { once: true });
    input.addEventListener("input", search);
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); select(selected + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); select(selected - 1); }
      else if (e.key === "Enter" && selected >= 0) {
        e.preventDefault();
        list.querySelectorAll("li[role=option] a")[selected]?.click();
      } else if (e.key === "Escape") { close(); input.blur(); }
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".search")) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && document.activeElement !== input && !/input|textarea/i.test(document.activeElement?.tagName ?? "")) {
        e.preventDefault();
        input.focus();
      }
    });
  }

  // ── Copy buttons ─────────────────────────────────────────────────
  document.addEventListener("click", async (e) => {
    const button = e.target.closest(".copy");
    if (!button) return;
    const code = button.parentElement.querySelector("pre")?.innerText ?? "";
    try {
      await navigator.clipboard.writeText(code.replace(/\n$/, ""));
      const label = button.querySelector("span");
      button.classList.add("done");
      if (label) label.textContent = "Copied";
      setTimeout(() => {
        button.classList.remove("done");
        if (label) label.textContent = "Copy";
      }, 1600);
    } catch {
      // Clipboard blocked: select the text instead.
      const range = document.createRange();
      range.selectNodeContents(button.parentElement.querySelector("pre"));
      getSelection()?.removeAllRanges();
      getSelection()?.addRange(range);
    }
  });

  // ── Diagrams: expand to the full window ──────────────────────────
  for (const fig of document.querySelectorAll("figure.diagram")) {
    fig.tabIndex = 0;
    fig.title = "Click to expand";
    const toggle = () => {
      const open = fig.classList.toggle("zoomed");
      document.body.classList.toggle("zooming", open);
      fig.title = open ? "Click or press Escape to close" : "Click to expand";
    };
    fig.addEventListener("click", toggle);
    fig.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      if (e.key === "Escape" && fig.classList.contains("zoomed")) toggle();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    document.querySelectorAll("figure.diagram.zoomed").forEach((f) => f.click());
  });

  // ── Mobile menu ──────────────────────────────────────────────────
  const menu = document.querySelector(".menu");
  menu?.addEventListener("click", () => {
    const open = document.body.classList.toggle("nav-open");
    menu.setAttribute("aria-expanded", String(open));
  });
  document.getElementById("sidebar")?.addEventListener("click", (e) => {
    if (e.target.closest("a")) document.body.classList.remove("nav-open");
  });

  // ── "On this page": highlight the section in view ────────────────
  const links = [...document.querySelectorAll(".toc a")];
  if (links.length && "IntersectionObserver" in window) {
    const byId = new Map(links.map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
    const visible = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) entry.isIntersecting ? visible.add(entry.target.id) : visible.delete(entry.target.id);
        const first = [...byId.keys()].find((id) => visible.has(id));
        if (first) links.forEach((a) => a.classList.toggle("active", a === byId.get(first)));
      },
      { rootMargin: "-70px 0px -65% 0px" },
    );
    for (const id of byId.keys()) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
  }
})();
