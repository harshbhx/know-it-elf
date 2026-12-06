// Small helpers around the Netlify Server runtime.
import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import { getContext, type Context } from "@netlify/server";

export const INSTANCE_ID = randomUUID().slice(0, 8);
export const STARTED_AT = Date.now();

export function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

/** 128-bit random token, URL-safe. */
export function newToken(): string {
  return randomBytes(16).toString("base64url");
}

export function newSalt(): string {
  return randomBytes(16).toString("hex");
}

export function randomSeed(): number {
  return randomBytes(4).readUInt32LE(0);
}

const CODE_ALPHABET = "BCDFGHJKLMNPQRSTVWXZ"; // no vowels, so codes never spell words

export function newRoomCode(taken: (code: string) => boolean, length = 4): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    // randomInt draws evenly: a byte modulo 20 would favour the first 16 letters.
    let code = "";
    for (let i = 0; i < length; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
    if (!taken(code)) return code;
  }
  return newRoomCode(taken, length + 1);
}

export function isRoomCode(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z]{4,6}$/.test(value);
}

/** The Netlify request context, or undefined outside a request (hooks, timers). */
export function maybeContext(): Context | undefined {
  try {
    return getContext();
  } catch {
    return undefined;
  }
}

let deployContext = process.env.KIE_DEPLOY_CONTEXT ?? process.env.CONTEXT;

/**
 * The deploy context ("production", "deploy-preview", "branch-deploy", "dev").
 * Blob keys are prefixed with it, because site-wide Blobs are shared by every
 * deploy and a Deploy Preview must never touch production's rooms or cards.
 */
export function deployPrefix(): string {
  const ctx = maybeContext();
  if (ctx?.deploy?.context) deployContext = ctx.deploy.context;
  return (deployContext ?? "unknown").replace(/[^a-z0-9-]/gi, "");
}

/** Keeps the instance alive for background work when called inside a request. */
export function background(promise: Promise<unknown>): void {
  const ctx = maybeContext();
  const guarded = promise.catch((error) => console.error("[background]", error));
  try {
    ctx?.waitUntil?.(guarded);
  } catch {
    // Outside a request the promise simply runs on.
  }
}
