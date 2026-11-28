import { useEffect, useRef, useState } from 'react';
import { updateItem } from './store';
import type { Item } from './store';

/**
 * A browser window on the canvas. Type an address or a search; drag pictures,
 * videos and files out of the page onto the canvas, into a layout, or onto a
 * Google Drive folder card.
 *
 * Most sites refuse to be shown inside another page, so every page is fetched
 * through Mind Palace's own server (see server/browse.mjs) and shown in a
 * sandbox; that also keeps links inside the window and the address bar up to
 * date. Pages shown that way are never signed in to anything, and some that
 * depend heavily on scripts do not work; the ↗ button opens the page in a
 * real tab instead.
 */

// Bing answers searches fetched through the server; some other engines ask to prove you are human.
const WEB_SEARCH = 'https://www.bing.com/search?q=';
const PICTURE_SEARCH = 'https://www.bing.com/images/search?q=';

/** What was typed, as an address: a web address as it is, a bare site name with https://, anything else as a search. */
export function toAddress(typed: string, pictures = false): string {
  const text = typed.trim();
  if (/^https?:\/\//i.test(text)) return text;
  if (!pictures && /^[^\s/]+\.[a-z]{2,}(\/\S*)?$/i.test(text)) return `https://${text}`;
  return (pictures ? PICTURE_SEARCH : WEB_SEARCH) + encodeURIComponent(text);
}

interface Shown {
  url: string;
  /** Changes to reload the frame. */
  load: number;
}

export function BrowserView({ item }: { item: Item }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  // Starts where the window was last; afterwards this window keeps its own place,
  // so another device moving on does not pull this one along.
  const [typed, setTyped] = useState(item.url ?? '');
  const [shown, setShown] = useState<Shown | null>(null);
  const [history, setHistory] = useState<{ list: string[]; at: number }>({ list: [], at: -1 });
  const [loading, setLoading] = useState(false);
  const opened = useRef(false);
  /** True from asking for a page until it says where it ended up (after any redirects). */
  const asked = useRef(false);

  function show(url: string, record: 'push' | 'keep' = 'push') {
    setTyped(url);
    setLoading(true);
    asked.current = true;
    setShown((old) => ({ url, load: (old?.load ?? 0) + 1 }));
    if (record === 'push') setHistory((h) => ({ list: [...h.list.slice(0, h.at + 1), url], at: h.at + 1 }));
    updateItem(item.id, { url });
  }

  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    if (item.url) void show(item.url);
    // Only when the window first opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A page shown through the server reports where it is, as links are followed inside it.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!frameRef.current || e.source !== frameRef.current.contentWindow) return;
      const data = e.data as { mindPalaceBrowse?: number; url?: string; title?: string; failed?: number };
      if (!data?.mindPalaceBrowse || typeof data.url !== 'string') return;
      setLoading(false);
      const answering = asked.current;
      asked.current = false;
      if (data.failed) return;
      const url = data.url;
      setTyped(url);
      setHistory((h) => {
        if (h.list[h.at] === url) return h;
        // The page just asked for, after a redirect: it replaces its own entry. Otherwise a link was followed.
        if (answering && h.at >= 0) return { list: [...h.list.slice(0, h.at), url, ...h.list.slice(h.at + 1)], at: h.at };
        return { list: [...h.list.slice(0, h.at + 1), url], at: h.at + 1 };
      });
      const title = (data.title ?? '').trim().slice(0, 80);
      updateItem(item.id, { url: data.url, ...(title ? { label: title } : {}) });
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [item.id]);

  function go(pictures = false) {
    if (!typed.trim()) return;
    void show(toAddress(typed, pictures));
  }

  function step(by: number) {
    const at = history.at + by;
    if (at < 0 || at >= history.list.length) return;
    setHistory((h) => ({ ...h, at }));
    void show(history.list[at], 'keep');
  }

  return (
    <div className="browser">
      <form
        className="browser-bar"
        onSubmit={(e) => {
          e.preventDefault();
          go();
        }}
      >
        <button type="button" disabled={history.at <= 0} onClick={() => step(-1)} aria-label="Back" title="Back">
          ←
        </button>
        <button
          type="button"
          disabled={history.at >= history.list.length - 1}
          onClick={() => step(1)}
          aria-label="Forward"
          title="Forward"
        >
          →
        </button>
        <button
          type="button"
          disabled={!shown}
          onClick={() => shown && void show(shown.url, 'keep')}
          aria-label="Reload"
          title="Reload"
        >
          ⟳
        </button>
        <input
          value={typed}
          placeholder="Search, or type a web address"
          aria-label="Address or search"
          onChange={(e) => setTyped(e.target.value)}
          onFocus={(e) => e.target.select()}
        />
        <button type="button" disabled={!typed.trim()} onClick={() => go(true)} title="Search for pictures">
          Pictures
        </button>
      </form>
      {shown ? (
        <div className="browser-page">
          <iframe
            key={shown.load}
            ref={frameRef}
            src={`/browse?url=${encodeURIComponent(shown.url)}`}
            title={item.label ?? 'Browser'}
            onLoad={() => setLoading(false)}
            // The server sends every page here with a "sandbox" rule (see
            // handleBrowse in server/sync-server.mjs), which gives it an empty
            // origin of its own: nothing on the page can reach Mind Palace.
            allow="autoplay; fullscreen; clipboard-write; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
          />
          {loading && <span className="browser-loading">Loading…</span>}
        </div>
      ) : (
        <div className="browser-start">
          <p>
            <b>Search, or type a web address above.</b> "Pictures" searches for pictures.
          </p>
          <p>
            Drag pictures, videos and files out of the page onto the canvas, or onto a Google Drive folder card to save them
            there.
          </p>
          <p className="browser-small">
            Pages here are never signed in to anything, and some busy sites do not work inside Mind Palace. Use ↗ in the
            title bar to open the page in a real tab; you can drag from there too.
          </p>
        </div>
      )}
    </div>
  );
}
