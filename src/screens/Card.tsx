import { useEffect, useState } from "react";
import { Copy, ShareNetwork, Trash, Check } from "@phosphor-icons/react";
import type { WishCard } from "../../shared/types.ts";
import { ARCHETYPES } from "../../shared/elves.ts";
import { bandLabel } from "../../shared/deck.ts";
import { ElfAvatar } from "../art/Art.tsx";
import { GiftIcon, RankBadge, Shell } from "../components/ui.tsx";
import { api } from "../lib/api.ts";
import { onLinkClick } from "../lib/router.ts";
import { getItemSlot } from "../lib/deckClient.ts";

export function CardPage({ token }: { token: string }) {
  const [card, setCard] = useState<WishCard | null | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleted, setDeleted] = useState(false);

  useEffect(() => {
    api
      .card(token)
      .then((c) => setCard(c ?? null))
      .catch(() => setCard(null));
  }, [token]);

  if (deleted) {
    return (
      <Shell>
        <div className="panel center" style={{ maxWidth: 520, margin: "40px auto" }}>
          <h2>Deleted</h2>
          <p className="dim">That wish card is gone for good.</p>
          <a className="btn btn-primary" href="/" onClick={onLinkClick}>Back to the workshop</a>
        </div>
      </Shell>
    );
  }
  if (card === undefined) {
    return (
      <Shell>
        <div className="center" style={{ padding: 80 }}>
          <ElfAvatar kind="tinsel" size={90} />
          <p className="dim">Unrolling the wish card…</p>
        </div>
      </Shell>
    );
  }
  if (card === null) {
    return (
      <Shell>
        <div className="panel center" style={{ maxWidth: 520, margin: "40px auto" }}>
          <h2>No wish card here</h2>
          <p className="dim">It may have been deleted, or the link is incomplete.</p>
          <a className="btn btn-primary" href="/" onClick={onLinkClick}>Play Know-It-Elf</a>
        </div>
      </Shell>
    );
  }

  const arche = ARCHETYPES[card.archetype];
  const text = [
    `${card.name}'s wish card (Know-It-Elf, ${bandLabel(card.currency, card.tier).toLowerCase()})`,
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

  return (
    <Shell>
      <article className="wish" aria-labelledby="wish-title">
        <div className="spread">
          <span className="archetype">{arche.title}</span>
          <span className="mono" style={{ color: "#7b6582" }}>{bandLabel(card.currency, card.tier)}</span>
        </div>
        <h1 id="wish-title" style={{ marginTop: 14 }}>{card.name}'s wish card</h1>
        <p style={{ color: "#5b4762" }}>{arche.blurb}</p>

        <h2>Confirmed wants</h2>
        <ul>
          {card.wants.map((w) => (
            <li key={w.cardId}>
              <RankBadge rank={w.rank} />
              <GiftIcon card={{ icon: w.icon, slot: getItemSlot(w.cardId) }} size={44} />
              <div>
                <div style={{ fontWeight: 800 }}>{w.name}</div>
                <div className="meta">
                  {w.of > 0 ? `${w.guessedBy} of ${w.of} guessers saw this coming` : "Ranked by you"}
                </div>
              </div>
            </li>
          ))}
        </ul>

        {card.nopes.length > 0 && (
          <>
            <h2>Please, not this</h2>
            <ul>
              {card.nopes.map((n) => (
                <li key={n.cardId}>
                  <RankBadge rank="coal" />
                  <GiftIcon card={{ icon: n.icon, slot: getItemSlot(n.cardId) }} size={44} />
                  <div style={{ fontWeight: 800 }}>{n.name}</div>
                </li>
              ))}
            </ul>
          </>
        )}

        {card.misread && (
          <>
            <h2>What your friends got wrong about you</h2>
            <ul>
              <li>
                <GiftIcon card={{ icon: card.misread.icon, slot: getItemSlot(card.misread.cardId) }} size={44} />
                <div>
                  <div style={{ fontWeight: 800 }}>{card.misread.name}</div>
                  <div className="meta">{card.misread.pickedBy} guessed this; it wasn't in your top three</div>
                </div>
              </li>
            </ul>
          </>
        )}

        <div className="elf-read">
          <ElfAvatar kind="tinsel" size={52} />
          <div>
            <div className="eyebrow">The elf's read on you</div>
            <div style={{ fontWeight: 800 }}>“{card.elfRead}”</div>
          </div>
        </div>

        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={copy}>
            {copied ? <Check size={20} weight="bold" /> : <Copy size={20} weight="bold" />} {copied ? "Copied" : "Copy as text"}
          </button>
          {"share" in navigator && (
            <button type="button" className="btn btn-ghost" onClick={share}>
              <ShareNetwork size={20} weight="bold" /> Share
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={async () => {
              if (!confirming) {
                setConfirming(true);
                setTimeout(() => setConfirming(false), 4_000);
                return;
              }
              if (await api.deleteCard(token)) setDeleted(true);
            }}
          >
            <Trash size={20} weight="bold" /> {confirming ? "Tap again to delete" : "Delete"}
          </button>
        </div>
        <p style={{ color: "#7b6582", fontSize: "0.85rem", marginTop: 18 }}>
          A private link: only people you share it with can see it. Deleted automatically on 31 January 2027.
        </p>
      </article>
      <p className="center" style={{ marginTop: 22 }}>
        <a href="/" onClick={onLinkClick}>Make your own: play Know-It-Elf</a>
      </p>
    </Shell>
  );
}
