// Lists every place an app's colour is written out by hand instead of read from its brand.css.
// colours.mjs is the one place each colour is written down; the icons and brand.css come from it.
//   node check-colours.mjs <folder holding the app checkouts>
import fs from 'fs'; import path from 'path'; import { colours } from './colours.mjs';
const root = process.argv[2] || '.';
const skip = /(^|\/)(node_modules|build|dist|\.git|\.gradle|auth-core|version-core)(\/|$)|brand\.css$|favicon\.svg$|\.png$/;
const hex = Object.fromEntries(Object.entries(colours).map(([id, c]) => [c.bright[1].toLowerCase(), id]));
let hits = 0;
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name); if (skip.test(f)) continue;
    if (e.isDirectory()) { walk(f); continue; }
    if (!/\.(css|html|js|jsx|ts|tsx|py|go|java|json|svg)$/.test(f)) continue;
    fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
      for (const m of l.matchAll(/#[0-9a-fA-F]{6}\b/g)) {
        const id = hex[m[0].toLowerCase()];
        if (id) { hits++; console.log(`${path.relative(root, f)}:${i + 1}  ${m[0]} (${id}'s colour)`); }
      }
    });
  }
})(root);
console.log(hits ? `${hits} hand-written copies` : 'no hand-written copies');
