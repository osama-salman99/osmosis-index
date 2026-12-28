// Fills in the site's own settings at release time, from the repository's variables, so the code holds none of
// them. Each has a plain default, which is what a copy without that variable shows.
//   SITE_NAME          the name on the page and on the home-screen app
//   SITE_DESCRIPTION   the page's description
//   TILES              the launcher's tiles, as a JSON list like the one in index.html
//   OPENS_APP          the app (its short name, as in its address) that collects each opening's timings (empty: none)
//   RELEASE_NUMBER     the release, for the version badge
//   SITE_DOMAIN        the domain the apps live under; the pages then load from there only (empty: from any https site)
// usage: node .github/bake.mjs   (from the repo root)
import { readFileSync, writeFileSync } from 'node:fs';
import { inlineScripts, fingerprint } from './page-policy.mjs';

const env = process.env;
const name = env.SITE_NAME || 'Apps';
const description = env.SITE_DESCRIPTION || 'Personal tools.';
const version = env.RELEASE_NUMBER ? 'v' + env.RELEASE_NUMBER : 'dev';
const opens = env.OPENS_APP || '';
if (opens && !/^[a-z0-9-]+$/.test(opens)) throw new Error('OPENS_APP must be an app\'s short name, like health');

let tiles = null;
if (env.TILES) {
  tiles = JSON.parse(env.TILES);
  if (!Array.isArray(tiles) || !tiles.every(t => t && /^[a-z0-9-]+$/.test(t.key) && typeof t.name === 'string')) {
    throw new Error('TILES must be a JSON list of {key, svc, name}');
  }
}

const domain = env.SITE_DOMAIN || '';
if (domain && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) throw new Error('SITE_DOMAIN must be a domain, like example.org');
// The apps: each is shown in a frame here, and gives its logo, its colours and its answers.
const apps = domain ? `https://*.${domain}` : 'https:';
// What a page may load and run. Only the scripts written in it run, each named by its fingerprint, and this site's own
// files: text that somehow got into the page (an app's name) is shown, never run.
const policy = page => `default-src 'none'; script-src ${["'self'", ...new Set(inlineScripts(page).map(fingerprint))].join(' ')}; `
  + `style-src 'self' 'unsafe-inline' ${apps}; font-src 'self'; img-src 'self' data: blob: ${apps}; connect-src 'self' ${apps}; `
  + `frame-src ${apps}; manifest-src 'self'; form-action 'self' ${apps}; base-uri 'none'`;

const html = s => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const fill = (file, f) => writeFileSync(file, f(readFileSync(file, 'utf8')));

for (const file of ['index.html', '404.html']) {
  fill(file, s => {
    s = s.replaceAll('__OSMOSIS_VERSION__', version).replaceAll('__SITE_NAME__', html(name))
         .replaceAll('__SITE_DESCRIPTION__', html(description));
    if (tiles && file === 'index.html') {
      const at = s.indexOf('/*tiles*/'), end = s.indexOf('/*end tiles*/');
      if (at < 0 || end < at) throw new Error('index.html has no tile list to fill');
      s = s.slice(0, at + 9) + JSON.stringify(tiles, null, 2).replace(/\n/g, '\n  ').replace(/<\//g, '<\\/') + s.slice(end);
    }
    // Last, as it names the scripts as they now stand.
    return s.replace('__PAGE_POLICY__', () => policy(s));
  });
}
fill('version.json', s => s.replaceAll('__OSMOSIS_VERSION__', version));
fill('manifest.webmanifest', s => {
  const m = JSON.parse(s);
  m.name = m.short_name = name;
  m.description = description;
  return JSON.stringify(m, null, 2) + '\n';
});
fill('osmosis-start.js', s => s.replace("'__OSMOSIS_OPENS__'", JSON.stringify(opens)));
console.log(`baked ${version} for "${name}"` + (tiles ? `, ${tiles.length} tiles` : ', example tiles') + (opens ? ', timings on' : ', timings off'));
