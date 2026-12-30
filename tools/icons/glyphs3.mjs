// The first-round logos, single-layer glass, with Sessions' knobs reworked and new Media/Transport options.
import { apps as v1 } from './glyphs.mjs';
const one = g => ({ back: () => '', front: g });
const R = 'stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"';
// Camera aperture: six blades from a hexagonal opening out to the ring.
const ap = (() => {
  const v = [...Array(6)].map((_, k) => { const t = (Math.PI / 180) * (90 + 60 * k); return [50 + 11 * Math.cos(t), 50 + 11 * Math.sin(t)]; });
  return v.map((p, k) => { const q = v[(k + 1) % 6], d = [q[0] - p[0], q[1] - p[1]], L = Math.hypot(...d), u = [d[0] / L, d[1] / L];
    const b = (p[0] - 50) * u[0] + (p[1] - 50) * u[1], c = (p[0] - 50) ** 2 + (p[1] - 50) ** 2 - 27 ** 2, s = -b + Math.sqrt(b * b - c);
    return `M${p[0].toFixed(2)} ${p[1].toFixed(2)}L${(p[0] + u[0] * s).toFixed(2)} ${(p[1] + u[1] * s).toFixed(2)}`; }).join('');
})();
const cart = (h, k, w) => `
    <path d="M15 20H25.5L35.5 65H75" fill="none" ${R} stroke-width="${h}"/>
    <path d="M31 30H84L78.5 50.5H35.5Z" stroke="currentColor" stroke-width="${k}" stroke-linejoin="round"/>
    <circle cx="40" cy="80" r="${w}"/><circle cx="70" cy="80" r="${w}"/>`;
export const apps = {
  auth: { name: 'Auth', ...one(p => `
    <mask id="${p}m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/>
      <circle cx="50" cy="59" r="6" fill="#000"/><rect x="47" y="60" width="6" height="11" rx="3" fill="#000"/></mask>
    <path d="M35 45V36a15 15 0 0 1 30 0V45" fill="none" ${R} stroke-width="8"/>
    <rect x="24" y="43" width="52" height="38" rx="9" mask="url(#${p}m)"/>`) },
  session: { name: 'Sessions', ...one(p => `
    <mask id="${p}m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/>
      <circle cx="40" cy="36" r="13.5" fill="#000"/><circle cx="60" cy="64" r="13.5" fill="#000"/></mask>
    <path mask="url(#${p}m)" d="M22 36H78M22 64H78" stroke="currentColor" stroke-width="7.5" stroke-linecap="round" fill="none"/>
    <circle cx="40" cy="36" r="9"/><circle cx="60" cy="64" r="9"/>`) },
  health: one(v1.health.glyph), mail: { name: 'Mail', ...one(() => `
    <rect x="19" y="28" width="62" height="45" rx="8" fill="none" ${R} stroke-width="7"/>
    <path d="M21 32L50 54L79 32" fill="none" ${R} stroke-width="7"/>`) }, orders: one(v1.orders.glyph), home: one(v1.home.glyph),
  media: { name: 'Media', ...one(p => `
    <mask id="${p}m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/>
      <rect x="29" y="35" width="53" height="44" rx="9" fill="#000" stroke="#000" stroke-width="9"/></mask>
    <mask id="${p}n" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/>
      <path d="M36 71L48.5 56L56.5 64.5L63.5 57.5L75 71Z" fill="#000" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="44.5" cy="47.5" r="5" fill="#000"/></mask>
    <rect x="19" y="18" width="50" height="41" rx="8" transform="rotate(-10 44 38)" mask="url(#${p}m)"/>
    <rect x="29" y="35" width="53" height="44" rx="9" mask="url(#${p}n)"/>`) },
  media2: { name: 'Media', ...one(() => `
    <circle cx="50" cy="50" r="27" fill="none" stroke="currentColor" stroke-width="7"/>
    <path d="${ap}" fill="none" ${R} stroke-width="5"/>`) },
  transport: { name: 'Transport', ...one(p => `
    <mask id="${p}m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/>
      <rect x="32.5" y="35" width="35" height="17" rx="4.5" fill="#000"/>
      <circle cx="37.5" cy="63" r="3.8" fill="#000"/><circle cx="62.5" cy="63" r="3.8" fill="#000"/></mask>
    <path d="M38 13.5H62M50 27L42.5 20L50 13.5L57.5 20Z" fill="none" ${R} stroke-width="4"/>
    <rect x="26" y="27" width="48" height="46" rx="12" mask="url(#${p}m)"/>
    <path d="M34 73L30 82M66 73L70 82M26 82H74" fill="none" ${R} stroke-width="5"/>`) },
  transport2: { name: 'Transport', ...one(() => `
    <path d="M29.5 70.5C29.5 47 70.5 53 70.5 29.5" fill="none" ${R} stroke-width="7"/>
    <path fill-rule="evenodd" d="M17 70.5a12.5 12.5 0 1 0 25 0a12.5 12.5 0 1 0 -25 0Z M24 70.5a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0Z
      M58 29.5a12.5 12.5 0 1 0 25 0a12.5 12.5 0 1 0 -25 0Z M65 29.5a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0Z"/>`) },
  milestones: one(v1.milestones.glyph),
  // A shopping cart: the handle running into the frame, a solid basket, two wheels. Drawn wide, so it is
  // shrunk and nudged left to sit as centred and as large as the other logos. The favicon
  // (flat) uses the same size and place as the home-screen icon: full size it filled the tab icon edge to edge.
  // A coat hanger: the hook curling over the top, the shoulders sloping down to a rounded bar. Drawn
  // wide like the cart, so it is shrunk a little; outlines only, no cut-outs.
  closet: { name: 'Closet', ...one(() => `<g transform="translate(50 50) scale(.9) translate(-50 -43.5)">
    <path d="M41.5 25a8.5 8.5 0 1 1 13.5 6.9C52 34 50 35.5 50 39.5" fill="none" ${R} stroke-width="7"/>
    <path d="M50 39.5L84 61.2a5.2 5.2 0 0 1 -2.8 9.6H18.8a5.2 5.2 0 0 1 -2.8 -9.6Z" fill="none" ${R} stroke-width="7"/></g>`) },
  // A screen with a play mark, on its stand: videos sent to any screen. Outlines only, no cut-outs.
  stream: { name: 'Stream', ...one(() => `
    <rect x="16" y="20" width="68" height="46" rx="10" fill="none" ${R} stroke-width="7"/>
    <path d="M44 34.5L58 43L44 51.5Z" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>
    <path d="M36 80H64" fill="none" ${R} stroke-width="7"/>`) },
  // A bicycle from the side: two wheels and a frame, no spokes, so it stays a bicycle at 16 pixels.
  ride: { name: 'Ride', ...one(() => `
    <circle cx="26" cy="62" r="15.5" fill="none" ${R} stroke-width="7"/>
    <circle cx="74" cy="62" r="15.5" fill="none" ${R} stroke-width="7"/>
    <path d="M26 62L39 38H64L49 62H26M39 38L49 62M74 62L62 28H71M33 29H43" fill="none" ${R} stroke-width="6.5"/>`),
    // The small one leaves out the two tubes that fill up at 16 pixels.
    flat: () => `<circle cx="26" cy="62" r="16" fill="none" ${R} stroke-width="7"/><circle cx="74" cy="62" r="16" fill="none" ${R} stroke-width="7"/><path d="M26 62L39 38H64L50 62L39 38L35 29M74 62L62 28H71M30 29H42" fill="none" ${R} stroke-width="6.5"/>` },
  // A cooking pot with its lid on: solid shapes, so it stays a pot at 16 pixels.
  cook: { name: 'Cook', ...one(() => `
    <path d="M25 47H75V66a14 14 0 0 1 -14 14H39a14 14 0 0 1 -14 -14Z" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>
    <path d="M25 37C27 27 37 23 50 23S73 27 75 37Z" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>
    <path d="M12.5 54H22M78 54H87.5M50 21V16.5" fill="none" ${R} stroke-width="7"/>`) },
  cart: { name: 'Cart', ...one(() => `<g transform="translate(50 50) scale(.82) translate(-51 -51)">${cart(8, 7, 7.5)}</g>`),
    flat: () => `<g transform="translate(50 50) scale(.82) translate(-51 -51)">${cart(8, 7, 7.5)}</g>`, favScale: .64 },
  // A leaf with its middle vein, on a short stem (a pink drop read as a period tracker,
  // and a pump bottle, shower head and sparkle were turned down).
  care: { name: 'Care', ...one(p => `
    <mask id="${p}m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/>
      <path d="M40 62L64 38" fill="none" stroke="#000" stroke-width="5" stroke-linecap="round"/></mask>
    <path mask="url(#${p}m)" d="M28 74C16 40 44 14 84 16C86 56 62 86 28 74Z"/>
    <path d="M20 82L30 72" fill="none" ${R} stroke-width="6"/>`) },
  // A house with a power mark cut through it: the whole home, switched from here (lights now; the TV,
  // the Pi and the sensors later). A first draft was a light bulb, too narrow for what the app will grow into.
  // Drawn 80 units wide it filled the home-screen tile edge to edge beside the others, so the
  // glass icon shrinks it to .76; the favicon keeps the full-size drawing, which already fits its own margin.
  // Two cast gold bars: one lying flat at the lower left, the other
  // behind it to the right, leaning on it so it rides higher and overlaps. Each bar shows a pale top, a rich gold
  // long side and a dark amber end; a dark seam keeps the bars apart where they overlap. No sparkles: the glass
  // icon paints the faces (paint) and gets the same frosted edge and glow as every other app; the tab icon uses
  // three flat golds plus the seam.
  gold: { name: 'Gold', ...one(() => big(goldBars().all)), paint: p => big(goldPaint(p)), flat: () => goldFlat(), favScale: 1 },
  // A shield with a tick cut through it: an approved way in (the admin page gives each person who signs up a
  // role). One filled mass, nothing
  // laid over its own colour. Drawn once on the 64-unit tab grid (favScale 1, it spans 56 of the 64 units); the
  // glass icon draws it 1.1x so it spans 62 of the tile's 100 like the others.
  admin: { name: 'Admin', ...one(p => `<g transform="translate(50 50) scale(1.1) translate(-32 -32)">${admin(p)}</g>`),
    flat: p => `<g transform="translate(18 18)">${admin(p)}</g>`, favScale: 1 },
  // Deploy: a rocket climbing into a cloud with three speed lines behind it, a release going up to the server
  // (an arrow out of a tray read as the iPhone Share button). Drawn on the 64-unit
  // tab grid like Admin, centred by eye: the point halfway between the middle of its outline and its centre of weight
  // (the cloud is heavy) sits at the centre. A big cloud with only the nose inside, and a 2-unit margin rather than 4,
  // because the diagonal leaves two corners empty: at 4 units it filled 16% of the square against 30-45% for the others.
  // The rocket's nose is hidden 1 pixel clear of the cloud; the speed lines sit 1 pixel apart and 1 pixel clear of the
  // fins and flame, so they stay apart at 16px. All measured from renders.
  deploy: { name: 'Deploy', ...one(p => `<g transform="translate(50 50) scale(1.1) translate(-32 -32)">${deploy(p)}</g>`),
    flat: p => `<g transform="translate(18 18)">${deploy(p)}</g>`, favScale: 1 },
  homecontrol: { name: 'Home Control', ...one(p => `<g transform="translate(50 51) scale(.76) translate(-50 -50)">${house(p)}</g>`), flat: p => house(p) },
};
// A cast bar as a real solid: a base L by W, a top inset on every side (slanted ends and sides), height H.
// Tilted (one end raised), turned about the vertical, moved into place, then seen from 32 degrees above.
// Only faces turned towards the viewer are kept; each is tagged top, side (a long face) or end.
function castBar({ L = 54, W = 26, H = 17, il = 7, iw = 4.5, at = [0, 0, 0], yaw = 0, tilt = 0 }) {
  const r = Math.PI / 180, e = 32 * r, ce = Math.cos(e), se = Math.sin(e);
  const v = [];
  for (const z of [0, H]) for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    let x = sx * (L / 2 - (z ? il : 0)), y = sy * (W / 2 - (z ? iw : 0)), zz = z;
    [x, zz] = [x * Math.cos(tilt * r) - zz * Math.sin(tilt * r), x * Math.sin(tilt * r) + zz * Math.cos(tilt * r)];
    [x, y] = [x * Math.cos(yaw * r) - y * Math.sin(yaw * r), x * Math.sin(yaw * r) + y * Math.cos(yaw * r)];
    v.push([x + at[0], y + at[1], zz + at[2]]);
  }
  const faces = [[[4, 5, 6, 7], 'top'], [[0, 1, 5, 4], 'side'], [[2, 3, 7, 6], 'side'], [[1, 2, 6, 5], 'end'], [[3, 0, 4, 7], 'end']];
  const mid = v.reduce((m, q) => m.map((c, i) => c + q[i] / 8), [0, 0, 0]);
  const cam = [0, -ce, se], sub = (a, b) => a.map((c, i) => c - b[i]);
  const out = [];
  for (const [ix, role] of faces) {
    const P = ix.map(i => v[i]), a = sub(P[1], P[0]), b = sub(P[3], P[0]);
    let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const c = P.reduce((m, q) => m.map((x, i) => x + q[i] / 4), [0, 0, 0]);
    if (n.reduce((t, x, i) => t + x * (c[i] - mid[i]), 0) < 0) n = n.map(x => -x);
    if (n.reduce((t, x, i) => t + x * cam[i], 0) > .02) out.push({ role, pts: P.map(([x, y, z]) => [x, -(z * ce + y * se)]) });
  }
  const pts = v.map(([x, y, z]) => [x, -(z * ce + y * se)]);
  return { faces: out, hull: hull(pts) };
}
function hull(p) {
  p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && x(lo.at(-2), lo.at(-1), q) <= 0) lo.pop(); lo.push(q); }
  for (const q of [...p].reverse()) { while (up.length > 1 && x(up.at(-2), up.at(-1), q) <= 0) up.pop(); up.push(q); }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}
// The two bars, scaled so the pair spans 64 of the 100 units and centred.
function goldBars() {
  const A = castBar({ at: [-12, 0, 0], yaw: 30 });
  const B = castBar({ at: [10, 13, 10], yaw: -32, tilt: -17 });
  const all = [A, B].flatMap(b => b.hull), xs = all.map(q => q[0]), ys = all.map(q => q[1]);
  const k = 64 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const ox = (Math.max(...xs) + Math.min(...xs)) / 2, oy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const d = P => 'M' + P.map(([x, y]) => `${(50 + (x - ox) * k).toFixed(2)} ${(50 + (y - oy) * k).toFixed(2)}`).join('L') + 'Z';
  const bar = b => ({ hull: d(b.hull), faces: b.faces.map(f => ({ role: f.role, d: d(f.pts) })) });
  const r = { A: bar(A), B: bar(B), k };
  r.all = `<path d="${r.A.hull}"/><path d="${r.B.hull}"/>`;
  return r;
}
// On the home-screen tile the pair is drawn 1.25x, so it spans about four fifths of the tile, like the others.
const big = s => `<g transform="translate(50 50) scale(1.25) translate(-50 -50)">${s}</g>`;
// The seam: the rear bar's outline in dark bronze, drawn only where it lies over the front bar.
const seam = (g, p, w, col) => `<clipPath id="${p}c"><path d="${g.A.hull}"/></clipPath>
  <path d="${g.B.hull}" fill="${col}" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" clip-path="url(#${p}c)"/>`;
// Each face its own gold: pale warm top, rich gold long side, deep amber-bronze end, and a light line along
// the ridge where the top meets the long side.
function goldPaint(p) {
  const g = goldBars();
  const lin = (id, stops) => `<linearGradient id="${p}${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const fill = { top: 't', side: 'f', end: 'e' };
  const bar = b => b.faces.map(f => `<path d="${f.d}" fill="url(#${p}${fill[f.role]})"/>`).join('');
  return `<defs>${lin('t', [[0, '#FFFFFA'], [.5, '#FFFFF6'], [1, '#F1EFE5']])}${lin('f', [[0, '#FCD83F'], [1, '#E3B529']])}
    ${lin('e', [[0, '#B17E12'], [1, '#7F5916']])}</defs>
    ${bar(g.A)}${seam(g, p, 3, '#3D2806')}${bar(g.B)}`;
}
// The tab icon, drawn straight on the 16-pixel grid (4 units a pixel; favScale 1 and a fit of 1 put these
// units on the 64-unit tab icon, 18 in from the glyph's 100-unit frame). Two bars, the rear one higher and to
// the right and drawn over the front one: each a 2-pixel light top over a 4-pixel rich front, the ends slanted
// one pixel, and a one-pixel dark seam where the rear bar lies on the front one. Every horizontal edge sits
// on a pixel line; the slants are the only edges between pixels.
function goldFlat() {
  const q = (...p) => 'M' + p.map(([x, y]) => `${x * 4} ${y * 4}`).join('L') + 'Z';
  const bar = (dx, dy) => ({
    top: q([2 + dx, 0 + dy], [8 + dx, 0 + dy], [9 + dx, 2 + dy], [1 + dx, 2 + dy]),
    front: q([1 + dx, 2 + dy], [9 + dx, 2 + dy], [10 + dx, 6 + dy], [0 + dx, 6 + dy]),
    all: q([2 + dx, 0 + dy], [8 + dx, 0 + dy], [9 + dx, 2 + dy], [10 + dx, 6 + dy], [0 + dx, 6 + dy], [1 + dx, 2 + dy]),
  });
  const A = bar(1, 7), B = bar(5, 2);
  return `<g transform="translate(18 18)"><clipPath id="gfc"><path d="${A.all}"/></clipPath>
    <path d="${A.front}" fill="#D49B17"/><path d="${A.top}" fill="#FCD83F"/>
    <path d="${B.all}" fill="none" stroke="#4E3308" stroke-width="8" stroke-linejoin="round" clip-path="url(#gfc)"/>
    <path d="${B.front}" fill="#D49B17"/><path d="${B.top}" fill="#FCD83F"/></g>`;
}
// Admin's logo: a shield 48 units wide (12 pixels at 16px) and 56 tall, flat top corners, a pointed foot, and a
// tick 8 units thick (2 pixels) cut out of it, so the tab bar shows through.
function admin(p) {
  return `<mask id="${p}m" maskUnits="userSpaceOnUse" x="-40" y="-40" width="144" height="144"><rect x="-40" y="-40" width="144" height="144" fill="#fff"/>
      <path d="M20 31L28.5 39.5L44 24" fill="none" stroke="#000" stroke-width="8" stroke-linecap="square" stroke-linejoin="miter"/></mask>
    <path mask="url(#${p}m)" d="M32 4L56 12V30C56 45 46 55 32 60C18 55 8 45 8 30V12Z"/>`;
}
function deploy(p) {
  // The rocket in front, the cloud behind: the cloud is cut 1 pixel clear of the rocket's outline.
  // The cut is drawn in the rocket's own units (scale 0.7), so its 18-unit outline matches the old 12.6-unit gap.
  const rocket = 'translate(16.14 51.86) rotate(45) scale(0.7) translate(-32 -32)';
  const cloud = '<g transform="translate(4 -10) scale(1)"><circle cx="20" cy="38" r="12"/><circle cx="35" cy="28" r="17"/><circle cx="49" cy="39" r="11"/><rect x="8" y="38" width="52" height="12" rx="6"/></g>';
  return `<g transform="translate(32 32) scale(0.635) translate(-25.72 -39.489)"><mask id="${p}m" maskUnits="userSpaceOnUse" x="-60" y="-60" width="184" height="184"><rect x="-60" y="-60" width="184" height="184" fill="#fff"/><g transform="${rocket}" fill="#000" stroke="#000" stroke-width="18" stroke-linejoin="round"><path d="M32 4C40 10 44 20 44 32V44H20V32C20 20 24 10 32 4Z"/><path d="M20 28L8 40V52L20 44Z"/><path d="M44 28L56 40V52L44 44Z"/><path d="M24 48H40L32 60Z"/></g></mask><g mask="url(#${p}m)">${cloud}</g><g transform="${rocket}"><path fill-rule="evenodd" d="M32 4C40 10 44 20 44 32V44H20V32C20 20 24 10 32 4Z M32 19a5 5 0 1 0 0 10a5 5 0 1 0 0-10Z"/><path d="M20 28L8 40V52L20 44Z"/><path d="M44 28L56 40V52L44 44Z"/><path d="M24 48H40L32 60Z"/><path d="M32 75V87M12 67V76M52 67V76" fill="none" stroke="currentColor" stroke-width="9.00" stroke-linecap="round"/></g></g>`;
}
function house(p) {
  return `
    <mask id="${p}m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/>
      <path d="M41.5 56.5A13 13 0 1 0 58.5 56.5" fill="none" stroke="#000" stroke-width="8" stroke-linecap="round"/>
      <path d="M50 50V65" fill="none" stroke="#000" stroke-width="8" stroke-linecap="round"/></mask>
    <path mask="url(#${p}m)" d="M50 12L90 46H81V82Q81 88 75 88H25Q19 88 19 82V46H10Z" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>`;
}
for (const [k, a] of Object.entries(apps)) a.name ||= v1[k]?.name;
