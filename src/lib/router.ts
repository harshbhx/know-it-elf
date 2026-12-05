import { useEffect, useState } from "react";

export type Route =
  | { name: "landing" }
  | { name: "solo" }
  | { name: "host"; code?: string }
  | { name: "join"; code?: string }
  | { name: "card"; token: string }
  | { name: "how" }
  | { name: "missing" };

export function parse(pathname: string): Route {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/") return { name: "landing" };
  if (path === "/solo") return { name: "solo" };
  if (path === "/how") return { name: "how" };
  if (path === "/join") return { name: "join" };
  let m = path.match(/^\/join\/([A-Za-z]{4,6})$/);
  if (m) return { name: "join", code: m[1]!.toUpperCase() };
  if (path === "/host") return { name: "host" };
  m = path.match(/^\/host\/([A-Za-z]{4,6})$/);
  if (m) return { name: "host", code: m[1]!.toUpperCase() };
  m = path.match(/^\/card\/([A-Za-z0-9_-]{22})$/);
  if (m) return { name: "card", token: m[1]! };
  return { name: "missing" };
}

export function navigate(to: string, replace = false): void {
  if (replace) history.replaceState(null, "", to);
  else history.pushState(null, "", to);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo({ top: 0 });
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parse(location.pathname));
  useEffect(() => {
    const onPop = () => setRoute(parse(location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  return route;
}

/** Intercepts clicks on internal links so the app doesn't reload. */
export function onLinkClick(event: React.MouseEvent<HTMLAnchorElement>): void {
  const href = event.currentTarget.getAttribute("href");
  if (!href || !href.startsWith("/") || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  navigate(href);
}
