# Backlog

## Clean up the bucket and upgrade the mosaics

The steps are spelled out in [docs/mosaic-upgrade-plan.md](docs/mosaic-upgrade-plan.md).
What is in the bucket is in [docs/r2-inventory.md](docs/r2-inventory.md).

- [x] Settle the four decisions in the plan: the 1980 layer, 1944 beside 1945, the 1974–75 label, and the `tiles.hapmap.app` domain.
- [x] Delete the Leaflet tile pyramid and the two retired 1955 COGs (2.5 GB).
- [x] Reproject the five Blag Map mosaics to 3857 COGs and upload them.
- [x] Try the new layers on `hapmap-dev`.
- [x] Carry them into `index.html`, fix the README, and deploy to production.
- [x] Delete the misplaced SOC276 1980 COG and the preview-frame 1926 COG.
- [ ] Delete the SOC195 1980 COG once a full-scan Blag Map 1980 replaces it.
- [x] Detach `tiles.hapmap.app` from the bucket (14 October 2026).
- [x] Deploy `dev` so `hapmap-dev` shows the v2 1962–63 and 1990 mosaics, then delete the superseded v1 objects: four COGs, their four `source-frame` files and the eight leftover v1 records under `stac/` (1.44 GB, 14 October 2026).

## A STAC catalog behind the map

The design is in [docs/stac-plan.md](docs/stac-plan.md).
The catalog itself lives in `~/hap-mosaics` on hectar.

- [x] Catalog every mosaic in `~/hap-mosaics` as STAC, with a builder and a readable index.
- [x] Make `hap-mosaics` a Gitea repository, add the 1968 mosaic, and drop `hap:hapmap.sites`.
- [x] blag-map B51 and B52: keep tie-point residuals and GFIDs; nearest-neighbour overviews for `source_frame.tif`.
- [x] Add the original-grid Blag Map mosaics with `source_frame`, `overlap_count`, `frame_fit` and `tie_points`, and generate the frame records.
- [x] A publish script on hectar: upload what is missing, write the web catalog, report orphans, never delete.
- [x] `layers.yaml`, a build step that turns it into the timeline, a `dev` branch, and a Gitea remote.
- [x] The click popup: frame, date, link to its record, and the tie-point view.
- [x] Publish the catalog to `stac/` on R2, then STAC Browser at `/browse/`.
- [ ] Re-run the 1980 mosaic with today's Blag Map, so its `source_frame` is exact past frame 254 (now reconstructed by nearest camera nadir).
- [ ] Separate the 1944 and 1945 dots on the timeline: they overlap, so a click on 1944 lands on 1945.
- [ ] Deploy `dev` to `hapmap-dev`, retiring the old gitignored `dev/index.html` and its ACTmapi evaluation layers once bilby has finished with them.

## The page reads the catalog; the timeline shows any year

The design is in [docs/timeline-plan.md](docs/timeline-plan.md); three questions in it wait on bilby.

- [ ] hap-mosaics: `publish.py` writes `stac/web-items.json`, a slim ItemCollection of the Web Mercator items, linked from `catalog.json`.
- [ ] hap-mosaics: mark the benchmark runs and mosaics (SOC195) to keep off the site.
- [x] Page: load the catalog; for the chosen year, stack every mosaic in view from that year or before, newest year then finest on top; stop once the view is covered, and skip mosaics that add less than 2% of it.
- [x] Page: one dot per year with imagery in view; free slider; keys and play over the lit years.
- [x] Page: click and "About this layer" taken from the drawn stack.
- [x] Slim `layers.yaml` to `exclude` and the base layer, and `scripts/build.mjs` to `/site.json`; deployed to `hapmap-dev` (19 October 2026).
- [ ] bilby: pick the Proof, Memory and Steel runs, and say whether current mosaics should beat benchmark runs of similar sharpness.
- [ ] Cut unscanned holes out of the footprints in hap-mosaics, so older years show through them.
- [ ] Cull tiles hidden under the layers above, once a culled tile can be reloaded when the stack changes.
- [x] Promote to production: Gitea PR #2 merged, and `main` deployed by hand to `hapmap` (version 4409e8bf, 19 October 2026).
- [ ] Fix the Workers Builds auto-deploy from GitHub `main`: build 671e78a9 failed for want of `npm run build` as its build command (reproduced from a clean checkout: `dist/` does not exist). A clean build also failed at STAC Browser under Vite's `NODE_ENV=production`; fixed in Gitea PR #5.
  - [ ] bilby: set the build command to `npm run build` in the dashboard (Workers → hapmap → Settings → Build) before `main` next goes to GitHub.

## The spec-candidate features, on dev

Ported by hand from `candidate/spec-pass` onto the stacked timeline (19 October 2026).

- [x] Bring bilby's `docs/specification.md` and `CLAUDE.md` onto `dev`.
- [x] No tie points anywhere, and a popup with just the photograph's name, date, "View photograph" and its record.
- [x] Clicking the preview opens it in a new tab; the caption links the full scan.
- [x] The subtitle, in the title card and the page description.
- [x] A search box at the top: MapLibre's geocoder plugin asking Nominatim.
- [x] OpenStreetMap under every year; the present day only in 2025.
- [x] A credit line for only what is on screen, linking each mosaic's catalog record.
- [x] Grey dots for years zoomed in past their sharpest mosaic in view, and a grey handle when everything drawn is.
- [x] Drop the title card, its "Showing …" line and the "About this layer" panel; the subtitle lives in the page title instead.
- [x] Draw the older years showing through at 40% opacity, so the newest year drawn reads as the main layer.
- [ ] bilby: the favicon.
- [x] The spec's unobtrusive loading cue: a small spinner in the middle of the map while tiles, the catalog, a search or a photograph are loading.

## Imagery that loads quickly

The diagnosis is in [docs/loading-performance.md](docs/loading-performance.md) (21 October 2026).

- [x] Measure where the time goes when the year changes or the map moves.
- [x] Stop Chrome queueing COG range reads: a URL per range, in `src/cog.js` (21 October 2026).
- [x] Our own COG reader, `src/cog.js`: a shared block cache, 64 kB header reads, workers, full-resolution 512 px tiles, and aborts.
- [x] Read the headers of the mosaics in view in the background once the map is idle.
- [x] Create the map before awaiting anything; preload `/site.json` and the catalog index.
- [x] Worker: keep ranges in memory and the edge cache, cacheable for a day; serve `/web-items.json`.
- [x] WebP web copies of all 33 mosaics under `web/` (`scripts/web-cogs.py`), on their own grids rather than `GoogleMapsCompatible`, which would resample them again.
- [x] Build the page with Vite and serve its scripts from the Worker.
- [x] Deploy to `hapmap-dev` (version 952debd5) and measure: year changes 4.6–5.4 s to 1.3 s.
- [x] Make a web copy whenever a mosaic is published: hap-mosaics' `publish.py` does it, and the catalog's Web Mercator items now point at the copies, so `scripts/web-cogs.py` is retired.
- [ ] Promote to production, where the edge cache can work.

## Later

- [ ] A Blag Map run of the 1955 CAC campaign against the 2004 and 2012 reference, to test the hand-corrected 1955 layer and perhaps replace it.
- [ ] Full-scan Blag Map runs of 1980 and 1974–75, for sharpness at street zoom.
- [ ] The 1962–63, 1968, 1985, 1990 and 1992 sets, once Blag Map has run them.
- [ ] Find out why `https://hapmap.app` resets connections from hectar while the `workers.dev` address works.

## Dark mode, and dots that mean something

bilby's call (22 October 2026).

- [x] A year has a dot only when one of its mosaics covers more than 30% of the view, or fits wholly inside it; the view is the map left of the timeline.
- [x] Draw only the year of the dot at or below the handle: no older years showing through at 40%.
- [x] No OpenStreetMap underneath: Esri's Dark Gray Canvas instead, as Esri draws it, wherever the year on screen has no photograph. (CARTO's Dark Matter now needs an API key.)
- [x] `npx vite` serves `/site.json` from this checkout's `layers.yaml`, rather than hapmap-dev's.
- [x] A charcoal timeline with magenta dots, handle and play button; a charcoal credit line.
- [x] Dark popups, photograph viewer, search box and map buttons to match (bilby, 22 October 2026), and a raised light grey play button in place of the magenta ring.
- [ ] bilby: the spec still names OSM as the default layer (`docs/specification.md`, Display), for bilby to update.

## Place names from OpenStreetMap

bilby's call (22 October 2026): labels everywhere, over a backdrop with no names of its own.

- [x] OpenFreeMap vector tiles and fonts: suburbs, towns, streets (no paths or cycle routes), lakes and rivers, above every mosaic.
- [x] An **Aa** button to hide them, remembered in the browser; OpenFreeMap and OpenStreetMap credited while they show.
- [x] Esri's Dark Gray "Base" turned out to carry names of its own, so the backdrop is now drawn from the same OpenFreeMap tiles in Esri's greys, with none (`src/vector-map.js`).
- [x] Time it against Esri's: a fifth fewer bytes and 241 fewer requests a session, no slower to draw ([docs/backdrop-performance.md](docs/backdrop-performance.md)).
- [ ] Perhaps: fade the labels a little on older years, where today's names can sit over paddocks.
- [ ] Perhaps: serve our own PMTiles cut of the region from R2, if OpenFreeMap proves slow or unreliable.

## A hybrid map of the past

bilby's call (22 October 2026), on branch `feat/hybrid-overlay`.

- [x] A roads button under **Aa** lays today's roads, rail, building footprints, lakes and rivers from OpenFreeMap over the year's photographs, light and semi-transparent; off by default, remembered in the browser.
- [x] The mosaics go in beneath the overlay, and the labels stay on top of it.
- [ ] bilby: try it on hapmap-dev and tune the colours and opacities in `src/vector-map.js`.

## Swipe through the years

bilby's call (22 October 2026), on branch `feat/timeline-gestures`: no oblique 3D view; touch gestures for the timeline instead.

- [x] A flat map: tilting is off, by mouse and by touch.
- [x] Two fingers side by side, swiped up or down together, step between the years with a dot, 40 px a year, scrolling like a list (up is back in time); the map holds still while they do, and a pinch still zooms.
- [x] A one-time hint on touch screens.
- [ ] bilby: try it on a real phone; the step size and direction are `SWIPE_STEP_PX` and `isYearSwipe` in `src/main.js`.

## North up, a year that holds, and the coverage shaded

bilby's call (10 November 2026), on branch `feat/snap-and-coverage`.

- [x] North always up: no turning by mouse, touch or keyboard.
- [x] Clicking or dragging on the timeline snaps to the nearest year with a dot, the older of two equally near.
- [x] Moving the map never changes the year, and no older year fills in for it: where the year has nothing in view, the backdrop shows.
- [x] A gentle light shading over the backdrop where any year has a photograph, the union of the footprints, worked out in a worker.
- [x] The map will not pan far beyond it: 0.7 of the coverage's size each side, one zoom level out from the tenth it started with (bilby, 10 November 2026).
- [x] No loading spinner (bilby, 10 November 2026).
- [x] Play fetches ahead: every mosaic of every year with a dot in view is kept visible at opacity 0 while playback runs, so MapLibre loads its tiles without drawing them; all 24 in the default view load within 6 s on hectar.
- [x] bilby tried it on hapmap-dev and was happy (27 November 2026); it went to production then. The shading's strength is `COVERAGE_FILL` and `COVERAGE_EDGE` in `src/main.js`.

## Every mosaic lossless on its grid, and as WebP for the map

bilby's call (10 November 2026): the catalog holds a lossless COG of each mosaic in GDA2020 MGA55 (EPSG:7855) and a lossy WebP copy in Web Mercator, which the map draws.

- [x] hap-mosaics PR #1 (`feat/web-copies`) brought up to date with the 29 un63 runs and merged: every published Web Mercator item's `r2_key` is under `web/`.
- [x] `publish.py --no-catalog`: WebP copies made and uploaded for the 29 mosaics that lacked one, so all 62 shown layers have one. Both Workers find a copy beside each COG, so both sites draw them at once.
- [x] Republish the catalog (`publish.py` without `--no-catalog`), which points each Web Mercator item's data at its WebP copy and unpublishes the six hidden Web Mercator items. Done 11 November 2026, after production got PR #9; both sites draw all 62 layers from WebP.
- [x] Delete the 62 lossless Web Mercator COGs of the shown mosaics from R2, 27.1 GB (bilby, 27 November 2026). Source-frame rasters stay: they are lossless lookups the click popup reads. Both sites checked after: every year draws from `web/`.
- [x] One run per benchmark site: memory-c, proof-a, steel-c (bilby, 27 November 2026: the newest unless it covers less). The other five runs, SOC195 and the -c runs' lossless Web Mercator COGs deleted, 10.3 GB.
- [ ] bilby's decision: the superseded 1962–63 v2 and 1985 v1 mosaics (16 objects, 2.0 GB).

## A view to share, the overlay off, and no zoom buttons

bilby's call (1 December 2026), on branch `feat/share-url`.

- [x] The roads overlay starts off on every visit; the page no longer remembers it (the labels still do).
- [x] The address holds the view as `#T/Z/X/Y` (year, zoom, longitude, latitude), kept up to date with `history.replaceState`, read on arrival and on `hashchange`.
- [x] No zoom buttons: pinch, scroll or double-click instead (bilby, 1 December 2026).
- [x] bilby tried it on hapmap-dev and asked for production (1 December 2026).

## No blank map between years

bilby's ask (9 December 2026), on branch `feat/hold-picture`.

- [x] On a change of year, the last picture that finished loading stays on screen, beneath the new one, until every tile of the new one in view is in; then it fades out. Fast scrubbing lets the half-loaded years go and keeps holding the last whole picture.
- [x] On hapmap-dev (version 52c85122) for bilby to try.
- [x] bilby tried it on hapmap-dev and asked for production (9 December 2026).

## No "View photograph", and no frame records

bilby's call (16 December 2026): the click popup no longer opens GA's photograph, and the 17,168 frame records under `stac/ga-frames/` go.
The popup keeps the photograph's name and the day it was flown, which come from the mosaic's own `source_frame` classes, not from the records.
hap-mosaics stops writing the records in the same change; see its own commit.

The order matters.
`mosaicFromItem()` calls `browse(sf['hap:frame_href'])`, and `browse()` calls `.replace` on it, so a catalog without `hap:frame_href` would stop every Blag Map mosaic from loading.
hap-mosaics keeps writing `hap:frame_href` until the page below is in production; only then does it go.

- [x] Page: take out the "View photograph" button, `openPhoto()`, `closePhoto()`, the `#photo` dialog and its styles in `index.html`.
- [x] Page: take out the popup's "Record" button, which opens a frame record in STAC Browser.
- [x] Page: `mosaicFromItem()` no longer reads `hap:frame_href`; drop `frameRecord` and `frameBrowse`.
- [x] Worker: `buildWebItems()` no longer needs to skip `/ga-frames/` children of the root (there never were any; harmless either way).
- [x] README: drop the line about "View photograph" opening GA's preview.
- [ ] bilby: `docs/specification.md` (lines 49–51) still describes the preview popup and its download link.
- [ ] Try it on hapmap-dev, then production.
- [x] hap-mosaics: once production has the page, stop writing `hap:frame_href` on `source_frame`. Done: the catalog has none now (17 December 2026), which is what broke arafura.hapmap.app — see below.
- [ ] bilby's decision: delete the 17,168 objects under `stac/ga-frames/` from R2, once production has the page. R2 deletion cannot be undone. Then bring `docs/r2-inventory.md` up to date.

## The arafura site drew nothing

bilby, 17 December 2026: the two layers on https://arafura.hapmap.app/ were in the catalog but not on the map.
In fact the whole site was blank: no years, no dots, no layers.

The cause was the order the backlog above warned about.
The arafura site was built on 14 December, from a page that still asked each item's `source_frame` for a `hap:frame_href`.
hap-mosaics has since stopped writing that link, so `browse()` was called with nothing and threw; the throw happened while the list of mosaics was being built, and one item with a missing link took all of them down.
The main site was unaffected: it had been rebuilt since, from the page that no longer reads `hap:frame_href`.

- [x] `browse()` gives no link rather than throwing.
- [x] An item the catalog describes badly is left out, with a word in the console, instead of taking the map down.
- [x] The attribution line and the popup leave the "Catalog record" link out when there is no link.
- [x] The arafura site rebuilt on the current `main` (Gitea PR #20, branch `fix/arafura-rebuild`), deployed to the `hapmap-arafura` Worker, version `e1d7d5ae`.
- [x] Checked in a browser: both years draw, 1950 and 1969–70.
- [x] bilby: merge PR #20 (17 December 2026). That puts the two Arnhem Bay mosaics on hapmap.app's `exclude` list, which is his call from 15 December; production will take it on the next build.

## The present day went grey where Esri has no imagery

bilby, 18 December 2026: Esri's imagery does not allow a close zoom in many
places, which limits comparing the present day with the photographs under it.
Even over-zoomed tiles would be useful.

Esri's World Imagery pyramid reaches level 19, but the imagery in it is not
everywhere that fine, and where it is not, Esri serves a flat grey tile
reading "Map data not yet available" — the same 2521 bytes, at every level,
in every place.
Measured on 18 December 2026: Canberra has level 19, most of the coast 18,
the Northern Territory 17, the Southern Ocean 13.
The source was declared `maxzoom: 19`, so the map asked for level 19 and drew
the grey tile, and the present day went blank exactly where a photograph lay
underneath.

- [x] The tiles come through an `esri://` protocol (`src/esri.js`) that recognises the grey tile and asks for the level below, and the level below that, until the imagery turns up, then crops that to the tile asked for and stretches it. Each tile gets the finest imagery that actually covers it: 19 in Canberra, 18 on the coast, 17 in the Territory.
- [x] The result is the picture MapLibre would have drawn had the source been declared at the shallower level: checked by pixel, the two differ by at most 5 of 255.
- [x] Where there is no imagery at any level, the tile is blank, so the dark backdrop shows through rather than a message about missing data.
- [x] The measurements, and Esri's own "Resolution Metadata" layers, which say how deep the imagery goes at any point: [docs/esri-overzoom.md](docs/esri-overzoom.md).
- [x] Deployed to `hapmap-dev` (version `2e9e935d`, branch `feat/esri-overzoom`): the present day at levels 19 to 21 over Port Macquarie is the imagery, stretched, and the grey tile is nowhere on the map.
- [x] Merged onto `main` (Gitea PR #22) and sent to production: Workers Builds succeeded on GitHub main `622dc33`, production is version `2b38d5c3`. Checked in a browser: the present day at level 21 over Port Macquarie is the imagery, stretched; at level 19 over Arnhem Bay it is the level 17 imagery; Canberra still has its own level 19.
- [ ] Other providers: the state services (ACT, NSW, and the rest) publish aerial deeper than Esri's, but their hosts do not resolve from hectar, so nothing was measured. Carto's satellite tiles now answer 404; Google, Bing, Mapbox, Nearmap and Stadia all want a key. Esri stays the present day for now. Worth settling from a network that can reach the state services — do not probe Geoscience Australia's, which is a source of the historical frames.

## A page of recently published mosaics

bilby's ask (17 December 2026): a page that works from the STAC catalog and shows the mosaics published most recently, each linking to its record.

- [x] `recent/index.html` and `src/recent.js`: the page reads `/web-items.json`, the Worker's slim index of the catalog's Web Mercator items, and falls back to walking `/stac/` as the map does.
- [x] One entry per mosaic: the Web Mercator item stands for the mosaic, with links to its record, to the mosaic on its own grid, and to the map with that year in view.
- [x] `vite.config.js`: build `recent/index.html` as a second page, so the Worker serves it at `/recent/`.
- [x] On hapmap-dev (version 08e72425), for bilby to try.
- [x] Merged onto `main` (branch `feat/recent-page-production`, 18 December 2026) and deployed to the `hapmap` Worker, so https://hapmap.app/recent/ works.

