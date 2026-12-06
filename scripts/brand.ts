// Writes public/favicon.svg from the same Logo the app draws: a white gift box
// wearing an elf hat on a Ribbon-red tile, with the token colours baked in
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

const inner = renderToStaticMarkup(React.createElement(Logo, { size: 32 }))
  .replace(/^<svg[^>]*>/, "")
  .replace(/<\/svg>$/, "");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><style>.logo-tile{fill:${c.primary}}.logo-gift{fill:${c.canvas}}</style>${inner}</svg>\n`;
writeFileSync("public/favicon.svg", svg);
console.log(`Wrote public/favicon.svg (${svg.length} bytes)`);
