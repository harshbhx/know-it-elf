// Runs after `vite build`. Netlify serves dist/404.html for any path that no
// file, rewrite or the game server claims, so it gets a copy of the app: the
// router shows the "Lost in the workshop" page, with a real 404 status.
import { copyFileSync } from "node:fs";

copyFileSync("dist/index.html", "dist/404.html");
console.log("postbuild: wrote dist/404.html");
