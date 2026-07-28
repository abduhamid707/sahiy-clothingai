import { Product } from '../types';

// Deduplicates concurrent uploads of the same URI and caches the result URL.
class UploadCache {
  private readonly urls     = new Map<string, string>();
  private readonly inflight = new Map<string, Promise<string | null>>();

  get(uri: string): string | null {
    return this.urls.get(uri) ?? null;
  }

  async resolve(
    uri: string,
    uploader: (u: string) => Promise<string | null>
  ): Promise<string | null> {
    const cached = this.urls.get(uri);
    if (cached) return cached;

    const existing = this.inflight.get(uri);
    if (existing) return existing;

    const p = uploader(uri)
      .then((url) => {
        this.inflight.delete(uri);
        if (url) this.urls.set(uri, url);
        return url;
      })
      .catch(() => {
        this.inflight.delete(uri);
        return null;
      });

    this.inflight.set(uri, p);
    return p;
  }

  // Fire-and-forget: starts upload in background so the result is ready later.
  preload(uri: string, uploader: (u: string) => Promise<string | null>): void {
    if (this.urls.has(uri) || this.inflight.has(uri)) return;
    this.resolve(uri, uploader);
  }
}

// LRU cache for search results keyed by server image URL.
class SearchCache {
  private readonly map = new Map<string, Product[]>();
  private readonly MAX = 40;

  get(url: string): Product[] | null {
    const hit = this.map.get(url);
    if (!hit) return null;
    // Refresh LRU position
    this.map.delete(url);
    this.map.set(url, hit);
    return hit;
  }

  set(url: string, results: Product[]): void {
    if (this.map.size >= this.MAX) {
      const oldest = this.map.keys().next().value;
      if (oldest !== undefined) this.map.delete(oldest);
    }
    this.map.set(url, results);
  }
}

// App-wide singletons — one instance per JS runtime, shared across all screens.
export const uploadCache = new UploadCache();
export const searchCache = new SearchCache();
