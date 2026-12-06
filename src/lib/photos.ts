import { TONES } from "./photos.generated.ts";

// Every gift has a real photo (see "Photography" in DESIGN.md): two square
// WebP sizes in public/gifts/, plus the photo's average colour so a card shows
// its tone while the photo loads. Credits live in data/photos.json.

export interface GiftPhoto {
  src: string;
  srcSet: string;
  tone: string;
}

export function giftPhoto(id: string): GiftPhoto | undefined {
  const tone = TONES[id];
  if (!tone) return undefined;
  return { src: `/gifts/${id}-480.webp`, srcSet: `/gifts/${id}-480.webp 480w, /gifts/${id}-960.webp 960w`, tone };
}

/** Photos for the landing page and the round explainer, in public/photos/. */
export function scenePhoto(name: string, widths: number[] = [640, 1280]) {
  return {
    src: `/photos/${name}-${widths[0]}.webp`,
    srcSet: widths.map((w) => `/photos/${name}-${w}.webp ${w}w`).join(", "),
  };
}
