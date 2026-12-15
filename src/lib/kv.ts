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

class BlobKV implements KV {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(private store: any) {}
  async get<T>(key: string): Promise<T | null> {
    return ((await this.store.get(key, { type: "json" })) as T | null) ?? null;
  }
  async set<T>(key: string, value: T): Promise<void> {
    await this.store.setJSON(key, value);
  }
  async delete(key: string): Promise<void> {
    await this.store.delete(key);
  }
  async list(prefix = ""): Promise<string[]> {
    const { blobs } = await this.store.list({ prefix });
    return blobs.map((b: { key: string }) => b.key);
  }
}

function onNetlify(): boolean {
  return Boolean(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT || process.env.NETLIFY_LOCAL);
}

const cache = new Map<string, Promise<KV>>();

export function kv(storeName: string): Promise<KV> {
  if (!cache.has(storeName)) {
    cache.set(
      storeName,
      (async () => {
        if (onNetlify() && !process.env.SWIPE_FORCE_FILE_STORE) {
          const { getStore } = await import("@netlify/blobs");
          return new BlobKV(getStore({ name: storeName, consistency: "strong" }));
        }
        return new FileKV(storeName);
      })(),
    );
  }
  return cache.get(storeName)!;
}
