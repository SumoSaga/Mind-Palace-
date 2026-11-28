import { fileKind, uploadFile } from './files';
import { readImage } from './hooks';
import { showNotice } from './notice';
import { addItem } from './store';

/**
 * Things dropped onto Mind Palace: files from the computer, and pictures,
 * videos, PDFs, 3D models or links dragged out of a web page (the browser
 * window on the canvas, or any other browser window).
 */

type Point = { x: number; y: number };

const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const isAddress = (s: string) => /^(https?:|data:image\/)/i.test(s);

/** True if a drag carries files or web addresses, so a surface should accept the drop. */
export function carriesThings(dt: DataTransfer): boolean {
  const types = Array.from(dt.types);
  return types.includes('Files') || types.includes('text/uri-list') || types.includes('text/html') || types.includes('text/plain');
}

/** The web addresses a drag from a web page carries: a picture's own address first, if it is a picture. */
export function droppedAddresses(dt: DataTransfer): string[] {
  const picture = dt.getData('text/x-mind-palace-picture');
  if (picture) return [picture];
  // A picture dragged from a page also carries a bit of the page's HTML, naming the picture itself.
  const img = /<img[^>]+src=["']([^"']+)["']/i.exec(dt.getData('text/html'))?.[1];
  if (img && isAddress(decode(img))) return [decode(img)];
  const list = dt
    .getData('text/uri-list')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#') && isAddress(l));
  if (list.length) return list;
  const plain = dt.getData('text/plain').trim();
  return isAddress(plain) && !/\s/.test(plain) ? [plain] : [];
}

/** The address is a web page rather than a file: it can be opened in a browser window. */
export class PageAddress extends Error {
  constructor(public address: string) {
    super('That is a web page, not a picture or file.');
  }
}

const EXTENSIONS: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' };

/** Downloads what a web address points to (through the server, since pages cannot read other sites' files). */
export async function downloadAddress(address: string): Promise<File> {
  if (address.startsWith('data:')) {
    const blob = await (await fetch(address)).blob();
    return new File([blob], `Picture.${EXTENSIONS[blob.type] ?? 'png'}`, { type: blob.type });
  }
  const response = await fetch('/link/download', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: address }),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string; page?: boolean };
    if (body.page) throw new PageAddress(address);
    throw new Error(body.error ?? `The download failed (${response.status}).`);
  }
  const name = decodeURIComponent(response.headers.get('X-File-Name') ?? 'File');
  return new File([await response.blob()], name, { type: response.headers.get('Content-Type') ?? '' });
}

const MAX_NEW_IMAGE_WIDTH = 480;

/**
 * Puts files onto a surface around `at`: pictures as pictures; PDFs, videos
 * and 3D models through the file store. `location` is 'desk' or a device id;
 * on a Stage the item is placed on that Stage too.
 */
export async function addFilesAt(files: File[], location: string, at: Point, onAdded?: (id: string) => void) {
  let offset = 0;
  const add = (item: Parameters<typeof addItem>[0]) => {
    const x = item.x + offset;
    const y = item.y + offset;
    const onStage = location !== 'desk' ? { sx: x, sy: y, sw: item.w, sh: item.h } : {};
    onAdded?.(addItem({ ...item, location, x, y, ...onStage }));
    offset += 24;
  };
  for (const file of files) {
    try {
      const kind = fileKind(file);
      if (kind) {
        const url = await uploadFile(file);
        const [w, h] = kind === 'pdf' ? [420, 600] : kind === 'model' ? [480, 420] : [560, 360];
        add({ type: kind, url, label: file.name, x: at.x - w / 2, y: at.y - h / 2, w, h });
      } else if (file.type.startsWith('image/')) {
        const { src, w, h } = await readImage(file);
        const scale = Math.min(1, MAX_NEW_IMAGE_WIDTH / w);
        add({ type: 'image', src, x: at.x - (w * scale) / 2, y: at.y - (h * scale) / 2, w: w * scale, h: h * scale });
      }
    } catch (err) {
      showNotice(`Could not add ${file.name}: ${err instanceof Error ? err.message : String(err)}`, true);
    }
  }
}

/** Opens a browser window on a surface, centred on `at`, showing `url` (or a start page). */
export function addBrowserAt(location: string, at: Point, url = '', onAdded?: (id: string) => void) {
  const w = 900;
  const h = 640;
  const x = at.x - w / 2;
  const y = at.y - h / 2;
  const onStage = location !== 'desk' ? { sx: x, sy: y, sw: w, sh: h } : {};
  const id = addItem({ type: 'browser', url, label: 'Browser', location, x, y, w, h, ...onStage });
  onAdded?.(id);
  return id;
}

/**
 * A drop on an empty part of a surface. Files are added as they are; a
 * picture or file dragged from a web page is downloaded and added; a link to
 * a web page opens in a browser window.
 */
export async function addDropped(dt: DataTransfer, location: string, at: Point, onAdded?: (id: string) => void) {
  const files = Array.from(dt.files);
  if (files.length) return addFilesAt(files, location, at, onAdded);
  for (const address of droppedAddresses(dt)) {
    try {
      showNotice('Bringing it in…');
      await addFilesAt([await downloadAddress(address)], location, at, onAdded);
    } catch (err) {
      if (err instanceof PageAddress) addBrowserAt(location, at, err.address, onAdded);
      else showNotice(`Could not bring that in: ${err instanceof Error ? err.message : String(err)}`, true);
    }
  }
}
