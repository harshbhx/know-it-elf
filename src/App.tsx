import { lazy, Suspense, useEffect } from "react";
import { useRoute, onLinkClick } from "./lib/router.ts";
import { Landing } from "./screens/Landing.tsx";
import { GiftTile, Shell } from "./components/ui.tsx";
import { CoalMark } from "./components/Marks.tsx";

// Only the landing page ships in the first bundle; every other screen loads
// when you go to it, so a phone opening the site downloads as little as possible.
const Solo = lazy(() => import("./screens/Solo.tsx").then((m) => ({ default: m.Solo })));
const Host = lazy(() => import("./screens/Host.tsx").then((m) => ({ default: m.Host })));
const Join = lazy(() => import("./screens/Join.tsx").then((m) => ({ default: m.Join })));
const CardPage = lazy(() => import("./screens/Card.tsx").then((m) => ({ default: m.CardPage })));
const How = lazy(() => import("./screens/How.tsx").then((m) => ({ default: m.How })));

const TITLES: Record<string, string> = {
  landing: "Know-It-Elf: find out who really knows you",
  solo: "Solo game, Know-It-Elf",
  host: "Host a party, Know-It-Elf",
  join: "Join a party, Know-It-Elf",
  card: "Wish card, Know-It-Elf",
  how: "How it's built, Know-It-Elf",
  missing: "Page not found, Know-It-Elf",
};

function Loading() {
  return <div className="loading" role="status" aria-label="Loading" />;
}

export function App() {
  const route = useRoute();
  useEffect(() => {
    document.title = TITLES[route.name] ?? TITLES.landing!;
  }, [route.name]);

  switch (route.name) {
    case "landing":
      return <Landing />;
    case "solo":
      return (
        <Suspense fallback={<Loading />}>
          <Solo />
        </Suspense>
      );
    case "host":
      return (
        <Suspense fallback={<Loading />}>
          <Host key={route.code ?? "new"} code={route.code} />
        </Suspense>
      );
    case "join":
      return (
        <Suspense fallback={<Loading />}>
          <Join key={route.code ?? "none"} code={route.code} />
        </Suspense>
      );
    case "card":
      return (
        <Suspense fallback={<Loading />}>
          <CardPage token={route.token} />
        </Suspense>
      );
    case "how":
      return (
        <Suspense fallback={<Loading />}>
          <How />
        </Suspense>
      );
    default:
      return (
        <Shell>
          <section className="missing">
            <div aria-hidden="true">
              <GiftTile card={{ id: "w05", name: "This page", slot: "wildcard", icon: "Book", tags: [] }} letter="?" coal note="marked as coal" marks={<CoalMark />} />
            </div>
            <div>
              <h1>This page isn't in the catalog</h1>
              <p className="dim">The link may be old or mistyped. Everything in the game starts from the front page.</p>
              <a className="btn btn-primary" href="/" onClick={onLinkClick}>
                Go to the front page
              </a>
            </div>
          </section>
        </Shell>
      );
  }
}
