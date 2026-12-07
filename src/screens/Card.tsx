import { useEffect, useRef, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import type { WishCard } from "../../shared/types.ts";
import { ARCHETYPES } from "../../shared/elves.ts";
import { bandLabel } from "../../shared/deck.ts";
import { CoalMark, RankMark, TinselSeal } from "../components/Marks.tsx";
import { GiftPhoto, Shell, cssColor } from "../components/ui.tsx";
import HoldButton from "../components/bits/HoldButton.tsx";
import Shredder from "../components/bits/Shredder.tsx";
import { api } from "../lib/api.ts";
import { onLinkClick } from "../lib/router.ts";
import { getItemSlot } from "../lib/deckClient.ts";
import { drawWishImage, wishImageName } from "../lib/wishImage.ts";
import { forgetCardKey, loadCardKey } from "../lib/storage.ts";

const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function CardPage({ token }: { token: string }) {
  const [card, setCard] = useState<WishCard | null | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  const [stage, setStage] = useState<"card" | "shredding" | "deleted">("card");
  const [deleteError, setDeleteError] = useState<string>();
  const [image, setImage] = useState<Blob>();
  // Only the device that played can delete the card; anyone else with the link can just look.
  const [ownerKey] = useState(() => loadCardKey(token));
  const [imageState, setImageState] = useState<"idle" | "working" | "saved" | "failed">("idle");

  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setLoadFailed(false);
    api
      .card(token)
      .then((c) => setCard(c ?? null))
      // Only a 404 means the card is gone; a flaky network or a busy server can be retried.
      .catch(() => setLoadFailed(true));
  }, [token, attempt]);

  // Draw the picture once the page is idle, so "Save as image" can share it straight
  // away (phones only allow sharing a file right after a tap).
  useEffect(() => {
    if (!card) return;
    let alive = true;
    const run = () => {
      drawWishImage(card)
        .then((blob) => alive && setImage(blob))
        .catch(() => undefined);
    };
    // Safari has no requestIdleCallback.
    const hasIdle = typeof window.requestIdleCallback === "function";
    const id = hasIdle ? window.requestIdleCallback(run, { timeout: 2_500 }) : window.setTimeout(run, 800);
    return () => {
      alive = false;
      if (hasIdle) window.cancelIdleCallback(id);
      else clearTimeout(id);
    };
  }, [card]);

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
          <TinselSeal size={64} />
          <p>{loadFailed ? "Couldn't load the wish card. Check your connection." : "Opening the wish card…"}</p>
          {loadFailed && (
            <button type="button" className="btn" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </button>
          )}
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
  const saveImage = async () => {
    setImageState("working");
    try {
      const blob = image ?? (await drawWishImage(card));
      const file = new File([blob], wishImageName(card.name), { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: `${card.name}'s wish card` });
          setImageState("idle");
          return;
        } catch (error) {
          if ((error as Error).name === "AbortError") {
            setImageState("idle");
            return;
          }
          // Sharing a file wasn't allowed here: download it instead.
        }
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setImageState("saved");
      setTimeout(() => setImageState("idle"), 2_500);
    } catch {
      setImageState("failed");
    }
  };
  const remove = async () => {
    setDeleteError(undefined);
    const result = await api.deleteCard(token, ownerKey);
    if (result === "not-owner") {
      setDeleteError("Only the person this card belongs to can delete it, from the phone or laptop they played on.");
      return;
    }
    if (result === "failed") {
      setDeleteError("Couldn't delete it just now. Check your connection and hold again.");
      return;
    }
    forgetCardKey(token);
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
          <ul className="wish-wants">
            {card.wants.map((w) => (
              <li key={w.cardId} className="gift">
                <span className="gift-photo">
                  <GiftPhoto card={{ id: w.cardId, icon: w.icon, slot: getItemSlot(w.cardId) }} sizes="(min-width: 744px) 320px, 46vw" />
                  <span className="gift-marks">
                    <RankMark rank={w.rank} />
                  </span>
                </span>
                <span className="gift-text">
                  <span className="gift-name">{w.name}</span>
                  <small>{w.of > 0 ? `${w.guessedBy} of ${w.of} guessers saw this coming` : "Ranked by you"}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {card.nopes.length > 0 && (
          <section aria-labelledby="nopes">
            <h2 id="nopes">Please, not this</h2>
            <ul className="wish-rows">
              {card.nopes.map((n) => (
                <li key={n.cardId} className="wish-row is-nope">
                  <span className="gift-photo">
                    <GiftPhoto card={{ id: n.cardId, icon: n.icon, slot: getItemSlot(n.cardId) }} sizes="72px" />
                  </span>
                  <span>
                    <b>{n.name}</b>
                    <small>Marked as coal</small>
                  </span>
                  <span className="sr-only">
                    <CoalMark />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {card.misread && (
          <section aria-labelledby="misread">
            <h2 id="misread">What your friends got wrong</h2>
            <ul className="wish-rows">
              <li className="wish-row">
                <span className="gift-photo">
                  <GiftPhoto card={{ id: card.misread.cardId, icon: card.misread.icon, slot: getItemSlot(card.misread.cardId) }} sizes="72px" />
                </span>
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
          <TinselSeal size={48} />
          <p>
            <span>Tinsel's read on you</span>
            <span>“{card.elfRead}”</span>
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
          <button type="button" className="btn" onClick={() => void saveImage()} disabled={imageState === "working"} aria-describedby="image-note">
            <Icon name={imageState === "saved" ? "copied" : "image"} /> {imageState === "saved" ? "Saved" : imageState === "working" ? "Drawing…" : "Save as image"}
          </button>
          {ownerKey && (
            <HoldButton
              className="hold-delete"
              onHold={() => void remove()}
              holdTime={1200}
              radius={8}
              size="md"
              wave={false}
              glow={false}
              resetAfter={1600}
              icon={<Icon name="delete" />}
              doneIcon={<Icon name="delete" />}
              doneLabel="Deleting…"
              backgroundColor={cssColor("var(--color-surface-strong)")}
              fillColor={cssColor("var(--color-error-text)")}
              textColor={cssColor("var(--color-ink)")}
              fillTextColor={cssColor("var(--color-on-dark)")}
            >
              Hold to delete
            </HoldButton>
          )}
        </div>
        {deleteError && (
          <p className="banner" role="alert">
            {deleteError}
          </p>
        )}
        <p className="fine" id="image-note">
          {imageState === "failed"
            ? "Couldn't draw the picture on this browser. Copy as text instead."
            : "The picture shows your gifts and Tinsel's read, not the link, so you can post it anywhere."}
        </p>
        <p className="fine">
          {ownerKey
            ? "A private link: only people you share it with can see it. Deleted automatically on 31 January 2027."
            : "A private link, shared with you. Only the person it belongs to can delete it, and it's deleted automatically on 31 January 2027."}
        </p>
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
        slitColor={cssColor("var(--color-ink)")}
        color={cssColor("var(--color-canvas)")}
      />
    </section>
  );
}
