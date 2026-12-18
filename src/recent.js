// The recently published mosaics, read from the STAC catalog.
//
// The Worker serves /web-items.json: every Web Mercator item in the
// catalog, in one file, made from the catalog in the R2 bucket. Each
// published mosaic has one such item — the Web Mercator copy the map
// draws — and a link to the mosaic it was made from, on its own grid.
// So one entry here is one mosaic.
//
// If the Worker cannot be reached, the page reads the catalog itself,
// as the map does: the catalog, every collection, and the items named
// as Web Mercator.

var SITE_URL = 'https://hapmap.app';

var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];

var SHOWN = 12; // mosaics to show before the rest are behind a button

function fetchJson(path) {
    return fetch(path).then(function (r) {
        if (!r.ok) throw new Error(path + ': HTTP ' + r.status);
        return r.json();
    });
}

// hapmap.app/stac/x -> /stac/x, so either Worker serves it.
function local(href) {
    return href ? href.replace(SITE_URL, '') : null;
}

// STAC Browser's address for a catalog object, in hash mode. The path
// after /stac/ is what STAC Browser reads, whether the catalog is on
// hapmap.app or on the dev server.
function browse(href) {
    var i = href.indexOf('/stac/');
    return '/browse/#/' + (i < 0 ? href : href.slice(i + '/stac/'.length));
}

// Every Web Mercator item in the catalog, in the catalog's own words.
async function loadItems() {
    try {
        return (await fetchJson('/web-items.json')).features;
    } catch (err) {
        console.warn('Reading the catalog instead:', err);
    }
    // The catalog's links are relative to the file they are in.
    var base = location.origin + '/stac/catalog.json';
    var root = await fetchJson(base);
    var index = root.links.find(function (l) { return l.rel === 'items'; });
    if (index) {
        return (await fetchJson(new URL(index.href, base).href)).features;
    }
    var children = root.links.filter(function (l) { return l.rel === 'child'; });
    var colls = await Promise.allSettled(children.map(function (l) {
        return fetchJson(new URL(l.href, base).href);
    }));
    var links = [];
    colls.forEach(function (c, i) {
        if (c.status !== 'fulfilled') return console.warn(c.reason);
        var collHref = new URL(children[i].href, base).href;
        c.value.links.forEach(function (l) {
            // The pipeline names every Web Mercator item with "-3857",
            // and a later version of one with "-3857-v2".
            if (l.rel === 'item' && /-3857(-v\d+)?\//.test(l.href)) {
                links.push(new URL(l.href, collHref).href);
            }
        });
    });
    var items = await Promise.allSettled(links.map(function (h) { return fetchJson(h); }));
    var found = [];
    items.forEach(function (r) {
        if (r.status !== 'fulfilled') return console.warn(r.reason);
        found.push(r.value);
    });
    return found;
}

// One mosaic, from the Web Mercator item that stands for it.
function mosaicFrom(item) {
    var p = item.properties;
    var link = function (rel) {
        return (item.links.find(function (l) { return l.rel === rel; }) || {}).href;
    };
    var self = link('self');
    var native = link('derived_from');
    var start = p.start_datetime || p.datetime || '';
    return {
        id: item.id,
        // The title names the mosaic; the CRS is the catalog's business.
        title: String(p.title || item.id).replace(/,\s*Web Mercator( \(v\d+\))?$/, ''),
        description: p.description || '',
        collection: (item.links.find(function (l) { return l.rel === 'collection'; }) || {}).title || item.collection || '',
        year: Number(start.slice(0, 4)),
        gsd: p.gsd,
        area: p['hap:footprint_km2'],
        frames: p['hap:frames'],
        films: p['hap:films'],
        engine: p['hap:engine'],
        status: p['hap:status'],
        created: p.created || '',
        thumbnail: local((item.assets || {}).thumbnail ? item.assets.thumbnail.href : null),
        record: self ? browse(self) : null,
        native: native ? browse(native) : null,
        bbox: item.bbox || null,
        map: mapLink(item, start)
    };
}

// The map's address for a mosaic: its year, and a view that fits it.
// The map reads #year/zoom/longitude/latitude.
function mapLink(item, start) {
    if (!item.bbox || !start) return null;
    var b = item.bbox;
    var lng = (b[0] + b[2]) / 2;
    var lat = (b[1] + b[3]) / 2;
    var lonSpan = Math.max(b[2] - b[0], 1e-6);
    var latSpan = Math.max(b[3] - b[1], 1e-6);
    // A world 360 degrees wide is 256 pixels times two to the zoom.
    var zx = Math.log2(360 * 1000 / (lonSpan * 256));
    var zy = Math.log2(360 * 800 / (latSpan * 256));
    var zoom = Math.min(zx, zy, 15);
    zoom = Math.max(zoom, 2);
    return '/#' + Number(start.slice(0, 4)) + '/' + zoom.toFixed(2) +
        '/' + lng.toFixed(5) + '/' + lat.toFixed(5);
}

// "15 December 2026", from the catalog's own ISO date, read as it is
// written so that no timezone can move it to another day.
function niceDate(iso) {
    if (!iso) return '';
    var p = String(iso).slice(0, 10).split('-');
    if (p.length < 3) return p[0];
    return Number(p[2]) + ' ' + MONTHS[Number(p[1]) - 1] + ' ' + p[0];
}

function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}

function number(n) {
    return Number(n).toLocaleString('en-AU', { maximumFractionDigits: 0 });
}

// The facts under a mosaic's title.
function metaLine(m) {
    var bits = [];
    if (m.collection) bits.push(esc(m.collection));
    if (m.year) bits.push('flown ' + m.year);
    if (m.gsd) bits.push(Number(m.gsd).toFixed(2).replace(/\.?0+$/, '') + ' m');
    if (m.area) bits.push(number(m.area) + ' km²');
    if (m.frames) bits.push(number(m.frames) + ' frames');
    if (m.engine) bits.push(esc(m.engine));
    return bits.join(' · ');
}

function card(m) {
    var links = '';
    if (m.record) {
        links += '<a href="' + esc(m.record) + '" target="_blank" rel="noopener">STAC record</a>';
    }
    if (m.native) {
        links += '<a href="' + esc(m.native) + '" target="_blank" rel="noopener">on its own grid</a>';
    }
    if (m.map) {
        links += '<a href="' + esc(m.map) + '">on the map</a>';
    }
    var thumb = m.thumbnail
        ? '<a class="thumb" href="' + esc(m.record || '#') + '" target="_blank" rel="noopener">' +
          '<img src="' + esc(m.thumbnail) + '" alt="" loading="lazy"/></a>'
        : '<span class="thumb"></span>';
    return '<li class="card">' + thumb +
        '<div class="body">' +
        '<h2>' + (m.record
            ? '<a href="' + esc(m.record) + '" target="_blank" rel="noopener">' + esc(m.title) + '</a>'
            : esc(m.title)) + '</h2>' +
        '<p class="meta">' + metaLine(m) + '</p>' +
        '<p class="meta">Added ' + esc(niceDate(m.created)) + '</p>' +
        (m.description ? '<p class="desc">' + esc(m.description) + '</p>' : '') +
        '<p class="links">' + links + '</p>' +
        '</div></li>';
}

function main() {
    var status = document.getElementById('status');
    var list = document.getElementById('list');
    var more = document.getElementById('more');

    loadItems().then(function (items) {
        var mosaics = items
            .filter(function (i) { return i.properties && i.properties['hap:publish'] !== false; })
            .map(mosaicFrom)
            .sort(function (a, b) {
                return (b.created || '').localeCompare(a.created || '') ||
                    a.id.localeCompare(b.id);
            });

        if (!mosaics.length) {
            status.textContent = 'The catalogue holds no published mosaics.';
            return;
        }
        status.remove();

        var draw = function (n) {
            list.innerHTML = mosaics.slice(0, n).map(card).join('');
        };
        draw(SHOWN);

        if (mosaics.length > SHOWN) {
            more.textContent = 'Show all ' + mosaics.length + ' mosaics';
            more.hidden = false;
            more.addEventListener('click', function () {
                draw(mosaics.length);
                more.hidden = true;
            });
        }
    }).catch(function (err) {
        console.error(err);
        status.className = 'error';
        status.textContent = 'The catalogue could not be read: ' + err.message;
    });
}

main();
