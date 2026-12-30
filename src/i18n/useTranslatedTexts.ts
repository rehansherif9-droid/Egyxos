import { useEffect, useMemo, useState } from 'react';
import type { LanguageCode } from './LanguageContext';

export interface TranslationItem {
  key: string;
  text: string;
}

const ARABIC_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const LATIN_LETTER_RE = /[A-Za-z]/;

// Session-wide in-memory cache keyed by `${lang}::${key}::${text}`
const memCache = new Map<string, string>();
const inflightRequests = new Map<string, Promise<void>>();

function needsTranslation(text: string, lang: LanguageCode): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  // Never waste API calls translating placeholders that are just URLs/numbers/codes
  if (/^https?:\/\//i.test(trimmed)) return false;
  if (/^[\d\s.,:/–—\-+()%]+$/.test(trimmed)) return false;

  if (lang === 'ar') {
    // Translate if it contains meaningful Latin text (e.g. English description, hours, EGP words)
    return LATIN_LETTER_RE.test(trimmed);
  }
  if (lang === 'en') {
    // Translate ONLY if the database value actually contains Arabic script!
    return ARABIC_SCRIPT_RE.test(trimmed);
  }
  // For fr/es/de/it/ru/zh/ja: translate any text that contains Latin letters or Arabic script
  return LATIN_LETTER_RE.test(trimmed) || ARABIC_SCRIPT_RE.test(trimmed);
}

function makeCacheId(lang: LanguageCode, key: string, text: string): string {
  return `${lang}::${key}::${text}`;
}

export function useTranslatedTexts(
  lang: LanguageCode,
  items: TranslationItem[]
): { get: (key: string, fallback: string) => string; isTranslating: boolean } {
  const [tick, setTick] = useState(0);
  const [isTranslating, setIsTranslating] = useState(false);

  // Build deterministic fingerprint so we only re-run when items/lang actually change
  const pendingItems = useMemo(() => {
    const unique = new Map<string, TranslationItem>();
    for (const item of items) {
      if (!item.key || !item.text) continue;
      if (!needsTranslation(item.text, lang)) continue;
      const cid = makeCacheId(lang, item.key, item.text);
      if (memCache.has(cid)) continue;
      if (!unique.has(item.key)) {
        unique.set(item.key, { key: item.key, text: item.text });
      }
    }
    return Array.from(unique.values());
  }, [lang, items]);

  const signature = useMemo(
    () =>
      pendingItems
        .map((i) => `${i.key}=${i.text.length}:${i.text.slice(0, 24)}`)
        .join('|'),
    [pendingItems]
  );

  useEffect(() => {
    if (pendingItems.length === 0) {
      setIsTranslating(false);
      return;
    }

    let cancelled = false;
    setIsTranslating(true);

    // Chunk into batches of 60 items to minimize API calls while keeping responses fast
    const batches: TranslationItem[][] = [];
    for (let i = 0; i < pendingItems.length; i += 60) {
      batches.push(pendingItems.slice(i, i + 60));
    }

    const run = async () => {
      try {
        await Promise.all(
          batches.map(async (batch) => {
            const batchSig = `${lang}::${batch.map((b) => b.key).join(',')}`;
            let promise = inflightRequests.get(batchSig);
            if (!promise) {
              promise = fetch('/api/translate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ lang, items: batch }),
              })
                .then(async (res) => {
                  if (!res.ok) return;
                  const data = (await res.json()) as {
                    translations?: Record<string, string>;
                  };
                  if (data.translations && typeof data.translations === 'object') {
                    for (const item of batch) {
                      const translated = data.translations[item.key];
                      if (typeof translated === 'string' && translated.trim()) {
                        memCache.set(
                          makeCacheId(lang, item.key, item.text),
                          translated.trim()
                        );
                      }
                    }
                  }
                })
                .catch(() => {
                  // silently keep fallback if offline
                })
                .finally(() => {
                  inflightRequests.delete(batchSig);
                });
              inflightRequests.set(batchSig, promise);
            }
            await promise;
            if (!cancelled) {
              setTick((t) => t + 1);
            }
          })
        );
      } finally {
        if (!cancelled) {
          setIsTranslating(false);
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [lang, signature]); // eslint-disable-line react-hooks/exhaustive-deps

  const get = useMemo(() => {
    // Depend on tick so consumers re-read fresh cached translations
    void tick;
    return (key: string, fallback: string): string => {
      if (!fallback) return fallback;
      const cid = makeCacheId(lang, key, fallback);
      return memCache.get(cid) ?? fallback;
    };
  }, [lang, tick]);

  return { get, isTranslating };
}
