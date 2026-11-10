// The union of every mosaic's footprint: where the site has a photograph
// from any year. Merging 62 footprints of a few hundred points each takes
// a fifth of a second on a desktop and longer on a phone, so it runs here,
// off the page's thread. In: a list of polygons, each a list of [lng, lat]
// rings. Out: MultiPolygon coordinates.
import polygonClipping from 'polygon-clipping';

self.onmessage = function (e) {
    self.postMessage(polygonClipping.union.apply(null, e.data));
};
