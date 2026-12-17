# W-300: icons: Lucide icon library with jPulse, plugin, and site icon layers

## Status

Design, pending review (2026-12-14, revised after discussion; updated 2026-12-16 for the completed W-297 prerequisite, the plugin.json license-field removal, and the configure-time infrastructure-plugin installation add-on). Target: jPulse v2.0.x (version number to be set by the maintainer). No W-300 implementation code yet.

## Objective

Move the Lucide-based icon library that BubbleMap built for its bubble icon picker into the jPulse Framework, so every jPulse site gets about 2,400 data-driven, user-selectable icons through the framework distribution. Icons come from four layers: Lucide upstream (framework), a curated jPulse set shipped as the bundled `icons-jpulse` plugin, other plugins, and the site. A site or plugin adds an icon by dropping an SVG file into a known folder and restarting the app. No build step is needed outside the framework repo.

The framework also ships:

- a merged icon manifest built in memory at app start, served by a small icon controller
- `jPulse.icons`, client helpers to render and look up icons
- `jPulse.UI.input.iconSelect`, a form widget that looks like `jpSelect` with a small live preview
- a server-side `{{icon}}` Handlebars helper for inline SVG in server-rendered markup
- `/jpulse-icons/`, a public page to browse, search, and copy icon names

**Design principle:** icons work like every other jPulse asset. Site overrides plugin, plugin overrides framework, resolved file by file by the existing `PathResolver`. The URL of an icon never says which layer supplied it.

---

## Scope

**In scope:**

| Feature | W-300 |
|---|---|
| Lucide icon set (`lucide-static`) shipped in the framework package, build-generated | ✅ |
| Curated jPulse icon set (file types, priorities, legacy brand marks, AI vendor marks) as bundled `icons-jpulse` plugin | ✅ |
| `preventDisable` plugin.json flag (framework prerequisite, implemented in W-297) | ✅ |
| Framework build that copies Lucide into the framework icon folder | ✅ |
| Plugin icon layer (`plugins/<name>/webapp/static/assets/jpulse-icons/`) | ✅ |
| Site icon layer (`site/webapp/static/assets/jpulse-icons/`) | ✅ |
| Runtime merge of all layers at app start, kept in memory | ✅ |
| `.jpulse/icons-manifest.json` written as a diagnostic artifact | ✅ |
| `GET /api/1/icon/manifest` and `/assets/jpulse-icons/icons-manifest.json` served from memory | ✅ |
| `jPulse.icons` client helpers | ✅ |
| `jPulse.UI.input.iconSelect` widget, schema `inputType: 'iconSelect'` | ✅ |
| `{{icon}}` server-side Handlebars helper | ✅ |
| `/jpulse-icons/` browser page (public, no navigation entry) | ✅ |
| Bundled-plugin sync policy (framework prerequisite, implemented in W-297); `icons-jpulse` joins the bundled set | ✅ |
| Sample plugin icon in `hello-world` to exercise the plugin layer | ✅ |
| Tests and user documentation | ✅ |

**Out of scope** (see `## Technical Debt`):

- reload of icons without app restart
- moving existing inline SVG icons in framework views to the library
- BubbleMap migration (a separate BubbleMap work item, see §14)

---

## Related Work Items

- **W-014**: site override system, `site/webapp/` wins over `webapp/`
- **W-045**: plugin infrastructure, `PathResolver.resolveModuleWithPlugins()`, plugin load order
- **W-288** (v2.0.29, done): plugin override precedence fixed to later-in-load-order-wins; `loadPriority` added to plugin.json. Hard prerequisite: `icons-jpulse` pins `loadPriority: 1` so it sorts first in load order, becoming the lowest plugin layer that any other plugin can override
- **W-297** (v2.0.30, done, plus the configure-time infrastructure-install add-on now in the framework tree): `preventDisable` runtime enforcement and data-driven bundled-plugin sync. Hard prerequisite: `icons-jpulse` relies on the flag for disable protection, configure install-if-missing, and update force-sync-with-resurrection, while sample plugins keep sticky deletion across updates
- **W-096** (v1.2.3): inline Lucide SVG icons in admin dashboard and hello demo pages
- **W-112**: metrics providers (candidate, see TD-09)
- **W-148**: `jPulse.UI.input.*` widget family and schema-driven forms
- **W-189**: `_resolveInputType()`, schema `inputType` resolution, `jpSelect` / `jpCombo` schema integration, `onInit(ctx)` widget options
- **W-199**: startup races on `.jpulse/*.json`, `CommonUtils.writeFileAtomic()`
- **BubbleMap T-192**: `jPulse.site.iconPicker`, `bin/build-svg-icon-assets.js`, the reference implementation

---

## Decisions

| # | Topic | Decision |
|---|---|---|
| D1 | Bundling | The Lucide base ships in framework core (`webapp/static/assets/jpulse-icons/`, build-generated). The curated jPulse set ships as a bundled plugin `icons-jpulse`, so it layers and overrides like any plugin and proves the plugin layer end to end. |
| D2 | Public namespace | Reserved framework paths `/jpulse-icons/` (browser page) and `/assets/jpulse-icons/` (assets), parallel to `/jpulse-docs/` and `/assets/jpulse-docs/`. `/assets/icons/` stays free for sites. |
| D3 | Same path in every layer | `webapp/static/assets/jpulse-icons/`, `plugins/<name>/webapp/static/assets/jpulse-icons/`, `site/webapp/static/assets/jpulse-icons/`. Each holds `svg/<name>.svg` and an optional input manifest. |
| D4 | SVG precedence | File by file through the existing static fallback: site, then active plugins in reverse load order (later loads higher, per W-288), then framework. Same as every other static asset. |
| D5 | Manifest merge | At app start, in memory, by a new `IconManager` utility. Written through to `.jpulse/icons-manifest.json` with `CommonUtils.writeFileAtomic()`. No fast-path cache read on start (TD-01). |
| D6 | Manifest URLs | `GET /api/1/icon/manifest` (framework API shape) and `GET /assets/jpulse-icons/icons-manifest.json` (raw manifest). Both served by the icon controller from memory. Input manifests use unique per-layer filenames so static resolution can never confuse input with output: `lucide-manifest.json` (framework), `<plugin-name>-manifest.json` (plugins), `site-manifest.json` (site). |
| D7 | Framework build | `bin/build-icon-assets` bash wrapper run by maintainers: installs `lucide-static@latest`, then runs `node bin/build-icon-assets.js`. Sites and plugins never build. The build is a dumb Lucide copy; the jPulse set needs no build because it lives in the plugin layer directly. |
| D8 | Lucide version | The build tracks the installed `lucide-static` version in the base manifest. It skips the copy if the version is unchanged (fast no-op on repeated runs), unless `--force`. It refuses downgrades. |
| D9 | Manifest source info | No per-icon `source` field. Top-level name arrays `jpulse`, `plugins[]`, `site`; Lucide is the implicit default. `icons-jpulse` is reported as the `jpulse` source, hardcoded in `IconManager` (see §7). |
| D10 | Counts | `count.<source>` is the number of icons the source supplies. `count.overridden.<source>` is how many of those lose to a higher layer with the same name. No `overridden.site` (nothing outranks the site). `count.total` is the number of unique active icons. |
| D11 | Widget | `jPulse.UI.input.iconSelect`, schema `inputType: 'iconSelect'`. Looks like `jpSelect`, plus a preview. A thin wrapper over `jpSelect`. |
| D12 | Preview hook | Keep the existing `jpSelect` option `onOptionPreview(value, label)`; `(null, null)` means highlight cleared. No new hook, no rename. |
| D13 | Browser page | `/jpulse-icons/`, public, no navigation entry. Search names and tags, filter by source, copy names. |
| D14 | Plugin enable/disable | `icons-jpulse` is a bundled infrastructure plugin: `autoEnable: true`, `loadPriority: 1` (absolute floor, per W-288), and `preventDisable: true`. `preventDisable` is enforced in the plugin disable API (rejected with a clear message) and reflected in the admin UI (greyed-out button). Uninstall is not blocked; it is a destructive admin act outside the normal UI flow. |
| D15 | Distribution | `icons-jpulse` is bundled with the framework: it lives in the framework repo `plugins/icons-jpulse/`, ships in the npm package via `files`, is installed when missing by `npx jpulse configure` (never overwriting an existing directory), and is force-synced into sites by `npx jpulse update` (install-or-refresh, resurrects if deleted). Its version stays in sync with the framework. The sync policy is data-driven, derived from `preventDisable` in each bundled plugin's plugin.json - no hardcoded plugin names in the configure/update tools, no new setting (see the Plugin section). Sample plugins like `hello-world` follow the gentler sync-if-present policy, with install-if-missing in `configure` and never in `update`. |
| D16 | Server-side helper | `{{icon "search"}}` renders inline SVG at the invocation point. One combined helper; no `.glyph`/`.sprite` split, no sprite-with-`<use>` variant. |

---

## Spec Review Notes

Points found while checking the spec against the code. All resolved; kept here as design rationale.

1. **Package size is smaller than 11 MB.** BubbleMap's `svg/` folder is 9.4 MB on disk, but the 2,404 files hold only 1.16 MB of SVG text (111 KB gzipped). The rest is 4 KB filesystem block overhead per file. The npm tarball grows by roughly 0.2 MB; installed size grows by about 10 MB on a 4 KB-block filesystem. The manifest is 488 KB raw, 71 KB gzipped.
2. **Brand icons are no longer in Lucide.** `lucide-static` 1.73.0 has 2,359 icons and no `github.svg` etc. The jPulse set restores those marks, with a trademark note (§11).
3. **`.jp-icon` is taken.** `webapp/view/jpulse-common.css` already defines `.jp-icon` (64px dashboard icon) and `.jp-icon-container`. New classes use `jp-icon-glyph` and `jp-icon-select-*`.
4. **Static fallback input/output confusion, solved by naming.** Input manifests have unique per-layer filenames (D6), so `/assets/jpulse-icons/icons-manifest.json` unambiguously means the merged output. A stray input manifest named `icons-manifest.json` in a layer folder is dead: invisible because the controller intercepts that URL, unused by the merge. `IconManager` logs a warning if it sees one.
5. **Unmanifested SVGs are icons.** An SVG in a layer's `svg/` folder is an icon of that layer whether or not the manifest lists it; the manifest only adds tags, and the manifest file is optional. A manifest row without an SVG is skipped with a warning. Rationale: SVG precedence is file based (D4), so ignoring the file in the merge would make the manifest lie about what is served.
6. **No curated-source folder.** The earlier draft kept the jPulse set in `assets-src/` feeding the build. Under the plugin architecture the set lives directly in `plugins/icons-jpulse/webapp/static/assets/jpulse-icons/` as a served layer, so there is no source folder to hide and no copy step.
7. **Plugin precedence fixed in W-288.** `PathResolver` now resolves later-in-load-order-wins among plugins, and dependencies load first so dependents can override dependency files. The merge mirrors this exactly so the manifest matches what is served. `icons-jpulse` pins `loadPriority: 1`, making it the lowest plugin layer: any independent plugin (default priority 100) loads later and can override its icons.
8. **Precomputed JSON and ETag.** Express computes a weak ETag over the body on every `res.json()`. For a 488 KB body that is a hash per request. `IconManager` serializes once and computes the ETag once; the controller answers `If-None-Match` with 304.
9. **Browser page request count.** A grid of 2,400 mask images is 2,400 SVG requests. The page renders in batches as the user scrolls (§10).
10. **Tests must not write the live `.jpulse/`.** `IconManager` takes an output path, and unit tests pass a temp folder.
11. **Third-party notice.** The Lucide LICENSE (ISC, with the Feather MIT notice) is copied next to the icons in `webapp/static/assets/jpulse-icons/` by the build, and attribution details live in that folder's `README.md`. `webapp/static/common/README.md` is not involved - it inventories only packages vendored inside `common/`.
12. **Serving Lucide from node_modules rejected.** The installed `lucide-static` package is about 71 MB (font and dist folders). The build copies only the 1.16 MB of SVG text needed.

---

## Technical Design

### 1. File Layout

```text
plugins/icons-jpulse/                           # framework repo, bundled plugin, ships in npm package
├── plugin.json                                 # autoEnable: true, loadPriority: 1, preventDisable: true
├── LICENSE
├── README.md
└── webapp/static/assets/jpulse-icons/
    ├── icons-jpulse-manifest.json              # jPulse names and tags
    └── svg/<name>.svg                          # curated jPulse SVGs (44 icons)

webapp/static/assets/jpulse-icons/              # framework output, generated, committed, shipped
├── LICENSE                                     # copied from lucide-static
├── README.md                                   # "generated, do not edit; see docs"
├── lucide-manifest.json                        # framework base manifest (Lucide only)
└── svg/<name>.svg                              # Lucide icons

plugins/<name>/webapp/static/assets/jpulse-icons/   # other plugin layers, hand-authored
├── <name>-manifest.json                        # optional, tags only
└── svg/<name>.svg

site/webapp/static/assets/jpulse-icons/         # site layer, hand-authored
├── site-manifest.json                          # optional, tags only
└── svg/<name>.svg

.jpulse/icons-manifest.json                     # merged manifest, written at app start
```

`bin/jpulse-update.js` replaces the site's copy of `webapp/` wholesale and force-syncs bundled infrastructure plugins (see §15), so new, changed, and removed framework and jPulse icons reach sites on update with no extra step.

The static fallback in `webapp/routes.js` already resolves `static/assets/jpulse-icons/svg/<name>.svg` through `PathResolver.resolveModuleWithPlugins()`. No change is needed for SVG serving. nginx proxies `^~ /assets/` to Node, so the same holds in production, and its `gzip_types` already include `application/json`.

### 2. Icon Names and SVG Authoring

- Name pattern: `^[a-z0-9]+(-[a-z0-9]+)*$`, at most 64 characters. Files with other names are ignored with a warning. This is the same rule as BubbleMap's `slug()`.
- The file name is the icon name: `svg/file-type-pdf.svg` is `file-type-pdf`.
- Authoring rule for jPulse, plugin, and site icons: Lucide style. 24×24 `viewBox`, `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, round caps and joins. Icons render as a CSS mask (§9), so they are always one color; colors inside the SVG are ignored by the mask. All 45 BubbleMap custom icons already follow this rule.
- An optional first-line comment such as `<!-- custom icon: file-type-pdf -->` is allowed.

### 3. jPulse Icon Set

Initial set: the 44 generic icons from BubbleMap's `custom/` folder. Only `bubblemap` stays in BubbleMap. Confirmed included: `twiki`, `rail-symbol`, `priority-1` … `priority-5`.

| Group | Icons |
|---|---|
| File types | `file-type-csv`, `-doc`, `-generic`, `-json`, `-md`, `-odt`, `-pdf`, `-ppt`, `-rtf`, `-txt`, `-vsd`, `-xls`, `-xml`, `-zip`, `file-eye` |
| Priority | `priority-1` … `priority-5` |
| Misc | `rail-symbol` |
| Legacy brand marks (removed from Lucide) | `chrome`, `chromium`, `codepen`, `codesandbox`, `dribbble`, `facebook`, `figma`, `framer`, `github`, `gitlab`, `instagram`, `linkedin`, `pocket`, `slack`, `trello`, `twitch`, `twitter`, `youtube` |
| AI vendors | `anthropic`, `claude`, `gemini`, `openai` |
| Heritage | `twiki` |

### 4. Manifest Format

**Layer input manifest** (jPulse plugin, other plugins, site; same shape as BubbleMap's `custom/icons-manifest.json`). Filename is unique per layer: `icons-jpulse-manifest.json`, `<plugin-name>-manifest.json`, `site-manifest.json`.

```json
{
  "icons": [
    { "name": "file-type-pdf", "tags": [ "file-type", "pdf", "document" ] }
  ]
}
```

`tags` is optional. Unknown keys are ignored.

**Framework base manifest** (`webapp/static/assets/jpulse-icons/lucide-manifest.json`, written by the build):

```json
{
  "lucideVersion": "1.73.0",
  "builtAt": "2026-12-14T05:22:10.795Z",
  "count": {
    "lucide": 2359,
    "overridden": { "lucide": 0 },
    "total": 2359
  },
  "icons": [
    { "name": "a-arrow-down", "tags": [ "alphabet", "..." ] }
  ]
}
```

**Merged manifest** (in memory, `.jpulse/icons-manifest.json`, both URLs). Example with the jPulse set, one plugin icon, and a site that adds `bubblemap` and replaces Lucide's `search`:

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
- The winner's tags replace the loser's tags; no tag merge (TD-03).
- `jpulse`, each `plugins[].icons`, and `site` list every icon the layer supplies, winners and losers, sorted. `plugins` is in load order.
- Invariant: `count.total === (count.lucide - overridden.lucide) + (count.jpulse - overridden.jpulse) + (count.plugins - overridden.plugins) + count.site`.
- Source of an icon on the client: in `site` → site; else the first plugin in `plugins` that lists it; else in `jpulse` → jPulse; else Lucide.
- `lucideVersion` replaces BubbleMap's ambiguous `version`. `builtAt` is the framework build time; `mergedAt` is app start.

### 5. Framework Build: `bin/build-icon-assets` and `bin/build-icon-assets.js`

Run by framework maintainers. Not exposed through `npx jpulse`.

`bin/build-icon-assets` is a small bash wrapper:

```bash
#!/usr/bin/env bash
npm install -D lucide-static@latest && node bin/build-icon-assets.js "$@"
```

This follows the existing pattern of wrapper scripts around build steps (compare `plugins/edit-markdown/bin/build-assets`). It always pulls the newest Lucide; the node script decides whether anything needs doing.

`bin/build-icon-assets.js`:

Inputs:

- `node_modules/lucide-static/icons/*.svg`, `tags.json`, `package.json` (version), `LICENSE`

Steps:

1. Fail with a clear message if `lucide-static` is missing.
2. Refuse a downgrade: if the existing base manifest has a newer `lucideVersion` than the installed package, exit 1.
3. Skip the copy if the existing base manifest's `lucideVersion` equals the installed version, unless `--force` (fast no-op on repeated or accidental runs; `--force` after manual edits or partial damage - the output is committed, so a correct tree needs no further completeness check).
4. Rebuild the output `svg/` fully when copying: write all Lucide SVGs, delete any SVG not in the source. The copy is pure Lucide; the jPulse set is not involved (it lives in the plugin).
5. Write `lucide-manifest.json` with BubbleMap's compact formatter (one icon per line pair, inline tags), copy `LICENSE`, keep `README.md`.
6. Print a summary: Lucide version, counts, skipped entries.

`package.json` changes: `"build:icons": "bash bin/build-icon-assets"` in `scripts`; `lucide-static` lands in `devDependencies` via the wrapper's install.

### 6. Runtime Merge: `webapp/utils/icon-manager.js`

New utility, static class like `PathResolver` and `PluginManager`.

```javascript
class IconManager {
    static async initialize(options = {})   // collect, merge, keep in memory, write artifact
    static refresh()                        // same work again; used by tests, later by TD-02
    static getManifest()                    // merged manifest object (read-only by convention)
    static getManifestResponse(format)      // { body, etag } for 'raw' or 'api', precomputed
    static getStats()                       // counts and warnings, for logs and later metrics
    static lookup(name)                     // winning entry or null; used by the {{icon}} helper
    static expandNames(patterns)            // wildcard/comma expansion against the merged manifest
}
```

`options.outputPath` defaults to `<projectRoot>/.jpulse/icons-manifest.json`; `options.write === false` skips the artifact. Unit tests use a temp folder.

**Bootstrap:** new step 7.6 in `webapp/utils/bootstrap.js`, after plugin hooks are registered (7.4) and before `ViewController` (8). It needs `PluginManager.getActivePlugins()` and `appConfig.system` paths only; no database, no Redis. If bootstrap did not run (some test setups), the first `getManifest()` call initializes lazily.

**Layer collection:**

| Layer | Folder | Read |
|---|---|---|
| framework | `<appDir>/static/assets/jpulse-icons/` | `lucide-manifest.json` only; the build already validated it, so the 2,400 files are not listed |
| plugin | `<plugin.path>/webapp/static/assets/jpulse-icons/` for each `getActivePlugins()` entry, in load order | `readdirSync(svg/)` plus optional `<plugin-name>-manifest.json` |
| site | `<siteDir>/static/assets/jpulse-icons/` | `readdirSync(svg/)` plus optional `site-manifest.json` |

Per plugin and site layer:

- SVG present, valid name → icon of this layer; tags from the manifest row if any.
- SVG present, no manifest row → icon of this layer with empty tags, plus one warning log per file (Spec Review 5).
- Manifest row, no SVG → skip, warn.
- Invalid name → skip, warn.
- Unreadable or malformed manifest → warn, treat the layer as SVG-only.
- A file named `icons-manifest.json` in the folder → warn: input manifests must use the per-layer filename (D6).
- Folder missing → layer empty, no log.

**The jpulse source hack:** the plugin named `icons-jpulse` is not reported as a plugin. Its icons go into the top-level `jpulse` name array, `count.jpulse`, and `overridden.jpulse`, and `sourceOf()` answers `jpulse` for them. This is hardcoded by plugin name in `IconManager` — a deliberate special case so the curated set reads as framework-provided, not as a random plugin. If `icons-jpulse` is absent or disabled (should not happen with `preventDisable`, but possible in tests or broken installs), there is simply no `jpulse` source and a warning is logged.

**Merge:** walk layers from lowest to highest: framework, then plugins in load order (earliest first, so later plugins overwrite earlier ones, matching W-288 precedence), then site. A higher layer replaces the entry and increments `overridden.<loser source>`. Because `icons-jpulse` pins `loadPriority: 1`, it is always the first plugin layer: every independent plugin (default 100) can override its icons.

**Failure handling:** if the framework base manifest is missing or corrupt, log an error and continue with plugin and site layers only; SVG serving is unaffected and the app keeps booting.

**Artifact:** `CommonUtils.writeFileAtomic(outputPath, json)`. In PM2 cluster mode every instance writes identical content; atomic rename prevents torn reads (W-199 pattern). Nothing reads the artifact back; it is for operators and support.

**Logging:** one info line at start, for example `icon-manager.initialize: 2405 icons (lucide 2359, jpulse 44, plugins 1, site 2; 1 overridden) in 18ms`, plus one warning per skipped file or row.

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

### 8. Server-Side Helper: `{{icon}}`

A framework Handlebars helper in `webapp/controller/handlebar.js`, flat-named like the other built-in helpers (`eq`, `string.*`, `file.*`, `math.*`; no `jp` prefix, no dot suffix).

```handlebars
{{icon "search"}}                             → inline <svg> for one icon
{{icon "search" "settings" size=32}}          → variadic positional args render several icons
{{icon "file-type-*"}}                        → wildcard expansion against the merged manifest, sorted
{{icon "file-type-*, priority-*"}}            → comma-split inside an argument
{{icon (vars.iconName) class="local-x"}}      → dynamic names via subexpressions
```

Rules:

- Output is inline SVG at the invocation point, so icons inherit `currentColor` and cost no extra requests. Each SVG is about 500 bytes.
- Icon resolution and wildcard expansion use `IconManager` (merged manifest, same winner as file serving). The SVG body is read from the resolved layer file and cached in memory per process; icons only change at restart, so no invalidation is needed.
- Named args: `size` (pixels, sets width and height), `class`, `title` (accessibility: adds `role="img"` and `aria-label`; without it `aria-hidden="true"`).
- Names are validated against the slug regex before any file read — `{{icon (vars.userControlled)}}` must not become a path traversal.
- Unknown names render nothing visible: an `<!-- icon "<name>" not found -->` comment in the output, plus one warning log.
- Non-inline delivery (CSS mask) stays client-side; the helper exists for server-rendered markup where a request-free icon matters.

### 9. Client: `jPulse.icons` and `jPulse.UI.input.iconSelect`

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

### 10. Browser Page: `/jpulse-icons/`

`webapp/view/jpulse-icons/index.shtml`, served by the existing `^/[a-zA-Z][a-zA-Z0-9-]*/$` route. Public, no navigation entry, standard header and footer, page-local `local-*` styles.

- toolbar: search box (names and tags), source filter (`jpSelect`: All, Lucide, jPulse, each active plugin, Site), result count
- summary line from `count`, including how many icons are overridden
- grid of tiles: 24px glyph and name; tiles render in batches of about 200 via `IntersectionObserver` so the browser loads only visible SVGs
- click a tile: copy the name with `jPulse.clipboard`, toast confirmation, side detail with tags, source, URL, a `glyphHtml()` snippet, and a 256×256 preview of the selected icon
- query string `?q=…&source=…` kept in sync, so results can be linked
- all text from `view.jpulseIcons.*` translations

### 11. Licensing and Attribution

- Lucide: ISC, with an MIT notice for icons derived from Feather. `LICENSE` copied to `webapp/static/assets/jpulse-icons/LICENSE` by the build; the generated `README.md` next to it records the Lucide version, license, source, and how to rebuild.
- jPulse icons: original drawings in Lucide style, under the framework license; attribution lives in `plugins/icons-jpulse/README.md`.
- Brand marks: simplified stroke drawings of third-party trademarks, offered for linking to those services, as Lucide did before it dropped them. Documented as such in `docs/icons.md`; no endorsement implied.

### 12. Security

- Icons, manifest, and browser page are public; the manifest holds only names and tags.
- Icon names are validated on the server (merge), in the `{{icon}}` helper (slug check before any file read), and client (`slug()`); `glyphHtml()` escapes everything it writes.
- SVGs are rendered as CSS masks on the client, never inlined, so scripts inside an SVG cannot run in the page. The `{{icon}}` helper inlines SVG deliberately: it reads only files inside the validated layer folders through slug-checked names, and the content is whatever the site or plugin author shipped — same trust level as their templates. Site and plugin authors still should not ship untrusted SVGs, since a direct visit to the SVG URL renders it as a document.
- No writes outside `.jpulse/icons-manifest.json`; no user input reaches the file system.

### 13. Performance

- Start: one `JSON.parse` of a 488 KB file, one `readdirSync` per plugin and site layer, a merge over about 2,400 entries. Expected in the low tens of milliseconds.
- Request: precomputed body; 304 on revalidation; nginx gzip in production (71 KB).
- Client: manifest loaded once per page; the `iconSelect` dropdown fetches only the previewed SVG; the browser page loads visible SVGs only.
- `{{icon}}`: zero per-request file reads after the first (per-process SVG cache).

### 14. Site Migration (BubbleMap, separate work item)

For reference; not part of W-300 deliverables.

- delete `site/webapp/static/assets/icons/` except `custom/svg/bubblemap.svg`, which moves to `site/webapp/static/assets/jpulse-icons/svg/bubblemap.svg` with its manifest row in `site-manifest.json`
- replace `/assets/icons/` URLs (`jpulse-common.js`, `map-intro.tmpl`, `map-canvas-draw.tmpl`, `map-canvas-actions.tmpl`, `maps-admin.shtml`, `bubble-file-client.test.js`) with `/assets/jpulse-icons/` or `jPulse.icons.url()`
- replace `jPulse.site.iconPicker` with `jPulse.UI.input.iconSelect` and `.site-icon-*` CSS with `.jp-icon-*`
- remove `bin/build-svg-icon-assets*`, the `lucide-static` devDependency, and the `build:icons` script
- stored icon names in bubble documents stay valid; all 2,404 names still exist

---

## Plugin: `icons-jpulse` and `preventDisable`

`plugins/icons-jpulse/plugin.json`:

```json
{
    "name": "icons-jpulse",
    "version": "2.0.x",
    "description": "jPulse curated icon set (file types, priorities, brand and AI vendor marks), base icon layer",
    "autoEnable": true,
    "loadPriority": 1,
    "preventDisable": true,
    "author": "Peter Thoeny"
}
```

**`preventDisable` framework behavior** (implemented in W-297, v2.0.30):

- `PluginManager` reads `preventDisable` from plugin.json (boolean, default false), warns on invalid non-boolean values, and exposes the flag in plugin metadata
- the disable API endpoint rejects the call for such plugins with a clear i18n error naming the plugin and `preventDisable`
- the admin plugins page disables/greys out the disable button with a tooltip explaining why
- enable is unaffected; uninstall is out of scope for the flag
- existing framework tests cover parsing, invalid-value handling, registry metadata, controller rejection, and UI-facing data; W-300 only verifies the behavior for the real `icons-jpulse` plugin

**Distribution and updates** (D15): `package.json` `files` gains `plugins/icons-jpulse/`. The distribution policy is data-driven: `bin/configure.js` and `bin/jpulse-update.js` scan `frameworkPath/plugins/` (the npm package ships only what `files` lists) and read each bundled plugin's `plugin.json`. Configure installs missing bundled plugins without overwriting existing directories, so infrastructure plugins are present on fresh installs. During update, `preventDisable: true` means framework infrastructure: force-sync on every update, refreshing an existing copy and resurrecting a deleted one - deletion is never correct for infrastructure because overriding in the site layer is the designed path. Without the flag (samples like `hello-world`) the update policy is sync-if-present: refresh an existing copy, skip a missing one, so admin deletion is respected across updates. No new setting: the independent combinations are incoherent (a plugin that cannot be disabled but can be deleted, or one that resurrects but can be disabled, are both broken states), so `preventDisable` carries the related runtime and distribution meanings and is documented as such. Sample plugin installation moved to `bin/configure.js` in W-297, next to the hello examples copy - configure is onboarding, update is maintenance and never adds or resurrects sample content. This also fixed the former bug where update unconditionally reinstalled a deleted `hello-world` (unintentional, confirmed by the maintainer); that fix landed ahead of W-300 in W-297 (v2.0.30, 2026-12-15). The force-sync overwrite is intentional: the plugin is framework-managed like `webapp/`, and its README says so. Site-specific icons never go into the plugin folder; they go into the site layer, which is never touched by updates. Sites that never run `npx jpulse update` keep a consistent old framework + old icons pair, which is fine. Version stays in sync with the framework through the normal bump-version release flow.

This closes the fresh-install gap: `icons-jpulse` ships with fresh sites immediately after onboarding, while update remains the maintenance path that refreshes it and resurrects it if deleted. The Lucide base ships in framework core and is available immediately on fresh installs.

Update-path caveat found during the W-297 release: `npx jpulse update` executes the updater from the version installed before the npm update. A site jumping directly from v2.0.29 or older to the W-300 version uses an updater that does not know the data-driven policy, so `icons-jpulse` would arrive only on the next update unless a separate updater re-exec or migration path is added. Sites already on v2.0.30 or later use the new updater and receive it in the same update.

---

## i18n

New keys in `webapp/translations/en.conf` and `de.conf`:

- `controller.icon.*`: manifest error message
- `view.jpulseIcons.*`: page title, search placeholder, source filter labels, counts, copy toast, detail labels, empty result
- `view.ui.iconSelect.*` (or the existing widget key group): `emptyLabel`, preview label

Icon names and tags stay English (TD-07).

---

## Testing

**Unit (`webapp/tests/unit/`):**

- `utils/icon-manager.test.js`: temp-folder fixtures for framework, `icons-jpulse`, another plugin, and site; precedence (site over plugin, later plugin over earlier, plugin over framework, any plugin over `icons-jpulse`); jpulse source hack (icons-jpulse reported as `jpulse`, not in `plugins[]`); `count` and `overridden` values and the total invariant; unmanifested SVG included with warning; manifest row without SVG skipped; invalid names skipped; malformed manifest; stray `icons-manifest.json` warning; missing framework manifest; disabled plugin excluded; artifact written to the temp path only; ETag stable for equal input
- `bin/build-icon-assets.test.js`: fake `lucide-static` folder; skip when version unchanged; `--force` rebuilds; stale SVG removed; downgrade refused; LICENSE copied; manifest format
- `controller/icon.test.js`: both routes, response shapes, 304 on matching `If-None-Match`, headers
- `controller/handlebar.test.js` (or a new icon helper test file): single icon render, variadic, wildcard expansion, comma-split, `size`/`class`/`title` output, unknown name renders HTML comment, slug validation rejects traversal, caching
- `view/jpulse-icons-client.test.js` (jsdom): `slug()`, `url()`, `glyphHtml()` escaping, `sourceOf()` precedence, `search()`
- `view/icon-select.test.js` (jsdom): options from a stubbed manifest, label with tags, unknown value kept, preview on `onOptionPreview` and restore on `(null, null)`, idempotent init, schema `inputType: 'iconSelect'` render and get/set
- i18n audit picks up the new keys

**Integration (`webapp/tests/integration/`):**

- app start produces a merged manifest; `GET /api/1/icon/manifest` and the asset URL return it
- `/assets/jpulse-icons/svg/<name>.svg` resolves site, then plugins in reverse load order, then framework
- `icons-jpulse` active by default, disable API rejects

**Manual:**

- `/jpulse-icons/`: search, filter, copy, scroll loading, 256px preview, light and dark theme
- `/jpulse-examples/forms.shtml`: `iconSelect` demo, keyboard and mouse preview
- `{{icon}}` in a test view: single, wildcard, unknown name, injected name attempt
- add a site SVG without a manifest row, restart, see it as Site in the page
- `npx jpulse configure` in a fresh test site: `plugins/icons-jpulse/` installed; rerunning configure leaves an existing directory untouched
- `npx jpulse update` in a test site: `plugins/icons-jpulse/` force-synced
- PM2 cluster start: one artifact, no errors

---

## Implementation Plan

### Phase 1: assets and build

- write `bin/build-icon-assets` wrapper and `bin/build-icon-assets.js`; generate and commit `webapp/static/assets/jpulse-icons/` (including LICENSE and attribution README.md in that tree)
- create `plugins/icons-jpulse/` from BubbleMap's 44 generic custom icons and manifest rows, with plugin.json, LICENSE, README.md

### Phase 2: bundled plugin packaging

- `package.json` `files` entry for `plugins/icons-jpulse/`
- verify the completed W-297 infrastructure with the real plugin: `preventDisable` parsing/disable rejection/admin UI state, configure install-if-missing without overwriting an existing directory, and data-driven update sync resurrecting `icons-jpulse` without changing sample-plugin sticky deletion

### Phase 3: runtime merge and API

- `webapp/utils/icon-manager.js`, bootstrap step 7.6
- `webapp/controller/icon.js`, routes in `webapp/routes.js`
- `hello-world` plugin sample icon
- unit and integration tests for merge, build, controller

### Phase 4: server helper and client

- `{{icon}}` Handlebars helper
- `jPulse.icons`, `.jp-icon-glyph`, `.jp-icon-select-*`
- `jPulse.UI.input.iconSelect`, schema `iconSelect` branch
- forms examples demo, client tests

### Phase 5: browser page

- `webapp/view/jpulse-icons/index.shtml`, translations

### Phase 6: documentation and verification

- user docs (see Deliverables), CHANGELOG entry, work item text
- `npm test`, manual matrix

---

## Deliverables

- `package.json`:
    - `build:icons` script, `files` gains `plugins/icons-jpulse/`; `lucide-static` devDependency (installed by the wrapper)
- `bin/build-icon-assets` (new):
    - bash wrapper: install `lucide-static@latest`, run node script
- `bin/build-icon-assets.js` (new):
    - framework build: Lucide → `webapp/static/assets/jpulse-icons/`; skip-if-unchanged, `--force`, refuse downgrade
- `plugins/icons-jpulse/` (new):
    - `plugin.json` (`autoEnable`, `loadPriority: 1`, `preventDisable`), LICENSE, README.md, `webapp/static/assets/jpulse-icons/icons-jpulse-manifest.json`, `svg/*.svg` (44 icons)
- `webapp/static/assets/jpulse-icons/` (new, generated):
    - `svg/*.svg` (about 2,359 Lucide), `lucide-manifest.json`, `LICENSE`, `README.md`
- `webapp/utils/icon-manager.js` (new):
    - layer collection, jpulse source hack, merge, counts, precomputed responses, artifact, `lookup()`/`expandNames()` for the helper
- `webapp/utils/bootstrap.js`:
    - step 7.6 `IconManager.initialize()`
- `webapp/controller/icon.js` (new):
    - `getManifest` (API) and `getManifestRaw` (asset URL)
- `webapp/controller/handlebar.js`:
    - `{{icon}}` helper: variadic, comma-split, wildcard expansion, `size`/`class`/`title`, slug validation, SVG cache, unknown-name HTML comment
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
    - using icons, `jPulse.icons`, `{{icon}}`, adding site and plugin icons, authoring rules, browser page, licensing, brand marks note
- `docs/jpulse-ui-reference.md`:
    - `iconSelect`; `jpSelect` `onOptionPreview` documented
- `docs/api-reference.md`:
    - `GET /api/1/icon/manifest`
- `docs/handlebars-reference.md` (or the existing helper doc):
    - `{{icon}}` syntax and rules
- `docs/site-customization.md`, `docs/plugins/creating-plugins.md`:
    - icon layer sections for site and plugin authors (`preventDisable` itself is already documented by W-297)
- `docs/README.md`:
    - index entry for `icons.md`
- `docs/CHANGELOG.md`, `docs/dev/work-items.md` (W-300 text only):
    - release notes, work item features and deliverables

---

## Technical Debt

### TD-01 — Fast-path start from `.jpulse/icons-manifest.json`

Reuse the artifact on start when nothing changed. A valid check needs more than one date: framework manifest mtime, enabled plugins and their load order, each layer manifest mtime, and each layer `svg/` folder mtime. Do this only if start-up profiling shows the merge matters.

### TD-02 — Reload without restart

`POST /api/1/icon/refresh` (admin), or register with the cache manager so `POST /api/1/cache/refresh` and the admin cache page include icons. Needs a cluster broadcast so all instances refresh, must clear `PathResolver` cache entries under `static/assets/jpulse-icons/`, and must drop the `{{icon}}` helper's SVG cache.

### TD-03 — Tag-only entries and tag merging

Let a site or plugin add tags to an icon of a lower layer without supplying an SVG, or merge tags instead of replacing them.

### TD-04 — Use the library in framework views

Replace inline Lucide SVGs in admin dashboard and demo pages, the `jpIcons.*` components where they duplicate library icons, and possibly `plugin.json` `icon` strings, with library names or `{{icon}}` calls.

Possibly define a new syntax for app.conf, such as define the icon in view.jPulse.UI.headingAnchors.icon: 'svg:link', '🔗', '#'.

### TD-05 — Large dropdown performance

`iconSelect` fills `jpSelect` with about 2,400 options. Fine in BubbleMap today; if it becomes slow on low-end devices, add a virtualized list to `jpSelect` or a minimum search length before showing results.

### TD-06 — Manifest size

488 KB raw, 71 KB gzipped behind nginx. Without nginx (development) Node sends it uncompressed. Options: precompressed gzip body in `IconManager` with `Accept-Encoding` handling, or tags in a second, lazily loaded file.

### TD-07 — Translated tags

Tags are English. A per-language tag overlay would make search work in German and other languages.

### TD-08 — Multicolor icons

Mask rendering is single-color by design, and `{{icon}}` inlines monochrome Lucide-style SVGs. An `<img>` rendering mode, flagged per icon in the manifest, would allow colored brand logos.

### TD-09 — Metrics provider

Register `icons` with `MetricsRegistry` (counts per source, overridden, skipped files) so the health and metrics page shows icon state.

### TD-10 — Sprite or bundled delivery

Pages that show many icons at once pay one request per icon. A generated SVG sprite or a combined data file could cut requests, at the cost of the simple file-per-icon override model. Dropped for the initial release unless a real need shows up: the heavy repeat-icon use case is canvas-rendered client-side anyway, and a server-side sprite needs two cooperating constructs, not one helper.

### TD-11 — Lucide upgrade check

A test or CI check that the base manifest `lucideVersion` equals the installed `lucide-static` version, so an upgrade without a rebuild is caught.

### TD-12 — Site icon starter

`jpulse-update` or site setup could create an empty `site/webapp/static/assets/jpulse-icons/svg/` folder with a short README pointing to `docs/icons.md`.

---

## Resolved Questions

Original open questions resolved 2026-12-14; distribution wording updated 2026-12-16 for W-297:

1. **Curated source location** — dissolved: the jPulse set lives directly in `plugins/icons-jpulse/webapp/static/assets/jpulse-icons/` as a served plugin layer; there is no separate source folder.
2. **Unmanifested SVGs** — an SVG without a manifest row is an icon of its layer with empty tags, plus a warning log; the layer manifest is optional.
3. **jPulse set contents** — all 44 BubbleMap custom icons except `bubblemap`, explicitly including `twiki`, `rail-symbol`, and `priority-1` … `priority-5`.
4. **Client namespace** — `jPulse.icons` for helpers, `jPulse.UI.input.iconSelect` for the widget.
5. **Version key** — `lucideVersion`, plus `builtAt` and `mergedAt`.
6. **jpulse source reporting** — hardcoded by plugin name in `IconManager` only; no plugin.json field.
7. **Distribution** — bundled plugin shipped in the npm package, installed when missing by `npx jpulse configure`, and force-synced into sites by `npx jpulse update`; version in sync with framework; Lucide content updates only when the framework build runs. Sync policy is data-driven per bundled plugin: `preventDisable` implies configure install-if-missing plus update force-sync-with-resurrection, absence implies update sync-if-present with sample install-if-missing in `configure`; the unconditional `hello-world` reinstall in older update code was confirmed unintentional and was fixed ahead of W-300 in W-297.
8. **`preventDisable`** — API rejects the disable call; admin UI greys out the button; uninstall unaffected.
