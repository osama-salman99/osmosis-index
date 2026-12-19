// Stops a release whose pages would break on every phone: a script that doesn't parse (the shared scripts load
// in every app), an inline script in a page that doesn't parse, or a manifest or version file that isn't JSON.
// usage: node .github/check-site.mjs   (from the repo root)
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const bad = [];
const files = readdirSync('.');

for (const f of files.filter(f => f.endsWith('.js'))) {
  try { new vm.Script(readFileSync(f, 'utf8'), { filename: f }); } catch (e) { bad.push(`${f}: ${e.message}`); }
}

for (const f of files.filter(f => f.endsWith('.html'))) {
  const html = readFileSync(f, 'utf8');
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m, n = 0;
  while ((m = re.exec(html))) {
    n++;
    const attrs = m[1];
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const type = (attrs.match(/\btype\s*=\s*["']?([^"'\s>]+)/i) || [])[1] || '';
    const line = html.slice(0, m.index).split('\n').length;
    try {
      if (/json/i.test(type)) JSON.parse(m[2]);
      else if (/module/i.test(type)) continue;   // none today; would need the module parser
      else new vm.Script(m[2], { filename: `${f}:${line}` });
    } catch (e) { bad.push(`${f} script ${n} (line ${line}): ${e.message}`); }
  }
}

for (const f of files.filter(f => f.endsWith('.webmanifest') || f.endsWith('.json'))) {
  try { JSON.parse(readFileSync(f, 'utf8')); } catch (e) { bad.push(`${f}: ${e.message}`); }
}

// Messages to another window name who may read them, and the tiles' names go in as text, never as markup.
for (const f of files.filter(f => f.endsWith('.js') || f.endsWith('.html'))) {
  const src = readFileSync(f, 'utf8');
  src.split('\n').forEach((l, i) => {
    if (/postMessage\([^;]*,\s*['"]\*['"]\s*\)/.test(l)) bad.push(`${f}:${i + 1}: postMessage to any page ('*')`);
    if (/innerHTML\s*=[^;]*\b(s|t|svc|tile)\.name\b/.test(l)) bad.push(`${f}:${i + 1}: an app's name put in as markup`);
  });
}

// An app opened inside the launcher counts as the iPhone app only on an iPhone or iPad. On Android the shared
// opening script must leave navigator.standalone alone: the apps' iPhone layout pushed the version tag off a tablet.
for (const [device, navigator, want] of [['Android', {}, undefined], ['iPhone', { standalone: false }, true]]) {
  const el = () => ({ style: { setProperty() {} }, classList: { add() {} }, setAttribute() {}, appendChild() {} });
  const root = el();
  const document = { documentElement: root, head: el(), currentScript: { src: 'https://site.test/osmosis-start.js', dataset: {}, getAttribute: () => null },
    referrer: 'https://site.test/', addEventListener() {}, createElement: el, querySelector: () => null };
  const window = { name: 'osmosis-app:0', top: {}, addEventListener() {} };
  window.self = window;
  const box = { window, document, navigator, location: new URL('https://app.site.test/'), URL, Promise, console, setTimeout() {},
    performance: { getEntriesByType: () => [], now: () => 0 }, matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {},
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, Document: function () {} };
  try { vm.runInNewContext(readFileSync('osmosis-start.js', 'utf8'), box); }
  catch (e) { bad.push(`osmosis-start.js in the launcher on ${device}: ${e.message}`); }
  if (navigator.standalone !== want) bad.push(`osmosis-start.js in the launcher on ${device}: navigator.standalone is ${navigator.standalone}, not ${want}`);
}

if (bad.length) {
  for (const b of bad) console.log(`::error::${b}`);
  process.exit(1);
}
console.log('every script and JSON file parses');
