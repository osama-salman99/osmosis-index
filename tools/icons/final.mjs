import { createRequire } from 'module'; import fs from 'fs'; import { execFileSync } from 'child_process';
import { apps } from './glyphs3.mjs'; import { ios, deep, mix } from './iconlib.mjs'; import { colours, brandCss } from './colours.mjs';
import { unmask } from './unmask.mjs';   // cut-outs as outlines: iOS blurs an SVG <mask>
const require = createRequire(import.meta.url); const { chromium } = require('playwright-core');
const ink = Object.fromEntries(Object.entries(colours).map(([id, c]) => [id, c.tab]));
// An app whose flat logo runs from one colour to another lists them here; its favicon then carries that gradient.
const inkGrad = {};
const about = { session: 'two sliders, their handles at different stops', health: 'a heartbeat line', mail: 'an envelope', auth: 'a padlock',
  orders: 'a parcel with its tape', home: 'a floor plan', media: 'a stack of photos', transport: 'a tram, pantograph up',
  milestones: 'a flag', cart: 'a shopping cart', care: 'a leaf', homecontrol: 'a house with a power mark', admin: 'a shield with a tick', deploy: 'a rocket flying into a cloud', gold: 'two gold bars, one leaning on the other', closet: 'a coat hanger', stream: 'a screen with a play mark', cook: 'a cooking pot with its lid on', ride: 'a bicycle' };
// With no tile, each logo is sized to span 56 of the 64 units at its longest side and centred, so every tab
// icon fills its square alike: [scale, x shift, y shift], measured from the logo drawn at .74.
const tabFit = { session: [1.191, 0, 0], health: [1.073, 0, -.75], mail: [1.097, 0, -.37], auth: [1.182, 0, .74], orders: [1.094, 0, 0],
  home: [1.279, 0, 0], media: [1.167, .3, 2.15], transport: [1.035, 0, 1.45], milestones: [1.199, -.35, -.35],
  cart: [1.393, .9, -.4], care: [1.094, -.4, -.3], homecontrol: [.889, 0, 0], gold: [1, 0, 0], admin: [1, 0, 0], deploy: [1, 0, 0], closet: [1.058, 0, 0], stream: [1.009, 0, 0], cook: [.95, 0, .9], ride: [.97, 0, -.25] };
function fav(id) {
  const a = apps[id], [d1] = deep[id], fit = tabFit[id] || [1, 0, 0];
  return `<!--
  ${a.name}' logo (${about[id]}), flat in its own colour with no tile behind it: the browser-tab version.
  It takes the app's deeper colour on a light tab bar and its bright one on a dark tab bar. The home-screen
  icons are the same logo drawn as lit glass on a dark tile.
-->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  ${inkGrad[id] ? '' : `<style>.i{color:${d1}}@media (prefers-color-scheme:dark){.i{color:${ink[id]}}}</style>`}
  <defs>${inkGrad[id] ? `<linearGradient id="ink" gradientUnits="userSpaceOnUse" x1="0" y1="23" x2="0" y2="77"><stop offset="0" stop-color="${inkGrad[id][0]}"/><stop offset="1" stop-color="${inkGrad[id][1]}"/></linearGradient>` : ''}</defs>
  <g transform="translate(32 32) scale(${fit[0]}) translate(${fit[1] - 32} ${fit[2] - 32})"><g class="i" transform="translate(32 32) scale(${a.favScale || .74}) translate(-50 -50)" ${inkGrad[id] ? `fill="${ink[id]}" color="${ink[id]}"` : 'fill="currentColor"'}>${(a.flat || a.front)(id + 'f').replace(/\s*\n\s*/g, '').replace(/currentColor/g, inkGrad[id] ? ink[id] : 'currentColor')}</g></g>
</svg>
`.replace("Auth' logo", "Auth's logo").replace("Health' logo", "Health's logo").replace("Home' logo", "Home's logo").replace("Media' logo", "Media's logo").replace("Orders' logo", "Orders' logo").replace("Mail' logo", "Mail's logo").replace("Transport' logo", "Transport's logo").replace("Milestones' logo", "Milestones' logo").replace("Cart' logo", "Cart's logo").replace("Cook' logo", "Cook's logo").replace("Ride' logo", "Ride's logo").replace("Closet' logo", "Closet's logo").replace("Stream' logo", "Stream's logo").replace("Care' logo", "Care's logo").replace("Home Control' logo", "Home Control's logo").replace("Gold' logo", "Gold's logo").replace("Admin' logo", "Admin's logo").replace("Deploy' logo", "Deploy's logo");
}
const ids = process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(deep);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
async function shot(svg, n, file, transparent) {
  const p = await b.newPage({ viewport: { width: n, height: n } });
  await p.setContent(`<body style="margin:0;background:transparent">${svg.replace(/<!--[\s\S]*?-->/, '').replace('<svg ', `<svg width="${n}" height="${n}" style="display:block" `)}</body>`);
  await p.screenshot({ path: file, omitBackground: !!transparent }); await p.close();
}
for (const id of ids) {
  const d = `final/${id}`; fs.mkdirSync(d, { recursive: true });
  const fv = await unmask(b, fav(id));
  fs.writeFileSync(`${d}/favicon.svg`, fv);
  fs.writeFileSync(`${d}/brand.css`, brandCss(id));
  await shot(ios(id, apps[id]), 1024, `${d}/_ios.png`);
  await shot(ios(id, apps[id], .8), 1024, `${d}/_mask.png`);
  await shot(fv, 256, `${d}/_fav.png`, true);
}
await b.close();
execFileSync('python3', ['-c', `
from PIL import Image
for id in ${JSON.stringify(ids)}:
    d=f'final/{id}'; im=Image.open(d+'/_ios.png').convert('RGB')
    for n,f in ((180,'apple-touch-icon.png'),(192,'icon-192.png'),(512,'icon-512.png')): im.resize((n,n),Image.LANCZOS).save(f'{d}/{f}',optimize=True)
    Image.open(d+'/_mask.png').convert('RGB').resize((512,512),Image.LANCZOS).save(d+'/icon-maskable-512.png',optimize=True)
    Image.open(d+'/_fav.png').convert('RGBA').convert('RGBa').resize((32,32),Image.BOX).convert('RGBA').save(d+'/favicon.png',optimize=True)
`]);
for (const id of ids) for (const f of ['_ios.png', '_mask.png', '_fav.png']) fs.unlinkSync(`final/${id}/${f}`);
console.log('ok');
