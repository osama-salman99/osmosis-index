# osmosis-index

The start page of the site: a launcher with one tile per app, served as plain files from the site's root domain
(e.g. `example.org`, with the apps at `cart.example.org` and so on).

## What it does

- Shows one tile per app, each opening `https://<app>.<site>/`.
- Shows only the apps that are switched on and that this visitor may use, and remembers that set so the next
  opening draws it at once.
- Says when an app is down, offers a Sign in button when the visitor is signed out, and says when there is no
  connection.
- Installs as a home-screen app; there, apps open over the launcher instead of in a new window, and Android's Back
  button returns to the launcher.
- Serves the scripts every app of the site shares:

| File | What it does |
|---|---|
| `osmosis-start.js` | The opening from the home screen, the same in every app |
| `osmosis-badge.js` | The version badge in the corner, red when the page is out of date |
| `osmosis-fit.js` | Lists that fit on the screen don't scroll |
| `osmosis-sheet.js` | Bottom sheets that move the same way everywhere |

Each app loads them from the root domain and works without them.

## How it works

Plain HTML, CSS and JavaScript with no server code and no build step beyond filling in a few settings. The page
asks the health page (`health.<domain>/api/services`) which apps are switched on and the sign-in service
(`auth.<domain>/api/me`) which ones this visitor may use. Each tile's icon comes from the health page, falling
back to the app's own `favicon.svg`, and its colour from the app's `brand.css`.

`tools/icons/` draws every app's icons and colour file from one list of colours; see its README.

## Running it

Any static web server can serve the folder as the root of the site. To look at the page on your own machine:

```bash
git clone https://github.com/<owner>/osmosis-index
cd osmosis-index
python3 -m http.server 8000      # then open http://localhost:8000
```

The tiles and the two lookups need the real apps under the same domain; without them the page shows the made-up
tile list and no warnings.

The release (`.github/workflows/release.yml`, on every push to `master`) needs Node.js. It fills in the settings
below (`.github/bake.mjs`), checks every script parses (`.github/check-site.mjs`), and publishes the files as a
tarball, with its SHA-256 beside it, for a web server to serve. `bake.mjs` rewrites `index.html` and `404.html` in
place, so run it locally only on a copy.

## Settings

Set as repository secrets, so the build log shows them as ***:

| Secret | What it is |
|---|---|
| `SITE_NAME` | The name on the page and the home-screen app (default `Apps`) |
| `SITE_DESCRIPTION` | The page's description (default `Personal tools.`) |
| `TILES` | The tiles, as a JSON list like the one in `index.html` (default: a made-up list) |
| `OPENS_APP` | The app that collects opening timings, by its short name (e.g. `health` sends them to `health.<site>/api/opens`; default: none) |
| `SITE_DOMAIN` | The domain the apps live under. The page then shows, asks and loads only from it (default: any https site). Only the scripts written in the pages run, whatever this says |

And one repository variable:

| Variable | What it is |
|---|---|
| `RUNS_ON` | Which runner builds it, as a JSON list (default: GitHub's own) |

## Licence

MIT, see LICENSE.
