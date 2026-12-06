// Persistence: Netlify Blobs in production, a folder or memory locally.
// Every key is prefixed with the deploy context (see runtime.deployPrefix).
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { getStore } from "@netlify/blobs";
import { deployPrefix } from "./runtime.ts";

export interface KV {
  getJSON<T>(key: string): Promise<T | undefined>;
  setJSON(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<void>;
  readonly kind: "blobs" | "file" | "memory";
}

function memoryKV(): KV {
  const data = new Map<string, string>();
  return {
    kind: "memory",
    async getJSON<T>(key: string) {
      const raw = data.get(key);
      return raw === undefined ? undefined : (JSON.parse(raw) as T);
    },
    async setJSON(key, value) {
      data.set(key, JSON.stringify(value));
    },
    async delete(key) {
      data.delete(key);
    },
  };
}

/** Local development: survives restarts of scripts/dev-server.ts, like Blobs does in production. */
function fileKV(dir: string): KV {
  const pathFor = (key: string) => join(dir, key.replace(/[^a-z0-9._-]/gi, "_") + ".json");
  return {
    kind: "file",
    async getJSON<T>(key: string) {
      try {
        return JSON.parse(await readFile(pathFor(key), "utf8")) as T;
      } catch {
        return undefined;
      }
    },
    async setJSON(key, value) {
      await mkdir(dir, { recursive: true });
      await writeFile(pathFor(key), JSON.stringify(value));
    },
    async delete(key) {
      await rm(pathFor(key), { force: true });
    },
  };
}

function isMissingEnvironment(error: unknown): boolean {
  const text = `${(error as Error)?.name ?? ""} ${(error as Error)?.message ?? ""}`;
  return /MissingBlobsEnvironment|environment has not been configured|netlifyBlobsContext/i.test(text);
}

function blobsKV(onMissing: () => void): KV {
  let strong = true;
  const store = (): ReturnType<typeof getStore> =>
    strong ? getStore({ name: "know-it-elf", consistency: "strong" }) : getStore({ name: "know-it-elf" });
  async function run<T>(op: () => Promise<T>): Promise<T> {
    try {
      return await op();
    } catch (error) {
      if (isMissingEnvironment(error)) {
        onMissing();
        throw error;
      }
      if (strong && /consisten/i.test(String((error as Error)?.message))) {
        console.warn("[store] strong consistency unavailable, falling back to eventual");
        strong = false;
        return op();
      }
      throw error;
    }
  }
  return {
    kind: "blobs",
    async getJSON<T>(key: string) {
      const value = await run(() => store().get(key, { type: "json" }));
      return (value ?? undefined) as T | undefined;
    },
    async setJSON(key, value) {
      await run(() => store().setJSON(key, value));
    },
    async delete(key) {
      await run(() => store().delete(key));
    },
  };
}

let active: KV | undefined;

function create(): KV {
  if (process.env.KIE_STORE === "memory") return memoryKV();
  if (process.env.KIE_STORE === "file") return fileKV(process.env.KIE_STORE_DIR ?? ".dev-blobs");
  const fallback = memoryKV();
  let missing = false;
  const blobs = blobsKV(() => {
    if (!missing) console.warn("[store] Netlify Blobs isn't configured here; keeping data in memory");
    missing = true;
  });
  // Route to memory once Blobs reports that it isn't configured.
  return {
    get kind() {
      return missing ? fallback.kind : blobs.kind;
    },
    async getJSON<T>(key: string) {
      if (missing) return fallback.getJSON<T>(key);
      try {
        return await blobs.getJSON<T>(key);
      } catch (error) {
        if (missing) return fallback.getJSON<T>(key);
        throw error;
      }
    },
    async setJSON(key, value) {
      if (missing) return fallback.setJSON(key, value);
      try {
        await blobs.setJSON(key, value);
      } catch (error) {
        if (missing) return fallback.setJSON(key, value);
        throw error;
      }
    },
    async delete(key) {
      if (missing) return fallback.delete(key);
      try {
        await blobs.delete(key);
      } catch (error) {
        if (missing) return fallback.delete(key);
        throw error;
      }
    },
  };
}

export function kv(): KV {
  active ??= create();
  return active;
}

/** Test hook. */
export function setKV(next: KV | undefined): void {
  active = next;
}

export const keys = {
  snapshot: (room: string) => `${deployPrefix()}/snap/${room}`,
  card: (token: string) => `${deployPrefix()}/cards/${token}`,
  stats: () => `${deployPrefix()}/stats/global`,
  gifts: () => `${deployPrefix()}/stats/gifts`,
};

export { memoryKV };
