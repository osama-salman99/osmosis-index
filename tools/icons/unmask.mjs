// Turns every <mask> cut-out in a flat logo into plain outline geometry, so the favicon holds no <mask> at all.
// Why: iOS draws an SVG <mask> at low resolution and stretches it, so the cut-outs looked blurry wherever the
// favicon is shown large (the logo next to each app's title); outlines stay sharp at every size.
// Each masked element becomes one <path>: its fill and stroke area, minus the black shapes of its mask, worked
// out in the element's own coordinates (as the browser does) and keeping its own transform. Everything else is
// left as drawn. Runs inside a Chromium page with paper.js (lib/) for the geometry.
import fs from 'fs';
const here = new URL('.', import.meta.url).pathname;
const libs = ['paper-full.min.js', 'paperjs-offset.min.js'].map(f => fs.readFileSync(`${here}lib/${f}`, 'utf8'));

function inPage(svg) {
  const NS = 'http://www.w3.org/2000/svg';
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64; paper.setup(canvas);
  // Keep each element's transform as its own matrix, so a stroke is outlined at its own width before any scaling.
  paper.settings.applyMatrix = false;
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  // The area a set of elements covers (fill plus stroke), in the coordinates of their parent.
  function area(nodes) {
    nodes = nodes.map(n => n.cloneNode(true));
    for (const n of nodes) for (const r of [n, ...n.querySelectorAll('*')].filter(e => e.localName === 'rect')) {
      // SVG gives a rect's missing ry the rx (and the other way round); paper.js takes the missing one as 0.
      const rx = r.getAttribute('rx'), ry = r.getAttribute('ry');
      if (rx && !ry) r.setAttribute('ry', rx); if (ry && !rx) r.setAttribute('rx', ry);
    }
    const wrap = `<svg xmlns="${NS}">${nodes.map(n => n.outerHTML).join('')}</svg>`;
    const root = paper.project.importSVG(wrap, { insert: false, expandShapes: true, applyMatrix: false });
    let out = null;
    const add = p => { if (!p || p.isEmpty()) return; out = out ? out.unite(p, { insert: false }) : p; };
    for (const leaf of root.getItems({ match: i => (i instanceof paper.Path && !(i.parent instanceof paper.CompoundPath)) || i instanceof paper.CompoundPath })) {
      const local = leaf.clone({ insert: false }); local.matrix = new paper.Matrix(); local.style = leaf.style;
      const m = leaf.globalMatrix; let a = null;
      if (leaf.fillColor) { a = local.clone({ insert: false }); a.closePath && !(a instanceof paper.CompoundPath) && a.closePath(); }
      if (leaf.strokeColor && leaf.strokeWidth > 0) {
        const parts = local instanceof paper.CompoundPath ? local.children.map(c => c.clone({ insert: false })) : [local];
        for (const p of parts) {
          const h = leaf.strokeWidth / 2; const round = leaf.strokeJoin === 'round';
          // A filled closed shape with a stroke covers the shape grown by half the stroke (exact for round joins).
          if (p.closed && leaf.fillColor) {
            // Curves are offset only approximately; cut each into short pieces first so the error stays tiny.
            const fine = p.clone({ insert: false });
            for (const c of [...fine.curves]) if (!c.isStraight()) for (let k = 7; k >= 1; k--) c.divideAtTime(k / (k + 1));   // 8 equal pieces
            let g = PaperOffset.offset(fine, h, { join: leaf.strokeJoin, limit: leaf.miterLimit, insert: false });
            // The library bevels some joins between two curves; a disc on every corner makes round joins exact.
            if (round) for (const s of p.segments) g = g.unite(new paper.Path.Circle({ center: s.point, radius: h, insert: false }), { insert: false });
            a = a ? a.unite(g, { insert: false }) : g; continue;
          }
          // A straight-line stroke with round caps and joins is exactly bars plus discs; the offset library
          // traces a single slanted line inside out, so build those by hand.
          if (!p.closed && leaf.strokeCap === 'round' && (round || p.curves.length === 1) && p.curves.every(c => c.isStraight())) {
            let u = null; const put = s => { u = u ? u.unite(s, { insert: false }) : s; };
            for (const s of p.segments) put(new paper.Path.Circle({ center: s.point, radius: h, insert: false }));
            for (const c of p.curves) {
              const d = c.point2.subtract(c.point1), n = new paper.Point(-d.y, d.x).normalize(h);
              put(new paper.Path({ segments: [c.point1.add(n), c.point2.add(n), c.point2.subtract(n), c.point1.subtract(n)], closed: true, insert: false }));
            }
            a = a ? a.unite(u, { insert: false }) : u; continue;
          }
          let q = p, cap = leaf.strokeCap;
          if (cap === 'square' && !q.closed) {   // a square cap is a butt cap on a line made half a width longer
            q = q.clone({ insert: false }); const h = leaf.strokeWidth / 2;
            q.firstSegment.point = q.firstSegment.point.subtract(q.getTangentAt(0).multiply(h));
            q.lastSegment.point = q.lastSegment.point.add(q.getTangentAt(q.length).multiply(h)); cap = 'butt';
          }
          let s = PaperOffset.offsetStroke(q, leaf.strokeWidth / 2, { join: leaf.strokeJoin, cap, limit: leaf.miterLimit, insert: false });
          s = s.unite(s.clone({ insert: false }), { insert: false });   // settle the outline's own overlaps
          a = a ? a.unite(s, { insert: false }) : s;
        }
      }
      if (a) { a.transform(m); add(a); }
    }
    return out;
  }
  for (const el of [...doc.querySelectorAll('[mask]')]) {
    const id = el.getAttribute('mask').match(/#([^)]+)/)[1], mask = doc.getElementById(id);
    const shape = el.cloneNode(true); shape.removeAttribute('mask'); const own = shape.getAttribute('transform'); shape.removeAttribute('transform');
    const cuts = [...mask.children].filter(c => !/^(#fff|#ffffff|white)$/i.test(c.getAttribute('fill') || ''));
    const dark = v => !v || /^(#000|#000000|black|none)$/i.test(v);
    if (cuts.some(c => !dark(c.getAttribute('fill')) || !dark(c.getAttribute('stroke')))) throw new Error(`mask ${id}: only white-with-black-cut-outs masks are handled`);
    const res = area([shape]).subtract(area(cuts), { insert: false });
    const path = doc.createElementNS(NS, 'path');
    path.setAttribute('d', res.getPathData(null, 3));
    if (own) path.setAttribute('transform', own);
    el.replaceWith(path);
  }
  doc.querySelectorAll('mask').forEach(m => m.remove());
  return new XMLSerializer().serializeToString(doc).replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"(?=[^<]*>[\s\S]*<svg)/, '');
}

// svg: a whole favicon document (comment allowed). Returns it with every masked element outlined.
export async function unmask(browser, svg) {
  if (!svg.includes('<mask')) return svg;
  const m = svg.match(/^(\s*<!--[\s\S]*?-->\s*)?([\s\S]*)$/), head = m[1] || '', body = m[2];
  const p = await browser.newPage();
  for (const l of libs) await p.addScriptTag({ content: l });
  const out = await p.evaluate(inPage, body.trim());
  await p.close();
  if (out.includes('<mask') || out.includes('parsererror')) throw new Error('unmask failed');
  return head + out + '\n';
}
