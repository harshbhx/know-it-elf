import { useEffect, useState } from "react";
import { Television, DeviceMobile, Sparkle, ListChecks } from "@phosphor-icons/react";
import { ElfAvatar, GiftBox } from "../art/Art.tsx";
import { GiftIcon, RankBadge, Shell } from "../components/ui.tsx";
import { api, type Stats } from "../lib/api.ts";
import { navigate, onLinkClick } from "../lib/router.ts";
import { unlockAudio } from "../lib/sound.ts";

export function Landing() {
  const [stats, setStats] = useState<Stats>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    api.stats().then(setStats).catch(() => undefined);
  }, []);

  const host = async () => {
    unlockAudio();
    setBusy(true);
    setError(undefined);
    try {
      const { code, hostToken } = await api.createRoom();
      localStorage.setItem(`kie:host:${code}`, JSON.stringify({ room: code, hostToken, savedAt: Date.now() }));
      navigate(`/host/${code}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const g = stats?.global;
  return (
    <Shell>
      <section className="hero">
        <div>
          <div className="eyebrow">A holiday party game · 2 to 8 players, or solo</div>
          <h1>
            Can your friends beat <span className="accent">the elf</span> at knowing you?
          </h1>
          <p className="lede">
            Everyone secretly guesses which gift you'd actually want. So does Tinsel, an AI elf that learns your group as you play. The
            reveal settles it, and everyone leaves with a wish list the group has double-checked.
          </p>
          <div className="cta">
            <a className="btn btn-primary btn-big" href="/solo" onClick={(e) => { unlockAudio(); onLinkClick(e); }}>
              Play solo now · 4 min
            </a>
            <button type="button" className="btn btn-ghost btn-big" onClick={host} disabled={busy}>
              <Television size={24} weight="duotone" /> {busy ? "Opening a room…" : "Host a party"}
            </button>
          </div>
          <p style={{ marginTop: 14 }}>
            <a href="/join" onClick={onLinkClick}>
              <DeviceMobile size={18} weight="bold" style={{ verticalAlign: "-3px" }} /> Got a room code? Join on your phone
            </a>
          </p>
          {error && (
            <p role="alert" className="chip ribbon">
              {error}
            </p>
          )}
          {g && g.humanTurnsWon + g.elfTurnsWon > 0 && (
            <p className="row" style={{ marginTop: 18 }}>
              <span className="chip gold">
                All-time: Humans {g.humanTurnsWon} – Elf {g.elfTurnsWon}
              </span>
              <span className="chip pine">
                <span className="dot live" /> {g.wishCards} wish {g.wishCards === 1 ? "list" : "lists"} made
              </span>
            </p>
          )}
        </div>

        <div className="stage" aria-label="A reveal: the pottery class was their first choice; the candle was coal.">
          <div className="spot" />
          <div className="pop">
            <div className="reveal-card">
              <GiftIcon card={{ icon: "PaintBrushBroad", slot: "experience" }} size={54} />
              <div style={{ flex: 1 }}>
                <strong>Pottery class for two</strong>
                <span className="who">Asha and Tinsel guessed it</span>
              </div>
              <RankBadge rank={1} />
            </div>
          </div>
          <div className="pop second">
            <div className="reveal-card">
              <GiftIcon card={{ icon: "FireSimple", slot: "cozy" }} size={54} />
              <div style={{ flex: 1 }}>
                <strong>Scented candle trio</strong>
                <span className="who">Dev gave coal. −1</span>
              </div>
              <RankBadge rank="coal" />
            </div>
          </div>
          <div className="tinsel-peek">
            <ElfAvatar kind="tinsel" size={96} />
          </div>
          <div className="boxes">
            <GiftBox variant={0} className="shiver d1" size={110} />
            <GiftBox variant={1} className="shiver d2" size={110} />
            <GiftBox variant={2} className="shiver d3" size={110} />
            <GiftBox variant={3} className="shiver d4" size={110} />
          </div>
        </div>
      </section>

      <section aria-labelledby="how-title">
        <h2 id="how-title" className="sr-only">How a round works</h2>
        <div className="steps-strip">
          <div className="step-tile">
            <div className="n">1</div>
            <h3>Eight gifts</h3>
            <p>One player is the giftee. A board of 8 gifts appears in your budget, in rupees or dollars.</p>
          </div>
          <div className="step-tile">
            <div className="n">2</div>
            <h3>Secret picks</h3>
            <p>The giftee ranks a top three (and some coal). Everyone else, and Tinsel, seals one guess.</p>
          </div>
          <div className="step-tile">
            <div className="n">3</div>
            <h3>The reveal</h3>
            <p>Coal, misses, then 3rd, 2nd, 1st. +3 for their favourite, −1 for coal, +1 for beating the elf.</p>
          </div>
          <div className="step-tile">
            <div className="n">4</div>
            <h3>Wish cards</h3>
            <p>Everyone gets a private wish list: what they want, what they don't, and what friends got wrong.</p>
          </div>
        </div>
        <p className="row" style={{ justifyContent: "center", marginTop: 18 }}>
          <span className="chip"><Sparkle size={16} weight="fill" /> No sign-up</span>
          <span className="chip"><ListChecks size={16} weight="bold" /> 100 brand-free gifts</span>
          <span className="chip">₹ in India, $ elsewhere</span>
          <a className="chip gold" href="/how" onClick={onLinkClick} style={{ textDecoration: "none" }}>
            How Netlify Server runs it →
          </a>
        </p>
      </section>
    </Shell>
  );
}
