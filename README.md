# osmosis-index

The start page of the site: a launcher with one tile per app, served as plain files from the site's root domain
(e.g. `example.org`, with the apps at `cart.example.org` and so on). It also serves the scripts every app shares:

| File | What it does |
|---|---|
| `osmosis-start.js` | The opening from the home screen, the same in every app |
| `osmosis-badge.js` | The version badge in the corner, red when the page is out of date |
| `osmosis-fit.js` | Lists that fit on the screen don't scroll |
| `osmosis-sheet.js` | Bottom sheets that move the same way everywhere |

Each app loads them from the root domain and works without them.

The release (`.github/workflows/release.yml`) checks every script parses, fills in the settings below, and
publishes the files as a tarball for a web server to serve. Settings are repository secrets, so the build log shows them as ***:

| Secret | What it is |
|---|---|
| `SITE_NAME` | The name on the page and the home-screen app (default `Apps`) |
| `SITE_DESCRIPTION` | The page's description |
| `TILES` | The tiles, as a JSON list like the one in `index.html` (default: a made-up list) |
| `OPENS_APP` | The app that collects opening timings, by its short name (e.g. `health` sends them to `health.<site>/api/opens`; default: none) |
| `RUNS_ON` | Which runner builds it, as a JSON list (default: GitHub's own) |

The page asks the health page (`health.<domain>/api/services`) which apps are switched on and the sign-in service
(`auth.<domain>/api/me`) which ones this visitor may use.

`tools/icons/` draws every app's icons and colour file from one list of colours; see its README.
