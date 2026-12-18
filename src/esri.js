// An `esri://` protocol for MapLibre: draws Esri World Imagery without the
// grey "Map data not yet available" tiles that stand in for imagery the
// service does not have.
//
// Esri's World Imagery pyramid reaches level 19, but its imagery is not
// everywhere that fine. Outside the Australian cities the source photographs
// are about half a metre to the pixel, so from level 18 up, and from level 17
// up in the Northern Territory, every tile is the same grey placeholder: the
// same 2521 bytes, at every level, in every place. Ask for one and the
// present day goes blank exactly where the historical photograph beneath it
// is the only thing worth looking at.
//
// So a tile that turns out to be that placeholder is asked for again one
// level down, and again below that, until the imagery turns up. The tile that
// comes back is cropped to the part of it that covers the tile asked for, and
// drawn stretched, so the map over-zooms Esri's imagery rather than Esri's
// apology for it. Each tile gets the finest imagery that actually covers it,
// rather than one level chosen for the whole map.

const SIZE = 256;        // Esri's tiles are 256 px square
const FLOOR = 10;        // the deepest level Esri has any imagery at
const CACHE_MAX = 96;    // tiles kept, across all levels

// Esri's grey tile: a flat "Map data not yet available", the same everywhere.
// Checked by a checksum of its bytes, so that no round trip is needed to
// recognise it. If Esri changes the tile, this number must change too; the
// map goes grey in the meantime, which is a plain enough thing to see.
const GREY_CHECKSUM = 0x92d9118f;

// ---------------------------------------------------------------------------
// Tiles, kept so that the four tiles sharing an ancestor fetch it once
// ---------------------------------------------------------------------------

const tiles = new Map(); // "level/x/y" -> entry

function urlFor(base, level, x, y) {
    return 'https://' + base + '/' + level + '/' + y + '/' + x;
}

function checksum(bytes) {
    let h = 0x811c9dc5;
    for (let i = 0; i < bytes.length; i++) {
        h ^= bytes[i];
        h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
}

function abortError() {
    return new DOMException('Tile no longer needed', 'AbortError');
}

// The tile at a level, decoded, or null when that level has nothing but the
// grey. Its promise is shared by everything that wants the same tile.
function tile(base, level, x, y) {
    const key = level + '/' + x + '/' + y;
    let entry = tiles.get(key);
    if (!entry) {
        const controller = new AbortController();
        entry = { controller, users: 0, bitmap: null };
        entry.promise = fetch(urlFor(base, level, x, y), { signal: controller.signal })
            .then(async (res) => {
                if (!res.ok) throw new Error('ESRI tile ' + res.status);
                const buffer = await res.arrayBuffer();
                const bytes = new Uint8Array(buffer);
                if (checksum(bytes) === GREY_CHECKSUM) return null;
                const type = res.headers.get('content-type') || 'image/jpeg';
                entry.bitmap = await createImageBitmap(new Blob([bytes], { type: type }));
                return entry.bitmap;
            })
            .catch((err) => {
                if (tiles.get(key) === entry) tiles.delete(key);
                throw err;
            });
        tiles.set(key, entry);
        // The oldest tile out first; a tile nobody has waited for yet is
        // still fetching, so it is stopped.
        while (tiles.size > CACHE_MAX) {
            const oldest = tiles.keys().next().value;
            const gone = tiles.get(oldest);
            tiles.delete(oldest);
            if (!gone.bitmap && gone.users === 0) gone.controller.abort();
        }
    }
    entry.users++;
    return entry;
}

// Wait for a tile, giving up when the map no longer wants it. The tile
// itself carries on arriving: another tile of the four may want it.
function waitFor(entry, signal) {
    return new Promise((resolve, reject) => {
        let done = false;
        const finish = (fn, value) => {
            if (done) return;
            done = true;
            signal?.removeEventListener('abort', onAbort);
            fn(value);
        };
        function onAbort() {
            entry.users--;
            finish(reject, abortError());
        }
        if (signal) {
            if (signal.aborted) return onAbort();
            signal.addEventListener('abort', onAbort, { once: true });
        }
        entry.promise.then(
            (v) => { entry.users--; finish(resolve, v); },
            (e) => { entry.users--; finish(reject, e); }
        );
    });
}

// ---------------------------------------------------------------------------
// The part of an ancestor that covers the tile asked for
// ---------------------------------------------------------------------------

function canvasOf(w, h) {
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
}

// The tile asked for sits in the corner of its ancestor, a square of
// 256/2^k pixels, k levels down.
function crop(bitmap, ox, oy, side) {
    const canvas = canvasOf(SIZE, SIZE);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, ox, oy, side, side, 0, 0, SIZE, SIZE);
    if (canvas.transferToImageBitmap) return canvas.transferToImageBitmap();
    return createImageBitmap(canvas);
}

// ---------------------------------------------------------------------------
// The protocol
// ---------------------------------------------------------------------------

let blank = null;

// Nothing at any level: a blank tile, so the backdrop shows through rather
// than Esri's grey.
function blankTile() {
    if (!blank) blank = createImageBitmap(new ImageData(SIZE, SIZE));
    return blank;
}

// The finest imagery that covers this tile: the tile itself if Esri has it,
// or the nearest ancestor that does, cropped to the tile's own patch of it.
async function resolve(base, z, x, y, signal) {
    for (let level = z; level >= FLOOR; level--) {
        const k = z - level;
        const ax = x >> k;
        const ay = y >> k;
        const bitmap = await waitFor(tile(base, level, ax, ay), signal);
        if (!bitmap) continue; // this level is grey everywhere
        if (k === 0) return bitmap;
        const side = SIZE / (1 << k);
        return crop(bitmap, (x - (ax << k)) * side, (y - (ay << k)) * side, side);
    }
    return null;
}

export async function esriProtocol(params, abortController) {
    const m = /^esri:\/\/(.+)\/(\d+)\/(\d+)\/(\d+)$/.exec(params.url);
    if (!m) throw new Error('Not an esri:// tile: ' + params.url);
    const base = m[1];
    const z = Number(m[2]);
    const y = Number(m[3]);
    const x = Number(m[4]);
    const bitmap = await resolve(base, z, x, y, abortController?.signal);
    return { data: bitmap || blankTile() };
}

// The tile URL as the map should ask for it. Esri's tiles go through the
// protocol, so that the grey tile can be stepped over; anything else is
// left alone.
export function esriTiles(url) {
    if (!/^https:\/\/[^/]*arcgisonline\.com\//.test(url)) return url;
    return url.replace(/^https:\/\//, 'esri://');
}
