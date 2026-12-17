// /site.json, made from layers.yaml: the catalog items to leave out, the
// present-day imagery, and the dark backdrop under every year. The build
// writes it into dist/; `npx vite` serves it fresh on every request.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import YAML from 'yaml';

// A second site can share this one's page and base layers: name an overlay
// file, in SITE_OVERLAY, whose keys replace layers.yaml's (see
// layers.arafura.yaml). Only `include`, `start` and `title` are new to it.
export function siteJson(root) {
    let spec = YAML.parse(readFileSync(join(root, 'layers.yaml'), 'utf8'));
    if (process.env.SITE_OVERLAY) {
        spec = { ...spec, ...YAML.parse(readFileSync(join(root, process.env.SITE_OVERLAY), 'utf8')) };
    }
    if (!spec.base) throw new Error('layers.yaml: no base layer');
    if (!spec.backdrop) throw new Error('layers.yaml: no backdrop');
    return {
        built: new Date().toISOString(),
        exclude: spec.exclude || [],
        // Only these catalog items, when named; otherwise every one not excluded.
        ...(spec.include ? { include: spec.include } : {}),
        // [west, south, east, north] to open on, when the address has no view.
        ...(spec.start ? { start: spec.start } : {}),
        ...(spec.title ? { title: spec.title } : {}),
        base: spec.base,
        backdrop: spec.backdrop,
    };
}
