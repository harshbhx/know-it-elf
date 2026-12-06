// Writes public/favicon.svg from the same Logo the app draws: a white gift
// circled in red marker on the fir table, with the token colours baked in
// (a favicon can't read CSS variables). Then run
// scripts/browser/brand_assets.py for apple-touch-icon.png and og.png.
//   npx tsx scripts/brand.ts
import { readFileSync, writeFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { parse } from "yaml";
import { Logo } from "../src/art/Art.tsx";

const fm = readFileSync("DESIGN.md", "utf8").match(/^---\n([\s\S]*?)\n---\n/)![1]!;
const c = (parse(fm) as { colors: Record<string, string> }).colors;

const inner = renderToStaticMarkup(React.createElement(Logo, { size: 64 }))
  .replace(/^<svg[^>]*>/, "")
  .replace(/<\/svg>$/, "");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><style>.logo-page{fill:none}.logo-ink{fill:${c.page}}.logo-ribbon{fill:${c.fir}}.logo-loop{fill:none;stroke:${c.marker};stroke-width:4.2;stroke-linecap:round}</style><rect width="64" height="64" rx="14" fill="${c.fir}"/><g transform="translate(1.6 0.2) scale(0.95)">${inner}</g></svg>\n`;
writeFileSync("public/favicon.svg", svg);
console.log(`Wrote public/favicon.svg (${svg.length} bytes)`);
