// Checks the browser window's server side without contacting the internet.
// Run with: node scripts/test-browse.mjs
import assert from 'node:assert/strict';
import { browse, downloadFile, prepareHtml, problemPage, unwrapTracking } from '../server/browse.mjs';
import { LinkError } from '../server/link.mjs';

// Never fetches this computer or the home network, for pages or for files.
await assert.rejects(browse('http://localhost:1234/files'), LinkError);
await assert.rejects(browse('http://192.168.1.1/'), /home network/);
await assert.rejects(browse('file:///c:/windows/win.ini'), /Only web links/);
await assert.rejects(downloadFile('http://127.0.0.1:1234/files/x.png'), LinkError);
await assert.rejects(downloadFile('not a link'), /does not look like/);

// Bing's tracking links go straight to where they point.
const via = (s) => unwrapTracking(new URL(s)).href;
assert.equal(via('https://www.bing.com/ck/a?!&&p=x&u=a1aHR0cHM6Ly9lbi53aWtpcGVkaWEub3JnL3dpa2kvV3l2ZXJu&ntb=1'), 'https://en.wikipedia.org/wiki/Wyvern');
assert.equal(via('https://www.bing.com/ck/a?u=a1L2ltYWdlcy9zZWFyY2g_cT13eXZlcm4'), 'https://www.bing.com/images/search?q=wyvern');
assert.equal(via('https://www.bing.com/ck/a?u=a1amF2YXNjcmlwdDphbGVydCgxKQ'), 'https://www.bing.com/ck/a?u=a1amF2YXNjcmlwdDphbGVydCgxKQ'); // javascript: is not followed
assert.equal(via('https://example.com/ck/a?u=a1aHR0cHM6Ly9ldmlsLmNvbQ'), 'https://example.com/ck/a?u=a1aHR0cHM6Ly9ldmlsLmNvbQ');

// The page gets its own address and the helper first, and loses its own <base> and CSP meta tag.
const page = prepareHtml(
  '<html><head><meta http-equiv="Content-Security-Policy" content="x"><base href="/elsewhere/"><title>T</title><script>bad()</script></head></html>',
  'https://a.example/p?q=1',
);
assert.match(page, /^<html><head><base href="https:\/\/a\.example\/p\?q=1"><script>\(function\(\)\{/);
assert.doesNotMatch(page, /elsewhere|Content-Security-Policy/);
assert.match(page, /bad\(\)/); // the page's own scripts stay, unless asked
assert.doesNotMatch(prepareHtml('<head><script>bad()</script></head>', 'https://a.example/', { stripScripts: true }), /bad\(\)/);
assert.match(prepareHtml('<head></head>', 'https://a.example/', { stripScripts: true }), /mindPalaceBrowse/); // the helper survives
// An address cannot break out of the helper script.
assert.doesNotMatch(prepareHtml('<head></head>', 'https://a.example/</script><script>x()'), /<\/script><script>x\(\)/);
assert.doesNotMatch(problemPage('<b>', 'https://a.example/"><script>x()</script>'), /<script>x\(\)/);

console.log('browse: all checks passed');
