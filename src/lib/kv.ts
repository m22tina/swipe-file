import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * A tiny key-value layer. On Netlify it uses Netlify Blobs; anywhere else
 * (local development, tests) it falls back to JSON files under .data/.
 */
export interface KV {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
  list(prefix?: string): Promise<string[]>;
}

const DATA_DIR = process.env.SWIPE_DATA_DIR ?? path.join(/*turbopackIgnore: true*/ process.cwd(), ".data");

function safeName(key: string): string {
  return encodeURIComponent(key);
}

class FileKV implements KV {
  constructor(private store: string) {}
  private dir() {
    return path.join(DATA_DIR, this.store);
  }
  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await fs.readFile(path.join(this.dir(), safeName(key) + ".json"), "utf8");
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }
  async set<T>(key: string, value: T): Promise<void> {
    await fs.mkdir(this.dir(), { recursive: true });
    await fs.writeFile(path.join(this.dir(), safeName(key) + ".json"), JSON.stringify(value));
  }
  async delete(key: string): Promise<void> {
    await fs.rm(path.join(this.dir(), safeName(key) + ".json"), { force: true });
  }
  async list(prefix = ""): Promise<string[]> {
    try {
      const files = await fs.readdir(this.dir());
      return files
        .filter((f) => f.endsWith(".json"))
        .map((f) => decodeURIComponent(f.slice(0, -5)))
        .filter((k) => k.startsWith(prefix));
    } catch {
      return [];
    }
  }
}

/** Fails loudly instead of letting a stuck storage call hang the page until Netlify's 30-second limit. */
async function timed<T>(label: string, op: Promise<T>, ms = 8000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Netlify Blobs ${label} took longer than ${ms / 1000}s`)), ms);
  });
  try {
    return await Promise.race([op, timeout]);
  } catch (err) {
    console.error(`[swipe-file] ${label} failed:`, err);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Opens the store afresh for every call. Netlify gives each request a
 * short-lived Blobs token, so a store object kept between requests fails with
 * "Token expired" once the function instance has been warm for a while.
 */
class BlobKV implements KV {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(private open: () => any, private name: string) {}
  private get store() {
    return this.open();
  }
  async get<T>(key: string): Promise<T | null> {
    return ((await timed(`get ${this.name}/${key}`, this.store.get(key, { type: "json" }))) as T | null) ?? null;
  }
  async set<T>(key: string, value: T): Promise<void> {
    await timed(`set ${this.name}/${key}`, this.store.setJSON(key, value));
  }
  async delete(key: string): Promise<void> {
    await timed(`delete ${this.name}/${key}`, this.store.delete(key));
  }
  async list(prefix = ""): Promise<string[]> {
    const { blobs } = await timed(`list ${this.name}`, this.store.list({ prefix }) as Promise<{ blobs: { key: string }[] }>);
    return blobs.map((b) => b.key);
  }
}

/**
 * True on Netlify. NETLIFY is only set inside Next.js on Netlify, so the
 * collector's own functions are recognised by the Blobs context Netlify gives
 * them or by the Lambda they run in. Without this they wrote to a read-only
 * disk and every collection stalled with nothing saved.
 */
export function onNetlify(): boolean {
  const g = globalThis as unknown as { netlifyBlobsContext?: unknown };
  return Boolean(
    process.env.NETLIFY ||
      process.env.NETLIFY_BLOBS_CONTEXT ||
      g.netlifyBlobsContext ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.NETLIFY_LOCAL,
  );
}

const cache = new Map<string, Promise<KV>>();

export function kv(storeName: string): Promise<KV> {
  if (!cache.has(storeName)) {
    cache.set(
      storeName,
      (async () => {
        if (onNetlify() && !process.env.SWIPE_FORCE_FILE_STORE) {
          const { getStore } = await import("@netlify/blobs");
          // Next.js wraps the global fetch for its own caching, and Blobs requests
          // made through that wrapper can stall. Give Blobs the plain fetch.
          const g = globalThis as unknown as { _nextOriginalFetch?: typeof fetch };
          const plainFetch = g._nextOriginalFetch ?? fetch;
          const blobFetch: typeof fetch = async (input, init) => {
            const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
            const t = Date.now();
            try {
              return await plainFetch(input, { ...init, cache: "no-store", signal: AbortSignal.timeout(7000) });
            } catch (err) {
              console.error(`[swipe-file] blobs ${url.host} failed after ${Date.now() - t}ms`, err);
              throw err;
            }
          };
          return new BlobKV(() => getStore({ name: storeName, consistency: "strong", fetch: blobFetch }), storeName);
        }
        return new FileKV(storeName);
      })(),
    );
  }
  return cache.get(storeName)!;
}
