# The present day, and the grey tiles where Esri has no imagery

## What Esri serves

Esri's World Imagery is a tile pyramid that reaches level 19, but the imagery
inside it is not everywhere that fine.
The service description says as much: one metre or better in many parts of the
world, 0.5 m across the United States and parts of Western Europe, and 1 m
across the rest of it, with 0.3 m Vantor imagery over some cities and much
finer community-contributed aerial photography here and there.

Where the source photograph is coarser than the level being asked for, Esri
serves a flat grey tile reading **"Map data not yet available"**.
It is the same tile everywhere: the same 2521 bytes, at every level, in every
place, which makes it easy to recognise and to step over.

Measured on 18 December 2026, by fetching the tile for a point and looking at
its pixels:

| place | deepest level with imagery | at that level |
| --- | --- | --- |
| Canberra | 19 | 0.3 m |
| Port Macquarie, NSW | 18 | 0.34 m |
| Arnhem Bay, NT | 17 | 0.31–0.5 m |
| the Southern Ocean | 13 | — |

So the depth changes with the ground, and no single level is right for the
whole country.
Canberra has level 19 and shows it; most of Australia stops at 18; the
Northern Territory stops at 17.

Esri publishes the answer, in the same service: layers 5 to 18 of the
`World_Imagery` MapServer are "Resolution Metadata" feature layers, one per
imagery class, each carrying a `MaxMapLevel`.
A point query on them says exactly how deep the imagery goes at that spot,
and it agreed with every tile fetched: Canberra 19, Port Macquarie 18, Arnhem
Bay 17.
The service is also open to the browser, `Access-Control-Allow-Origin: *` on
both the tiles and the queries.

The `export` endpoint, which would render any area at any resolution, is not
available on this service: `exportTilesAllowed` is false.

## What the map did about it

The source was declared with `maxzoom: 19`, so MapLibre asked Esri for level
19 tiles and drew whatever came back.
Where level 19 is the grey tile, the present day went blank: a grey field
with a message on it, where the historical photograph underneath was the only
thing worth looking at.

MapLibre will over-zoom a raster source: past the source's `maxzoom` it asks
for tiles at that level and stretches them.
Asking for level 18 instead would have shown the right imagery everywhere
except Canberra, where it would have given up real level 19 detail for a
blurred copy of level 18.

So the tiles come through a protocol of their own, [`src/esri.js`](../src/esri.js),
which walks down the pyramid to find the imagery that is actually there:

1. The tile is fetched and checked against the checksum of Esri's grey tile.
2. If it is the grey tile, the level below is fetched instead, and again
   below that, down to level 10.
3. The tile that has imagery is cropped to the part of it that covers the tile
   asked for, and drawn stretched.

Each tile therefore gets the finest imagery that actually covers it, rather
than one level chosen for the whole map: level 19 in Canberra, 18 over most
of the coast, 17 in the Territory.
The result is the same picture MapLibre would have drawn had the source been
declared at the shallower level — checked by pixel, the two differ by at most
5 of 255 — but it is chosen per tile rather than per map.

Where there is no imagery at any level, the tile is blank rather than grey, so
the dark backdrop shows through instead of a message about missing data.

The cost is a few extra requests in the places where the imagery is shallow:
the grey tile at each level is fetched and found wanting, and the tiles
below it are shared by the four tiles above them.

## Other providers

The obvious ones cannot be reached from this machine, so nothing was measured
for them.

The state and territory governments publish their own aerial photography, at
0.1–0.3 m over the cities — deeper than Esri's, and their own historical
series in the case of NSW.
Their hosts do not resolve from hectar (`gis.act.gov.au`,
`basemap.nsw.gov.au` and `services.six.nsw.gov.au` all fail to resolve), so
their tile pyramids, their deepest level with imagery and their terms could
not be checked.
They are also, as a rule, services for a government portal rather than a
public tile endpoint: some are WMTS with a RESTful tile path, some need a
registered key, and a few are behind a portal that will not serve tiles
without one.

The other public raster basemaps reachable from here do not go deeper:
Carto's satellite tiles now answer 404, and its street basemap is not
imagery at all. Google, Bing, Mapbox, Nearmap and Stadia all want an API
key, and the first three licence their tiles for use in a map of this kind.

So Esri remains the present day, and the question of whether one of the
state services should replace it, or sit under it over the cities, is still
open — and should be settled from a network that can reach them.

Note for anyone picking this up: Geoscience Australia is a source of the
historical frames for this project, and its services are not to be probed.
