// The browser window on the canvas, and things dragged in from web pages.
//
// Most websites refuse to be shown inside another page. For those, the
// browser window shows them through this server instead: the server fetches
// the page and hands it on without the "do not show me inside another page"
// instruction, with a small script added so that following a link or sending
// a search form carries on through here. The page is always shown in a
// sandbox (its own, empty origin), so nothing on it can reach Mind Palace's
// data, and it has no cookies, so it is never signed in to anything.
//
// It also downloads pictures, videos, PDFs and 3D models that were dragged
// in from a web page, since a web page cannot read files from other sites.
//
// Like link.mjs, it only ever contacts public internet addresses.
import { assertPublic, LinkError } from './link.mjs';

const TIMEOUT_MS = 15000;
const MAX_REDIRECTS = 6;
const MAX_PAGE_BYTES = 8 * 1024 * 1024;
const MAX_FILE_BYTES = 200 * 1024 * 1024;
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

/**
 * Bing's search results go through a tracking page that moves on with a
 * script rather than a normal redirect, which would carry the browser window
 * off to the real site. The destination is written in the link itself, so go
 * there directly.
 */
export function unwrapTracking(url) {
  if (!/(^|\.)bing\.com$/i.test(url.hostname) || url.pathname !== '/ck/a') return url;
  const u = url.searchParams.get('u');
  if (!u?.startsWith('a1')) return url;
  try {
    const target = new URL(Buffer.from(u.slice(2).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'), url);
    return /^https?:$/.test(target.protocol) ? target : url;
  } catch {
    return url;
  }
}

/** Fetches a public address, following redirects by hand so each one is checked first. */
async function fetchPublic(input, accept, signal, language) {
  let url;
  try {
    url = unwrapTracking(new URL(String(input).trim()));
  } catch {
    throw new LinkError('That does not look like a web address.');
  }
  for (let hop = 0; ; hop++) {
    await assertPublic(url);
    const response = await fetch(url, {
      redirect: 'manual',
      signal,
      headers: { 'User-Agent': BROWSER_UA, Accept: accept, 'Accept-Language': language || 'en-US,en;q=0.9' },
    });
    const location = response.headers.get('location');
    if (response.status < 300 || response.status >= 400 || !location) return { url, response };
    if (hop >= MAX_REDIRECTS) throw new LinkError('That address redirects too many times.');
    await response.body?.cancel();
    url = new URL(location, url);
  }
}

async function readAll(response, limit, tooBig) {
  if (Number(response.headers.get('content-length') ?? 0) > limit) throw new LinkError(tooBig);
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body ?? []) {
    size += chunk.length;
    if (size > limit) throw new LinkError(tooBig);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

const escapeScript = (s) => JSON.stringify(s).replace(/</g, '\\u003c');

/**
 * The script added to each page shown through the server. Links and search
 * forms go on through the server; the page's address and title are reported
 * to the browser window; and a dragged picture carries its full address.
 */
function helperScript(pageUrl) {
  return `<script>(function(){
var BASE=${escapeScript(pageUrl)};
var VIA=location.href.split('?')[0]+'?url=';
function go(u){location.href=VIA+encodeURIComponent(u);}
function report(){try{parent.postMessage({mindPalaceBrowse:1,url:BASE,title:document.title||''},'*');}catch(e){}}
document.addEventListener('DOMContentLoaded',report);
window.addEventListener('load',report);
window.addEventListener('click',function(e){
  if(e.button!==0)return;
  var a=e.target&&e.target.closest&&e.target.closest('a[href]');
  if(!a)return;
  var h=a.href;
  if(!/^https?:/i.test(h))return;
  if(h.split('#')[0]===BASE.split('#')[0]&&h.indexOf('#')>=0)return;
  // Caught before the page's own scripts, which would otherwise leave for the real site.
  e.preventDefault();e.stopImmediatePropagation();go(h);
},true);
document.addEventListener('submit',function(e){
  var f=e.target;
  if(!f||f.querySelector('input[type=password]'))return;
  e.preventDefault();
  var u=new URL(f.getAttribute('action')||BASE,BASE);
  var d=new FormData(f);
  if(e.submitter&&e.submitter.name)d.append(e.submitter.name,e.submitter.value);
  u.search=new URLSearchParams(d).toString();
  go(u.href);
},true);
document.addEventListener('dragstart',function(e){
  var t=e.target;if(!t||!e.dataTransfer)return;
  var img=t.tagName==='IMG'?t:(t.querySelector&&t.querySelector('img'));
  if(!img)return;
  var src=img.currentSrc||img.src;
  if(!src)return;
  try{e.dataTransfer.setData('text/x-mind-palace-picture',src);e.dataTransfer.setData('text/uri-list',src);}catch(err){}
});
})();</script>`;
}

/**
 * Pages whose own scripts break them here, while the page works without
 * them. Bing's web results are all in the page itself, but its scripts hide
 * them when they cannot reach the storage a sandboxed page is denied.
 */
const withoutScripts = (url) => /(^|\.)bing\.com$/i.test(url.hostname) && url.pathname === '/search';

/** Puts the page's own address and the helper script at the start of its <head>. */
export function prepareHtml(html, pageUrl, { stripScripts = false } = {}) {
  const attr = pageUrl.replace(/[&"<>]/g, (c) => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[c]);
  const inject = `<base href="${attr}">${helperScript(pageUrl)}`;
  // Pages that set their own <base> would send links elsewhere; take theirs out.
  let cleaned = html.replace(/<base\b[^>]*>/gi, '').replace(/<meta[^>]+http-equiv=["']?content-security-policy[^>]*>/gi, '');
  if (stripScripts) cleaned = cleaned.replace(/<script\b[\s\S]*?<\/script\s*>/gi, '');
  const head = /<head\b[^>]*>/i.exec(cleaned);
  if (head) return cleaned.slice(0, head.index + head[0].length) + inject + cleaned.slice(head.index + head[0].length);
  return inject + cleaned;
}

/** A short page shown inside the browser window when something goes wrong. */
export function problemPage(message, address) {
  const safe = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  return `<!doctype html><meta charset="utf-8"><body style="font:15px system-ui;padding:32px;color:#333">
<p><b>${safe(message)}</b></p>${address ? `<p>Use the ↗ button above to open <code>${safe(address)}</code> in a new tab instead.</p>` : ''}
<script>parent.postMessage({mindPalaceBrowse:1,url:${escapeScript(address || '')},title:'',failed:1},'*')</script></body>`;
}

/**
 * Fetches a page (or anything else the address points to) for the browser window.
 * @returns {Promise<{ type: string, body: Buffer, url: string }>}
 */
export async function browse(input, language) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const { url, response } = await fetchPublic(input, 'text/html,application/xhtml+xml,*/*;q=0.8', controller.signal, language);
    const type = (response.headers.get('content-type') ?? 'application/octet-stream').split(';')[0].trim().toLowerCase();
    if (type === 'text/html' || type === 'application/xhtml+xml') {
      const bytes = await readAll(response, MAX_PAGE_BYTES, 'That page is too large to show here.');
      // Read as single bytes, so pages in any character set pass through unchanged.
      const html = prepareHtml(bytes.toString('latin1'), url.href, { stripScripts: withoutScripts(url) });
      const charset = /charset=([^;]+)/i.exec(response.headers.get('content-type') ?? '')?.[1]?.trim();
      return { type: `text/html${charset ? `; charset=${charset}` : ''}`, body: Buffer.from(html, 'latin1'), url: url.href };
    }
    // A picture, PDF or other file opened directly: shown as it is.
    const body = await readAll(response, MAX_FILE_BYTES, 'That file is too large to show here.');
    return { type, body, url: url.href };
  } catch (err) {
    if (err instanceof LinkError) throw err;
    throw new LinkError(err?.name === 'AbortError' ? 'That site took too long to answer.' : 'That site could not be reached.');
  } finally {
    clearTimeout(timer);
  }
}

const FILE_TYPES = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'application/pdf': 'pdf',
  'model/gltf-binary': 'glb',
  'model/gltf+json': 'gltf',
  'model/stl': 'stl',
  'model/obj': 'obj',
};
const MODEL_EXTENSIONS = new Set(['glb', 'gltf', 'stl', 'obj']);

/** A file name for something downloaded from `url`, with the right ending. */
function fileName(url, extension) {
  let base = decodeURIComponent(url.pathname.split('/').pop() || '').replace(/[\\/:*?"<>|]+/g, '').slice(0, 100);
  if (!base) base = `Picture from ${url.hostname}`;
  if (extension && !base.toLowerCase().endsWith(`.${extension}`)) base = `${base.replace(/\.[a-z0-9]{2,5}$/i, '')}.${extension}`;
  return base;
}

/**
 * Downloads a picture, video, PDF or 3D model from a public address: something
 * dragged in from a web page.
 * @returns {Promise<{ type: string, bytes: Buffer, name: string }>}
 */
export async function downloadFile(input) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const { url, response } = await fetchPublic(input, 'image/*,video/*,application/pdf,*/*;q=0.5', controller.signal);
    if (!response.ok) throw new LinkError(`The site would not hand over that file (${response.status}).`);
    let type = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    const ending = /\.([a-z0-9]{2,5})$/i.exec(url.pathname)?.[1]?.toLowerCase();
    if (!FILE_TYPES[type] && ending && MODEL_EXTENSIONS.has(ending)) type = 'application/octet-stream';
    else if (!FILE_TYPES[type]) {
      await response.body?.cancel();
      if (type.includes('html')) {
        const err = new LinkError('That is a web page, not a picture or file.');
        err.page = true; // the canvas opens it in a browser window instead
        throw err;
      }
      throw new LinkError('Only pictures, videos, PDFs and 3D models can be brought in.');
    }
    const bytes = await readAll(response, MAX_FILE_BYTES, 'That file is too large.');
    return { type, bytes, name: fileName(url, FILE_TYPES[type] ?? ending) };
  } catch (err) {
    if (err instanceof LinkError) throw err;
    throw new LinkError(err?.name === 'AbortError' ? 'The file took too long to download.' : 'The file could not be downloaded.');
  } finally {
    clearTimeout(timer);
  }
}
