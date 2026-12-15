# W-300: icons: Lucide icon library in core, with jPulse, plugin, and site icon layers

## Status

Design, pending review (2026-12-14). Target: jPulse v2.0.x (version number to be set by the maintainer). No code yet.

## Objective

Move the Lucide-based icon library that BubbleMap built for its bubble icon picker into the jPulse Framework, so every jPulse site gets about 2,400 data-driven, user-selectable icons out of the box. Icons come from four layers: Lucide upstream, a curated jPulse set, plugins, and the site. A site or plugin adds an icon by dropping an SVG file into a known folder and restarting the app. No build step is needed outside the framework repo.

The framework also ships:

- a merged icon manifest built in memory at app start, served by a small icon controller
- `jPulse.icons`, client helpers to render and look up icons
- `jPulse.UI.input.iconSelect`, a form widget that looks like `jpSelect` with a small live preview
- `/jpulse-icons/`, a public page to browse, search, and copy icon names

**Design principle:** icons work like every other jPulse asset. Site overrides plugin, plugin overrides framework, resolved file by file by the existing `PathResolver`. The URL of an icon never says which layer supplied it.

---

## Scope

**In scope:**

| Feature | W-300 |
|---|---|
| Lucide icon set (`lucide-static`, pinned devDependency) shipped in the framework package | ✅ |
| Curated jPulse icon set (file types, priorities, legacy brand marks, AI vendor marks) | ✅ |
| Framework build script that merges Lucide and the jPulse set into one output folder | ✅ |
| Plugin icon layer (`plugins/<name>/webapp/static/assets/jpulse-icons/`) | ✅ |
| Site icon layer (`site/webapp/static/assets/jpulse-icons/`) | ✅ |
| Runtime merge of all layers at app start, kept in memory | ✅ |
| `.jpulse/icons-manifest.json` written as a diagnostic artifact | ✅ |
| `GET /api/1/icon/manifest` and `/assets/jpulse-icons/icons-manifest.json` served from memory | ✅ |
| `jPulse.icons` client helpers | ✅ |
| `jPulse.UI.input.iconSelect` widget, schema `inputType: 'iconSelect'` | ✅ |
| `/jpulse-icons/` browser page (public, no navigation entry) | ✅ |
| Sample plugin icon in `hello-world` to exercise the plugin layer | ✅ |
| Tests and user documentation | ✅ |

**Out of scope** (see `## Technical Debt`):

- reload of icons without app restart
- server-side Handlebars icon helper
- moving existing inline SVG icons in framework views to the library
- BubbleMap migration (a separate BubbleMap work item, see §13)

---

## Related Work Items

- **W-014**: site override system, `site/webapp/` wins over `webapp/`
- **W-045**: plugin infrastructure, `PathResolver.resolveModuleWithPlugins()`, plugin load order
- **W-096** (v1.2.3): inline Lucide SVG icons in admin dashboard and hello demo pages
- **W-112**: metrics providers (candidate, see TD-11)
- **W-148**: `jPulse.UI.input.*` widget family and schema-driven forms
- **W-189**: `_resolveInputType()`, schema `inputType` resolution, `jpSelect` / `jpCombo` schema integration, `onInit(ctx)` widget options
- **W-199**: startup races on `.jpulse/*.json`, `CommonUtils.writeFileAtomic()`
- **BubbleMap T-192**: `jPulse.site.iconPicker`, `bin/build-svg-icon-assets.js`, the reference implementation

---

## Decisions

| # | Topic | Decision |
|---|---|---|
| D1 | Bundling | Ship in framework core, not as a plugin. Icons are infrastructure like `jpulse-common.js`; static resolution already layers site → plugins → framework; a plugin would add lifecycle (enable state, load order, version gates) for no benefit. |
| D2 | Public namespace | Reserved framework paths `/jpulse-icons/` (browser page) and `/assets/jpulse-icons/` (assets), parallel to `/jpulse-docs/` and `/assets/jpulse-docs/`. `/assets/icons/` stays free for sites. |
| D3 | Same path in every layer | `webapp/static/assets/jpulse-icons/`, `plugins/<name>/webapp/static/assets/jpulse-icons/`, `site/webapp/static/assets/jpulse-icons/`. Each holds `svg/<name>.svg` and an optional `icons-manifest.json`. |
| D4 | SVG precedence | File by file through the existing static fallback: site, then active plugins in load order, then framework. Same as every other static asset. |
| D5 | Manifest merge | At app start, in memory, by a new `IconManager` utility. Written through to `.jpulse/icons-manifest.json` with `CommonUtils.writeFileAtomic()`. No fast-path cache read on start (TD-01). |
| D6 | Manifest URLs | `GET /api/1/icon/manifest` (framework API shape) and `GET /assets/jpulse-icons/icons-manifest.json` (raw manifest). Both served by the icon controller from memory, so a site or plugin input manifest at that path is never served by the static fallback by mistake. |
| D7 | Framework build | `bin/build-icon-assets.js`, run by maintainers on Lucide upgrade or jPulse set change. Sites and plugins never build. |
| D8 | Lucide version | `lucide-static` pinned as an exact devDependency, like `katex`. Upgrade on purpose: `npm install -D lucide-static@x.y.z`, then run the build. No wrapper that installs latest. |
| D9 | Manifest source info | No per-icon `source` field. Top-level name arrays `jpulse`, `plugins[]`, `site`; Lucide is the implicit default. |
| D10 | Counts | `count.<source>` is the number of icons the source supplies. `count.overridden.<source>` is how many of those lose to a higher layer with the same name. No `overridden.site` (nothing outranks the site). `count.total` is the number of unique active icons. |
| D11 | Widget | `jPulse.UI.input.iconSelect`, schema `inputType: 'iconSelect'`. Looks like `jpSelect`, plus a preview. A thin wrapper over `jpSelect`. |
| D12 | Preview hook | Keep the existing `jpSelect` option `onOptionPreview(value, label)`; `(null, null)` means highlight cleared. No new hook, no rename. |
| D13 | Browser page | `/jpulse-icons/`, public, no navigation entry. Search names and tags, filter by source, copy names. |
| D14 | Plugin enable/disable | Same as the rest of the plugin system: restart required (`restartRequired: true` already returned by the plugin API). |

---

## Spec Review Notes

Points found while checking the proposed spec against the code. Items marked **(proposed)** change or add to what was discussed; please confirm or reject in `## Open Questions`.

1. **Package size is smaller than 11 MB.** BubbleMap's `svg/` folder is 9.4 MB on disk, but the 2,404 files hold only 1.16 MB of SVG text (111 KB gzipped). The rest is 4 KB filesystem block overhead per file. The npm tarball grows by roughly 0.2 MB; installed size grows by about 10 MB on a 4 KB-block filesystem. The manifest is 488 KB raw, 71 KB gzipped.
2. **Brand icons are no longer in Lucide.** `lucide-static` 1.73.0 has 2,359 icons and no `github.svg` etc. BubbleMap's custom set restores those marks. They become part of the jPulse set (§3), with a trademark note (§10).
3. **`.jp-icon` is taken.** `webapp/view/jpulse-common.css` already defines `.jp-icon` (64px dashboard icon) and `.jp-icon-container`. New classes use `jp-icon-glyph` and `jp-icon-select-*`.
4. **Static fallback would serve input manifests.** Without a route, `/assets/jpulse-icons/icons-manifest.json` resolves to the site's input manifest (or the first plugin's), not the merged one. Resolved by D6.
5. **Unmanifested SVGs (proposed).** SVG precedence is file based (D4), so a site that drops `svg/search.svg` changes what every user sees even without a manifest row. If the merge ignored that file (BubbleMap warns and ignores), the manifest would say "Lucide" for an icon the site replaced. Proposal: an SVG in a layer's `svg/` folder is an icon of that layer whether or not the manifest lists it; the manifest only adds tags. The manifest file becomes optional. A manifest row without an SVG is skipped with a warning.
6. **Curated source must not be public (proposed).** Keeping the jPulse source set under `webapp/static/assets/jpulse-icons/jpulse/` would serve it at `/assets/jpulse-icons/jpulse/svg/...` and copy it into every site. Proposal: keep the source outside `webapp/static/`, see Q1.
7. **Plugin precedence follows load order.** `PathResolver` returns the first active plugin in `loadOrder`, and dependencies load first, so a dependency plugin's icon wins over a dependent plugin's icon with the same name. The merge mirrors this exactly so the manifest matches what is served. See TD-03.
8. **Precomputed JSON and ETag.** Express computes a weak ETag over the body on every `res.json()`. For a 488 KB body that is a hash per request. `IconManager` serializes once and computes the ETag once; the controller answers `If-None-Match` with 304.
9. **Browser page request count.** A grid of 2,400 mask images is 2,400 SVG requests. The page renders in batches as the user scrolls (§9).
10. **Tests must not write the live `.jpulse/`.** `IconManager` takes an output path, and unit tests pass a temp folder.
11. **Third-party notice.** `webapp/static/common/readme.txt` lists vendored packages (katex, marked, prism, vue). Lucide is listed there too, and its LICENSE (ISC, with the Feather MIT notice) is copied next to the icons.
12. **Client namespace (proposed).** The earlier proposal named the helpers `jPulse.UI.icons`. `jPulse.UI.*` holds widgets; general helpers live at top level (`jPulse.string`, `jPulse.markdown`, `jPulse.clipboard`). Proposal: `jPulse.icons` for helpers, `jPulse.UI.input.iconSelect` for the widget. See Q4.

---

## Technical Design

### 1. File Layout

```text
<repo>/                                         # framework repo only, not shipped (see Q1)
└── assets-src/jpulse-icons/
    ├── icons-manifest.json                     # curated jPulse names and tags
    └── svg/<name>.svg                          # curated jPulse SVGs

webapp/static/assets/jpulse-icons/              # framework output, generated, committed, shipped
├── LICENSE                                     # copied from lucide-static
├── README.md                                   # "generated, do not edit; see docs"
├── icons-manifest.json                         # framework base manifest (Lucide + jPulse)
└── svg/<name>.svg                              # Lucide + jPulse, jPulse wins on name clash

plugins/<name>/webapp/static/assets/jpulse-icons/   # plugin layer, hand-authored
├── icons-manifest.json                         # optional, tags only
└── svg/<name>.svg

site/webapp/static/assets/jpulse-icons/         # site layer, hand-authored
├── icons-manifest.json                         # optional, tags only
└── svg/<name>.svg

.jpulse/icons-manifest.json                     # merged manifest, written at app start
```

`bin/jpulse-update.js` replaces the site's copy of `webapp/` wholesale, so new, changed, and removed framework icons reach sites on update with no extra step.

The static fallback in `webapp/routes.js` already resolves `static/assets/jpulse-icons/svg/<name>.svg` through `PathResolver.resolveModuleWithPlugins()`. No change is needed for SVG serving. nginx proxies `^~ /assets/` to Node, so the same holds in production, and its `gzip_types` already include `application/json`.

### 2. Icon Names and SVG Authoring

- Name pattern: `^[a-z0-9]+(-[a-z0-9]+)*$`, at most 64 characters. Files with other names are ignored with a warning. This is the same rule as BubbleMap's `slug()`.
- The file name is the icon name: `svg/file-type-pdf.svg` is `file-type-pdf`.
- Authoring rule for jPulse, plugin, and site icons: Lucide style. 24×24 `viewBox`, `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, round caps and joins. Icons render as a CSS mask (§8), so they are always one color; colors inside the SVG are ignored by the mask. All 45 BubbleMap custom icons already follow this rule.
- An optional first-line comment such as `<!-- custom icon: file-type-pdf -->` is allowed.

### 3. jPulse Icon Set

Initial set: the 44 generic icons from BubbleMap's `custom/` folder. Only `bubblemap` stays in BubbleMap.

| Group | Icons |
|---|---|
| File types | `file-type-csv`, `-doc`, `-generic`, `-json`, `-md`, `-odt`, `-pdf`, `-ppt`, `-rtf`, `-txt`, `-vsd`, `-xls`, `-xml`, `-zip`, `file-eye` |
| Priority | `priority-1` … `priority-5` |
| Misc | `rail-symbol` |
| Legacy brand marks (removed from Lucide) | `chrome`, `chromium`, `codepen`, `codesandbox`, `dribbble`, `facebook`, `figma`, `framer`, `github`, `gitlab`, `instagram`, `linkedin`, `pocket`, `slack`, `trello`, `twitch`, `twitter`, `youtube` |
| AI vendors | `anthropic`, `claude`, `gemini`, `openai` |
| Heritage | `twiki` |

The exact list is Q3.

### 4. Manifest Format

**Layer input manifest** (`assets-src/jpulse-icons/`, plugin, and site; same shape as BubbleMap's `custom/icons-manifest.json`):

```json
{
  "icons": [
    { "name": "file-type-pdf", "tags": [ "file-type", "pdf", "document" ] }
  ]
}
```

`tags` is optional. Unknown keys are ignored.

**Framework base manifest** (`webapp/static/assets/jpulse-icons/icons-manifest.json`, written by the build):

```json
{
  "lucideVersion": "1.73.0",
  "builtAt": "2026-12-14T05:22:10.795Z",
  "count": {
    "lucide": 2359,
    "jpulse": 44,
    "overridden": { "lucide": 0 },
    "total": 2403
  },
  "jpulse": [ "anthropic", "chrome", "..." ],
  "icons": [
    { "name": "a-arrow-down", "tags": [ "alphabet", "..." ] }
  ]
}
```

**Merged manifest** (in memory, `.jpulse/icons-manifest.json`, both URLs). Example with one plugin icon and a site that adds `bubblemap` and replaces Lucide's `search`:

```json
{
  "lucideVersion": "1.73.0",
  "builtAt": "2026-12-14T05:22:10.795Z",
  "mergedAt": "2026-12-14T08:00:03.120Z",
  "count": {
    "lucide": 2359,
    "jpulse": 44,
    "plugins": 1,
    "site": 2,
    "overridden": {
      "lucide": 1,
      "jpulse": 0,
      "plugins": 0
    },
    "total": 2405
  },
  "jpulse": [ "anthropic", "chrome", "..." ],
  "plugins": [
    { "name": "hello-world", "icons": [ "hello-world" ] }
  ],
  "site": [ "bubblemap", "search" ],
  "icons": [
    { "name": "search", "tags": [ "site-search" ] }
  ]
}
```

Rules:

- `icons` holds only winning entries, sorted by name (`localeCompare(..., 'en')`).
- The winner's tags replace the loser's tags; no tag merge (TD-04).
- `jpulse`, each `plugins[].icons`, and `site` list every icon the layer supplies, winners and losers, sorted. `plugins` is in load order.
- Invariant: `count.total === (count.lucide - overridden.lucide) + (count.jpulse - overridden.jpulse) + (count.plugins - overridden.plugins) + count.site`.
- Source of an icon on the client: in `site` → site; else the first plugin in `plugins` that lists it; else in `jpulse` → jPulse; else Lucide.
- `lucideVersion` replaces BubbleMap's ambiguous `version` (Q5). `builtAt` is the framework build time; `mergedAt` is app start.

### 5. Framework Build: `bin/build-icon-assets.js`

Run by framework maintainers. Not exposed through `npx jpulse`.

```bash
npm install -D lucide-static@1.73.0     # only when upgrading Lucide
npm run build:icons                     # = node bin/build-icon-assets.js
```

Inputs:

- `node_modules/lucide-static/icons/*.svg`, `tags.json`, `package.json` (version), `LICENSE`
- `assets-src/jpulse-icons/icons-manifest.json` and `svg/*.svg`

Steps:

1. Fail with a clear message if `lucide-static` is missing.
2. Refuse a downgrade: if the existing base manifest has a newer `lucideVersion` than the installed package, exit 1 (kept from BubbleMap).
3. Rebuild the output `svg/` fully: write Lucide SVGs, then jPulse SVGs on top. Delete any SVG not in either source. A full rebuild of about 2,400 small files takes well under a second, so BubbleMap's "skip Lucide copy if version unchanged" logic and its stale-custom tracking are dropped.
4. Apply the jPulse layer rules from §6 (unmanifested SVG included, manifest row without SVG skipped, invalid names skipped), logging each case.
5. Write the base manifest with BubbleMap's compact formatter (one icon per line pair, inline tags), copy `LICENSE`, keep `README.md`.
6. Print a summary: Lucide version, counts, overrides, skipped entries.

`package.json` changes: `"build:icons": "node bin/build-icon-assets.js"` in `scripts`, `"lucide-static": "1.73.0"` (exact) in `devDependencies`.

### 6. Runtime Merge: `webapp/utils/icon-manager.js`

New utility, static class like `PathResolver` and `PluginManager`.

```javascript
class IconManager {
    static async initialize(options = {})   // collect, merge, keep in memory, write artifact
    static refresh()                        // same work again; used by tests, later by TD-02
    static getManifest()                    // merged manifest object (read-only by convention)
    static getManifestResponse(format)      // { body, etag } for 'raw' or 'api', precomputed
    static getStats()                       // counts and warnings, for logs and later metrics
}
```

`options.outputPath` defaults to `<projectRoot>/.jpulse/icons-manifest.json`; `options.write === false` skips the artifact. Unit tests use a temp folder.

**Bootstrap:** new step 7.6 in `webapp/utils/bootstrap.js`, after plugin hooks are registered (7.4) and before `ViewController` (8). It needs `PluginManager.getActivePlugins()` and `appConfig.system` paths only; no database, no Redis. If bootstrap did not run (some test setups), the first `getManifest()` call initializes lazily.

**Layer collection:**

| Layer | Folder | Read |
|---|---|---|
| framework | `<appDir>/static/assets/jpulse-icons/` | base manifest only; the build already validated it, so the 2,400 files are not listed |
| plugin | `<plugin.path>/webapp/static/assets/jpulse-icons/` for each `getActivePlugins()` entry, in that order | `readdirSync(svg/)` plus optional manifest |
| site | `<siteDir>/static/assets/jpulse-icons/` | `readdirSync(svg/)` plus optional manifest |

Per plugin and site layer:

- SVG present, valid name → icon of this layer; tags from the manifest row if any.
- Manifest row, no SVG → skip, warn.
- Invalid name → skip, warn.
- Unreadable or malformed manifest → warn, treat the layer as SVG-only.
- Folder missing → layer empty, no log.

**Merge:** walk layers from lowest to highest (framework, plugins in reverse load order, site); a higher layer replaces the entry and increments `overridden.<loser source>`. This yields the same winner as `PathResolver`, which searches site, plugins in load order, framework.

**Failure handling:** if the framework base manifest is missing or corrupt, log an error and continue with plugin and site layers only; SVG serving is unaffected and the app keeps booting.

**Artifact:** `CommonUtils.writeFileAtomic(outputPath, json)`. In PM2 cluster mode every instance writes identical content; atomic rename prevents torn reads (W-199 pattern). Nothing reads the artifact back; it is for operators and support.

**Logging:** one info line at start, for example `icon-manager.initialize: 2405 icons (lucide 2358, jpulse 44, plugins 1, site 2; 1 overridden) in 18ms`, plus one warning per skipped file or row.

**Memory:** the merged object plus two precomputed JSON strings (raw and API shape) and their ETags, about 1.5 MB per process.

### 7. Icon Controller and Routes: `webapp/controller/icon.js`

Framework controller, routes registered in `webapp/routes.js` like the other framework controllers, placed before the static fallback.

| Route | Auth | Response |
|---|---|---|
| `GET /api/1/icon/manifest` | public | `{ success: true, data: <merged manifest> }` |
| `GET /assets/jpulse-icons/icons-manifest.json` | public | raw merged manifest |

Both:

- body and ETag from `IconManager.getManifestResponse()`, no per-request serialization or hashing
- `If-None-Match` match → 304
- `Cache-Control: no-cache` (revalidate each time; the ETag changes when a restart changes the merge)
- `Content-Type: application/json; charset=utf-8`

The API route follows controller conventions: `LogController.logRequest(req, 'icon.getManifest', ...)`, try/catch, `CommonUtils.sendError()` with i18n messages from `controller.icon.*`. The asset route behaves like a static file and is not request-logged.

No other endpoints. Search is client-side, SVGs are static files, refresh is TD-02.

### 8. Client: `jPulse.icons` and `jPulse.UI.input.iconSelect`

Both in `webapp/view/jpulse-common.js`; CSS in `webapp/view/jpulse-common.css`.

**`jPulse.icons`:**

```javascript
jPulse.icons = {
    manifestUrl: '/api/1/icon/manifest',
    slug(name),               // normalized name or '' (same rule as §2)
    url(name),                // '/assets/jpulse-icons/svg/<name>.svg' or ''
    glyphHtml(name, options), // <span class="jp-icon-glyph" ...>; options: size, title, className
    load(),                   // Promise<manifest>, fetched once per page via jPulse.api.get
    sourceOf(name),           // { source: 'site'|'plugin'|'jpulse'|'lucide', plugin? }
    search(query, options)    // name and tag match; options.source filter
};
```

`glyphHtml()` escapes the name, renders `aria-hidden="true"` unless `title` is given (then `role="img"` and `aria-label`).

**CSS:**

```css
.jp-icon-glyph {
    display: inline-block;
    width: var(--jp-icon-size, 1em);
    height: var(--jp-icon-size, 1em);
    vertical-align: -0.125em;
    background-color: currentColor;
    -webkit-mask: var(--jp-icon-url) center / contain no-repeat;
    mask: var(--jp-icon-url) center / contain no-repeat;
}
.jp-icon-select-row { ... }       /* preview + select, flex */
.jp-icon-select-preview { ... }   /* 32px round box, --jp-theme-border-color */
```

`currentColor` follows the theme. The inline `style="--jp-icon-url:url(...)"` is allowed by the default CSP (`style-src 'self' 'unsafe-inline'`), and the SVG is same-origin.

**`jPulse.UI.input.iconSelect`:**

```javascript
jPulse.UI.input.iconSelect.init(selectEl, {
    emptyLabel: '— No icon —',  // i18n default
    source: null,               // optional filter: 'lucide', 'jpulse', 'plugin', 'site', or array
    preview: true,
    search: true                // passed to jpSelect
});
```

Behavior (ported from BubbleMap `jPulse.site.iconPicker.bind()`):

- the native `<select>` holds the value; value is the plain icon name, empty means no icon
- wraps the select in `.jp-icon-select-row` with a `.jp-icon-select-preview` before it
- paints the current value at once, then `jPulse.icons.load()` fills the options
- option label `name (tag1, tag2, … up to 6)`, so the `jpSelect` search finds tags
- an unknown current value (icon removed, plugin disabled) is kept as an extra option, never dropped
- calls `jPulse.UI.input.jpSelect.init(selectEl, { search, onOptionPreview })`; `onOptionPreview(value)` paints `value`, and `(null, null)` paints the selected value again
- `change` repaints
- idempotent: a second `init` on the same element is a no-op

**Schema forms:** `_resolveInputType()` passes `iconSelect` through. The renderer adds an `iconSelect` branch next to `jpSelect` that emits the `<select>` and calls `iconSelect.init()` after render; `getFormData()` / `setFormData()` treat it as a single-value select. `fieldDef.source` maps to the `source` option. `onInit(ctx)` can still adjust `ctx.widgetOptions`.

```javascript
icon: { type: 'string', inputType: 'iconSelect', label: 'Icon' }
```

### 9. Browser Page: `/jpulse-icons/`

`webapp/view/jpulse-icons/index.shtml`, served by the existing `^/[a-zA-Z][a-zA-Z0-9-]*/$` route. Public, no navigation entry, standard header and footer, page-local `local-*` styles.

- toolbar: search box (names and tags), source filter (`jpSelect`: All, Lucide, jPulse, each active plugin, Site), result count
- summary line from `count`, including how many icons are overridden
- grid of tiles: 24px glyph and name; tiles render in batches of about 200 via `IntersectionObserver` so the browser loads only visible SVGs
- click a tile: copy the name with `jPulse.clipboard`, toast confirmation, side detail with tags, source, URL, and a `glyphHtml()` snippet
- query string `?q=…&source=…` kept in sync, so results can be linked
- all text from `view.jpulseIcons.*` translations

### 10. Licensing and Attribution

- Lucide: ISC, with an MIT notice for icons derived from Feather. `LICENSE` copied to `webapp/static/assets/jpulse-icons/LICENSE` by the build.
- `webapp/static/common/readme.txt`: add a Lucide line (version, license, location, how to rebuild).
- jPulse icons: original drawings in Lucide style, under the framework license.
- Brand marks: simplified stroke drawings of third-party trademarks, offered for linking to those services, as Lucide did before it dropped them. Documented as such in `docs/icons.md`; no endorsement implied.

### 11. Security

- Icons, manifest, and browser page are public; the manifest holds only names and tags.
- Icon names are validated on the server (merge) and client (`slug()`); `glyphHtml()` escapes everything it writes.
- SVGs are rendered as CSS masks, never inlined, so scripts inside an SVG cannot run in the page. Site and plugin authors still should not ship untrusted SVGs, since a direct visit to the SVG URL renders it as a document.
- No writes outside `.jpulse/icons-manifest.json`; no user input reaches the file system.

### 12. Performance

- Start: one `JSON.parse` of a 488 KB file, one `readdirSync` per plugin and site layer, a merge over about 2,400 entries. Expected in the low tens of milliseconds.
- Request: precomputed body; 304 on revalidation; nginx gzip in production (71 KB).
- Client: manifest loaded once per page; the `iconSelect` dropdown fetches only the previewed SVG; the browser page loads visible SVGs only.

### 13. Site Migration (BubbleMap, separate work item)

For reference; not part of W-300 deliverables.

- delete `site/webapp/static/assets/icons/` except `custom/svg/bubblemap.svg`, which moves to `site/webapp/static/assets/jpulse-icons/svg/bubblemap.svg` with its manifest row
- replace `/assets/icons/` URLs (`jpulse-common.js`, `map-intro.tmpl`, `map-canvas-draw.tmpl`, `map-canvas-actions.tmpl`, `maps-admin.shtml`, `bubble-file-client.test.js`) with `/assets/jpulse-icons/` or `jPulse.icons.url()`
- replace `jPulse.site.iconPicker` with `jPulse.UI.input.iconSelect` and `.site-icon-*` CSS with `.jp-icon-*`
- remove `bin/build-svg-icon-assets*`, the `lucide-static` devDependency, and the `build:icons` script
- stored icon names in bubble documents stay valid; all 2,404 names still exist

---

## i18n

New keys in `webapp/translations/en.conf` and `de.conf`:

- `controller.icon.*`: manifest error message
- `view.jpulseIcons.*`: page title, search placeholder, source filter labels, counts, copy toast, detail labels, empty result
- `view.ui.iconSelect.*` (or the existing widget key group): `emptyLabel`, preview label

Icon names and tags stay English (TD-09).

---

## Testing

**Unit (`webapp/tests/unit/`):**

- `utils/icon-manager.test.js`: temp-folder fixtures for framework, two plugins, and site; precedence (site over plugin, earlier plugin over later, plugin over framework); `count` and `overridden` values and the total invariant; unmanifested SVG included; manifest row without SVG skipped; invalid names skipped; malformed manifest; missing framework manifest; disabled plugin excluded; artifact written to the temp path only; ETag stable for equal input
- `bin/build-icon-assets.test.js`: fake `lucide-static` folder; jPulse wins on name clash; stale SVG removed; downgrade refused; LICENSE copied; manifest format
- `controller/icon.test.js`: both routes, response shapes, 304 on matching `If-None-Match`, headers
- `view/jpulse-icons-client.test.js` (jsdom): `slug()`, `url()`, `glyphHtml()` escaping, `sourceOf()` precedence, `search()`
- `view/icon-select.test.js` (jsdom): options from a stubbed manifest, label with tags, unknown value kept, preview on `onOptionPreview` and restore on `(null, null)`, idempotent init, schema `inputType: 'iconSelect'` render and get/set
- i18n audit picks up the new keys

**Integration (`webapp/tests/integration/`):**

- app start produces a merged manifest; `GET /api/1/icon/manifest` and the asset URL return it
- `/assets/jpulse-icons/svg/<name>.svg` resolves site, then plugin, then framework

**Manual:**

- `/jpulse-icons/`: search, filter, copy, scroll loading, light and dark theme
- `/jpulse-examples/forms.shtml`: `iconSelect` demo, keyboard and mouse preview
- add a site SVG without a manifest row, restart, see it as Site in the page
- PM2 cluster start: one artifact, no errors

---

## Implementation Plan

### Phase 1: assets and build

- add `lucide-static` (exact) devDependency and `build:icons` script
- create `assets-src/jpulse-icons/` from BubbleMap's 44 generic custom icons and manifest rows
- write `bin/build-icon-assets.js`; generate and commit `webapp/static/assets/jpulse-icons/`
- add the Lucide line to `webapp/static/common/readme.txt`

### Phase 2: runtime merge and API

- `webapp/utils/icon-manager.js`, bootstrap step 7.6
- `webapp/controller/icon.js`, routes in `webapp/routes.js`
- `hello-world` plugin sample icon
- unit and integration tests for merge, build, controller

### Phase 3: client

- `jPulse.icons`, `.jp-icon-glyph`, `.jp-icon-select-*`
- `jPulse.UI.input.iconSelect`, schema `iconSelect` branch
- forms examples demo, client tests

### Phase 4: browser page

- `webapp/view/jpulse-icons/index.shtml`, translations

### Phase 5: documentation and verification

- user docs (see Deliverables), CHANGELOG entry, work item text
- `npm test`, manual matrix

---

## Deliverables

- `package.json`:
    - `lucide-static` exact devDependency, `build:icons` script
- `bin/build-icon-assets.js` (new):
    - framework build: Lucide + jPulse set → `webapp/static/assets/jpulse-icons/`
- `assets-src/jpulse-icons/` (new, repo only; location per Q1):
    - `icons-manifest.json`, `svg/*.svg` (44 icons)
- `webapp/static/assets/jpulse-icons/` (new, generated):
    - `svg/*.svg` (about 2,403), `icons-manifest.json`, `LICENSE`, `README.md`
- `webapp/static/common/readme.txt`:
    - Lucide entry
- `webapp/utils/icon-manager.js` (new):
    - layer collection, merge, counts, precomputed responses, artifact
- `webapp/utils/bootstrap.js`:
    - step 7.6 `IconManager.initialize()`
- `webapp/controller/icon.js` (new):
    - `getManifest` (API) and `getManifestRaw` (asset URL)
- `webapp/routes.js`:
    - two routes, before the static fallback
- `webapp/view/jpulse-common.js`:
    - `jPulse.icons`, `jPulse.UI.input.iconSelect`, schema renderer `iconSelect` branch
- `webapp/view/jpulse-common.css`:
    - `.jp-icon-glyph`, `.jp-icon-select-row`, `.jp-icon-select-preview`
- `webapp/view/jpulse-icons/index.shtml` (new):
    - browser page
- `webapp/view/jpulse-examples/forms.shtml`:
    - `iconSelect` demo
- `webapp/translations/en.conf`, `de.conf`:
    - `controller.icon.*`, `view.jpulseIcons.*`, widget labels
- `plugins/hello-world/webapp/static/assets/jpulse-icons/` (new):
    - one sample icon and manifest row
- `webapp/tests/unit/...`, `webapp/tests/integration/...`:
    - tests listed under Testing
- `docs/icons.md` (new):
    - using icons, `jPulse.icons`, adding site and plugin icons, authoring rules, browser page, licensing, brand marks note
- `docs/jpulse-ui-reference.md`:
    - `iconSelect`; `jpSelect` `onOptionPreview` documented
- `docs/api-reference.md`:
    - `GET /api/1/icon/manifest`
- `docs/site-customization.md`, `docs/plugins/creating-plugins.md`:
    - icon layer sections
- `docs/README.md`:
    - index entry for `icons.md`
- `docs/CHANGELOG.md`, `docs/dev/work-items.md` (W-300 text only):
    - release notes, work item features and deliverables

---

## Technical Debt

### TD-01 — Fast-path start from `.jpulse/icons-manifest.json`

Reuse the artifact on start when nothing changed. A valid check needs more than one date: framework manifest mtime, enabled plugins and their load order, each layer manifest mtime, and each layer `svg/` folder mtime. Do this only if start-up profiling shows the merge matters.

### TD-02 — Reload without restart

`POST /api/1/icon/refresh` (admin), or register with the cache manager so `POST /api/1/cache/refresh` and the admin cache page include icons. Needs a cluster broadcast so all instances refresh, and must clear `PathResolver` cache entries under `static/assets/jpulse-icons/`.

### TD-03 — Plugin precedence order

Icons follow `PathResolver`: the first active plugin in load order wins, and dependencies load first. A dependent plugin cannot replace an icon of the plugin it depends on. If that matters, change it in `PathResolver` for all static assets, not only for icons.

### TD-04 — Tag-only entries and tag merging

Let a site or plugin add tags to an icon of a lower layer without supplying an SVG, or merge tags instead of replacing them.

### TD-05 — Server-side icon helper

A Handlebars helper or component, for example `{{icons.glyph "search"}}`, for server-rendered markup, matching `jPulse.icons.glyphHtml()`.

### TD-06 — Use the library in framework views

Replace inline Lucide SVGs in admin dashboard and demo pages, the `jpIcons.*` components where they duplicate library icons, and possibly `plugin.json` `icon` strings, with library names.

### TD-07 — Large dropdown performance

`iconSelect` fills `jpSelect` with about 2,400 options. Fine in BubbleMap today; if it becomes slow on low-end devices, add a virtualized list to `jpSelect` or a minimum search length before showing results.

### TD-08 — Manifest size

488 KB raw, 71 KB gzipped behind nginx. Without nginx (development) Node sends it uncompressed. Options: precompressed gzip body in `IconManager` with `Accept-Encoding` handling, or tags in a second, lazily loaded file.

### TD-09 — Translated tags

Tags are English. A per-language tag overlay would make search work in German and other languages.

### TD-10 — Multicolor icons

Mask rendering is single-color by design. An `<img>` rendering mode, flagged per icon in the manifest, would allow colored brand logos.

### TD-11 — Metrics provider

Register `icons` with `MetricsRegistry` (counts per source, overridden, skipped files) so the health and metrics page shows icon state.

### TD-12 — Sprite or bundled delivery

Pages that show many icons at once pay one request per icon. A generated SVG sprite or a combined data file could cut requests, at the cost of the simple file-per-icon override model.

### TD-13 — Lucide upgrade check

A test or CI check that the base manifest `lucideVersion` equals the installed `lucide-static` version, so an upgrade without a rebuild is caught.

### TD-14 — Site icon starter

`jpulse-update` or site setup could create an empty `site/webapp/static/assets/jpulse-icons/svg/` folder with a short README pointing to `docs/icons.md`.

---

## Open Questions

1. **Curated source location.** Proposal: `assets-src/jpulse-icons/` at repo top level, not in `package.json` `files`, so it is neither shipped nor served. Alternatives: `bin/jpulse-icons/` (ships, not served), or `webapp/static/assets/jpulse-icons/jpulse/` (ships and is served publicly, copied into every site).
2. **Unmanifested SVGs.** Proposal (Spec Review 5): an SVG without a manifest row is an icon of its layer, with no tags; the layer manifest is optional. BubbleMap's current behavior is warn and ignore.
3. **jPulse set contents.** Proposal: all 44 BubbleMap custom icons except `bubblemap`. Confirm `twiki`, `rail-symbol`, and `priority-1` … `priority-5` belong in the framework rather than in BubbleMap.
4. **Client namespace.** Proposal: `jPulse.icons` for helpers (earlier draft: `jPulse.UI.icons`).
5. **Version key.** Proposal: `lucideVersion` instead of BubbleMap's `version`, plus `builtAt` and `mergedAt`.
