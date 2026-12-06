import { useEffect, useRef, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import type { WishCard } from "../../shared/types.ts";
import { ARCHETYPES } from "../../shared/elves.ts";
import { bandLabel } from "../../shared/deck.ts";
import { FoilSeal } from "../components/Marks.tsx";
import { GiftIcon, RankBadge, Shell, cssColor } from "../components/ui.tsx";
import HoldButton from "../components/bits/HoldButton.tsx";
import Shredder from "../components/bits/Shredder.tsx";
import { api } from "../lib/api.ts";
import { onLinkClick } from "../lib/router.ts";
import { getItemSlot } from "../lib/deckClient.ts";

const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function CardPage({ token }: { token: string }) {
  const [card, setCard] = useState<WishCard | null | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  const [stage, setStage] = useState<"card" | "shredding" | "deleted">("card");
  const [deleteError, setDeleteError] = useState<string>();

  useEffect(() => {
    api
      .card(token)
      .then((c) => setCard(c ?? null))
      .catch(() => setCard(null));
  }, [token]);

  if (stage === "deleted") {
    return (
      <Shell>
        <section className="page notice">
          <h1>Deleted</h1>
          <p className="dim">That wish card is gone for good. The link doesn't work any more, for you or anyone you shared it with.</p>
          <a className="btn btn-primary" href="/" onClick={onLinkClick}>
            Go to the front page
          </a>
        </section>
      </Shell>
    );
  }
  if (card === undefined) {
    return (
      <Shell>
        <section className="waiting" aria-live="polite">
          <FoilSeal size={72} stamp />
          <p>Opening the wish card…</p>
        </section>
      </Shell>
    );
  }
  if (card === null) {
    return (
      <Shell>
        <section className="page notice">
          <h1>No wish card here</h1>
          <p className="dim">It may have been deleted, or the link is incomplete. Check you copied all of it.</p>
          <a className="btn btn-primary" href="/" onClick={onLinkClick}>
            Play Know-It-Elf
          </a>
        </section>
      </Shell>
    );
  }

  const arche = ARCHETYPES[card.archetype];
  const band = bandLabel(card.currency, card.tier);
  const text = [
    `${card.name}'s wish card (Know-It-Elf, ${band.toLowerCase()})`,
    "Wants:",
    ...card.wants.map((w) => `  ${w.rank}. ${w.name}`),
    ...(card.nopes.length ? ["Please not:", ...card.nopes.map((n) => `  × ${n.name}`)] : []),
    `Elf's read: ${card.elfRead}`,
  ].join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text}\n${location.href}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2_000);
    } catch {
      // Clipboard blocked: nothing else to do.
    }
  };
  const share = async () => {
    try {
      await navigator.share({ title: `${card.name}'s wish card`, text, url: location.href });
    } catch {
      // cancelled
    }
  };
  const remove = async () => {
    setDeleteError(undefined);
    if (!(await api.deleteCard(token))) {
      setDeleteError("Couldn't delete it just now. Check your connection and hold again.");
      return;
    }
    setStage(reducedMotion() ? "deleted" : "shredding");
  };

  if (stage === "shredding") {
    return (
      <Shell>
        <Shredding card={card} onDone={() => setStage("deleted")} />
      </Shell>
    );
  }

  return (
    <Shell>
      <article className="wish" aria-labelledby="wish-title">
        <header className="wish-head">
          <h1 id="wish-title">{card.name}'s wish card</h1>
          <p className="wish-meta">{band} per gift</p>
        </header>
        <p className="wish-arche">
          <b>{arche.title}.</b> {arche.blurb}
        </p>

        <section aria-labelledby="wants">
          <h2 id="wants">Confirmed wants</h2>
          <ul className="wish-list">
            {card.wants.map((w) => (
              <li key={w.cardId}>
                <RankBadge rank={w.rank} seed={w.cardId} />
                <GiftIcon card={{ icon: w.icon, slot: getItemSlot(w.cardId) }} size={40} />
                <span>
                  <b>{w.name}</b>
                  <small>{w.of > 0 ? `${w.guessedBy} of ${w.of} guessers saw this coming` : "Circled by you"}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {card.nopes.length > 0 && (
          <section aria-labelledby="nopes">
            <h2 id="nopes">Please, not this</h2>
            <ul className="wish-list is-nope">
              {card.nopes.map((n) => (
                <li key={n.cardId}>
                  <RankBadge rank="coal" />
                  <GiftIcon card={{ icon: n.icon, slot: getItemSlot(n.cardId) }} size={40} />
                  <span>
                    <b>{n.name}</b>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {card.misread && (
          <section aria-labelledby="misread">
            <h2 id="misread">What your friends got wrong</h2>
            <ul className="wish-list">
              <li>
                <span className="rank-badge miss" role="img" aria-label="Missed">
                  <Icon name="miss" size={18} />
                </span>
                <GiftIcon card={{ icon: card.misread.icon, slot: getItemSlot(card.misread.cardId) }} size={40} />
                <span>
                  <b>{card.misread.name}</b>
                  <small>
                    {card.misread.pickedBy} {card.misread.pickedBy === 1 ? "friend" : "friends"} guessed this. It wasn't in your top three.
                  </small>
                </span>
              </li>
            </ul>
          </section>
        )}

        <aside className="wish-elf">
          <FoilSeal size={52} />
          <p>
            <span>Tinsel's read on you</span>
            <span className="hand">“{card.elfRead}”</span>
          </p>
        </aside>

        <div className="wish-actions">
          <button type="button" className="btn btn-primary" onClick={copy}>
            <Icon name={copied ? "copied" : "copy"} /> {copied ? "Copied" : "Copy as text"}
          </button>
          {"share" in navigator && (
            <button type="button" className="btn" onClick={share}>
              <Icon name="share" /> Share
            </button>
          )}
          <HoldButton
            className="hold-delete"
            onHold={() => void remove()}
            holdTime={1200}
            radius={12}
            size="md"
            wave={false}
            glow={false}
            resetAfter={1600}
            icon={<Icon name="delete" />}
            doneIcon={<Icon name="delete" />}
            doneLabel="Deleting…"
            backgroundColor={cssColor("var(--color-page-shade)")}
            fillColor={cssColor("var(--color-marker-deep)")}
            textColor={cssColor("var(--color-fir)")}
            fillTextColor={cssColor("var(--color-page)")}
          >
            Hold to delete
          </HoldButton>
        </div>
        {deleteError && (
          <p className="banner" role="alert">
            {deleteError}
          </p>
        )}
        <p className="fine">A private link: only people you share it with can see it. Deleted automatically on 31 January 2027.</p>
      </article>
      <p className="after-card">
        <a href="/" onClick={onLinkClick}>
          Make your own: play Know-It-Elf
        </a>
      </p>
    </Shell>
  );
}

/** The card going through the shredder once it's been deleted on the server. */
function Shredding({ card, onDone }: { card: WishCard; onDone: () => void }) {
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    setTimeout(onDone, 900);
  };
  useEffect(() => {
    // If the animation can't run (an old browser, a hidden tab), don't leave anyone waiting.
    const id = setTimeout(finish, 6_000);
    return () => clearTimeout(id);
  }, []);
  return (
    <section className="shredding" aria-live="polite">
      <p className="sr-only">Deleting your wish card.</p>
      <Shredder
        items={[{ id: card.token }]}
        renderItem={() => (
          <div className="shred-slip">
            <b>{card.name}'s wish card</b>
            {card.wants.map((w) => (
              <span key={w.cardId}>
                {w.rank}. {w.name}
              </span>
            ))}
          </div>
        )}
        onShred={finish}
        autoAnimate
        width={320}
        height={300}
        fallHeight={160}
        slitColor={cssColor("var(--color-fir-deep)")}
        color={cssColor("var(--color-page)")}
      />
    </section>
  );
}
