import { createRequire } from 'module'; import fs from 'fs'; import { execFileSync } from 'child_process';
import { apps } from './glyphs3.mjs'; import { colours } from './colours.mjs';
const require = createRequire(import.meta.url); const { chromium } = require('playwright-core');
export { deep, bright, mix, base };
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
// The colours live in colours.mjs, the one place they are written down.
const deep = Object.fromEntries(Object.entries(colours).map(([id, c]) => [id, c.deep]));
const bright = Object.fromEntries(Object.entries(colours).map(([id, c]) => [id, c.bright]));
const mix = (h, k) => '#' + [0, 2, 4].map(i => Math.min(255, Math.round(parseInt(h.slice(1 + i, 3 + i), 16) * k)).toString(16).padStart(2, '0')).join('');
const base = id => id.replace(/2$/, '');
const thick = s => s.replace(/stroke-width="([\d.]+)"/g, (m, w) => `stroke-width="${(+w * 1.22).toFixed(2)}"`);

export function ios(id, a, scale = 1) {
  // A third bright colour, when given, is where the logo's glass ends at the bottom and the colour of its glow
  // (see inkGrad in final.mjs); otherwise the glass deepens its own hue.
  // A logo with its own paint (Gold's ingot, one tone per face) draws it over the glass and its bevel light, under the top sheen.
  const k = base(id), [d1, d2] = deep[k], [l1, l2, l3] = bright[k], end = l3 || mix(l2, .62), lg = l3 || l2;
  const G = `<g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${thick(a.back(id + 'k') + a.front(id + 'f'))}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>
  <linearGradient id="bg" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${mix(d1, .36)}"/><stop offset=".55" stop-color="${mix(d2, .30)}"/><stop offset="1" stop-color="${mix(d2, .16)}"/></linearGradient>
  <radialGradient id="halo" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="${lg}" stop-opacity=".30"/><stop offset=".6" stop-color="${lg}" stop-opacity=".08"/><stop offset="1" stop-color="${lg}" stop-opacity="0"/></radialGradient>
  <radialGradient id="vig" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
  <radialGradient id="top" cx=".35" cy="-.1" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".30"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="${l2}" stop-opacity="0"/><stop offset="1" stop-color="${l2}" stop-opacity=".22"/></linearGradient>
  <linearGradient id="body" x1="0" y1=".12" x2="0" y2=".88"><stop offset="0" stop-color="${l1}"/><stop offset=".32" stop-color="${l2}"/><stop offset="1" stop-color="${end}"/></linearGradient>
  <linearGradient id="sheen" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".42" stop-color="#fff" stop-opacity=".04"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <g id="G" fill="currentColor">${G}</g>
  <mask id="GM" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><use href="#G" color="#fff"/></mask>
  <filter id="glow" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="5.5" result="b"/><feFlood flood-color="${lg}" flood-opacity=".55"/><feComposite in2="b" operator="in"/></filter>
  <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="1.6"/><feOffset dy="2.2" result="b"/><feFlood flood-color="#000" flood-opacity=".55"/><feComposite in2="b" operator="in"/></filter>
  <!-- the logo as a rounded piece of glass: a blurred copy of its shape is the height map, lit from the top left -->
  <filter id="light" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="1.7" result="h"/>
    <feSpecularLighting in="h" surfaceScale="${process.env.SS || 9}" specularConstant="1.05" specularExponent="28" lighting-color="#fff" result="spec">
      <feDistantLight azimuth="235" elevation="38"/></feSpecularLighting>
    <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
    <feComponentTransfer in="h" result="core"><feFuncA type="gamma" amplitude="1" exponent="3" offset="0"/></feComponentTransfer>
    <feFlood flood-color="#fff" flood-opacity=".28"/><feComposite in2="core" operator="in"/><feComposite in2="SourceAlpha" operator="in" result="coreIn"/>
    <feMorphology in="SourceAlpha" operator="erode" radius=".9" result="er"/><feComposite in="SourceAlpha" in2="er" operator="out" result="edge"/>
    <feOffset in="SourceAlpha" dx="-.7" dy="-.9" result="o2"/><feComposite in="SourceAlpha" in2="o2" operator="out" result="br"/><feGaussianBlur in="br" stdDeviation=".3" result="brB"/>
    <feFlood flood-color="${l1}" flood-opacity=".7"/><feComposite in2="brB" operator="in" result="brC"/>
    <feFlood flood-color="#fff" flood-opacity=".22"/><feComposite in2="edge" operator="in" result="edgeC"/>
    <feMerge><feMergeNode in="coreIn"/><feMergeNode in="edgeC"/><feMergeNode in="brC"/><feMergeNode in="specIn"/></feMerge></filter>
  <filter id="dark" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
    <feOffset in="SourceAlpha" dy="-2.4" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="bot"/><feGaussianBlur in="bot" stdDeviation="1.1" result="bb"/>
    <feFlood flood-color="#000" flood-opacity=".32"/><feComposite in2="bb" operator="in"/><feComposite in2="SourceAlpha" operator="in"/></filter>
</defs>
<rect width="100" height="100" fill="url(#bg)"/><rect width="100" height="100" fill="url(#halo)"/>
<rect width="100" height="100" fill="url(#vig)"/><rect width="100" height="100" fill="url(#top)"/>
<rect x=".6" y=".6" width="98.8" height="98.8" rx="22.4" fill="none" stroke="url(#rim)" stroke-width="1.2"/>
<g filter="url(#glow)"><use href="#G"/></g>
<g filter="url(#shadow)"><use href="#G"/></g>
<rect width="100" height="100" fill="url(#body)" mask="url(#GM)"/>
<g filter="url(#dark)"><use href="#G"/></g>
<g filter="url(#light)" style="mix-blend-mode:screen"><use href="#G"/></g>
${a.paint ? `<g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${a.paint(id + 'p')}</g>` : ''}
<rect width="100" height="100" fill="url(#sheen)" mask="url(#GM)" style="mix-blend-mode:screen"/>
</svg>`;
}

