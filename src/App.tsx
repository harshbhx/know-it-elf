import { useEffect } from "react";
import { useRoute, onLinkClick } from "./lib/router.ts";
import { Landing } from "./screens/Landing.tsx";
import { Solo } from "./screens/Solo.tsx";
import { Host } from "./screens/Host.tsx";
import { Join } from "./screens/Join.tsx";
import { CardPage } from "./screens/Card.tsx";
import { How } from "./screens/How.tsx";
import { Shell } from "./components/ui.tsx";
import { ElfAvatar } from "./art/Art.tsx";

const TITLES: Record<string, string> = {
  landing: "Know-It-Elf: can your friends beat the elf at knowing you?",
  solo: "Solo game · Know-It-Elf",
  host: "Host a party · Know-It-Elf",
  join: "Join a party · Know-It-Elf",
  card: "Wish card · Know-It-Elf",
  how: "Under the hood · Know-It-Elf",
  missing: "Lost in the workshop · Know-It-Elf",
};

export function App() {
  const route = useRoute();
  useEffect(() => {
    document.title = TITLES[route.name] ?? TITLES.landing!;
  }, [route.name]);

  switch (route.name) {
    case "landing":
      return <Landing />;
    case "solo":
      return <Solo />;
    case "host":
      return <Host key={route.code ?? "new"} code={route.code} />;
    case "join":
      return <Join key={route.code ?? "none"} code={route.code} />;
    case "card":
      return <CardPage token={route.token} />;
    case "how":
      return <How />;
    default:
      return (
        <Shell>
          <div className="panel center" style={{ maxWidth: 520, margin: "40px auto" }}>
            <ElfAvatar kind="holly" size={84} />
            <h2>Lost in the workshop</h2>
            <p className="dim">This page wandered off. Holly is looking for it.</p>
            <a className="btn btn-primary" href="/" onClick={onLinkClick}>
              Back to the start
            </a>
          </div>
        </Shell>
      );
  }
}
