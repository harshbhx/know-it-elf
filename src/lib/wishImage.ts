// Draws a wish card as a 1080×1920 picture (the size of a phone story), so it
// can be shared in a chat or a story without sharing the private link.
// Everything comes from this site: the gift photos, the Figtree font and the
// colours in tokens.css, so the canvas is never tainted.
import type { WishCard } from "../../shared/types.ts";
import { ARCHETYPES } from "../../shared/elves.ts";
import { bandLabel } from "../../shared/deck.ts";
import { giftPhoto } from "./photos.ts";

const W = 1080;
const H = 1920;
const M = 64; // page margin
const FONT = '"Figtree Variable", "Figtree", system-ui, sans-serif';

function token(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

function loadImage(src: string): Promise<HTMLImageElement | undefined> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(undefined);
    img.src = src;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draws a photo cropped to fill the box, with rounded corners. */
function photo(ctx: CanvasRenderingContext2D, img: HTMLImageElement | undefined, tone: string, x: number, y: number, w: number, h: number, r: number): void {
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.fillStyle = tone;
  ctx.fillRect(x, y, w, h);
  if (img) {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const sw = w / scale;
    const sh = h / scale;
    ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
  }
  ctx.restore();
}

/** Splits text into at most `maxLines` lines that fit, with an ellipsis if it's cut. */
function lines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let line = "";
  for (let i = 0; i < words.length; i++) {
    const next = line ? `${line} ${words[i]}` : words[i]!;
    if (ctx.measureText(next).width <= maxWidth) {
      line = next;
      continue;
    }
    if (line) out.push(line);
    line = words[i]!;
    if (out.length === maxLines - 1) {
      // Last line: fit what's left, with an ellipsis if needed.
      let rest = words.slice(i).join(" ");
      if (ctx.measureText(rest).width > maxWidth) {
        while (rest.length > 1 && ctx.measureText(`${rest}…`).width > maxWidth) rest = rest.slice(0, -1);
        rest = `${rest.trimEnd()}…`;
      }
      out.push(rest);
      return out;
    }
  }
  if (line) out.push(line);
  return out;
}

function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, weight: number, color: string, maxWidth: number, maxLines = 1, leading = 1.15): number {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textBaseline = "alphabetic";
  const rows = lines(ctx, value, maxWidth, maxLines);
  rows.forEach((row, i) => ctx.fillText(row, x, y + i * size * leading));
  return rows.length * size * leading;
}

function badge(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, d: number, bg: string, fg: string, ring: string): void {
  ctx.beginPath();
  ctx.arc(x + d / 2, y + d / 2, d / 2 + 5, 0, Math.PI * 2);
  ctx.fillStyle = ring;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.font = `750 ${Math.round(d * 0.5)}px ${FONT}`;
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + d / 2, y + d / 2 + 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

/** The logo from Art.tsx (a 32-unit tile), drawn at `size` pixels. */
function logo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, tile: string, gift: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 32, size / 32);
  ctx.fillStyle = tile;
  roundRect(ctx, 0, 0, 32, 32, 8);
  ctx.fill();
  ctx.fillStyle = gift;
  ctx.fill(new Path2D("M12.4 12.2c.9-3.7 3.6-6.4 8.6-7.3-1.6 2.1-2 4.6-1.5 7.3z"));
  ctx.beginPath();
  ctx.arc(22.6, 4.9, 1.85, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, 6, 12.2, 20, 4.3, 1.4);
  ctx.fill();
  roundRect(ctx, 7.4, 17.3, 17.2, 9.2, 1.6);
  ctx.fill();
  ctx.fillStyle = tile;
  ctx.fillRect(15, 12.2, 2, 14.3);
  ctx.restore();
}

export async function drawWishImage(card: WishCard, host = typeof location !== "undefined" ? location.host : "elf.byharsh.cv"): Promise<Blob> {
  const c = {
    primary: token("--color-primary", "#E31C3F"),
    ink: token("--color-ink", "#222222"),
    muted: token("--color-muted", "#6A6A6A"),
    hairline: token("--color-hairline", "#DDDDDD"),
    canvas: token("--color-canvas", "#FFFFFF"),
    soft: token("--color-surface-soft", "#F7F7F7"),
    tinsel: token("--color-tinsel", "#0B7A55"),
    tinselDeep: token("--color-tinsel-deep", "#075A3E"),
    tinselSoft: token("--color-tinsel-soft", "#E7F4EE"),
  };
  if (typeof document !== "undefined" && document.fonts) {
    await Promise.allSettled([document.fonts.load(`700 80px ${FONT}`), document.fonts.load(`500 32px ${FONT}`)]);
  }
  const wants = [...card.wants].sort((a, b) => a.rank - b.rank).slice(0, 3);
  const nope = card.nopes[0];
  const sources = [
    ...wants.map((w, i) => ({ id: w.cardId, size: i === 0 ? 960 : 480 })),
    ...(nope ? [{ id: nope.cardId, size: 480 }] : []),
  ];
  const images = await Promise.all(sources.map((s) => (giftPhoto(s.id) ? loadImage(`/gifts/${s.id}-${s.size}.webp`) : Promise.resolve(undefined))));
  const imageFor = (id: string) => images[sources.findIndex((s) => s.id === id)];
  const toneFor = (id: string) => giftPhoto(id)?.tone ?? c.soft;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = c.canvas;
  ctx.fillRect(0, 0, W, H);

  // Header: the logo and wordmark on the left, where to play on the right.
  logo(ctx, M, 64, 72, c.primary, c.canvas);
  text(ctx, "Know-It-Elf", M + 92, 120, 44, 750, c.ink, 420);
  ctx.font = `500 30px ${FONT}`;
  const hostWidth = ctx.measureText(host).width;
  text(ctx, host, W - M - hostWidth, 116, 30, 500, c.muted, 420);

  // Title and meta. A long name takes two lines; the 1st photo shrinks to make room.
  let y = 252;
  y += text(ctx, `${card.name}'s wish card`, M, y, 84, 750, c.ink, W - M * 2, 2, 1.08);
  const arche = ARCHETYPES[card.archetype];
  text(ctx, `${bandLabel(card.currency, card.tier)} per gift. ${arche.title}.`, M, y + 6, 34, 500, c.muted, W - M * 2);
  y += 64;

  const rest = wants.slice(1);
  const ROW2 = rest.length ? 280 + 44 + 36 * 2 * 1.12 + 28 : 0; // photos, names, gap
  const COAL = nope ? 28 + 88 + 28 : 0;
  const ELF = 168;
  const FIRST_TEXT = 72 + 62 + 52;
  const firstH = Math.max(360, Math.min(560, H - M - ELF - COAL - ROW2 - FIRST_TEXT - y));

  // The 1st choice, big.
  const first = wants[0];
  if (first) {
    photo(ctx, imageFor(first.cardId), toneFor(first.cardId), M, y, W - M * 2, firstH, 32);
    badge(ctx, String(first.rank), M + 28, y + 28, 88, c.primary, c.canvas, c.canvas);
    y += firstH + 72;
    y += text(ctx, first.name, M, y, 54, 750, c.ink, W - M * 2, 1);
    text(ctx, first.of > 0 ? `${first.guessedBy} of ${first.of} guessers saw this coming` : "Ranked by me", M, y + 4, 32, 500, c.muted, W - M * 2);
    y += 52;
  }

  // The others, side by side.
  if (rest.length) {
    const gap = 32;
    const w = (W - M * 2 - gap) / 2;
    rest.forEach((want, i) => {
      const x = M + i * (w + gap);
      photo(ctx, imageFor(want.cardId), toneFor(want.cardId), x, y, w, 280, 28);
      badge(ctx, String(want.rank), x + 20, y + 20, 64, c.ink, c.canvas, c.canvas);
      text(ctx, want.name, x, y + 280 + 44, 36, 700, c.ink, w, 2, 1.12);
    });
    y += ROW2;
  }

  // The coal.
  if (nope) {
    ctx.strokeStyle = c.hairline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(M, y);
    ctx.lineTo(W - M, y);
    ctx.stroke();
    y += 28;
    photo(ctx, imageFor(nope.cardId), toneFor(nope.cardId), M, y, 88, 88, 18);
    text(ctx, "Please, not this", M + 116, y + 34, 28, 500, c.muted, W - M * 2 - 116);
    text(ctx, nope.name, M + 116, y + 76, 38, 700, c.ink, W - M * 2 - 116);
    y += 88 + 28;
  }

  // Tinsel's read, in Tinsel's green, at the bottom.
  const boxY = Math.max(y, H - M - ELF);
  ctx.fillStyle = c.tinselSoft;
  roundRect(ctx, M, boxY, W - M * 2, ELF, 32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(M + 64, boxY + 64, 32, 0, Math.PI * 2);
  ctx.fillStyle = c.tinsel;
  ctx.fill();
  // The elf hat from Marks.tsx, in the circle.
  ctx.save();
  ctx.translate(M + 64 - 21, boxY + 64 - 22);
  ctx.scale(1.8, 1.8);
  ctx.fillStyle = c.canvas;
  ctx.fill(new Path2D("M5.5 16.5C6.4 10.9 10 6.6 16.6 5.2c-1.7 3.2-1.9 7-1 11.3"));
  ctx.beginPath();
  ctx.arc(18.6, 4.6, 1.9, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, 3.5, 16.5, 14.5, 3.6, 1.8);
  ctx.fill();
  ctx.restore();
  text(ctx, "Tinsel's read", M + 124, boxY + 56, 28, 700, c.tinselDeep, W - M * 2 - 160);
  text(ctx, `“${card.elfRead}”`, M + 124, boxY + 100, 32, 500, c.ink, W - M * 2 - 160, 2, 1.25);

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("toBlob failed"))), "image/png"));
}

/** A file name like "maya-wish-card.png". */
export function wishImageName(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "my"}-wish-card.png`;
}
