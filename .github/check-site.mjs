// Stops a release whose pages would break on every phone: a script that doesn't parse (the shared scripts load
// in every app), an inline script in a page that doesn't parse, or a manifest or version file that isn't JSON.
// usage: node .github/check-site.mjs   (from the repo root)
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { inlineScripts, fingerprint } from './page-policy.mjs';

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

// The page's own rule for what may run (filled in by bake.mjs) names every script in it, and nothing here is a script
// in an attribute or made from text: the browser would run neither.
for (const f of files.filter(f => f.endsWith('.html'))) {
  const page = readFileSync(f, 'utf8');
  const rule = (page.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/) || [])[1];
  if (!rule) { bad.push(`${f}: no Content-Security-Policy`); continue; }
  if (page.indexOf('http-equiv="Content-Security-Policy"') > page.search(/<(script|style|link)\b/)) bad.push(`${f}: the Content-Security-Policy comes after something it is about`);
  if (rule === '__PAGE_POLICY__') continue;   // a working copy, not filled in
  inlineScripts(page).forEach((s, i) => { if (!rule.includes(fingerprint(s))) bad.push(`${f}: script ${i + 1} is not in the page's policy, so it would not run`); });
}
for (const f of files.filter(f => f.endsWith('.js') || f.endsWith('.html'))) {
  readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
    if (/<[a-z][^<>]*\son[a-z]{3,20}\s*=\s*\\?["'`]/i.test(l)) bad.push(`${f}:${i + 1}: a script in an attribute, which would not run`);
    if (/\beval\(|new Function\(|set(Timeout|Interval)\(\s*['"`]/.test(l)) bad.push(`${f}:${i + 1}: a script made from text, which would not run`);
  });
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

// Nothing here moves by transform, opacity or filter for a moment: the browser then lifts the part out of the page and puts it
// back after, and on a tablet it is missing for a frame each time. It moves by a registered number (--press, --show), or, when
// large, keeps a drawing of its own for good (will-change). What never ends (the drifting light) is left alone.
{
  const moves = /(?<![-\w])(transform|opacity|filter|scale|translate|rotate)(?![-\w])/, own = ['.appview.ready .cover'], endless = ['drift'];
  for (const file of ['index.html', '404.html', 'osmosis-badge.js']) {
    const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, sel, body] of css.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
      const t = /(?:^|[\s;'])transition\s*:([^;}]*)/.exec(body);
      if (t && moves.test(t[1]) && !own.some(o => sel.includes(o))) bad.push(`${file}: ${sel.trim().slice(-60)} moves by transform, opacity or filter; use a registered number`);
    }
    for (const [, name, body] of css.matchAll(/@keyframes\s+([-\w]+)\s*\{((?:[^{}]*\{[^{}]*\})*)/g)) {
      if (!endless.includes(name) && /[\s{;](transform|opacity|filter|scale|translate|rotate)\s*:/.test(body)) bad.push(`${file}: @keyframes ${name} moves by transform or opacity; use a registered number`);
    }
  }
}

// The badge itself never turns, only the text in it: its tap area turns along and hangs below the screen, and an
// iPhone can then push the whole page up by that much and leave it there.
if (/#osmosis-ver\{[^}]*rotate\(/.test(readFileSync('osmosis-badge.js', 'utf8'))) bad.push('osmosis-badge.js: #osmosis-ver is rotated; turn only the text in it');

// A mouse press on a sheet's title is a click until it moves 8px: the browser sends the click to whatever holds the
// pointer, so the pressed element must hold it first, and the sheet only once it is a drag.
{
  const heard = {}, held = [];
  const el = name => ({ name, style: { setProperty() {} }, classList: { add() {}, remove() {}, contains: () => false }, offsetHeight: 400, offsetWidth: 402,
    isConnected: true, addEventListener() {}, removeEventListener() {}, contains: () => true, getBoundingClientRect: () => ({ top: 474 }),
    setPointerCapture() { held.push(name); } });
  const panel = el('sheet'), title = el('title'), grip = el('grip');
  panel.addEventListener = (type, fn) => { heard[type] = fn; };
  title.closest = q => q === '.grip' ? grip : null;
  const window = {}, document = { createElement: () => ({}), head: { appendChild() {} } };
  const box = { window, document, innerWidth: 402, innerHeight: 874, addEventListener() {}, setTimeout() {}, clearTimeout() {},
    getComputedStyle: () => ({ transform: 'none', position: 'fixed' }), matchMedia: q => ({ matches: /reduced-motion/.test(q) }) };
  const mouse = (type, y) => heard[type]({ target: title, pointerId: 1, pointerType: 'mouse', button: 0, clientX: 100, clientY: y, timeStamp: y * 100 });
  const want = (what, names) => { if (held.join() !== names) bad.push(`osmosis-sheet.js, ${what}: the pointer is held by ${held.join() || 'nothing'}, not ${names}`); };
  try {
    vm.runInNewContext(readFileSync('osmosis-sheet.js', 'utf8'), box);
    window.osmosisSheet(panel, { body: el('body'), grips: '.grip' }).open();
    mouse('pointerdown', 500); mouse('pointermove', 503); mouse('pointerup', 503);
    want('a click', 'title');
    held.length = 0;
    mouse('pointerdown', 500); mouse('pointermove', 503); mouse('pointermove', 520); mouse('pointerup', 520);
    want('a drag', 'title,sheet');
    // While it is dragged no words are picked or lifted (the browser would take the pointer); let go, they can be.
    const stopped = type => { let no = false; heard[type]?.({ target: title, preventDefault() { no = true; } }); return no; };
    for (const type of ['selectstart', 'dragstart']) {
      mouse('pointerdown', 500);
      if (!stopped(type)) bad.push(`osmosis-sheet.js: a ${type} during a drag is let through`);
      mouse('pointerup', 500);
      if (stopped(type)) bad.push(`osmosis-sheet.js: a ${type} is stopped with no drag under way`);
    }
  } catch (e) { bad.push(`osmosis-sheet.js pressed with a mouse: ${e.message}`); }
}

if (bad.length) {
  for (const b of bad) console.log(`::error::${b}`);
  process.exit(1);
}
console.log('every script and JSON file parses');
