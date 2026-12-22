# jPulse Docs / Version History v2.0.32

This document tracks the evolution of the jPulse Framework through its work items (W-nnn) and version releases, providing a comprehensive changelog based on git commit history and requirements documentation.

________________________________________________
## v2.0.32, W-299, 2026-12-22

**Commit:** `W-299, v2.0.32, 2026-12-22: examples: onboarding walkthrough, utilities page, ws/pagination demos; redis v3.0 announcement; small fixes`

**FEATURE RELEASE**: The last 2.0.x feature release closes the onboarding gaps in `/jpulse-examples/` with a Build an App walkthrough, a Utilities demo page, WebSocket and pagination demos, and date/time helper examples. It announces mandatory Redis as of v3.0.0 with startup warnings and documentation on all operator-facing surfaces, masks user-document secrets in change-log entries, and ships a batch of small correctness, security, and documentation fixes.

**Objective**: The examples pages are the primary learning surface for site developers, but lacked an end-to-end MVC walkthrough, date/time coverage, a pagination demo, client-utility coverage, and a WebSocket example - each gap forced reverse-engineering the hello-* apps. A breaking change like mandatory Redis must be announced where operators actually look: the startup log, the README requirements section, and the installation/deployment docs. And user-document secrets had no masking in the change log: an admin Reset MFA action wrote the old plaintext TOTP secret into the logs collection as the diff's old value.

**Key features**:
- New **Build an App** examples tab: API-first MVC big picture, anatomy of a feature (file layout + resolution priority), a self-contained 5-step minimal-feature walkthrough (model, controller with auto-discovered `api*` endpoints, view skeleton, client-side rendering, test step), a Learn by Example section linking the hello-* apps conditionally via `{{#if (file.exists ...)}}` with an `npx jpulse examples-init` fallback, and an "MPA or SPA?" decision box
- New **Utilities** examples page: seven sections with live interactive demos - `jPulse.date`, `jPulse.string` (including the XSS-safe escapeHtml/sanitizeHtml demo), `jPulse.url`, `jPulse.device`, `jPulse.cookies`, `jPulse.clipboard`, `jPulse.dom`
- Handlebars examples: new section 17 "Date & Time Helpers" (date.now/parse/format/timezone/fromNow/add/diff); five pre-existing raw-handlebars rendering bugs in the page fixed
- API examples: new section 6 WebSocket demo against the new public echo namespace `/api/1/ws/jpulse-examples` - connect/disconnect with status indicator, fire-and-forget `send()` vs request/reply `conn.reply()` round-trips side by side, copyable client+server source samples. The namespace is deliberately separate from the auth-required `jpulse-ws-test` so first-touch demos work logged-out
- UI Widgets examples: new section 1.4 pagination demo using the real `jPulse.UI.pagination` helpers against a mock server-cursor dataset
- **Security - user secrets masked in change log**: schema-driven `user` masking in `LogModel` - diff tuples for updates, whole documents for create/delete. Core marks `passwordHash` with `sensitive: true` in the user schema; plugins declare their own secret fields in their user schema extensions (auth-mfa v1.0.11 marks `mfa.secret` and `mfa.backupCodes`), the framework hardcodes no plugin paths. `UserModel.getSensitivePaths()` walks the merged schema; `maskSensitive()` masks any non-empty value (arrays like backup-code hashes mask atomically). Forward-compatible: plugin markers are inert metadata on frameworks before v2.0.32
- **Security - sanitizeHtml**: strict mode no longer whitelists `href` values carrying `javascript:`/`data:` URLs on `<a>` - value inspection now mirrors the non-strict stripDangerous behavior
- **Mandatory Redis announced for v3.0.0**: warning-level startup log lines in all three states - disabled (with per-platform install hints), unreachable (with target host:port or cluster nodes), healthy (a no-action-needed deprecation notice). Requirements sections in README, installation, and deployment docs updated
- Examples navigation fully translated: both tab rows converted from hardcoded English to the same `{{i18n.view.navigation.site.*}}` keys the dropdown menu uses; English output byte-identical, German shell fully consistent
- Client-side `jPulse.string.titleCase` mirrors the server-side `{{string.titlecase}}` handlebars helper exactly, quirks included (small-words list, first/last word always capitalized, separator-token splitting)
- Responsive header fix: removed the `width: 100%` + margin overflow root cause and both padding compensation hacks - the user-icon inset is now symmetric with the logo/hamburger side at all viewport widths
- `{{#if (file.exists ...)}}` parens conversion repo-wide: the non-parens form always rendered the true branch because the quoted path is parsed as an argument of the `if` expression itself; 22 usages converted
- Documentation corrections: `%TIME%` documented as HH:MM (was HH:MM:SS), `date.add`/`date.diff` documented, misleading `date.diff` registry example corrected, broken doc links fixed, docs-examples cross-linking gaps closed

**Documentation**: `docs/app-examples.md`, `docs/installation.md`, `docs/deployment.md`, `docs/websockets.md`, `docs/handlebars.md`, `docs/front-end-development.md`, `docs/getting-started.md`, `docs/plugins/creating-plugins.md`

**Files changed**:
- `webapp/view/jpulse-examples/build-app.shtml` (new): end-to-end MVC walkthrough tab with conditional hello-* app cards, examples-init fallback, MPA/SPA decision box
- `webapp/view/jpulse-examples/utilities.shtml` (new): seven client-utility demo sections with live interactive output
- `webapp/view/jpulse-examples/handlebars.shtml`: date/time helpers section 17; raw-handlebars escaping fixes
- `webapp/view/jpulse-examples/api.shtml`: WebSocket demo section 6, polling cross-link in section 5
- `webapp/view/jpulse-examples/ui-widgets.shtml`: pagination demo section 1.4; heading-anchor example corrections
- `webapp/view/jpulse-examples/forms.shtml`, `layout.shtml`, `themes.shtml`: page-title bug fix; dashboard card order spacing
- `webapp/controller/websocket.js`: public `/api/1/ws/jpulse-examples` echo namespace with lifecycle handlers
- `webapp/tests/unit/controller/websocket.test.js`: 4 regression tests for the echo namespace
- `webapp/model/user.js`: `sensitive: true` on `passwordHash`; `SENSITIVE_MASK`, `getSensitivePaths()`, `maskSensitive()`
- `webapp/model/log.js`: `user` branch in `_maskSensitiveChangeValues` and the create/delete document-masking path of `logChange`
- `webapp/tests/unit/log/log-user-masking.test.js` (new): 6 regression tests end-to-end through the real `logChange`
- `webapp/view/jpulse-common.js`: `jPulse.string.titleCase`; sanitizeHtml strict-mode href value inspection; sidebar/heading-anchor follow-up corrections
- `webapp/tests/unit/utils/jpulse-common.test.js`: titleCase parity tests; sanitizeHtml attack-string regression tests
- `webapp/tests/unit/controller/handlebar-variables.test.js`: 8 `{{let}}` string-parsing regression tests (unbalanced parens in strings, escaped/mixed quotes, multi-word format strings, nested json.parse quotes)
- `webapp/view/jpulse-common.css`: responsive header overflow root-cause fix
- `webapp/utils/redis-manager.js`: mandatory-Redis startup warnings for disabled/unreachable/healthy states
- `webapp/tests/unit/utils/redis-config.test.js`: 5 regression tests capturing warning output across all three states
- `webapp/view/jpulse-navigation.js`: new pages, sub-tabs, dashboard cards, i18n keys; both tab rows converted to translation keys; file.exists parens conversion
- `webapp/view/components/svg-icons.tmpl`: wrenchSvg and hammerSvg icons
- `webapp/translations/en.conf`, `de.conf`: buildApp/utilities navigation labels
- `webapp/view/home/index.shtml`, `webapp/view/admin/websocket-test.shtml`, `site/webapp/view/hello-websocket/index.shtml`: file.exists parens conversion
- `webapp/controller/handlebar.js`: corrected misleading `date.diff` registry example
- `docs/installation.md`: Redis prerequisite with v3.0.0 mandatory callout; new Redis Installation section
- `docs/deployment.md`, `README.md`: mandatory-Redis v3.0.0 announcement in requirements sections
- `docs/handlebars.md`: `%TIME%` correction; `date.add`/`date.diff` documentation
- `docs/websockets.md`, `docs/front-end-development.md`, `docs/getting-started.md`, `docs/app-examples.md`: docs-examples cross-linking
- `docs/plugins/creating-plugins.md`: drop-in pages for framework sections, tab bars, breadcrumb mechanics, i18n in navigation labels (canonical W-305-proven recipes)
- `docs/api-reference.md`, `docs/style-reference.md`, `docs/jpulse-ui-reference.md`, `docs/template-reference.md`, `docs/README.md`, `plugins/hello-world/docs/README.md`: broken link fixes
- `docs/dev/work-items.md`: W-299
- `docs/CHANGELOG.md`: this section

________________________________________________
## v2.0.31, W-298, 2026-12-16

**Commit:** `W-298, v2.0.31, 2026-12-16: view: sidebar hideIfEmpty; headings with floating copy anchors`

**FEATURE/BUGFIX RELEASE**: Sidebars can now hide themselves when they have no meaningful content, and heading copy anchors use a clipping-safe singleton visual control while heading text returns to natural flush-left alignment. A ride-along correction completes the v2.0.30 bundled-plugin policy so fresh sites receive missing infrastructure plugins during configure.

**Objective**: Pages that do not populate sidebar page components previously exposed empty panels, separators, hover strips, and swipe affordances that implied unavailable functionality. Heading anchors also required framework-added left padding and hard-coded negative offsets, and absolutely positioned icons could be clipped by cards or panels with `overflow: hidden`. Separately, the v2.0.30 bundled-plugin policy still skipped infrastructure plugins during configure, so a fresh site would not receive a future infrastructure plugin such as `icons-jpulse` until its first framework update.

**Key features**:
- New per-sidebar `hideIfEmpty` boolean, orthogonal to `enabled` and `mode`. When active and empty, the complete sidebar affordance is hidden/deactivated: panel, separator/toggle, hover zone, mobile swipe-open behavior, and layout/reflow impact. The framework default configuration opts in for left and right sidebars; an omitted setting falls back to `false`
- Component-aware empty detection distinguishes unpopulated page-component skeletons, a TOC shell without heading items, site navigation without rendered items, and custom component content. Framework shell/title/empty-message elements do not count as meaningful content
- Sidebar availability updates dynamically as content changes in the browser or during SPA navigation. `jPulse.UI.sidebars.refreshEmptyState(side)` is available for unusual asynchronous rendering flows. Saved sidebar width and open/closed state are preserved across empty/non-empty transitions
- Heading text is no longer indented by the anchor implementation. Per-heading anchor links remain in DOM order as visually hidden semantic controls for keyboard and screen-reader users
- The visible heading copy control is one singleton fixed-position element high in the DOM, positioned just outside the active heading with a 4px horizontal gap and vertically aligned to the first line of heading text. Its default flat SVG link icon uses `currentColor`, with hover/focus colors aligned to tab highlighting. It can overlap enclosing cards/panels without being clipped by nested `overflow: hidden` containers, uses z-index 890 below sidebar chrome/menus/dialogs, copies the absolute heading URL, updates the hash, smooth-scrolls, and shows the existing toast feedback
- The singleton hides on pointer or focus departure, page or nested-container scrolling, resize/navigation, window blur, and content replacement. Headings inside dialogs, float panels, and contenteditable regions remain excluded
- Ride-along bundled-plugin correction: `npx jpulse configure` now installs missing `preventDisable` infrastructure plugins in addition to sample plugins. Configure still never overwrites an existing plugin directory; update remains the maintenance path that refreshes or restores infrastructure plugins, while sample deletion remains sticky across updates

**Documentation**: `docs/sidebars.md`, `docs/sidebar-components.md`, `docs/jpulse-ui-reference.md`, `docs/style-reference.md`, `docs/site-customization.md`, `docs/plugins/plugin-architecture.md`, `docs/plugins/creating-plugins.md`

**Files changed**:
- `webapp/app.conf`: documented `hideIfEmpty` defaults for left and right sidebars; heading-anchor icon is omitted so the client-side flat SVG default applies
- `webapp/view/jpulse-common.js`: sidebar empty-state detection, mutation-driven availability, public refresh API, mobile/layout gating, and singleton heading-anchor lifecycle/positioning
- `webapp/view/jpulse-common.css`: unavailable sidebar chrome, flush-left heading anchors, visually hidden semantic links, fixed singleton styling, SVG sizing, and tab-aligned highlight colors
- `webapp/view/jpulse-footer.tmpl`: first-class sidebar initialization without the legacy ad hoc empty check
- `webapp/view/components/jpulse-sidebars.tmpl`: empty-state markers for page components, TOC, and site navigation
- `webapp/tests/unit/utils/jpulse-ui-heading-anchors.test.js`: singleton lifecycle, first-line/gap positioning, default SVG icon rendering, click proxying, keyboard focus, scroll/mouse/touch/window cleanup, content replacement, and CSS regression coverage
- `webapp/tests/unit/utils/jpulse-ui-sidebars.test.js`: empty detection, dynamic state preservation, toggle/hover/always compatibility, custom component semantics, and `hideIfEmpty: false` coverage
- `webapp/view/jpulse-examples/ui-widgets.shtml`: corrected heading-anchor configuration example and flat-SVG default note
- `bin/bundled-plugins.js`, `bin/configure.js`: configure-time install-if-missing handling for bundled infrastructure plugins, with separate sample/infrastructure output messaging
- `webapp/tests/unit/bin/bundled-plugins.test.js`: configure installs missing infrastructure plugins and never overwrites existing infrastructure plugin directories, while sample behavior remains unchanged
- `docs/sidebars.md`, `docs/sidebar-components.md`, `docs/jpulse-ui-reference.md`, `docs/style-reference.md`: sidebar and heading-anchor behavior documentation
- `docs/site-customization.md`, `docs/plugins/plugin-architecture.md`, `docs/plugins/creating-plugins.md`: site customization and corrected configure/update ownership semantics for infrastructure plugins
- `docs/dev/design/W-300-icon-library.md`: distribution design aligned with configure-time infrastructure installation
- `docs/dev/work-items.md`: W-298
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-298
- Version: v2.0.31
- Release Date: 2026-12-16

________________________________________________
## v2.0.30, W-297, 2026-12-15

**Commit:** `W-297, v2.0.30, 2026-12-15: plugins: preventDisable runtime enforcement; bundled plugin sync policy`

**FEATURE/BUGFIX RELEASE**: `plugin.json` gains `preventDisable` for framework infrastructure plugins, and framework-bundled plugin synchronization becomes data-driven. Deleting the sample `hello-world` plugin now survives `npx jpulse update`, while infrastructure plugins marked `preventDisable` are always refreshed or restored. A packaging correction keeps the framework development site's `app.conf` out of the npm package.

**Objective**: `update` used to remove and copy `plugins/hello-world` unconditionally on every framework update. That made the onboarding sample impossible to delete permanently, even though sample content belongs to configure-time onboarding rather than routine maintenance. At the same time, future framework infrastructure plugins need both a disable safeguard and an update policy that can repair a missing installation.

**Key features**:
- `preventDisable` is an optional boolean in `plugin.json`, default `false`, reserved for framework infrastructure plugins. A non-boolean value logs a warning and falls back to `false` without preventing the plugin from loading
- The plugin disable API rejects a plugin marked `preventDisable` with a localized error; the admin plugins page disables the button and explains that the plugin is required framework infrastructure
- Plugin list and detail API responses expose `preventDisable` so admin clients can render the protected state without inferring it from plugin names
- `npx jpulse update` scans the plugins bundled with the installed framework package, constrained to the plugin directories published through the package `files` list. Bundled plugins with `preventDisable: true` are refreshed when present and reinstalled when missing; other bundled plugins are refreshed only when present, so deletion of sample plugins is sticky
- `npx jpulse configure` installs bundled sample plugins on first use next to the hello examples, keeping onboarding setup in configure and maintenance synchronization in update
- The npm package excludes the framework development site's `site/webapp/app.conf` through a nested `site/webapp/.npmignore`; only the configuration templates ship. Site creation is unchanged because configure generates `app.conf` from `templates/webapp/app.conf.tmpl`
- Enable and uninstall flows are intentionally unchanged. Uninstall and manual deletion remain destructive administrative actions outside the runtime disable safeguard

**Documentation**: `docs/plugins/creating-plugins.md`, `docs/plugins/plugin-architecture.md`, `docs/site-customization.md`

**Files changed**:
- `bin/bundled-plugins.js`: framework-bundled plugin discovery, policy classification, sample installation, and update synchronization
- `bin/configure.js`: first-time installation of bundled sample plugins during site onboarding
- `bin/jpulse-update.js`: data-driven bundled-plugin synchronization replacing the hard-coded `hello-world` force-copy
- `webapp/utils/plugin-manager.js`: `preventDisable` normalization, registry metadata, and runtime disable enforcement
- `webapp/controller/plugin.js`: `preventDisable` in plugin list/detail responses and localized disable rejection
- `webapp/view/admin/plugins.shtml`: greyed disable action with localized explanation for infrastructure plugins
- `webapp/translations/en.conf`, `webapp/translations/de.conf`: controller error and admin UI explanation strings
- `webapp/tests/unit/bin/bundled-plugins.test.js`: refresh, sticky deletion, infrastructure resurrection, deterministic scan ordering, package-files filtering, and configure-time sample installation coverage
- `webapp/tests/unit/utils/plugin-manager.test.js`: parsing, invalid-value warning, disable rejection, and unaffected enable coverage
- `webapp/tests/unit/controller/plugin-controller.test.js`: list/detail exposure and localized controller error coverage
- `docs/plugins/creating-plugins.md`, `docs/plugins/plugin-architecture.md`: `preventDisable` runtime and bundled-plugin update semantics
- `docs/site-customization.md`: bundled sample plugin ownership and update behavior
- `.npmignore`, `site/webapp/.npmignore`: effective npm exclusion for the framework development site's `app.conf`
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-297
- Version: v2.0.30
- Release Date: 2026-12-15

________________________________________________
## v2.0.29, W-288, 2026-12-14

**Commit:** `W-288, v2.0.29, 2026-12-14: plugins: fix overload issue; license: canonical BUSL 1.1`

**BUGFIX RELEASE**: File and directory resolution among plugins no longer inverts the cascade - the plugin later in load order now wins a conflict, so a dependent plugin can override files of the plugins it depends on. Adds `loadPriority` to `plugin.json` for ordering independent plugins. Combined with a licensing rewrite: the LICENSE is now the verbatim canonical Business Source License 1.1, the usage-reporting terms are a separated addendum, and every plugin ships its own license file.

**Objective**: `PathResolver` probed plugins in load order and stopped at the first hit, so the earliest-loaded plugin won every file conflict. Since dependencies load before their dependents, a dependent plugin could never override any file of its own dependency - the opposite of the dependent-refines-dependency model, and inconsistent with translation merging, which already overwrites later-in-load-order. No existing plugin pair shares an override-resolved path, so ship-time behavior is identical for all known deployments; the fix defines the semantics before third-party plugins build on the inverted ones.

**Key features**:
- Among plugins, the later one in load order now wins file conflicts in `resolveModuleWithPlugins()` and directory conflicts in `resolveDirectory()`; iteration probes in reverse load order and keeps the early exit. Site still beats all plugins, framework stays below all - only the order among plugins flips
- Dependency semantics fall out correctly for free: dependencies load first, so dependents (e.g. `ai-anthropic` over `ai-core`, `widget-line` over `widget-chart-core`) can now override dependency files. No current plugin pair collides, so this is a new capability rather than a behavior change
- New `plugin.json` field `loadPriority`: optional integer, default `100`. Smaller numbers load earlier and sit lower (base layers meant to be overridden); bigger numbers load later and win conflicts against independent plugins. Dependencies always dominate priority; equal priorities sort alphabetically by plugin name; a non-integer value is ignored with a startup warning and never disables the plugin
- **Theoretical breaking change**: a third-party pair of plugins shipping the same file path would see the winner flip. No such pair is known in any jPulse deployment; concatenated files (`jpulse-common.js`/`css`/`jpulse-navigation.js`) and translation merging are unaffected because they never used override resolution
- **License rewrite (licensing corrections, combined into this release)**: `LICENSE` is now the verbatim canonical MariaDB Business Source License 1.1 text with a jPulse parameter block - Licensed Work versions 1.0.0 through 2.0.x, Change Date 2030-01-01, Change License AGPL v3.0. The previous custom text was not the real BSL: its conversion clause granted rights only "as incorporated into a Larger Work" (a term never defined), referenced a nonexistent NOTICE file and a nonexistent governing-law notice, and could not be identified by license scanners
- **Per-version conversion with four-year backstop**: each version converts on its Change Date or the fourth anniversary of its first public release, whichever comes first - versions released before 2026-01-01 convert before 2030-01-01
- **Usage reporting addendum**: the reporting requirement is now a clearly separated "Additional Terms: Usage Reporting" section applying to every production deployment (under a commercial license or other authorization); it ends per version on conversion and no longer contradicts the production-use restriction
- **SPDX identifier corrected**: `BSL-1.1` was invalid (`BSL-1.0` is the Boost license) - now `BUSL-1.1` in `package.json`, `package-lock.json`, the plugin packaging template, publishing docs, and plugin metadata
- **Per-plugin licensing**: every plugin ships its own canonical LICENSE file with a per-plugin Licensed Work parameter; vendored third-party MIT license files added for marked, prism, vue, and vue-router in `webapp/static/common/`

**Documentation**: `docs/plugins/plugin-architecture.md` (new Override Precedence and Load Order section), `docs/plugins/creating-plugins.md` (`loadPriority` field), `docs/license.md` (per-version conversion, aligned FAQ), `README.md` (license section)

**Files changed**:
- `webapp/utils/path-resolver.js`: reverse plugin iteration in `resolveModuleWithPlugins()` and `resolveDirectory()`, precedence documentation
- `webapp/utils/plugin-manager.js`: `_getLoadPriority()` with warn-and-default normalization, `resolveLoadOrder()` tie-breaking by `(loadPriority, name)` among graph-free nodes
- `webapp/tests/unit/utils/path-resolver.test.js`: W-288 plugin precedence tests (later-wins, dependent-over-dependency, site/framework boundaries, directory mirror)
- `webapp/tests/unit/utils/plugin-manager.test.js`: `loadPriority` ordering tests (alphabetical ties, ordering, dependency dominance, invalid value warning, mixed graph)
- `docs/plugins/plugin-architecture.md`, `docs/plugins/creating-plugins.md`: cascade rule and `loadPriority` documentation
- `LICENSE`: canonical BSL 1.1 rewrite with parameters and the separated usage-reporting addendum
- `plugins/hello-world/LICENSE` (plus per-plugin LICENSE files in the separately-tracked plugin repos)
- `package.json`, `package-lock.json`, `webapp/utils/plugin-package.js`, `docs/plugins/publishing-plugins.md`: SPDX `BUSL-1.1`
- `docs/license.md`, `README.md`: per-version conversion, aligned FAQ
- `webapp/static/common/`: vendored marked/prism/vue licenses, README rewrite
- ~510 `@license` source headers updated across bin, webapp, site, templates
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-288
- Version: v2.0.29
- Release Date: 2026-12-14

________________________________________________
## v2.0.28, W-285, 2026-12-13

**Commit:** `W-285, v2.0.28, 2026-12-13: docs: %DYNAMIC{kbd}% generator, os-aware keyboard shortcut keys`

**FEATURE RELEASE**: A docs author writes a keyboard shortcut once and every reader sees it rendered for their own platform and UI language. Includes a breaking translation change and two ride-along fixes.

**Objective**: Keyboard shortcuts in docs were written as awkward `Ctrl/Cmd+X` constructions that fit no reader exactly. Meanwhile shortcut rendering logic lived in the edit-markdown plugin because the framework had none. Two latent bugs surface in the same wave: log message truncation was dead code, and `%DYNAMIC` replacement was non-positional.

**Key features**:
- `%DYNAMIC{kbd keys="ctrl+shift+r"}%` in any docs namespace expands per request to two `<kbd>` variants fully rendered in the reader's user-specified UI language: macOS glyphs without separator (`⌘⇧R`) and localized modifier names with `+` elsewhere (`Ctrl+Shift+R` / `Strg+Umschalt+R`)
- Pure-CSS client resolution: `jpulse-common.js` detects the platform once at parse time (`navigator.userAgentData.platform` with `navigator.platform` fallback) and sets `jp-os-mac`/`jp-os-other` on `<html>`; the textual variant is the no-JS default, so degradation is still understandable
- `ctrl` means the mod key (`⌘` on macOS) matching editor semantics; `control` is reserved for literal Control (`⌃`); modifier order canonicalizes to `ctrl+alt+shift` regardless of input order; arrows render as glyphs (`↑↓←→`) needing no translation; unknown keys pass through prettified; trailing `+` means the plus key
- `.jp-kbd` inline pill styling in the theme variables, visually matching inline code but in the prose font, so combinations read as text rather than one physical keycap
- `jPulse.device.isMac()` and `jPulse.device.kbdLabel('ctrl+b')` client API for live UI labels (tooltips, menu items) - the client mirror of the docs generator, with translations embedded at serve time (`{{i18n.keyNames}}` JSON subtree, the `_i18nFromNow` pattern) and English fallbacks baked in; plugins never implement shortcut rendering again
- `req` threaded through the markdown controller's dynamic-content pipeline, so generators localize per requesting user; expansion was already per-request after cache retrieval, so nothing is cached cross-user
- **Breaking change**: the `modifierKeys` translation block (v2.0.26, two days old) is merged into a single `keyNames` block covering modifiers and named keys alike - modifier semantics live in the generator, not the translation taxonomy. edit-markdown <= 1.0.3 tooltip labels require edit-markdown >= 1.0.4, released in the same wave
- Ride-along fix: `LogController.sanitizeMessage()` wired into all five logging methods - the truncation to `controller.log.maxMsgLength` (256) existed but was never called, so multi-thousand-character error dumps landed in the log untruncated
- Ride-along fix: `%DYNAMIC` expansion is positional, rebuilt from regex match indexes - a plain string replace used to hit the first occurrence of a repeated token text, inverting escaped and live occurrences (escaped-first documentation tables rendered backwards). Affects all `%DYNAMIC` generators retroactively
- Docs conversions: `site-navigation.md` hard-refresh shortcut, edit-markdown plugin README shortcut mentions; the `%DYNAMIC{kbd}%` examples table in `markdown-docs.md` live-renders per reader

**Documentation**: `docs/markdown-docs.md`, `docs/front-end-development.md`, `docs/site-navigation.md`

**Files changed**:
- `webapp/controller/markdown.js`: `kbd` generator in `DYNAMIC_CONTENT_REGISTRY`, `_generateKbd` helper, `req` threading, positional `%DYNAMIC` replacement
- `webapp/translations/en.conf`, `de.conf`: merged `keyNames` block (replaces `modifierKeys`)
- `webapp/view/jpulse-common.js`: `jPulse.device.isMac()`, `jPulse.device.kbdLabel()`, `_keyNames` embed, `jp-os-mac`/`jp-os-other` bootstrap
- `webapp/view/jpulse-common.css`: `.jp-kbd` styling and variant visibility
- `webapp/controller/log.js`: `sanitizeMessage()` wired into all five log methods
- `webapp/tests/unit/controller/markdown.test.js`: kbd token and positional replacement tests
- `webapp/tests/unit/utils/jpulse-common.test.js`: kbdLabel tests; keyNames embed replacement here and in 18 other raw-eval test files
- `webapp/tests/unit/utils/markdown-math-published-docs.test.js`: `dev/work-items.md` added to the ignore list (internal dev tracking, same class as `dev/roadmap.md`)
- `docs/markdown-docs.md`: `%DYNAMIC{kbd}%` specification with live-rendering examples
- `docs/site-navigation.md`: hard-refresh shortcut converted
- `docs/front-end-development.md`: Device Utilities section
- `README.md`, `docs/README.md`: Latest Release Highlights - v2.0.28 / W-285
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-285
- Version: v2.0.28
- Release Date: 2026-12-13

________________________________________________
## v2.0.27, W-281, 2026-12-11

**Commit:** `W-281, v2.0.27, 2026-12-11: jPulse.UI dialog: treat contenteditable as an editable field in _trapFocus`

**BUGFIX RELEASE**: Rich-text editors that use a contenteditable surface now receive normal typing, Enter, and caret/movement keys inside dialogs.

**Objective**: A contenteditable editor inside a dialog fell through to generic dialog keyboard handling. Because `_trapFocus` listens in the capture phase on `document`, plain letters fired footer button shortcuts, Enter activated the default button, and arrow keys were canceled before the editor could see them.

**Key features**:
- Editable detection uses `e.target.isContentEditable`, with a `closest('[contenteditable="true"]')` fallback, so both the editable root and descendants such as ProseMirror child elements are covered
- Contenteditable is treated like `<textarea>` for every key except Tab: the handler returns before `stopPropagation`, footer shortcuts, default-button Enter handling, and arrow-key `preventDefault`
- Letters now reach the editor instead of clicking buttons such as Cancel or Save; Enter inserts a newline instead of activating the default button; arrow/page keys keep native caret movement and in-field scrolling
- Escape still dismisses the top dialog, Tab remains inside the focus trap, and behavior outside editable fields is unchanged
- Regression tests cover shortcut letters, Enter, and ArrowUp inside a nested contenteditable surface in `confirmDialog`

**Documentation**: `docs/jpulse-ui-reference.md`

**Files changed**:
- `webapp/view/jpulse-common.js`: `_trapFocus` contenteditable detection and early-return guard
- `webapp/tests/unit/utils/jpulse-ui-widgets.test.js`: contenteditable dialog regression tests
- `docs/jpulse-ui-reference.md`: dialog keyboard behavior for contenteditable surfaces
- `docs/dev/work-items.md`: W-281 features/deliverables as-built; status left IN_PROGRESS
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.27 / W-281
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-281
- Version: v2.0.27
- Release Date: 2026-12-11

________________________________________________
## v2.0.26, W-279, 2026-12-11

**Commit:** `W-279, v2.0.26, 2026-12-11: user settings: extend display schema; markdown: wiki-links, custom tokens, link targets`

**FEATURE RELEASE**: A plugin places a user-facing setting inside a core settings panel, such as preferences, while storage stays in the plugin's own namespace. Rendered markdown understands wiki-style `[[...]]` bracket links, a site renders its own custom inline tokens with the framework renderer, and links open in a new tab except in-page anchors.

**Objective**: Plugin settings rendered only as separate plugin cards at the end of the settings page; a preference such as an editor mode does not belong in a card but next to language and theme. GFM autolinking mangled `[[https://example.org/][label]]` into broken links and corrupted such documents on save; sites with wiki-style syntax had no renderer support. And bump-version silently skipped files sitting directly in a covered directory.

**Key features**:
- `UserModel.extendDisplaySchema(blockKey, fields)` injects fields into a core display block such as `preferences`. Purely additive: it throws on an unknown block, a field key collision, a missing or invalid `dataPath`, or a `dataPath` rooted in the core block - plugin data can never mix into core storage. `UserModel.isUserWritableBlock` ties write access to live visibility, so a runtime-hidden field closes write access with it
- The settings page renders injected fields like core fields: nested dot-notation `dataPath` resolution, static `options` for `inputType: 'select'`, sync through the same delegated listeners as plugin card fields, correct restore on cancel and re-navigation
- `jPulse.markdown.wikiTarget(target)` resolves `#anchor`, scheme URLs, and site-local URIs; `[[target]]` and `[[target][label]]` render as links when resolvable and as literal text otherwise - protected from autolink corruption either way. Wiki topic names are site-specific and stay literal in the framework
- `createRenderer({ tokens })` renders a site's custom inline tokens with the same definition shape the edit-markdown editor uses (`{ name, pattern, render }`). Token patterns win over built-in inline rules, so autolinking can never mangle a URL inside a token; output is escaped; `render()` may override the link target per token
- Links in rendered markdown open in a new tab (`target="_blank" rel="noopener"`) except `#anchors`; a link that already carries a target is left alone. Task list items render as checkbox glyphs instead of disabled input fields
- Automatic heading ids and anchor links skip `[contenteditable="true"]` content, so a visual editor's content is not mutated
- `modifierKeys` translations (en/de) for keyboard shortcut labels; consumed by the edit-markdown plugin, groundwork for os-aware shortcut keys in docs
- bump-version: `**/` matches zero or more directories per standard glob semantics, so files directly in a covered directory are no longer silently skipped; existing redundant pattern pairs stay harmless. jest ignores `.saveN` backup directories

**Documentation**: `docs/plugins/plugin-api-reference.md` (`extendDisplaySchema`), `docs/front-end-development.md` (wiki-links, tokens, link targets, editing markdown), `docs/markdown-docs.md` (wiki-bracket syntax), `docs/genai-instructions.md`, `docs/plugins/creating-plugins.md` (glob semantics), `docs/jpulse-ui-reference.md` (markdown pointer)

**Files changed**:
- `webapp/model/user.js`: `extendDisplaySchema`, `isUserWritableBlock`
- `webapp/controller/user.js`: user update filter uses `isUserWritableBlock`
- `webapp/view/user/settings.tmpl`: injected-field rendering, nested dataPath resolution, static select options, plugin sync attributes, cancel/re-navigation restore
- `webapp/view/jpulse-common.js`: `wikiTarget`, `_wikiBracketExtension`, `_customTokenExtension`, `createRenderer` tokens option and finish pass, heading id/anchor skip for `[contenteditable="true"]`
- `webapp/view/jpulse-common.css`: `.jp-task-cb` glyph styling, list spacing
- `webapp/translations/en.conf`, `de.conf`: `modifierKeys`
- `bin/bump-version.js`: `**/` glob fix
- `package.json`: jest `testPathIgnorePatterns` for `.saveN`
- `webapp/tests/unit/user/user-basic.test.js`: extendDisplaySchema and isUserWritableBlock cases
- `webapp/tests/unit/utils/jpulse-markdown-math.test.js`: wiki-bracket links, custom tokens, link targets
- the docs listed under Documentation
- `docs/dev/work-items.md`: W-279; status left IN_PROGRESS
- `README.md`, `docs/README.md`: Latest Release Highlights - v2.0.26 / W-279
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-279
- Version: v2.0.26
- Release Date: 2026-12-11

________________________________________________
## v2.0.25, W-278, 2026-12-06

**Commit:** `W-278, v2.0.25, 2026-12-06: markdown: LaTeX math with KaTeX for docs and site renderers`

**FEATURE RELEASE**: A docs collection turns on LaTeX math in its `.markdown` file and the docs viewer typesets formulas with KaTeX, which the framework serves locally. A site renders LaTeX in its own markdown with one framework call, the same syntax, and the same safe options.

**Objective**: Scientific and technical sites write formulas in LaTeX; today they see `$\frac{a}{b}$` as text in docs and in site markdown. Each site adding KaTeX on its own duplicates fonts and options, and each picks its own dollar rule, so the same text renders differently across views.

**Key features**:
- KaTeX 0.19.1 is vendored in `webapp/static/common/katex/` (script, CSS, fonts, LICENSE) and pinned as a devDependency, so an air-gapped install renders math with no internet
- One dollar rule lives once in `jPulse.markdown.math` and is used by `findSpans`, `mask`, and the marked extension: `$x^2$` is math, `costs $5 and $10` and `a$x$` stay text, `\$` escapes. Math is never found in fenced or indented code, inline code, link destinations, autolinks, or HTML tags. The rule is ported from marked-katex-extension (MIT), credited in a code comment
- `jPulse.markdown.math.findSpans(text)` locates spans with no marked or KaTeX. `mask(text)` swaps them for private-use placeholders and `restore` puts them back, so a site's own text passes (wiki-links, image strip) do not touch `_`, `*`, `[[`, `![` inside a formula. `load()` adds the KaTeX CSS and script once and resolves `false` when loading fails
- `jPulse.markdown.createRenderer({ math: true })` returns `{ parse }` on its own marked instance; the global `marked` is unchanged. Without `window.katex` the dollar text renders as written. KaTeX runs `trust: false` (`\href`, `\url`, `\includegraphics`, `\html*` off) and colors bad LaTeX in `--jp-theme-color-danger`; block math is centered in `.jp-markdown-math-block`
- `.markdown` collections accept `[options]` with `math = true` (`yes`, `on`, `1`); the file response gains `options` only when set. `jPulse.UI.docs._renderMarkdown` is async, awaits `math.load()`, and otherwise renders exactly as before
- `String.replace` `$$` collapse fixed: the code-block restore and `%DYNAMIC{}%` replacements in the markdown controller use function replacers, so `$$` inside fences and generated content stays literal
- The jPulse docs are the live example: `docs/.markdown` has `math = true` and `markdown-docs.md` shows inline, display, block, dollar amounts, `\$`, and bad LaTeX. A test asserts no math span in the other published docs

**Documentation**: `docs/markdown-docs.md` (`[options]`, the dollar rule, live examples), `docs/front-end-development.md` (`jPulse.markdown.*`), `docs/api-reference.md` (`options` in the file response), `docs/genai-instructions.md`

**Files changed**:
- `package.json`, `package-lock.json`: devDependency `katex` `0.19.1` (exact)
- `webapp/static/common/katex/`: `katex.min.js`, `katex.min.css`, `fonts/`, `LICENSE`
- `webapp/static/common/readme.txt`: KaTeX version
- `webapp/view/jpulse-common.js`: `jPulse.markdown.math` (`findSpans`, `mask`, `load`, `_markedExtension`), `jPulse.markdown.createRenderer`, async `_renderMarkdown` with the math path
- `webapp/view/jpulse-common.css`: `.jp-markdown-math-block`
- `webapp/controller/markdown.js`: `[options]` parse, `options` in the file response, `$$`-literal function replacers
- `docs/.markdown`: `math = true`
- `webapp/tests/unit/utils/markdown-math-cases.js`, `jpulse-markdown-math.test.js`, `markdown-math-published-docs.test.js`: shared case table, parity, mask, renderer, loader, stray-span check
- `webapp/tests/unit/controller/markdown-math-options.test.js`: `[options]` response and `$$` pass-through
- `docs/markdown-docs.md`, `docs/front-end-development.md`, `docs/api-reference.md`, `docs/genai-instructions.md`
- `docs/dev/work-items.md`: W-278; status left IN_PROGRESS
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.25 / W-278
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-278
- Version: v2.0.25
- Release Date: 2026-12-06

________________________________________________
## v2.0.24, W-277, 2026-12-05

**Commit:** `W-277, v2.0.24, 2026-12-05: jPulse.UI.tooltip: stay open to select text and follow a link`

**FEATURE RELEASE**: A tooltip stays open when the pointer moves onto it, so the text can be selected and copied. An `<a href>` in the tooltip text is a link and keeps the attributes the author wrote.

**Objective**: A reader who moved onto the tooltip to select a long value lost it, because the popup ignored the pointer. An anchor in the text could not be clicked. Escape hid the tooltip and then focused the target, which opened it again.

**Key features**:
- While the tooltip is shown it accepts the pointer and its text can be selected. A hidden tooltip still ignores the pointer
- The tooltip stays open while the pointer is over it. A drag that starts inside it stays open until the mouse button is released. After release, the pointer outside the tooltip and outside the target hides it, using `closeDelay`
- There is no Copy button. Each `<a href>` is clickable. `href`, `target`, `rel`, and every other attribute stay as written. The link is underlined, uses the theme primary color including after a visit, and hover uses the primary hover color. Focus is a 2px outline, offset 2px
- With no link, Tab moves from the target to the next element. With one or more links, Tab visits the target, then those links in source order, then the element after the target. Shift+Tab walks that backward. Enter on the target still activates the target. A `<span>` with no tabindex is not added to the tab order
- One Escape closes the open tooltip, including while the pointer is over the target or inside the tooltip, and does not open it again. When focus is on a link, Escape returns focus to the target and the tooltip stays closed. That Escape does not dismiss a dialog underneath. Escape with no tooltip open still dismisses the dialog
- `closeActive()` still hides immediately. Touch, placement, the arrow, and the delays are unchanged
- Section 3.5 adds a sentence long enough to select and a link to the widget page. Basic, HTML, Delayed, Selectable Text, and Tooltip with Link open on top so the open bubble does not cover the next button. The four position demos stay on their own sides

**Documentation**: `docs/jpulse-ui-reference.md`

**Files changed**:
- `webapp/view/jpulse-common.css`: shown popup accepts the pointer and text selection; link color, underline, and focus outline
- `webapp/view/jpulse-common.js`: pointer hold, drag, one Escape without reopening, tab order through author links
- `webapp/view/jpulse-examples/ui-widgets.shtml`: §3.5 selectable text, author link, top position except the position demos
- `webapp/tests/unit/utils/jpulse-ui-widgets.test.js`: hover onto the popup, drag, Escape, dialog, and tab order
- `docs/jpulse-ui-reference.md`: selectable text, author link, tab order, and one Escape
- `docs/dev/work-items.md`: W-277 features; status left IN_PROGRESS
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.24 / W-277
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-277
- Version: v2.0.24
- Release Date: 2026-12-05

________________________________________________
## v2.0.23, W-276, 2026-12-04

**Commit:** `W-276, v2.0.23, 2026-12-04: jPulse.UI dialog: close button in dialog header`

**FEATURE RELEASE**: Every dialog has a × at the right of the header. Clicking it dismisses like Escape. A site can add its own header control, such as Help, to the left of that ×.

**Objective**: Mouse and touch users had no visible way to dismiss a dialog, and a site that wanted a header button had to restyle the header itself.

**Key features**:
- Alert, info, success, and confirm all use the same header, including a confirm dialog whose message is custom HTML
- × and Escape share one dismiss: `{ confirmed: false, button: 'ESC', cancelled: true }`. `onClose` runs. The click does not press the default footer button and does not run an object-style button callback. Only the top dialog closes
- `jPulse.UI.addDialogHeaderButton(dialog, options)` inserts a control before ×. A non-empty `href` is a link that opens in a new tab. Otherwise `onClick` is a button that does not dismiss the dialog. Calls run left to right
- The header is a flex row. A long title truncates. Header controls are 24px, bordered in the header text color, so they stay visible on the red, blue, green, and gray bars. Pressing them does not start a drag
- The accessible name is `ui.dialog.close` (`Close`, German `Schließen`). Initial focus stays on the first field or the default footer button. Enter on a header control activates that control
- The Confirm demo in §2.3 adds a ? whose link opens `/jpulse-examples/ui-widgets.shtml#dialog-example-panel`

**Documentation**: `docs/jpulse-ui-reference.md`

**Files changed**:
- `webapp/view/jpulse-common.js`: header markup, shared dismiss, `addDialogHeaderButton`, drag ignore, Enter path
- `webapp/view/jpulse-common.css`: flex header, title ellipsis, `.jp-dialog-header-btn`
- `webapp/translations/en.conf`, `webapp/translations/de.conf`: `ui.dialog.close`
- `webapp/view/jpulse-examples/ui-widgets.shtml`: §2.3 Confirm demo and source sample
- `webapp/tests/unit/utils/jpulse-ui-widgets.test.js`: close, stack, header button, drag, Enter
- `docs/jpulse-ui-reference.md`: close path and `addDialogHeaderButton`
- `docs/dev/work-items.md`: W-276 features; status left IN_PROGRESS
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.23 / W-276
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-276
- Version: v2.0.23
- Release Date: 2026-12-04

________________________________________________
## v2.0.22, W-275, 2026-12-03

**Commit:** `W-275, v2.0.22, 2026-12-03: jPulse.UI: corner count badge`

**FEATURE RELEASE**: `jp-count-badge` is a corner count any positioned button or link can use. The unused float-panel unread dot is removed.

**Objective**: Sites were drawing the same danger pill themselves. The framework now ships that pill, and the site still supplies the number.

**Key features**:
- The span holds the text the site writes: `48`, `99+`, `999+`, or the full number. At zero the site leaves the span out. The framework does not parse or cap the number
- The pill is 16px tall, 6px past the top-right corner, with a danger background. The digits use `--jp-theme-header-text`, which stays light in the light theme and the dark theme
- The parent must be positioned (`relative`, `absolute`, or `fixed`) and must not clip. A parent that is already `position: fixed` needs no extra class
- `.jp-float-panel-launcher-dot` and `.jp-float-panel-launcher--unread` are removed. `.jp-float-panel-launcher` stays (`position: relative`)
- The UI widgets demo shows Updates with `48` beside Outline. A click removes the span and a toast says the badge is hidden. The next click puts `48` back. That toggle is the example, not a widget

**Documentation**: `docs/style-reference.md`, `docs/jpulse-ui-reference.md`

**Files changed**:
- `webapp/view/jpulse-common.css`: `.jp-count-badge` beside the button rules; the two unread-dot rules deleted
- `webapp/view/jpulse-examples/ui-widgets.shtml`: §2.1 count and toggle; §2.5 unread dot removed
- `docs/style-reference.md`: count badge beside the button variants
- `docs/jpulse-ui-reference.md`: float-panel section points a numeric mark at `jp-count-badge`
- `docs/dev/work-items.md`: W-275 features as-built; status left IN_PROGRESS
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.22 / W-275
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-275
- Version: v2.0.22
- Release Date: 2026-12-03

________________________________________________
## v2.0.21, W-274, 2026-12-02

**Commit:** `W-274, v2.0.21, 2026-12-02: docs: initialize site docs`

**FEATURE RELEASE**: `npx jpulse docs-init` creates one site-owned Markdown collection without a manual view, symlink, and docs-viewer setup.

**Objective**: Site documentation is optional and site-specific, so a developer should be able to add one collection when they are ready, under any directory name, and publish it only if they want a public URL.

**Key features**:
- The command explains the three inputs, then asks for a lowercase directory slug under `docs/`, a reader-facing title such as Admin Docs, and an optional website URI. The directory, title, and URI can differ. An invalid directory or URI is explained and that prompt is asked again
- An empty URI writes `docs/<slug>/README.md` and `.markdown` only. A URI such as `admin-docs` also writes `site/webapp/view/admin-docs/index.shtml` and the relative symlink `site/webapp/static/assets/admin-docs` → `../../../../docs/admin`, and publishes at `/admin-docs/`
- The generated viewer follows the BubbleMap admin-docs page: the title is the browser title and a placeholder link that `jPulse.UI.docs` hides after load. The visible sidebar label is the README entry. Navigation is placed in the left sidebar, with an in-page fallback when that sidebar is absent. The Markdown namespace is explicit
- Published Markdown is publicly readable through the Markdown API. The reader-facing title is not an access control
- Site navigation is not edited. `npx jpulse configure` and `npx jpulse update` do not create or refresh these files
- An existing `docs/<slug>` directory is kept, so a repository-only collection can be published later. A matching rerun writes nothing. A conflicting view or symlink stops the command before it writes. There is no reset
- `--dir`, `--title`, optional `--uri`, and `--yes` run the same initializer without prompts. The command runs only from an installed site root

**Documentation**: `docs/markdown-docs.md`, `docs/site-customization.md`, `templates/README.md`

**Files changed**:
- `bin/site-docs-init.js`: interactive and noninteractive initializer, validation, preflight, confirmation, scaffold, relative symlink, no-op, and rollback
- `templates/site-docs/README.md.tmpl`, `templates/site-docs/.markdown.tmpl`, `templates/site-docs/index.shtml.tmpl`
- `bin/jpulse-framework.js`: `docs-init` on the installed-site and unknown-context help
- `webapp/tests/unit/bin/site-docs-init.test.js`
- `docs/markdown-docs.md`, `docs/site-customization.md`, `templates/README.md`
- `docs/dev/work-items.md`: W-274 features and deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.21 / W-274
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-274
- Version: v2.0.21
- Release Date: 2026-12-02

________________________________________________
## v2.0.20, W-273, 2026-12-01

**Commit:** `W-273, v2.0.20, 2026-12-01: tests: site test infrastructure out of the box`

**FEATURE RELEASE**: A new site can run `npm test` immediately. The command discovers only `site/webapp/tests/**/*.test.js`.

**Objective**: Testing should be present on day one, the way the hello examples are, and a site's tests must never run the framework suite.

**Key features**:
- New-site configure copies `site/webapp/tests/` once. `npx jpulse update` does not refresh it
- `npm test` runs unit tests, then integration tests, and prints a warning summary and a grand total
- HelloTodo ships real model, controller, view, and in-memory MVC tests. Missing example files skip those suites. Present but broken files fail. A tree with no `*.test.js` files reports that no automated tests exist yet and exits 0
- Jest uses `roots: ["<rootDir>/site"]` and does not load the framework global setup, teardown, or setup files. Manual scripts must not use the `*.test.js` suffix
- `npx jpulse test-init` creates the scaffold when it is absent and changes nothing when it exists. A conflicting custom test script or Jest config is refused. `--reset` renames the tree to the next free `site/webapp/tests.saveN` and writes a fresh scaffold
- `npx jpulse examples-init` reinstalls the bundled hello examples. Without `--reset` it installs only when none of them exist. `--reset` snapshots replaced framework hello files to `site/webapp/examples.saveN` and leaves site-authored hello files in place. Update never runs this command
- If a site already has `jest`, `babel-jest`, or `@jest/globals`, a missing member of that set is added at the site's existing range. Existing entries are not rewritten
- In the framework checkout, `npm test` remains the framework suite. `npm run test:site` previews the site scaffold

**Documentation**: `docs/site-testing.md`, `docs/site-customization.md`, `docs/getting-started.md`, `docs/app-examples.md`, `docs/genai-development.md`, `docs/genai-instructions.md`

**Files changed**:
- `site/webapp/tests/**`: runner, READMEs, HelloTodo starters, example-availability helper
- `bin/site-test-init.js`, `bin/site-examples-init.js`, `bin/site-save.js`, `bin/test-site.js`
- `bin/configure.js`: shared hello copy, new-site test init, generated scripts, Jest config, and `engines.node`
- `bin/jpulse-framework.js`: `test-init` and `examples-init`
- `bin/test-cli.js`: scaffold, site-only Jest, starter pass, skip, empty tree, framework-test exclusion
- `package.json`: `test:site`
- `bin/bump-version.conf`, `templates/webapp/bump-version.conf.tmpl`: site test `.js` and `.md`
- `webapp/tests/unit/bin/site-test-init.test.js`, `webapp/tests/unit/bin/site-examples-init.test.js`
- `docs/site-testing.md`, `docs/.markdown`, `docs/README.md`, `docs/site-customization.md`, `docs/getting-started.md`, `docs/app-examples.md`, `docs/genai-development.md`, `docs/genai-instructions.md`, `docs/dev/README.md`, `templates/README.md`
- `docs/dev/work-items.md`: W-273 features and deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.20 / W-273
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-273
- Version: v2.0.20
- Release Date: 2026-12-01

________________________________________________
## v2.0.19, W-272, 2026-11-30

**Commit:** `W-272, v2.0.19, 2026-11-30: user admin: admin option to get notified by email on signup`

**FEATURE RELEASE**: An admin can opt in to an email each time someone creates their own account. After signup, the login page says the account is ready and asks them to sign in.

**Objective**: A site admin should learn about new accounts without opening the Users list, and the person who just signed up should see that it worked.

**Key features**:
- Admin → Site Configuration → Email: **Notify admin on new signup** (`data.email.notifyOnSignup`), off until turned on. The checkbox is its own full-width row
- When it is on and SMTP is configured, each self-registration emails `data.email.adminEmail`. The message is plain text, in the site default language, and includes name, username, email, local `YYYY-MM-DD HH:MM`, status, and a link to `/admin/user-profile.shtml?username=`
- The 201 is already sent. A thrown send or a failed send result is logged and does not change the signup. Off, or mail not configured, sends nothing
- An account created from the Users page does not send this notice
- The login page green note was hidden by `display: none` even after its hide class was removed. It now shows "Your {username} account has been created successfully! Please sign in.", the username is filled in, and the password field is focused. There is no extra toast

**Documentation**: `docs/security-and-auth.md`, `docs/site-administration.md`, `docs/sending-email.md`

**Files changed**:
- `webapp/model/config.js`: `data.email.notifyOnSignup` (default false, full width), boolean validation, `applyDefaults`
- `webapp/controller/user.js`: `_notifyAdminOfSignup()` after the 201; `_formatSignupDate()`
- `webapp/translations/en.conf`, `webapp/translations/de.conf`: `model.user.signupAdminNotice`, checkbox label and help, login note uses `%USERNAME%`
- `webapp/view/auth/signup.shtml`: still redirects to `/auth/login.shtml?signup=success&username=`
- `webapp/view/auth/login.shtml`: show the green note, fill the username, focus the password
- `webapp/tests/unit/user/user-signup.test.js`: off, on and configured, on but not configured, thrown send, failed send result
- `docs/security-and-auth.md`, `docs/site-administration.md`, `docs/sending-email.md`
- `docs/dev/work-items.md`: W-272 features and deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.19 / W-272
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-272
- Version: v2.0.19
- Release Date: 2026-11-30

________________________________________________
## v2.0.18, W-271, 2026-11-29

**Commit:** `W-271, v2.0.18, 2026-11-29: auth: admin-invite onboarding and force password change at next login`

**FEATURE RELEASE**: An admin can add a user without choosing a password. The person gets a set-password link. A separate checkbox forces a new password at the next sign-in for someone who already has one.

**Objective**: Replace the shared-password handoff. An invited account cannot sign in until the link is used. A force-change happens before any session, including MFA. A suspended or terminated account cannot use a link that was already issued.

**Key features**:
- `POST /api/1/user` (admin) creates an active account with a random unseen hash, `hasLocalPassword: false`, `mustChangePassword: true`, `emailVerified: false`. The admin never sees a password
- The success panel shows the address in a text box with Copy invite link and Open profile. Opening it in the same browser signs that person in and replaces the admin session
- The link lasts `controller.user.inviteExpiryDays` days (default 7). A password-reset link stays 1 hour. If mail fails, the token is kept and `inviteUrl` is still returned
- The invite reuses `/auth/reset-password.shtml` with welcome copy and a required terms checkbox, then `beginAuthenticatedSession()` so MFA and account status still gate the session
- Resend invite, or Forgot password for that account, replaces the previous link. The profile shows the new address only after a resend, because only the hash is stored
- Cancel by setting status to suspended or terminated. Verify and confirm refuse before any password is written, and the token stays, so active again reuses the same link until it expires. inactive does not cancel an invite. There is no delete
- Require a new password at next sign-in is off by default, and hidden for an invite and for a directory-managed password. The change-password step runs at priority 30 and rejects the password just set
- The session cookie default is 8 hours from sign-in (`middleware.session.cookie.maxAge` 28800000). Activity does not extend it. An existing cookie keeps its old expiry until the next sign-in after a restart
- Admin logs, the user profile, the API examples, and the hello-app-cluster notifications page format dates with `jPulse.date`. Plugin cards on the user profile render their actions, including Reset MFA

**Documentation**: `docs/security-and-auth.md`, `docs/site-administration.md`, `docs/api-reference.md`

________________________________________________
## v2.0.17, W-202, 2026-11-26

**Commit:** `W-202, v2.0.17, 2026-11-26: Auth: per-account login lockout`

**FEATURE RELEASE**: Too many failed local-password attempts lock that one account. The lock is not an account status, and it lifts on its own.

**Objective**: Stop password guessing against a known account without treating the person as suspended. An admin can see the lock and clear it. A user is told how long to wait, or to reset their password.

**Key features**:
- Defaults are 5 attempts and 15 minutes, in `app.conf` `controller.auth.lockout` (`enabled`, `maxAttempts`, `lockoutDurationMinutes`). This is not a Site Configuration screen
- `security.lockedUntil` is what enforces the lock. `security.lastFailedLoginAt` records the last failure. The rolling counter is Redis, keyed by user id, so username and email share one budget
- Unknown identifiers are not counted. Neither are directory-owned accounts (`passwordManagedBy` set, or `hasLocalPassword` false)
- The check runs before bcrypt. A locked account gets `403 ACCOUNT_LOCKED` and `retryAfter` seconds, and `onAuthFailure` fires with reason `ACCOUNT_LOCKED`
- No new lock is created when Redis is down. A lock already stored still applies
- A successful local login, a successful password reset, and a successful external login clear the lock and the counter. External auth (`onAuthBeforeLogin` with `skipPasswordCheck`) is never blocked by the lock
- The users list shows a Locked badge beside the status, with a tooltip for when it lifts. The status filter can include Locked; the page sends that as `locked=1`. Admins can also pass `locked=0`. The profile header shows the same badge, and Unlock clears the lock
- `POST /api/1/user/unlock` with `{ "username" }` or `{ "id" }`, admin only
- Users and logs filters sit in a second table-header row. Users columns sort with a three-click cycle. Logs action and document type are multi-selects
- A plain enum value still has to be in the enum. A value that uses the search operators, including a comma, is parsed by StringQueryParser, so `status=active,pending` is an OR
- jpSelect option rows use less padding. `minDropdownWidth` keeps a short trigger from clipping its options
- Docs: `security-and-auth.md`, `site-administration.md`, `api-reference.md`

**Files changed**:
- `webapp/model/user.js`: security fields, lock helpers, search `locked=0|1`, custom role names
- `webapp/controller/auth.js`: pre-compare gate, failed-attempt counter, clear on success, external-auth exception
- `webapp/controller/user.js`: reset confirm clears the lock; `unlockAccount`
- `webapp/routes.js`: `POST /api/1/user/unlock`
- `webapp/app.conf`: `controller.auth.lockout`
- `webapp/view/admin/users.shtml`: header filters, Locked badge, three-click sort
- `webapp/view/admin/user-profile.shtml`: header badge and Unlock
- `webapp/view/admin/logs.shtml`: header filters; action and type multi-selects
- `webapp/utils/common.js`: enum search expressions use StringQueryParser
- `webapp/view/jpulse-common.js`: jpSelect `minDropdownWidth`
- `webapp/view/jpulse-common.css`: tighter jpSelect option padding
- `webapp/view/auth/login.shtml`, `email-verify.shtml`, `reset-password.shtml`: mechanism notes stripped before the browser
- `webapp/translations/en.conf`, `de.conf`: lockout and admin strings
- `webapp/tests/unit/controller/auth-controller.test.js`
- `webapp/tests/unit/controller/user-password-reset-endpoints.test.js`
- `webapp/tests/unit/user/user-lockout-schema.test.js`
- `webapp/tests/unit/utils/common-utils.test.js`
- `docs/security-and-auth.md`, `docs/site-administration.md`, `docs/api-reference.md`
- `docs/dev/work-items.md`: W-202 features and deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.17 / W-202
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-202
- Version: v2.0.17
- Release Date: 2026-11-26

________________________________________________
## v2.0.16, W-270, 2026-11-14

**Commit:** `W-270, v2.0.16, 2026-11-14: jPulse.UI: z-index bands and panel keyboard focus`

**FEATURE RELEASE**: Each framework layer owns a thousand-wide z-index band and offsets 0–49. A site full-screen layer in the 2000s stays under the chats. A dialog stays over those chats.

**Objective**: A site can place its own full-screen layer under the default float panels without picking a number out of a crowded scale. A click puts the keyboard on the panel that was clicked. Painting a panel above another layer does not move the keyboard.

**Key features**:
- Default float panels start at 3000 and step by 50. Index 0 is 3000–3049, index 1 is 3050–3099, index 2 is 3100–3149. The last slot is index 19 at 3950–3999. A 21st panel shares 3950. The ghost is `base + 49`
- `aboveDialogs: true` starts that panel at 6000. The default is false, so opening a panel does not cover a dialog that is already open. Raise and drag stay in the band the panel was created in
- Alert and confirm share 5000. The next dialog adds 50. An explicit `zIndex` still wins, including 0. Escape closes only the top dialog
- Toasts are 7000, including while a dialog is open. Tooltips are 9000
- A menu opened inside a panel or dialog (jpSelect, tag suggestions, jpCombo) uses that layer's base plus 40. A menu opened from the page is 4500. The user menu moves to `document.body` when it opens. The site nav dropdown is 4500, and a flyout that does not fit moves into a portal at 4510
- A pinned sidebar stays at 895. A hover sidebar, while open on a wide viewport, is 4400 and its separator is 4401. The hover strip stays at 894. On a narrow viewport every sidebar stays an overlay at 900
- The mobile navigation menu is 4310 and its dimmer is 4300. Both start at the header height, so the header and the hamburger button stay in front
- A click or Tab raises the panel that received it and leaves the caret in the field. A click on blank chrome focuses the panel so the arrow keys can move it. Escape closes the panel that contains the focus. An open dialog or an open menu takes Escape first. Focus outside every panel leaves the key alone. Opening a site full-screen layer does not focus a panel
- Demo at `/jpulse-examples/ui-widgets.shtml` §2.5
- Docs: `jpulse-ui-reference.md`, `sidebars.md`

**Files changed**:
- `webapp/view/jpulse-common.js`: dialog floor 5000, panel bands, page menus at 4500, top-dialog Escape, panel keyboard
- `webapp/view/jpulse-common.css`: stacking contexts, toasts 7000, tooltip 9000, page menus, hover sidebar, mobile menu
- `webapp/tests/unit/utils/jpulse-ui-float-panel.test.js`: bands, menu offset, focus, Escape
- `webapp/tests/unit/utils/jpulse-ui-widgets.test.js`: dialog floor, nested Escape, hover sidebar, mobile menu
- `docs/jpulse-ui-reference.md`: band table, 0–49 formula, page menus, sidebars, mobile menu, focus rule
- `docs/sidebars.md`: open hover sidebar paints above float panels
- `docs/dev/work-items.md`: W-270 features and deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.16 / W-270
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-270
- Version: v2.0.16
- Release Date: 2026-11-14

________________________________________________
## v2.0.15, W-269, 2026-11-09

**Commit:** `W-269, v2.0.15, 2026-11-09: jPulse.UI: new jPulse.UI.input.segment widget`

**FEATURE RELEASE**: A single choice is drawn as one connected track. Both labels stay visible. The selected segment uses the primary fill.

**Objective**: A toolbar and a schema form share one control. The control is a native radio group, so the existing form helpers read it. Remembering the choice in `localStorage` stays in the page.

**Key features**:
- Class `jp-segment`. Each option is a `<label class="jp-segment-item">` with a visually hidden radio. `jp-segment-sm` matches `.jp-btn-sm`. `jp-segment-equal` gives every segment the width of the widest label. The track stays on one row and scrolls sideways when the labels do not fit
- `jPulse.UI.input.segment` has `init`, `initAll`, `set`, and `value`. `set` does not dispatch `change` and does not touch `localStorage`. DOM ready and `jPulse.UI.input.initAll` both call `initAll`
- Tab, Left, and Right are the browser's radio behavior. Home and End move to the first and last enabled option. Enter still submits the form
- Schema field: `type: 'string'`, `inputType: 'segment'`, same `options` shape as `radio`. Flat keys `size: 'sm'` and `equal: true`. `plugin.json` `type: 'segment'` normalizes like `radio`
- Focus ring is on the track, the same ring a form input uses. A disabled segment uses the reduced opacity of `.jp-btn:disabled`. An unselected disabled segment uses muted text. A selected disabled segment keeps the primary fill
- Demo at `/jpulse-examples/ui-widgets.shtml` §2.2, including one segment in the input-widgets form
- Docs: `jpulse-ui-reference.md`, `style-reference.md`, `front-end-development.md`, `plugins/plugin-api-reference.md`, `genai-instructions.md`

**Files changed**:
- `webapp/view/jpulse-common.css`: `.jp-segment`, `.jp-segment-item`, `.jp-segment-sm`, `.jp-segment-equal`
- `webapp/view/jpulse-common.js`: `jPulse.UI.input.segment`, schema render, plugin field normalization
- `webapp/view/jpulse-examples/ui-widgets.shtml`: section 2.2 and the form field in section 3.2
- `webapp/tests/unit/utils/jpulse-ui-input-segment.test.js`: init, keyboard, set/value, form round-trip
- `webapp/tests/unit/utils/jpulse-ui-tabs-schema.test.js`: `inputType: 'segment'` markup
- `webapp/tests/unit/utils/plugin-config-renderer.test.js`: `type: 'segment'` normalization
- `docs/jpulse-ui-reference.md`: segment widget, inputType table, flat keys, normalization row
- `docs/style-reference.md`: Segment control, after Button groups
- `docs/front-end-development.md`: `segment` in the schema render list
- `docs/plugins/plugin-api-reference.md`: editable-field `inputType` row
- `docs/genai-instructions.md`: `segment` in the schema `inputType` list (hardlinked under `webapp/static/assets/jpulse-docs/`)
- `docs/dev/work-items.md`: W-269 features and deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.15 / W-269
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-269
- Version: v2.0.15
- Release Date: 2026-11-09

________________________________________________
## v2.0.14, W-266, 2026-10-15

**Commit:** `W-266, v2.0.14, 2026-10-15: utils: shared module loader`

**FEATURE RELEASE**: One plain-JS view `.tmpl` runs in the browser and on the server.

**Objective**: The page includes the file. The server loads the same path and returns the exported value. A file with Handlebars outside `{{!-- --}}` comments is rejected.

**Key features**:
- `SharedModule.load('map/search/query.tmpl')` is sync. The path is the include path and ends in `.tmpl`. Resolution is site, then plugins, then framework
- One `@export` name in the file-header comment. That name is the top-level binding. The page calls it after `{{file.include}}`
- `{{!-- --}}` comments are replaced with spaces, so a throw's line number matches the file. Any other `{{` in code is an error. A string, a template literal, or a JavaScript comment may contain `{{`
- The server runs the file with language built-ins and `console`. `window`, `document`, `jPulse`, `require`, `process`, and `fs` are absent. Callers pass config in as arguments
- The compiled value follows `controller.handlebar.cacheIncludes` (default refresh 10 minutes). With the cache disabled, every load recompiles
- Docs: `template-reference.md`

**Files changed**:
- `webapp/utils/shared-module.js`: `SharedModule.load`
- `webapp/tests/unit/utils/shared-module.test.js`: resolution, export, plain JS, sandbox, cache
- `docs/template-reference.md`: Shared Modules, next to `file.include`
- `docs/dev/work-items.md`: W-266 features and deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.14 / W-266
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-266
- Version: v2.0.14
- Release Date: 2026-10-15

________________________________________________
## v2.0.13, W-265, 2026-10-15

**Commit:** `W-265, v2.0.13, 2026-10-15: jPulse.UI.tooltip: clip a long word in an HTML table`

**BUGFIX RELEASE**: A long unbroken word in a tooltip HTML table painted outside the popup. The last column now clips that word.

**Objective**: An HTML table inside a tooltip stays inside the popup. Columns before the last stay as wide as their text. A word too long for the last column is cut with an ellipsis. Words with spaces still wrap. A plain-text tooltip is unchanged.

**Key features**:
- The table's width and max-width are 100% of the popup, so the existing cap still applies: 300px, or 250px under 768px
- Cells before the last do not wrap, so a short label stays on one line and the column matches the text
- The last cell takes the remaining width, wraps on spaces, and clips an unbreakable token with an ellipsis. Its wrap mode overrides the popup's `word-wrap: break-word`, so the token is cut instead of widening the column
- A long token in a column that is not last can still set that column's width. A small table stretches to the popup max-width
- Docs: `jpulse-ui-reference.md`

**Files changed**:
- `webapp/view/jpulse-common.css`: `.jp-tooltip-popup table` and `th` / `td` rules
- `docs/jpulse-ui-reference.md`: HTML table behavior under tooltip HTML content
- `docs/dev/work-items.md`: W-265 features/deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.13 / W-265
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-265
- Version: v2.0.13
- Release Date: 2026-10-15

________________________________________________
## v2.0.12, W-263, 2026-10-08

**Commit:** `W-263, v2.0.12, 2026-10-08: jPulse.UI.tabs: open a panel tab from the URL; jpSelect mobile fix`

**FEATURE RELEASE**: Docs and app pages can open a specific panel tab, and a tap on a jpSelect option selects it on a phone.

**Objective**: A link such as `/admin/config.shtml#ai-tab` opens that tab when the page loads. Clicking a tab does not add a history entry. A tap on a jpSelect option selects it, including when the dropdown has a search field.

**Key features**:
- When a panel tab group is registered, a URL hash that equals a visible, enabled tab id in that group opens that tab, ahead of the caller's default. Navigation tabs still follow the path. A hash that is not a tab id (a heading anchor) is left alone. Clicking a tab does not change the URL. A hash change after register does not switch tabs. The chosen tab button scrolls into the strip
- No separate anchor registry. The check is exact equality with `tab.id` inside `register()`, which is when config tabs exist. Schema tabs are `{blockKey}-tab` (`ai-tab`, `email-tab`, `helloWorldConfig-tab`). Plugin-config tabs are the tab-label slug plus `-tab` (`Providers` → `providers-tab`)
- jpSelect chooses an option on `mousedown`, the same as jpCombo. A blur with no new focus target leaves the list open so the tap can land. Focus moving to another control still closes the list. Enter still selects the highlighted option. Multi-select still toggles and stays open
- Docs: `jpulse-ui-reference.md`, `front-end-development.md`, `plugins/creating-plugins.md`, `api-reference.md`, `sending-email.md`, `site-administration.md`

**Files changed**:
- `webapp/view/jpulse-common.js`: hash on register; clicks do not write the hash; jpSelect `mousedown` and null-target focusout
- `webapp/tests/unit/utils/jpulse-ui-widgets.test.js`: arrival hash, heading hash, navigation tabs, click leaves the URL, hashchange after register
- `webapp/tests/unit/utils/jpulse-ui-input-jpselect.test.js`: mousedown after a search-field blur; focus to another control still closes; Enter still selects
- `docs/jpulse-ui-reference.md`, `docs/front-end-development.md`, `docs/plugins/creating-plugins.md`
- `docs/api-reference.md`, `docs/sending-email.md`, `docs/site-administration.md`: `#general-tab`, `#email-tab`, `#broadcast-tab`, `#manifest-tab`
- `plugins/hello-world/plugin.json`, `plugins/hello-world/webapp/view/hello-plugin/index.shtml`, `plugins/hello-world/webapp/view/jpulse-plugins/hello-world.shtml`: Hello settings link to `#helloWorldConfig-tab`
- `docs/dev/work-items.md`: W-263 features/deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.12 / W-263
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-263
- Version: v2.0.12
- Release Date: 2026-10-08

________________________________________________
## v2.0.11, W-261, 2026-10-07

**Commit:** `W-261, v2.0.11, 2026-10-07: auth: framework support for directory login plugins`

**FEATURE RELEASE**: A directory plugin could accept a password login, but it could not reject one. A wrong directory password fell through to the local password, and a directory-owned account could still be given a local password. This release adds a deny result, a field that marks the password as directory-owned, and a way to keep the username/password form on a site that has restricted local login.

**Objective**: A password-login plugin can accept the login or reject it. A password the directory owns cannot be used or replaced locally. The login form stays available for those users when local login is limited to admins.

**Key features**:
- `onAuthBeforeLogin` may set `context.deny` (`code`, `status`, `messageKey`, `retryAfter`). `login()` returns that error and does not call `UserModel.authenticate()`. `deny` wins over `skipPasswordCheck`. A missing status or message uses 401 and `controller.auth.invalidCredentials`. The hook stays `onError: 'continue'`; the plugin catches its own errors and sets `deny`
- `passwordManagedBy` is an empty string for a local password, or the owning plugin's name. Only server code writes it. While set, `authenticate()` returns null; change-password and an admin password set return 409 `PASSWORD_MANAGED_EXTERNALLY`; password reset classifies as `ssoNotice` with reason `passwordManagedExternally`; confirming a reset token returns 409 and consumes the link
- Settings and the admin Security panel show a directory-managed note instead of the password form. The admin "send reset link" button is disabled for that reason
- `onAuthGetLoginProviders` entries may set `type: 'credentials'` (default `'redirect'`). Redirect entries stay in `authProviders`. Credentials entries go to `authCredentialProviders`, so auth-oauth is unchanged. The login page keeps the password form when a credentials provider exists, HTML-escapes its label under the form, and skips the restricted-login notice. Server-side `localAuthRestriction` is unchanged
- Break-glass in `deployment.md` also clears `passwordManagedBy`
- Plugin SVG tab icons draw at 1.4em, with a negative vertical margin, so an icon tab is the same height as a text-only tab
- Docs: `hooks.md`, `handlebars.md`, `security-and-auth.md`, `api-reference.md`, `deployment.md`

**Files changed**:
- `webapp/controller/auth.js`: deny handling immediately after `onAuthBeforeLogin`
- `webapp/utils/hook-definitions.js`: `deny` on `onAuthBeforeLogin`; `type` on `onAuthGetLoginProviders`
- `webapp/model/user.js`: `passwordManagedBy`; `authenticate()` returns null; reset-by-token consumes the link
- `webapp/controller/user.js`: change, admin set, reset classification, and token confirm
- `webapp/controller/handlebar.js`: `authCredentialProviders`
- `webapp/view/auth/login.shtml`, `webapp/view/user/settings.tmpl`, `webapp/view/admin/user-profile.shtml`
- `webapp/view/jpulse-common.css`: SVG tab icon size
- `webapp/translations/en.conf`, `de.conf`
- `webapp/tests/unit/controller/auth-controller.test.js`, `user-change-password.test.js`, `user-password-reset-endpoints.test.js`, `handlebar-auth-providers.test.js`, `login-page-render.test.js`
- `webapp/tests/unit/model/user-password-reset.test.js`, `user-password-managed-by.test.js`
- `docs/hooks.md`, `docs/handlebars.md`, `docs/security-and-auth.md`, `docs/api-reference.md`, `docs/deployment.md`
- `docs/dev/work-items.md`: W-261 features/deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.11 / W-261
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-261
- Version: v2.0.11
- Release Date: 2026-10-07

________________________________________________
## v2.0.10, W-260, 2026-10-01

**Commit:** `W-260, v2.0.10, 2026-10-01: plugins: list plugins in load order, with search`

**FEATURE RELEASE**: Admin → Plugins listed plugins in discovery order, and a large install meant scrolling to find one. This release lists enabled plugins in load order and adds search.

**Objective**: The Installed Plugins table follows `registry.loadOrder`. A search field filters that table without changing the counts.

**Key features**:
- Enabled plugins that appear in `registry.loadOrder` are listed in that sequence. Every other plugin (disabled, missing, or left out of the load order) follows, sorted by name. No plugin is dropped
- Search matches name, summary, and author, case-insensitive. When summary is empty, the description text is used, because that is the line shown in the row
- The total / enabled / disabled counts stay the full install. An empty match is a left-aligned line under the search field. Clearing the field shows the full ordered list. Enable, disable, and rescan keep the current query
- Sorting is in `plugin.list`, so every caller shares the order. Filtering stays in the browser. The hooks table is unchanged
- Startup lines use the documented severity words `warning` and `ERROR`. `formatLogMessage` prints the severity string as given, so `warn`, `WARN`, and `error` were a second column
- Docs: `plugins/managing-plugins.md`, `site-administration.md`

**Files changed**:
- `webapp/controller/plugin.js`: `orderForList` — load order first, then the rest by name
- `webapp/view/admin/plugins.shtml`: search field; empty-match line left-aligned under the field
- `webapp/translations/en.conf`, `de.conf`: search placeholder and empty-match string
- `webapp/tests/unit/controller/plugin-controller.test.js`: list order, including an enabled plugin absent from `loadOrder`
- `webapp/utils/bootstrap.js`, `webapp/utils/hook-manager.js`, `webapp/app.js`: severity words `warning` and `ERROR`
- `webapp/tests/unit/utils/bootstrap.test.js`, `webapp/tests/unit/utils/hook-manager.test.js`
- `docs/plugins/managing-plugins.md`, `docs/site-administration.md`
- `docs/dev/work-items.md`: W-260 features/deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.10 / W-260
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-260
- Version: v2.0.10
- Release Date: 2026-10-01

________________________________________________
## v2.0.9, W-246, 2026-09-21

**Commit:** `W-246, v2.0.9, 2026-09-21: view: remove some file headers for privacy`

**FEATURE RELEASE**: View Source on every page and `/jpulse-common.js` shipped `@author` (name + personal URLs), `@repository`, and `@genai`. This release strips those rows at serve time.

**Objective**: Selected `@tag` rows in view file-header comments do not reach the browser. Source files on disk stay unchanged.

**Key features**:
- `controller.view.fileHeaders.remove` defaults to `[ 'repository', 'author', 'genai' ]` (tag names without `@`)
- `ViewController._stripFileHeaderTags` edits the first block comment that contains ` * @name`
- Each append-mode `.js` / `.css` file is stripped before `join`, so framework + plugin + site headers are all cleaned
- `[]` keeps every tag; a site array replaces the default; `{ $concat: ['copyright'] }` appends
- Legal notices (`@copyright`, `@license`) stay unless the site adds them
- `{{file.include}}` still drops the whole include header; Handlebars `{{!-- --}}` never reaches the client
- Official `nginx.prod.conf` proxies every location to Node — not a static-file bypass
- Docs: `site-customization.md` (`$concat` example), `security-and-auth.md` (Security Features)

**Files changed**:
- `webapp/app.conf`: `controller.view.fileHeaders.remove`
- `webapp/controller/view.js`: `_stripFileHeaderTags` and `load()` wiring
- `webapp/tests/unit/controller/view.test.js`: HTML / `/*` / `/**` / Handlebars, `[]`, later `@author`, concat, empty-comment collapse
- `docs/site-customization.md`, `docs/security-and-auth.md`
- `docs/dev/work-items.md`: W-246 features/deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.9 / W-246
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-246
- Version: v2.0.9
- Release Date: 2026-09-21

________________________________________________
## v2.0.8, W-243, 2026-09-20

**Commit:** `W-243, v2.0.8, 2026-09-20: logs: per-area logDebug with a live admin toggle`

**FEATURE RELEASE**: Internals that had only `logInfo` filled prod with cache hits, include expansion, Redis ops, and WebSocket relay. This release adds `logDebug`, gated per area, with a live admin toggle that does not survive a restart.

**Objective**: Prod logs carry the audit trail and nothing else. Turning one area up is a checkbox, with no restart and no code edit. The line format does not change.

**Key features**:
- `logDebug(reqOrCtx, scope, message)` uses the existing `debug` severity column; `logRequest` / `logInfo` / `logWarning` / `logError` always print
- `debugEnabled(areaOrScope)` is the producer-side guard; it is permissive when the query is broader than an enabled tag
- Prefix match on the first scope segment (`redis` → `redis-manager.cacheSet`, `web` → `websocket…`, `handlebar.component` one scope, `*` all)
- `controller.log.debug` (array, boolean, or comma string) and `controller.log.debugTtl` (default 30); `JPULSE_LOG_DEBUG` overlays the boot default
- Live cluster-wide override over Redis (`controller:log:debug` key + `controller:log:debug:changed`); expires; restart restores the boot default
- Areas discovered from the controller registry, passive first-segment observation, and optional `registerDebugArea`
- Admin panel below the log table on `/admin/logs.shtml`: Framework / Site / Plugins, filter, per-group select/clear, all-off, TTL, suppressed counts
- Hot internals moved to `logDebug`; oversized/rate-limit WebSocket drops become `logWarning`; `site-api.` prefix dropped from API error scopes
- In-tree `helloWebsocket` connect/message/disconnect, `helloClusterTodo._broadcastChange`, and `helloPlugin.hook` → `logDebug`
- Review extras: `auth._completeLoginSession` warnings-hook result → `logDebug`; `login.shtml` no longer parses a literal `{{or}}` in a comment
- Docs: new `logging.md`; genai + API reference name the audit-trail-versus-diagnostics test

**Files changed**:
- `webapp/controller/log.js`: gate, discovery, Redis override, metrics
- `webapp/app.conf`, `webapp/routes.js`: `debug` / `debugTtl`; `GET`/`PUT /api/1/log/debug`
- `webapp/view/admin/logs.shtml`, `webapp/translations/en.conf`, `webapp/translations/de.conf`
- `webapp/utils/cache-manager.js`, `webapp/controller/handlebar.js`, `webapp/controller/view.js`, `webapp/controller/websocket.js`, `webapp/utils/redis-manager.js`, `webapp/utils/site-controller-registry.js`
- `webapp/controller/auth.js`, `webapp/view/auth/login.shtml`
- `site/webapp/controller/helloWebsocket.js`, `site/webapp/controller/helloClusterTodo.js`, `plugins/hello-world/webapp/controller/helloPlugin.js`
- `webapp/tests/unit/log/log-basic.test.js`
- `docs/logging.md`, `docs/.markdown`, `docs/genai-instructions.md`, `docs/genai-development.md`, `docs/api-reference.md`
- `docs/dev/work-items.md`: W-243 features/deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.8 / W-243
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-243
- Version: v2.0.8
- Release Date: 2026-09-20

________________________________________________
## v2.0.7, W-242, 2026-09-19

**Commit:** `W-242, v2.0.7, 2026-09-19: floatPanel: mobile.exclusive holds on a viewport resize`

**FEATURE RELEASE**: `mobile.exclusive` ran only in `doOpen`. A desktop user with two same-group panels open who narrowed past the breakpoint kept both sheets. This release enforces exclusive on every shared resize.

**Objective**: Keep one open panel per group while any open member is exclusive and mobile at its own breakpoint, and name the AI config tab the way the plugin does.

**Key features**:
- `enforceExclusiveOnResize` runs from `onSharedResize` after the per-panel `reclamp`
- Front-most survives (`openInstsFrontFirst` / `lastActiveAt`); the rest are `hardClose()`d
- Mobility is per panel (`isMobileViewport(inst.opts.mobile)`), not stale `state.mobile`
- `autoResize: false` neither triggers the pass nor is closed by it
- No reopen on widening; `doOpen` / `closeOthersExclusive` unchanged
- Docs: resize enforcement and front-most survivor; Site Configuration → AI Agent

**Files changed**:
- `webapp/view/jpulse-common.js`: `enforceExclusiveOnResize`
- `webapp/tests/unit/utils/jpulse-ui-float-panel.test.js`: five resize cases in `mobile.exclusive`
- `docs/jpulse-ui-reference.md`, `docs/ai-agent.md`
- `docs/dev/work-items.md`: W-242 features/deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.7 / W-242
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-242
- Version: v2.0.7
- Release Date: 2026-09-19

________________________________________________
## v2.0.6, W-240, 2026-09-19

**Commit:** `W-240, v2.0.6, 2026-09-19: plugins: symlink checkout discovery and host WebSocketController`

**FEATURE RELEASE**: A `plugins/<name>` symlink to a checkout was skipped (`Dirent.isDirectory()` is false for a symlink). Dependents then threw on a missing `errors` array. A plugin that imported host `websocket.js` by walking out of the tree stamped a pattern namespace on the wrong class. This release discovers the symlink and assigns `global.WebSocketController` before plugin init.

**Objective**: Local `ln -s` development loads the plugin and registers WebSocket patterns on the process that serves the site, without copying the plugin tree into each host.

**Key features**:
- `isPluginDirEntry`: real directory, or a symlink that `statSync` (follows) resolves to a directory. Broken links are skipped
- `ensurePluginErrors` before every `errors.push` (existing registry row, missing dep, circular dep)
- `global.WebSocketController` assigned once, before AppCluster and `SiteControllerRegistry.initialize()`
- `plugin.path` stays `plugins/<name>` (the symlink), not the real path
- Docs: `ln -s` next to local-path install; ESM still resolves from the real file path — plugin code must not import host modules by walking `../../` out of the plugin

**Files changed**:
- `webapp/utils/plugin-manager.js`: `isPluginDirEntry`, `ensurePluginErrors`
- `webapp/utils/bootstrap.js`: early `global.WebSocketController` assignment
- `webapp/tests/unit/utils/plugin-manager.test.js`, `bootstrap.test.js`
- `docs/plugins/managing-plugins.md`, `docs/plugins/plugin-architecture.md`
- `docs/dev/work-items.md`: W-240 features/deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.6 / W-240
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-240
- Version: v2.0.6
- Release Date: 2026-09-19

________________________________________________
## v2.0.5, W-235, 2026-09-19

**Commit:** `W-235, v2.0.5, 2026-09-19: websocket: queue a send until the socket is open`

**FEATURE RELEASE**: Sending before the socket reached `OPEN` was a console warning and a silently dropped payload. Three callers had already hand-rolled a "wait until connected" guard. This release queues those sends in the framework.

**Objective**: Accept `send()` / `request()` while `connecting` or `reconnecting`, flush in order on open, and keep refusing a socket that is genuinely gone.

**Key features**:
- `send()` returns `true` when the payload is accepted (written or queued), `false` when status is `disconnected` or `auth-required`
- Flush runs via `connection._flushOutbox()` in `_createWebSocket.onopen` before `onStatusChange('connected')`
- Outbox caps: `maxQueueLength` 32, `maxQueueAgeMs` 10000 (connect options)
- `request()` queues on the same rule; its timeout clock starts at enqueue
- Age/length drop of a queued request is `NOT_CONNECTED`; teardown (`disconnect()`, 4401 / 4403) is `CONNECTION_LOST`
- `disconnect()` and auth-terminal closes drop the outbox; an ordinary close keeps it for reconnect
- Docs: Vue `floatPanel` inject grips vanish on the next VNode patch — use `resizeHandles: { mode: 'manual' }` when `el` is Vue-owned. The Vue SPA example keeps the socket off `data()`

**Files changed**:
- `webapp/view/jpulse-common.js`: `connection.outbox`, enqueue in `send()` / `request()`, `_flushOutbox` on open, clear on disconnect / 4401 / 4403
- `webapp/tests/unit/utils/jpulse-websocket-request.test.js` (behavioral), `jpulse-websocket-simple.test.js` (config + source scan)
- `docs/websockets.md`, `docs/jpulse-ui-reference.md`, `docs/front-end-development.md`
- `docs/dev/work-items.md`: W-235 features/deliverables as-built
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.5 / W-235
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-235
- Version: v2.0.5
- Release Date: 2026-09-19

________________________________________________
## v2.0.4, W-229, 2026-09-17

**Commit:** `W-229, v2.0.4, 2026-09-17: hooks: jPulse-owned document conversion and preview hooks`

**FEATURE RELEASE**: The reference site defined convert and preview hooks in site controllers, so a published PDF or thumbnail plugin had no framework contract to target. This release adds four framework-owned, AI-free catalog rows. The framework converts nothing, renders nothing, and calls none of the four.

**Objective**: Define `onDocumentConvertRegister` / `onDocumentConvert` and `onDocumentPreviewRegister` / `onDocumentPreview` so a document plugin depends on a framework version, not an AI package.

**Key features**:
- Four definitions in `hook-definitions.js`, all `canModify: true`, `stability: 'planned'`, `since: '2.0.4'`
- Register hooks use `onError: 'continue'`; convert and preview use `mode: 'executeForPlugin'` and `onError: 'abort'`
- Convert context includes output keys (`text`, `markdown`, `pages`, `meta`); preview includes `originalName` and returns `imageBase64` plus `previewMime` (not `jpegBase64`)
- Empty extract (`meta.empty` / `meta.emptyCode: 'no-text-layer'`) is a miss for the next claimant; a throw ends the caller's attempt
- Convert matches MIME exactly and retries claimants; preview accepts wildcards and picks one
- Also: new orientation pages `docs/ai-agent.md` and `docs/internationalization.md`

**Files changed**:
- `webapp/utils/hook-definitions.js`: `Document conversion and preview hooks (4)` section
- `webapp/tests/unit/utils/hook-manager.test.js`: planned list 3 → 7; six cases for the four names
- `docs/hooks.md`: naming-table row, catalog, converter / previewer / caller section
- `docs/dev/design/W-223-ai-agent.md`: Rev 16 — four hooks, not two
- `docs/ai-agent.md` (new): install, configure, one-controller case
- `docs/internationalization.md` (new): translation files, merge, views, controllers
- Pointers: `docs/.markdown`, `docs/genai-development.md`, `docs/genai-instructions.md`, `docs/site-customization.md`, `docs/plugins/creating-plugins.md`, `docs/handlebars.md`, `docs/template-reference.md`, `plugins/ai-core/docs/README.md`
- `docs/dev/work-items.md`: W-229 features/deliverables (status unchanged)
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.4 / W-229
- `docs/CHANGELOG.md`: this section

Verified via `npx jest webapp/tests/unit/utils/hook-manager.test.js --runInBand`: 1 suite / 72 tests passing.

**Release**:
- Work Item: W-229
- Version: v2.0.4
- Release Date: 2026-09-17

________________________________________________
## v2.0.3, W-225, 2026-09-17

**Commit:** `W-225, v2.0.3, 2026-09-17: websocket: await onCreate so a namespace can authorize a connection asynchronously`

**BUGFIX RELEASE**: `onCreate` was invoked without `await` and its result dispatched on type. A Promise is an object, so an async handler's authorization decision was discarded and the connection was accepted — with the pending Promise installed as `ctx`. The upgrade path now awaits `onCreate` before the handshake.

**Objective**: Let a dynamic WebSocket namespace authorize a connection against a database (or anything else asynchronous) before the handshake completes, matching the documented `onCreate: async` contract.

**Key features**:
- `_completeUpgrade` is async; `onCreate` is awaited and the existing result dispatch (`ctx` / `null` / number / `undefined`) is unchanged
- `_handleUpgrade` attaches `.catch()` so a rejected upgrade never leaves a half-open socket
- `controller.websocket.onCreateTimeoutMs` (default 5000) bounds a hung handler; expiry is a rejection
- After the await, a destroyed or non-writable socket is not upgraded
- Synchronous handlers keep today's behavior

**Files changed**:
- `webapp/controller/websocket.js`: async `_completeUpgrade`; `_awaitWithTimeout` (`ONCREATE_TIMEOUT`); `_socketAcceptsUpgrade`; call-site `.catch()`; `websocketConf.onCreateTimeoutMs ??= 5000`; JSDoc
- `webapp/app.conf`: `onCreateTimeoutMs: 5000`
- `webapp/tests/unit/controller/websocket.test.js`: await the seven existing `_completeUpgrade` call sites; async accept / reject / throw / timeout / gone-socket / sync-compat cases
- `docs/websockets.md`: `onCreate` may be async and is awaited; timeout; connect-time authz belongs in `onCreate`
- `docs/dev/design/W-155-websocket-dynamic-namespace.md`: v2.0.3 signature amendment
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.3 / W-225
- `docs/CHANGELOG.md`: this section

Verified via `npx jest webapp/tests/unit/controller/websocket.test.js --runInBand`: 1 suite / 68 tests passing. Live smoke: `hello-rooms/paris` rejected before handshake (browser close `1006`); `hello-rooms/amsterdam` accepted as `siteadmin`.

**Release**:
- Work Item: W-225
- Version: v2.0.3
- Release Date: 2026-09-17

________________________________________________
## v2.0.2, W-222, 2026-09-16

**Commit:** `W-222, v2.0.2, 2026-09-16: i18n: site specific and plugin specific translations`

**FEATURE RELEASE**: `loadTranslations()` read only `webapp/translations/` and assigned each language wholesale. A plugin could not ship `view.ui.*` strings, and a site could not override a framework or plugin string without editing framework-managed files. Startup now deep-merges framework, then each active plugin in load order, then `site/webapp/translations/`.

**Objective**: Collect and deep-merge translation `*.conf` files from the framework, active plugins, and the site, while keeping the existing MPA `{{i18n.*}}` runtime.

**Key features**:
- Merge order so a later source wins a leaf: framework, then active plugins in `loadOrder`, then `site/webapp/translations/` if present
- A missing plugin or site `translations/` directory is skipped, not an error; the framework directory is still required
- Bootstrap initializes i18n after PluginManager so plugin directories and load order are known
- `auditAndFixTranslations()` runs once after every source is merged, against a cloned default-language snapshot (no default-language-first file sort)
- A plugin may ship only the default language; missing keys in other languages are backfilled from it
- Vue SPA loading of the merged set is **not** in this release

**Files changed**:
- `webapp/utils/i18n.js`: collect framework + active-plugin + site `*.conf`; deep-merge per language; post-merge audit
- `webapp/utils/bootstrap.js`: initialize i18n after PluginManager
- `webapp/tests/unit/translations/i18n-merge.test.js`: new — framework-only, plugin add, site override, missing dir, English-only backfill
- `docs/plugins/creating-plugins.md`: Plugin translations paragraph
- `docs/site-customization.md`: site `translations/` path and merge order
- `docs/handlebars.md`: `{{i18n.*}}` consults the merged set
- `docs/dev/work-items.md`: W-222 features/deliverables (status unchanged)
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.2 / W-222
- `docs/CHANGELOG.md`: this section

Verified via `npx jest webapp/tests/unit/translations/i18n-merge.test.js --runInBand`: 1 suite / 5 tests passing.

**Release**:
- Work Item: W-222
- Version: v2.0.2
- Release Date: 2026-09-16

________________________________________________
## v2.0.1, W-221, 2026-09-15

**Commit:** `W-221, v2.0.1, 2026-09-15: plugins: bundle build and installation`

**FEATURE RELEASE**: Plugin install was one package → one `plugin.json` → one `plugins/<name>/` copy. That matches `auth-mfa` / `auth-oauth`. It does not match a related set of plugins that ship together (the upcoming AI bundle is `ai-core` + `ai-mock` in one package). This release lets a primary declare `bundle.members` so publish, install, update, and bump treat that set as one npm package and several plugin directories.

**Objective**: Expand one npm package into several `plugins/<name>/` directories, and let `dependencies.plugins` name an installable package instead of only refusing at enable time.

**Key features**:
- Package shape: single plugin (root `plugin.json`) unchanged; bundle is `plugins/<name>/plugin.json` and no root `plugin.json`; both shapes in one package is an error
- `npx jpulse plugin publish <primary>` assembles the bundle tree and runs `npm publish --ignore-scripts`; `--dry-run` and `--pack-to <dir>` show or write the tree first
- Plain `npm publish` from the primary directory ships the same shape when `package.json` has `"files": ["plugins"]` plus `prepack` / `postpack` calling `jpulse plugin stage-bundle` / `unstage-bundle`
- Companion publish is refused and names the primary; a source-only guard `package.json` is stripped from the packaged copy
- Install and update expand every member; `--no-deps` skips fetching declared plugin packages; a version-only dependency is an error, not a guessed `@jpulse-net/plugin-<name>`
- Bump from the primary applies that plugin's `webapp/bump-version.conf` to every member; bump from a companion is refused
- Plugin/site translation merge is **not** in this release (v2.0.2 / W-222)

**Files changed**:
- `webapp/utils/plugin-package.js`: new — shape detect, bundle assemble/stage/unstage, dependency planning
- `bin/plugin-manager-cli.js`: bundle install, publish, update, `stage-bundle` / `unstage-bundle`
- `bin/bump-version.js`: primary applies the file list to every member; companion refused
- `webapp/utils/plugin-manager.js`: object-form `dependencies.plugins`; enable error names `npmPackage`
- `webapp/tests/unit/utils/plugin-package.test.js`, `webapp/tests/unit/bin/plugin-bundle-cli.test.js`, `webapp/tests/unit/bin/bump-version-bundle.test.js`, `webapp/tests/unit/utils/plugin-manager.test.js`
- `docs/plugins/creating-plugins.md`, `docs/plugins/publishing-plugins.md`, `docs/plugins/managing-plugins.md`, `docs/plugins/plugin-api-reference.md`, `docs/plugins/plugin-architecture.md`, `docs/installation.md`
- `docs/dev/work-items.md`: W-221 features/deliverables/notes (status unchanged)
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.1 / W-221
- `docs/CHANGELOG.md`: this section

Not in this commit (W-222 / v2.0.2): `webapp/utils/i18n.js`, `webapp/utils/bootstrap.js`, `webapp/tests/unit/translations/i18n-merge.test.js`, and the Plugin translations paragraph in `creating-plugins.md`.

Verified via `npx jest webapp/tests/unit/utils/plugin-package.test.js webapp/tests/unit/bin/plugin-bundle-cli.test.js webapp/tests/unit/bin/bump-version-bundle.test.js webapp/tests/unit/utils/plugin-manager.test.js --runInBand`: 4 suites / 43 tests passing.

**Release**:
- Work Item: W-221
- Version: v2.0.1
- Release Date: 2026-09-15

________________________________________________
## v2.0.0, W-220, 2026-09-14

**Commit:** `W-220, v2.0.0, 2026-09-14: jPulse.UI: new floatPanel widget`

**FEATURE RELEASE**: The framework had no floating panel primitive — every widget was in-flow, modal, or transient. `jPulse.UI.floatPanel` is a non-modal, draggable, resizable panel that persists geometry and open state per browser, stacks with N other panels by last-active time, and animates to and from a consumer-rendered launcher. One `create()` call works unchanged in a jPulse MPA page (widget writes position styles onto a passed element) and in a Vue SPA component (omit `el`; the widget touches no component DOM and reports rects through `onChange`).

**Objective**: Absorb the entire panel lifecycle — load, clamp, persist, raise, stack, animate, drag, resize, mobile sheet — so a site writes one `create()` instead of forking ~290 lines per panel.

**Key features**:
- Uncontrolled MPA vs controlled SPA: pass `el` or omit it; the widget never stashes state on the element and never injects body markup (resize handles are opt-in `inject` on `el` only)
- N-panel z-order in the 940–979 band (ghost at 985), below toasts (999) and dialogs (2000+)
- Ghost animation with double-`requestAnimationFrame`, `transitionend` plus timeout, and `prefers-reduced-motion` bypass
- `cascade: true` offsets a panel that would open exactly on top of one already at the default position
- Mobile bottom sheet with a 4px side inset; `mobile.exclusive` is group-scoped
- Programmatic focus goes to the panel (no visible ring) on open and on a click of the header or body; arrow keys nudge while the panel is focused
- Heading-anchor 🔗 icons are not added inside `.jp-float-panel` or `.jp-dialog`
- Shared Escape listener yields to `.jp-dialog-show`; one shared `window` resize listener
- Viewport resize preserves distance from the nearer edge, then clamps (does not walk toward the top-left)
- `open()` / `close()` during an in-flight animation queue; last action wins

**Files changed**:
- `webapp/view/jpulse-common.js`: `jPulse.UI.floatPanel` (headless engine + `create()` / handle / module API); `headingAnchors` skips `.jp-float-panel` and `.jp-dialog`
- `webapp/view/jpulse-common.css`: `.jp-float-panel*` and `--jp-float-panel-anim-ms`
- `webapp/translations/en.conf`, `webapp/translations/de.conf`: `view.ui.floatPanel.*`
- `webapp/view/jpulse-examples/ui-widgets.shtml`: section 2.4 demo
- `docs/jpulse-ui-reference.md`: Floating Panel Widget
- `webapp/tests/unit/utils/jpulse-ui-float-panel.test.js`: new unit tests
- `webapp/tests/unit/utils/jpulse-ui-heading-anchors.test.js`: skip headings inside panels and dialogs
- `README.md`, `docs/README.md`: Latest Release Highlights — v2.0.0 / W-220
- `docs/CHANGELOG.md`: this section

Verified via `npx jest webapp/tests/unit/utils/jpulse-ui-float-panel.test.js webapp/tests/unit/utils/jpulse-ui-heading-anchors.test.js webapp/tests/unit/utils/jpulse-ui-widgets.test.js --runInBand`: 27 + heading-anchor skip cases + 67 widgets passing.

**Release**:
- Work Item: W-220
- Version: v2.0.0
- Release Date: 2026-09-14

________________________________________________
## v1.8.2, W-219, 2026-09-09

**Commit:** `W-219, v1.8.2, 2026-09-09: deploy: nginx streaming location and a dedicated upload rate-limit zone`

**CHORE RELEASE**: A jPulse site that streams an upload (or serves bytes) gets a working nginx location from the scaffold instead of discovering the problem in production. nginx defaults `proxy_request_buffering` to `on`, so it buffers the entire request body before Node sees a byte — everything works and nothing streams, which silently defeats `bodyMode: 'stream'` and reimposes `client_max_body_size` as a hard ceiling. The same `/api/` location's 30s `proxy_read_timeout` is tight for a slow first byte from GridFS or S3.

**Objective**: Ship a commented streaming location and a dedicated upload rate-limit zone; explain in the deployment guide why buffering off matters and how the zones interact with chunked uploads.

**Key features**:
- Live `limit_req_zone ... zone=uploads:10m rate=10r/s` — same sustained budget as `api`, unused until the location is uncommented
- Commented `location ^~ /api/1/your-upload-prefix/` before `location /api/`: `proxy_request_buffering off`, `proxy_buffering off`, `client_max_body_size 100M`, `proxy_http_version 1.1`, `proxy_send_timeout` / `proxy_read_timeout` `300s`, `limit_req zone=uploads burst=50 nodelay`, `limit_req_status 429` — no `Upgrade` / `Connection` pair
- Four-step uncomment checklist: leave the zone as-is, change the prefix (must be longer than `/api/`; `^~` stops a later regex from pulling the path back onto buffered `/api/`), raise `client_max_body_size` to the largest `bodyLimit` plus a couple of MB, `nginx -t` and reload
- Isolation, not part-count: uploads otherwise share the `/api/` per-IP bucket (burst 20) with the page's status polls and saves; a NAT'd office with several uploaders is a realistic `429`. Sustained throughput per IP is `rate × part size` — raise `rate` for small parts, `burst` only for clumps
- Scaffold `client_max_body_size` stays `27M`. `npx jpulse configure` does not rewrite a live `deploy/nginx.prod.conf`
- Buffering-off caveats in the comment: an nginx `413` arrives mid-stream after the app has written bytes; a non-buffered request cannot be retried against another upstream
- `limit_conn` named in docs only — nothing shipped

**Files changed**:
- `templates/deploy/nginx.prod.conf`: live `uploads` zone; commented streaming location before `/api/`
- `docs/deployment.md`: Streaming uploads and downloads subsection; `429` and `413` troubleshooting notes
- `docs/security-and-auth.md`: zones table four → five; `^~` exception on the regex-vs-prefix note
- `docs/api-reference.md`: pointer from the existing "nginx still buffers" sentence; matching `proxy_buffering` / timeout note on `sendStream`
- `docs/dev/work-items.md`: W-219 features/deliverables/notes (status unchanged)
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.8.2 / W-219
- `docs/CHANGELOG.md`: this section

Verified via `npm test` / Jest: 141 suites / 3352 tests passing. No new unit tests (scaffold + docs only). Existing live `deploy/nginx.prod.conf` copies are not rewritten; a site pastes the zone line and location from the current scaffold.

**Release**:
- Work Item: W-219
- Version: v1.8.2
- Release Date: 2026-09-09

________________________________________________
## v1.8.1, W-218, 2026-09-09

**Commit:** `W-218, v1.8.1, 2026-09-09: controllers: CommonUtils.sendStream with range requests and RFC 5987 filenames`

**FEATURE RELEASE**: Controllers that serve bytes with no path (GridFS, S3, a DB blob, decrypt-on-read, generated output) get one helper for headers, ranges, conditional requests, and a filename that survives non-ASCII characters. A `Range` cannot be honored from an already-open full-length stream, so the third argument is a factory (or a Buffer / Readable), not an already-open file stream. `res.sendFile` stays the answer for an on-disk path.

**Objective**: One call streams a file-like response with correct headers; a disconnect tears down the upstream stream; the careless call is the safe call (`attachment` by default, `nosniff` on every response).

**Key features**:
- `CommonUtils.sendStream(req, res, source, options)` returns `Promise<{ status, aborted }>`
- `source`: `({ start, end }) => Readable` (`end` inclusive; ranges when `size` is known), `Buffer` (size inferred, ranges by slice), or `Readable` (`Range` ignored, no `Accept-Ranges`)
- `Content-Type` from `mimeType`, else `utils.sendStream.contentTypes` via filename ext, else `application/octet-stream`
- `Content-Disposition` omitted without `filename`; with a filename defaults to `attachment` and carries ASCII `filename` plus RFC 5987 `filename*=UTF-8''…`; `inline` is opt-in
- `X-Content-Type-Options: nosniff` on every `sendStream` response and framework-wide via `middleware.setHeaders`
- `Content-Security-Policy-Frameable` alias (`frame-ancestors 'self'`) so a site can iframe an inline PDF without copying the whole CSP string
- `Accept-Ranges: bytes` only when a range can actually be served
- RFC 7232: `If-None-Match` → `304`; `If-Modified-Since` only if no INM, compared at whole-second granularity; `If-Range` mismatch → full `200`; a weak etag never matches `If-Range`
- Range: `bytes=0-499` / `bytes=500-` / `bytes=-500` → `206`; over-long end clamps and stays `206`; start ≥ size or any range on `size: 0` → `416` with `Content-Range: bytes */size`, empty body, not `sendError` JSON; malformed / multi-range → `200`
- `HEAD` / `304` / `416`: headers only; factory never called; unused Readable destroyed
- `stream/promises.pipeline`; client disconnect resolves `{ aborted: true }` (observed on `res` `close`)
- `res.headersSent` throws a programmer error; no logging in the helper

**Files changed**:
- `webapp/utils/send-stream.js` (new): `sendStream`, range parser, conditional-request evaluator, RFC 5987 `Content-Disposition`
- `webapp/utils/set-headers.js` (new): `applySetHeaders(res, conf, logMissing)` — plain value or `{ header, value }` alias
- `webapp/utils/common.js`: `static sendStream()` delegates; named export next to `sendError`
- `webapp/app.js`: setHeaders middleware uses `applySetHeaders`
- `webapp/app.conf`: `utils.sendStream.contentTypes`; `X-Content-Type-Options: nosniff` in default headers; `Content-Security-Policy-Frameable` alias
- Tests: `webapp/tests/unit/utils/send-stream.test.js` (ranges, 416, HEAD, validators, disconnect, RFC 5987, nosniff), `webapp/tests/unit/utils/set-headers.test.js` (alias vs plain), `webapp/tests/integration/send-stream.test.js` (SuperTest)
- Docs: `docs/api-reference.md` (Streaming Responses), `docs/genai-instructions.md`, `docs/security-and-auth.md`
- `docs/dev/work-items.md`: W-218 features/deliverables (status unchanged)
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.8.1 / W-218
- `docs/CHANGELOG.md`: this section

Verified via `npm test` / Jest: 141 suites / 3352 tests passing. `npm start` regenerates config; `utils.sendStream.contentTypes` and the Frameable `{ header, value }` alias are in the consolidated object. No dedicated `sendStream` boot line (rides `CommonUtils`). Framework has no byte-serving route, so the helper itself is unit + SuperTest only. Manual `curl -sI /home/` shows CSP `frame-ancestors 'none'` plus `X-Content-Type-Options: nosniff`.

**Release**:
- Work Item: W-218
- Version: v1.8.1
- Release Date: 2026-09-09

________________________________________________
## v1.8.0, W-217, 2026-09-08

**Commit:** `W-217, v1.8.0, 2026-09-08: controllers: declare routes with streaming request bodies (bodyMode: 'stream'))`

**FEATURE RELEASE**: A controller can declare a route whose request body is consumed as a stream, so a large upload never buffers in memory or on disk. Today's `application/pdf` pass-through is an accident of content-type matching; a skip guard plus a boot assertion make the unread body a startup guarantee. `bodyLimit` is the size cap in every mode — `{ bodyMode: 'stream', bodyLimit: '50mb' }`.

**Objective**: One declaration, one byte-cap, one `413` error shape, and a boot-time guarantee that no parser will consume the body.

**Key features**:
- `static routes` accept `bodyMode: 'stream'`; `bodyLimit` is required and is the stream cap (same size strings as the parser path)
- Skip guard mounted on the method+path before the global parsers sets `req._body` so body-parser skips without reading a byte
- Boot assertion: skip guard present; no route-scoped `json` / `urlencoded` / `raw` / `text` parser on that path
- Startup throw: stream without `bodyLimit`, unparseable `bodyLimit`, `GET`/`HEAD` + stream, unknown `bodyMode`
- `StreamBody.pipe(req, res, dest)` — cap from the route; success returns the byte count; over-cap destroys `req` and `dest`, sends `PAYLOAD_TOO_LARGE`, returns `null` (caller unlinks a partial file)
- 25mb heap warning does not apply to stream routes
- Raw body only (not multipart); nginx still buffers until a streaming location is applied

**Files changed**:
- `webapp/utils/body-limit.js`: `assertRouteBodyOptions()`, `mountStreamBodyGuards()`, `assertStreamRouteGuards()`; skip stream routes in `mountRouteBodyLimitParsers()`
- `webapp/utils/stream-body.js` (new): `StreamBody.pipe()`
- `webapp/utils/site-controller-registry.js`: normalize `bodyMode`; `getBodyModeRoutes()` / `getStreamBodyRoutes()`; `getBodyLimitRoutes()` omits stream routes
- `webapp/app.js`: skip guards, then per-route parsers, then global parsers, then boot assertion
- `webapp/utils/bootstrap.js`: `global.StreamBody`
- Tests: `body-limit.test.js` (guards, assertion, readable pdf/json/urlencoded), `stream-body.test.js` (pipe, 413, Content-Length), `site-controller-registry.test.js` (normalize / getters)
- Docs: `docs/api-reference.md` (Streaming Routes), `docs/genai-instructions.md`, `docs/security-and-auth.md`, `docs/deployment.md` (413)
- `docs/dev/work-items.md`: W-217 features/deliverables (status unchanged)
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.8.0 / W-217
- `docs/CHANGELOG.md`: this section

Verified via unit tests: 127 suites / 3214 tests passing. `npm start` shows `StreamBody: Available globally`; this site has no stream routes so no mount line (same quiet-if-unused pattern as `bodyLimit`).

**Release**:
- Work Item: W-217
- Version: v1.8.0
- Release Date: 2026-09-08

________________________________________________
## v1.7.19, W-216, 2026-08-28

**Commit:** `W-216, v1.7.19: markdown: HTML anchors for in-page deep links`

**FEATURE RELEASE**: Markdown authors can deep-link to a non-heading target (table cell, glossary term, figure caption) with a named HTML anchor and a fragment link. `marked.js` already passed the raw HTML through, so `<a id="public-map">public map</a>` plus `[public map](#public-map)` already jumped. `.jp-markdown-content a` had styled every `<a>`, including named targets with no `href`, so the target looked like a dead primary-colored link. Link CSS now applies only to `a[href]`; `a:not([href])` inherits surrounding text. `.heading-anchor` still has `href` and stays styled.

**Objective**: Make the existing HTML-anchor pattern look like surrounding text, document it so authors do not need a site CSS override, and leave heading 🔗 anchors unchanged.

**Key features**:
- `.jp-markdown-content a[href]` / `:visited` / `:hover` keep theme-primary link styles
- `.jp-markdown-content a:not([href])` — `color: inherit; text-decoration: none; cursor: inherit`
- Authoring pattern documented under URL Routing → In-page named anchors (source example + live table)

**Files changed**:
- `webapp/view/jpulse-common.css`: scope markdown link rules to `a[href]`; reset named targets
- `docs/markdown-docs.md`: Overview bullet; In-page named anchors section
- `docs/dev/work-items.md`: W-216 features/deliverables (status unchanged)
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.7.19 / W-216
- `docs/CHANGELOG.md`: this section

Verified via `npm test` (CSS-only; no new unit tests). Browser check: named target matches cell text; `#id` link stays primary and jumps; heading 🔗 still styled.

**Release**:
- Work Item: W-216
- Version: v1.7.19
- Release Date: 2026-08-28

________________________________________________
## v1.7.18, W-215, 2026-08-25

**Commit:** `W-215, v1.7.18: plugins: generated static/docs links leak into site git; leftover /static/ URL`

**BUGFIX RELEASE**: A new site that followed the docs committed the next non-widget plugin's docs link. `npx jpulse configure` never wrote a site `.gitignore`; the only sample still ignored `app.conf` and said nothing about generated plugin links. Those links are runtime-only (created on start, wiped by update, recreated on the next start) and must stay untracked. Also drop the leftover `/static/` URL model: plugin assets are `/plugins/{name}/file.png` because `webapp/static` is the HTTP document root.

**Objective**: Stop the leak at the source (write/append a site `.gitignore`), teach "runtime, do not commit," remove stale links on start, and document the only public plugin-asset URL.

**Key features**:
- Canonical `templates/site.gitignore` written when `.gitignore` is missing; append the plugin-runtime block if a customized file lacks it; never overwrite
- On scan: create links for enabled plugins; `removeStalePluginSymlinks()` unlinks leftovers for disabled or missing plugins (keeps `.gitkeep` / `README.md`; never deletes a real directory)
- Public plugin-asset URL: `/plugins/{name}/file.png` only — `/static/plugins/...` must not exist
- nginx template drops `location /static/`; `/plugins/` stays on the catch-all proxy
- Site docs-link comments corrected to five `../` levels (`../../../../../plugins/{name}/docs`); code already used `path.relative()`

**Files changed**:
- `templates/site.gitignore`: full site ignore file (`app.conf` committed, `app-secret.conf` ignored, plugin-runtime links ignored)
- `bin/site-gitignore.js`: `ensureSiteGitignore()`, `hasPluginRuntimeBlock()`
- `bin/configure.js`, `bin/jpulse-update.js`: call the helper; update notes that plugin links are recreated on start
- `webapp/utils/plugin-manager.js`, `webapp/utils/symlink-manager.js`: stale-link removal on scan; five-level comment
- `templates/deploy/nginx.prod.conf`: delete `location /static/`
- Tests: `webapp/tests/unit/bin/site-gitignore.test.js`, `webapp/tests/unit/utils/symlink-manager.test.js`
- Docs: `docs/deployment.md`, `docs/getting-started.md`, `docs/plugins/plugin-architecture.md`, `docs/plugins/plugin-api-reference.md`, `docs/plugins/creating-plugins.md`, `docs/site-customization.md`, `plugins/hello-world/webapp/static/.gitkeep`
- `docs/dev/work-items.md`: W-215 features/deliverables (status unchanged)
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.7.18 / W-215
- `docs/CHANGELOG.md`: this section

Verified via unit tests: 126 suites / 3191 tests passing (`site-gitignore` write/append/no-op; stale-link removal; existing plugin-manager suite). Existing live `deploy/nginx.prod.conf` copies are not rewritten; the dead `/static/` block is harmless if left.

**Release**:
- Work Item: W-215
- Version: v1.7.18
- Release Date: 2026-08-25

________________________________________________
## v1.7.17, W-214, 2026-08-22

**Commit:** `W-214, v1.7.17: api: per-route body size limit`

**FEATURE RELEASE**: One upload endpoint can accept a larger JSON or urlencoded body without raising the global parser for login and every write API. Declare `bodyLimit` on the `static routes` entry next to the path it protects. The global `middleware.bodyParser.json.limit` / `urlencoded.limit` stay 10mb for every route that omits it.

**Objective**: Keep a large-body exception next to the route (visible in review) instead of a site-wide `app.conf` raise that widens the DoS surface.

**Key features**:
- `bodyLimit` on `static routes` only; live `ControllerClass.routes` so field order does not matter; `api*` auto-discovery stays on the default
- Authoritative in both directions; JSON and urlencoded
- Pre-mounted per-route parsers run before the global parser (body-parser skips once `req._body` is set)
- Invalid `bodyLimit` skipped with a startup warning; above 25mb also warns (1 GB PM2 heap) but is not clamped
- Oversize `/api/*` bodies return HTTP 413 `{ success: false, code: 'PAYLOAD_TOO_LARGE', details: { limit, length } }` instead of Express HTML
- nginx `client_max_body_size` default `27M` — outer gate only, enough for `bodyLimit: '25mb'` plus headroom; Express default remains 10mb

**Files changed**:
- `webapp/utils/body-limit.js`: `parseBodyLimit()`, `mountRouteBodyLimitParsers()`, `handleBodyParserError()`
- `webapp/utils/site-controller-registry.js`: live static routes, `getBodyLimitRoutes()`
- `webapp/app.js`: pre-mount + 413 error handler
- `webapp/app.conf`: comments on the 10mb defaults
- `templates/deploy/nginx.prod.conf`: `client_max_body_size 27M`
- Tests: `body-limit.test.js`, `site-controller-registry.test.js` (normalize / getBodyLimitRoutes)
- Docs: `docs/api-reference.md` (Custom Routes), `docs/genai-instructions.md`, `docs/deployment.md`, `docs/security-and-auth.md`, `docs/README.md` API index blurb
- `docs/dev/work-items.md`: W-214 features/deliverables (status unchanged)
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.7.17 / W-214
- `docs/CHANGELOG.md`: this section

Verified via body-limit + site-controller-registry unit tests, plus a live 11mb POST to `POST /api/1/helloTodo` returning 413 `PAYLOAD_TOO_LARGE` (`limit` 10485760, `length` 11534363) and the matching `app.bodyParser` warning.

**Release**:
- Work Item: W-214
- Version: v1.7.17
- Release Date: 2026-08-22

________________________________________________
## v1.7.16, W-213, 2026-08-22

**Commit:** `W-213, v1.7.16: utils: URL fetch`

**FEATURE RELEASE**: One framework-owned way to fetch a URL that a user, a saved configuration, or any other untrusted input chose. `UrlFetch.fetch(url, options)` resolves and never rejects (same envelope as `jPulse.api.call()` / `ws.request()`). Callers may only **narrow** the site ceiling in `utils.urlFetch`. Do not use Node `fetch()` / `http.request()` for an untrusted host — those follow redirects without re-checking the target, have no size cap unless you add one, and cannot stop a public name whose DNS points at a private address.

**Objective**: SSRF defenses, size caps, redirect re-validation, and timeouts written once so site developers call `const res = await UrlFetch.fetch(url)` without thinking.

**Key features**:
- Two-stage address guard: URL pre-flight (http/https, no embedded credentials, punycode host lists, reject `localhost` / `*.local` / `*.internal`), then DNS, reject if **any** address is non-public, connect via a pinned `lookup`
- Pinned lookup answers classic `(err, address, family)` and Node 20+ Happy Eyeballs `{ all: true }`
- IPv6 literals: strip Node's `[::1]` brackets so loopback is `PRIVATE_ADDRESS`, not `DNS_FAILED`
- Manual redirects with the full guard on every hop; 301/302/303 → GET and drop body; 307/308 keep method and body; strip Authorization / Cookie / Proxy-Authorization cross-origin
- Encoded and decoded byte caps (gzip/deflate/br); Content-Length pre-check; stall + total timeouts
- GET or POST only (not a site config key); `as: 'text' | 'json' | 'buffer'`; non-2xx still returns status, headers, and the capped body (`UPSTREAM_ERROR`)
- `finalUrl` / `redirects` redact userinfo
- Optional `rateLimitKey`; `req`/`ctx` on the log line; startup warning if `allowPrivateAddresses` is true in production
- Admin demo `/hello-fetch/` (auth + rate-limited — not an open proxy)

**Files changed**:
- `webapp/utils/url-fetch.js`: helper + `_deps` injection
- `webapp/utils/bootstrap.js`: `global.UrlFetch`, `checkUrlFetchSafety()`
- `webapp/app.conf`: `utils.urlFetch` ceilings
- `site/webapp/view/hello-fetch/index.shtml`, `site/webapp/controller/helloFetch.js`: admin demo
- `webapp/view/jpulse-navigation.js`, `webapp/view/home/index.shtml`: nav + home card
- Tests: `url-fetch.test.js`, `url-fetch-transport.test.js`, bootstrap safety, `hello-fetch-structure.test.js`
- Docs: `docs/url-fetch.md`; links from `docs/README.md`, `docs/security-and-auth.md`, `docs/genai-instructions.md`, `docs/app-examples.md`, `docs/api-reference.md`; `docs/.markdown` sidebar listing
- `docs/dev/work-items.md`: W-213 features/deliverables (status unchanged)
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.7.16 / W-213
- `docs/CHANGELOG.md`: this section

Verified via url-fetch + url-fetch-transport + bootstrap + hello-fetch-structure unit tests, plus live admin testing on `/hello-fetch/`: private IPv4/IPv6, localhost / `.local` / `.internal`, credentials, schemes, allow/block lists, size and timeout presets, redirects (httpbingo → example.com), `as: json` / POST body, and `twiki.org` / `jpulse.net` happy paths.

**Release**:
- Work Item: W-213
- Version: v1.7.16
- Release Date: 2026-08-22

________________________________________________
## v1.7.15, W-212, 2026-08-15

**Commit:** `W-212, v1.7.15: jPulse.UI: toast and keep confirmDialog open on button-callback throw; fix tooltip arrow`

**BUGFIX RELEASE**: Two `jPulse.UI` bugs. **(1) confirmDialog:** Object-style button callbacks that throw or reject no longer close the dialog as if the action succeeded. The `catch` still logs `console.error`, toasts `error.message` (or a thrown string, or `Unexpected error`), and sets `shouldClose = false` (same as `{ dontClose: true }`); `onClose` is not called; the confirm promise stays pending until a later close or ESC. Array-style `buttons: ['Cancel', 'OK']` is unchanged. Found in BubbleMap Map Settings: Save threw (`jPulse.api.patch` is not a function); dialog closed; no toast. Alert / info / success use array buttons by default; object buttons passed through those APIs inherit the same catch. **(2) Tooltip arrow:** After viewport clamp, `_positionTooltip` sets `--jp-tooltip-arrow-x` / `--jp-tooltip-arrow-y` so the caret tracks the trigger center (inset 16px from rounded corners) instead of staying at 50% of the box and pointing at the gap between nearby buttons. No new attribute.

**Objective**: Surface button-callback failures to the user and keep the dialog open; keep the tooltip caret pointed at the trigger after the box is shifted on screen.

**Key features**:
- confirmDialog object-button throw/reject: toast + keep open
- Tooltip caret tracks trigger after viewport clamp

**Files changed**:
- `webapp/view/jpulse-common.js`: confirmDialog `catch`; `_positionTooltip` arrow CSS variables
- `webapp/view/jpulse-common.css`: caret `left`/`top` from `--jp-tooltip-arrow-x` / `--jp-tooltip-arrow-y`
- `docs/jpulse-ui-reference.md`: callback-error and Smart Positioning notes
- `webapp/tests/unit/utils/jpulse-ui-widgets.test.js`: 4 confirmDialog throw tests; 5 tooltip arrow tests
- `docs/dev/work-items.md`: W-212 features/deliverables (status unchanged)
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.7.15 / W-212
- `docs/CHANGELOG.md`: this section

Verified via `jpulse-ui-widgets.test.js` (67 tests) and live manual testing on `/jpulse-examples/ui-widgets.shtml`: object-button Save throw shows the error toast and leaves the dialog open; tooltip caret points at the trigger on edge-clamped buttons.

**Release**:
- Work Item: W-212
- Version: v1.7.15
- Release Date: 2026-08-15

________________________________________________
## v1.7.14, W-210, 2026-08-14

**Commit:** `W-210, v1.7.14: config: sensitive fields, masked reads with audited reveal`

**Objective**: Keep secrets out of every bulk config and plugin read — for admins too — while admins keep deliberate read-back through one audited single-field endpoint, with the same contract on plugin config where third-party API keys live.

**Summary**: `sensitive: true` (implied by `inputType: 'password'` / plugin `type: 'password'`; escape hatch `sensitive: false`) drives masking. Bulk reads return `""` when unset and `********` when set. Writes treat an omitted field or a submitted mask as unchanged and `""` as clear. `GET /api/1/config/:id/secret?path=…` and `GET /api/1/plugin/:name/config/secret?field=…` are admin-only, path-validated, and write a change-log `read` (path only). Request bodies and change-log diffs are sanitized; updates diff raw documents then mask the tuples so a password change is recorded as `********` ==> `********`. Test Email resolves the stored `smtpPass` when the form posts the mask (`apiSend` calls the helper on the class — Express invokes the handler unbound). Hello-world ships `demoApiKey` plus a Verify button that uses `PluginModel.getSecret` and never returns the value.

**Behavior**:
- Admin `GET /api/1/config` (and create/update/upsert echoes) no longer return `smtpPass` or `manifest.license.key` in clear
- Plugin `GET` config and hello-world `GET /api/1/helloPlugin` mask `type: "password"` fields
- `siteConfig` strips schema-derived sensitive paths in both auth states

**Key features**:
- One schema flag for secrets; mask is the presence marker (`""` vs `********`)
- Audited reveal (`read` action) for config and plugin; Logs GUI badge and Angezeigt / Revealed copy
- Write contract: omit / mask = keep, `""` = clear
- Test Email and plugin Verify read stored secrets server-side
- hello-world teaching `demoApiKey`

**Files changed**:
- `webapp/model/config.js`, `webapp/controller/config.js`, `webapp/controller/handlebar.js`, `webapp/controller/email.js`, `webapp/routes.js`
- `webapp/model/log.js`, `webapp/controller/log.js`, `webapp/view/admin/logs.shtml`
- `webapp/model/plugin.js`, `webapp/controller/plugin.js`
- `webapp/view/jpulse-common.js`, `webapp/view/jpulse-common.css`, `webapp/view/admin/config.shtml`, `webapp/view/admin/plugin-config.shtml`
- `webapp/translations/en.conf`, `de.conf`
- `plugins/hello-world/plugin.json`, `helloPlugin.js`, `jpulse-common.js`, READMEs, `hello-plugin/index.shtml` schema snippet
- Tests: `config-masked-reads.test.js`, `config-secret.test.js`, `jpulse-ui-input-sensitive.test.js` (new); updates to config-model/manifest/basic, log-basic, handlebar-context-filter, plugin-controller, plugin, email-controller
- Docs: `docs/api-reference.md`, `docs/security-and-auth.md`, `docs/jpulse-ui-reference.md`, `docs/plugins/creating-plugins.md`, `docs/plugins/plugin-api-reference.md`, `docs/site-customization.md`, `docs/site-administration.md`
- `docs/dev/work-items.md`: W-210 features/deliverables (status left for the release operator)
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.7.14 / W-210
- `docs/CHANGELOG.md`: this section

Verified via email-controller, log-basic, config-masked-reads, config-secret, and related unit suites, plus live manual testing: Test Email after mask, reveal/untouched/clear for `smtpPass` / `demoApiKey` / license key, admin GET mask, app-log sanitization, Logs GUI `read` + mask-to-mask and mask-to-empty, hello-world Verify and `GET /api/1/helloPlugin`.

**Release**:
- Work Item: W-210
- Version: v1.7.14
- Release Date: 2026-08-14

________________________________________________
## v1.7.13, W-209, 2026-08-13

**Commit:** `W-209, v1.7.13: plugins: extensible hook registry`

**Objective**: Let a plugin or a site define its own hooks the same way the framework does, with one cancellation model, a queryable catalog, and a boot audit — so the framework never has to learn a domain vocabulary.

**Summary**: `HookManager.getAvailableHooks()` is no longer a hard-coded literal. Producers call `defineHook()` / `defineHooks()` or declare `static hookDefinitions` on a controller; consumers keep `static hooks`. Cancellation is throw-to-abort with a declared `onError` policy (`continue` vs `abort`); `executeWithCancel()` and `return false` are gone. `onUserBeforeSave` is a real veto (400 `USER_SAVE_REJECTED`). `onGetInstanceStats` is renamed `onSystemGetStats`. Three unfired user hooks are marked `planned`. `GET /api/1/hook` and an Admin → Plugins hooks panel show who defines what and who listens. The hook guide moves to `docs/hooks.md`.

**Breaking**:
- `HookManager.executeWithCancel()` removed (one production caller: BubbleMap widget-config save)
- `return false` no longer cancels
- `onUserBeforeSave` throws now abort the save
- `onGetInstanceStats` → `onSystemGetStats` (`auth-mfa` in all deployments)
- `HookManager.clear()` clears handlers only; use `clearDefinitions()` for the catalog

**Key features**:
- Extensible catalog with owner, mode, `onError`, stability, `contextKeys`
- Unified throw-to-abort cancellation; site controllers auto-register `static hooks`
- Boot audit with did-you-mean; fire-site scan test for non-planned framework hooks
- Admin API and hooks panel (refreshes on enable/disable/rescan; Inactive badge); doc tables gain Owner / Mode columns
- Docs sidebar lists Hooks after API Reference; markdown tables wrap then scroll

**Files changed**:
- `webapp/utils/hook-definitions.js` (new), `webapp/utils/hook-manager.js`, `webapp/utils/plugin-manager.js`, `webapp/utils/site-controller-registry.js`, `webapp/utils/bootstrap.js`
- `webapp/model/user.js`, `webapp/controller/user.js`, `webapp/controller/health.js`, `webapp/controller/hook.js` (new), `webapp/routes.js`, `webapp/controller/markdown.js`
- `webapp/view/admin/plugins.shtml`, `webapp/view/jpulse-common.js`, `webapp/view/jpulse-common.css`, `webapp/translations/en.conf`, `de.conf`
- `plugins/hello-world/webapp/controller/helloPlugin.js`
- Tests: `hook-manager.test.js`, `hook-definitions.test.js` (new), `plugin-manager.test.js`, `site-controller-registry.test.js`, `hook-controller.test.js` (new), user-before-save-abort (model + controller, new)
- Docs: `docs/hooks.md` (moved from `docs/plugins/plugin-hooks.md`), `docs/.markdown`, `docs/api-reference.md`, `docs/site-customization.md`, `docs/plugins/README.md`, `creating-plugins.md`, `plugin-api-reference.md`, `plugin-architecture.md`, `docs/deployment.md`, `docs/handlebars.md`, `docs/genai-instructions.md`, `docs/security-and-auth.md`
- `docs/dev/work-items.md`: W-209 features/deliverables (status left for the release operator)
- `docs/dev/design/W-209-extensible-hooks.md`
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.7.13 / W-209
- `docs/CHANGELOG.md`: this section

Verified via hook-related unit suites and live manual testing: boot audit, Admin → Plugins hooks panel (including enable/disable without restart), `GET /api/1/hook` (admin + non-admin 403), hello-world producer, `/jpulse-docs/hooks`, System Status MFA stats after `onSystemGetStats`, live `onUserBeforeSave` veto (400 `USER_SAVE_REJECTED`). BubbleMap `executeWithCancel` and remaining `auth-mfa` copies migrate after this release (W-211).

**Release**:
- Work Item: W-209
- Version: v1.7.13
- Release Date: 2026-08-13

________________________________________________
## v1.7.12, W-208, 2026-08-12

**Commit:** `W-208, v1.7.12: websocket: per-namespace message limits; error reporting; request helper`

**Objective**: Let a namespace raise the inbound message size cap without raising it globally; stop silently dropping oversized or rate-limited messages so the client learns why; and support request/response over WebSocket in both directions so either side can send a message and await its reply — with "don't make me think" as the guiding DX principle (same envelope as `jPulse.api`, always resolve, one name `messageLimits` for config and `createNamespace`).

**Summary**: `createNamespace(path, { messageLimits })` stores per-namespace `{ maxSize, interval, maxMessages }` with per-field fallback to `app.conf` → `controller.websocket.messageLimits`; pattern templates carry `messageLimits` to literal namespaces. Effective limits are advertised in the `connected` welcome message so the client can pre-check size before send. Socket-level `maxPayload` (default 1 MB) caps the `ws` server; close code 1009 is mapped on the client. `_onMessage` order is size → parse → rate limit → handler; oversize / rate-limit / invalid-JSON paths reply with `{ success: false, code, error, details? }` (`MESSAGE_TOO_LARGE` / `RATE_LIMIT_EXCEEDED` / legacy `400`) instead of silent `return`; rate-limit notices are one unsolicited notice per window (always reply when `requestId` is present). Drop counters `{ oversize, rateLimit, invalid }` and effective limits appear on the admin WebSocket status page; rejections log with direction `rejected`. Bidirectional request/response uses optional top-level `requestId`: client `ws.request()` / `ws.reply()` / `ws.replyError()` / `ws.getLimits()` (always resolves, never rejects — codes include `REQUEST_TIMEOUT`, `NOT_CONNECTED`, `CONNECTION_LOST`, `MESSAGE_TOO_LARGE`); server `conn.reply` / `conn.replyError` and `WebSocketController.request()`; auto `NO_REPLY` when a handler finishes without answering a correlated message. Hello-websocket demo: `/api/1/ws/hello-request` (1 KB cap) and `#request-response` tab (echo, ask-browser, send-oversized).

**Key features**:
- Per-namespace `messageLimits` with global per-field fallback; limits in welcome + client size pre-check; `maxPayload` socket ceiling
- Rejection replies (`MESSAGE_TOO_LARGE` / `RATE_LIMIT_EXCEEDED`) with machine-readable `details`; drop counters on admin status
- Bidirectional request/response (`ws.request` / `conn.reply` / `WebSocketController.request`) — always resolves like `jPulse.api`

**Files changed**:
- `webapp/controller/websocket.js`: `messageLimits`, `getEffectiveLimits()`, rejection replies, drop stats, `conn.reply` / `replyError`, `WebSocketController.request()`, `maxPayload`, welcome `limits`
- `webapp/view/jpulse-common.js`: `request()`, `reply()`, `replyError()`, `getLimits()`, pending-request map, size pre-check, close 1009
- `webapp/app.conf`: `messageLimits.maxPayload`; comments for per-namespace overrides
- `webapp/view/admin/websocket-status.shtml` + `webapp/translations/en.conf`, `de.conf`: Limits / Dropped rows
- `webapp/tests/unit/controller/websocket.test.js`: W-208 cases (limits, rejections, request helper)
- `webapp/tests/unit/utils/jpulse-websocket-request.test.js` (new): client request/reply suite
- `site/webapp/controller/helloWebsocket.js` + `hello-websocket` templates: `#request-response` demo namespace/tab
- `docs/websockets.md`, `docs/api-reference.md`, `docs/security-and-auth.md`: limits, rejection codes, Pattern 6 rewrite
- `docs/dev/work-items.md`: W-208 features/deliverables
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.7.12 / W-208
- `docs/CHANGELOG.md`: this section

Verified via `npx jest webapp/tests/unit/controller/websocket.test.js webapp/tests/unit/utils/jpulse-websocket-request.test.js` (66/66 pass) and live manual testing on `/hello-websocket/#request-response` plus `/admin/websocket-status.shtml` (per-namespace 1 KB vs 64 KB limits, echo, ask-browser, `MESSAGE_TOO_LARGE` pre-check).

**Release**:
- Work Item: W-208
- Version: v1.7.12
- Release Date: 2026-08-12

________________________________________________
## v1.7.11, W-207, 2026-08-11

**Commit:** `W-207, v1.7.11: bootstrap: site-level init hook`

**Objective**: Give site and plugin controllers a clear, deterministic startup hook — `static async initialize()` — so site code has one obvious place for `ConfigModel.extendSchema()` / `UserModel.extendSchema()`, WebSocket namespaces, Redis channels, in-process registries, and cache warmup, with "don't make me think" as the guiding DX principle.

**Summary**: `SiteControllerRegistry._initializeControllers()` (bootstrap step 14) calls `static async initialize()` on every discovered site and plugin controller that defines one, before `UserModel.initializeSchema()` / `ConfigModel.initializeSchema()`. Controllers run in a defined order: optional `static initializePriority` (lower runs earlier, default 100, same convention as `HookManager`; finite-number guard so `0` is honored), then alphabetical by controller name, then registry key as tie-breaker. Site and plugin controllers share one ordered list — a site controller that must run after a plugin sets priority above 100. Each load and each call is isolated in try/catch so a failing initializer does not abort bootstrap; the startup banner reports `N initialized` and, when any fail, a warning naming them. Schema-init banner lines say "extensions" (site and plugin). Docs: new startup-hook section in `site-customization.md` (what belongs / what does not, `extendSchema` example, priority escape hatch); `api-reference.md` config-extension text points at `initialize()`; `getting-started.md` links the auto-discovery bullet at the new section.

**Key features**:
- `static async initialize()` auto-called on discovered controllers at startup
- Deterministic order: `initializePriority` (default 100) then alphabetical controller name
- Failures isolated and visible in the startup banner
- Documented call site for site-side schema extensions and other startup registrations

**Files changed**:
- `webapp/utils/site-controller-registry.js`: load-then-sort-then-call; `DEFAULT_INITIALIZE_PRIORITY`; `{ initialized, failed }` return; metrics for initialized/failed counts
- `webapp/utils/bootstrap.js`: banner reports initialized count + failed names; schema log wording
- `webapp/tests/unit/utils/site-controller-registry.test.js`: 8 new W-207 cases (ordering, priority including `0`, non-numeric fallback, throw/load isolation, skip-if-absent, stats/metrics)
- `docs/site-customization.md`, `docs/api-reference.md`, `docs/getting-started.md`: startup-hook documentation
- `docs/dev/work-items.md`: W-207 features/deliverables
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.7.11 / W-207
- `docs/CHANGELOG.md`: this section

Verified via `npx jest webapp/tests/unit/utils/site-controller-registry.test.js --runInBand` (22/22 pass) and a live `npm start` log showing 4 initializers in alphabetical name order at priority 100, with schemas after step 14 and no failure warning.

**Release**:
- Work Item: W-207
- Version: v1.7.11
- Release Date: 2026-08-11

________________________________________________
## v1.7.10, W-206, 2026-08-09

**Commit:** `W-206, v1.7.10: user: reset password`

**Objective**: Let a user who forgot their password regain access on their own by proving control of the email on their account — the last "contact your administrator" dead end in the local-auth story, and the next consumer W-205 explicitly handed off for its Redis-token / translated-email / rate-limiter primitives — with "don't make me think" as the guiding UX principle (one new password and they're in, MFA and account status still gating the session).

**Summary**: Turns the login page's placeholder "Forgot password?" into a real flow: request → one-hour single-use mailed link → new-password form → signed in when nothing else stands in the way. New `/auth/reset-password.shtml` with six states (`request` / `sent` / `setPassword` / `expired` / `done`, plus server-rendered `unavailable` when the feature is off or SMTP is unconfigured). Four endpoints under `/api/1/user/password-reset*`: public request (uniformly generic response, detached send), read-only verify (never consumes — so mail-scanner prefetches cannot burn the token), confirm (the token *is* the credential; consumes only on successful password write), and admin send. Deliberate differences from W-205 email verification: page URL not API route, link-only (no 6-digit code), 1h TTL. Confirm rebuilds `pendingAuth` and hands off to new `AuthController.beginAuthenticatedSession()` so MFA / plugin steps still gate the session; only `status: 'active'` gets a session; a successful reset also stamps `emailVerified`/`emailVerifiedAt` so W-205 `'required'` does not immediately mail a second proof. Policy lives in `UserController._classifyPasswordReset()` → `{ verdict, reason }` (`issue` / `ssoNotice` / `silent`); mechanism-only methods on `UserModel`. SSO-provisioned / `localAuthRestriction` accounts get an explainer email, never a link; `suspended`/`terminated` get nothing; `pending`/`inactive` can reset but get no session and are told why. Rate limits (Redis, fail-open): 3 sends / 10 min and 5 confirm attempts / 15 min per account, plus config-driven 10 requests / 5 min per IP. Availability: `disablePasswordReset` plus live `UserController.isPasswordResetAvailable()` that also refuses when SMTP is unconfigured — empty `smtpServer` is not configured (no silent `localhost` fallback; both `smtpServer` and `adminEmail` required), and `EmailController.reinitialize()` on config save makes clear/set take effect with no restart. Login hides the link, reset page shows `unavailable`, admin Security send button disables when unavailable. Admin "Email password reset link" complements Set Password: honest responses, per-account send budget bypassed, `awaitSend: true` with `503 EMAIL_SEND_FAILED` and token discard on SMTP failure; admin Set Password now stamps `hasLocalPassword: true`. Outstanding reset tokens invalidated by self-service `changePassword()` and admin `update()`.

Found and folded in beyond the original spec: **(1)** `beginAuthenticatedSession()` facade — public entry for finishing a login started outside `login()`; `confirmEmailVerify()` migrates onto it (W-205 suite retargeted to assert the hand-off); stamps fresh `pendingAuth.createdAt` so a mail round-trip is no longer charged against the next step's window. **(2)** i18n usage audit extended to `webapp/model` and taught `key:` / `translateForUser()` forms used by `sendEmailFromTranslation()`. **(3)** Manual testing: empty-`smtpServer` / live reinitialize; admin `awaitSend` honesty; Set Password → `hasLocalPassword`; admin button disable when feature off; IP rate-limit toast uses `controller.user.passwordReset.rateLimited`. **(4)** Companion fix in the separate `auth-mfa` plugin (not this framework commit): `onAuthGetSteps` sets `page: '/auth/mfa-verify.shtml'` so OAuth / password-reset confirm show the MFA UI.

**Key features**:
- Forgot-password flow: request → 1h single-use mailed link → set password → auto-login via W-109 multi-step machinery (MFA still gates)
- Enumeration-safe public request; honest admin send with real SMTP failure reporting
- One availability flag (`disablePasswordReset`) + SMTP-must-be-configured gate; empty `smtpServer` never silently becomes `localhost`
- Classifier is the single place for per-account eligibility (`hasLocalPassword` / `localAuthRestriction` / `status`)
- `AuthController.beginAuthenticatedSession()` facade shared by email-verify confirm and password-reset confirm

**Files changed**:
- `webapp/model/user.js`: password-reset mechanism (`issuePasswordReset()` / `verifyPasswordResetToken()` / `resetPasswordByToken()` / SSO + password-changed notices / `invalidatePasswordReset()` / per-account limiters)
- `webapp/controller/user.js`: `_classifyPasswordReset()`, `isPasswordResetAvailable()`, four endpoints; invalidate on password writes; Set Password stamps `hasLocalPassword`; `confirmEmailVerify()` → `beginAuthenticatedSession()`
- `webapp/controller/auth.js`: `beginAuthenticatedSession()`
- `webapp/controller/email.js`: empty-`smtpServer` not configured; `reinitialize()` on config change
- `webapp/controller/handlebar.js`: `passwordResetAvailable` for login / reset / admin user-profile pages
- `webapp/routes.js`: four password-reset routes ahead of `/api/1/user/:id`
- `webapp/app.conf`: `disablePasswordReset`, `passwordResetRateLimit`, `alwaysAllow` entry
- `webapp/translations/en.conf`, `webapp/translations/de.conf`: mail + endpoint + view strings
- `webapp/view/auth/reset-password.shtml` (new), `webapp/view/auth/login.shtml`, `webapp/view/admin/user-profile.shtml`
- Tests: three new files (`user-password-reset`, `user-password-reset-endpoints`, `auth-begin-session`) plus extensions to email-controller, user-email-verify-endpoints, i18n usage audit / key-extractor

**Documentation**:
- `docs/security-and-auth.md`, `docs/api-reference.md`: Password Reset sections (eligibility, availability, endpoints, rate limits, admin `503 EMAIL_SEND_FAILED`)
- `docs/sending-email.md`: empty-`smtpServer` / live `reinitialize()` rules
- `docs/dev/design/W-206-user-password-reset.md` (new): full design doc + As Built / manual-testing notes
- `docs/dev/work-items.md`: W-206 features/deliverables
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.7.10 / W-206
- `docs/CHANGELOG.md`: this section

Verified via the full unit/integration suite (124 suites / 3090 tests via `npx jest --runInBand`), no regressions; extensive manual end-to-end testing covering request/confirm, SSO explainer, unavailable/SMTP gates, admin send honesty, Set Password → `hasLocalPassword`, and MFA after reset (with the companion `auth-mfa` page fix).

**Release**:
- Work Item: W-206
- Version: v1.7.10
- Release Date: 2026-08-09

________________________________________________
## v1.7.9, W-205, 2026-08-07

**Commit:** `W-205, v1.7.9: auth: signup with email confirmation`

**Objective**: Confirm a new signup actually controls the email address they registered with, needed to close the OAuth pre-linking account-takeover W-198 flagged (an attacker who signs up first with a victim's real email could otherwise transparently inherit the victim's first SSO login to that address) — made optional via a new site-level policy setting, with "don't make me think" as the guiding UX principle for both site admins and end users.

**Summary**: New `appConfig.controller.user.emailVerification` policy (`'off'` / `'nag'` / `'required'`, default `'required'`, read live on every request via `UserModel.getEmailVerificationPolicy()` rather than cached at startup) controls whether a fresh signup must prove email ownership. `'required'` injects a new `email-verify` step into the existing W-109 multi-step login flow (`AuthController._getRequiredSteps()`) — a signup is auto-sent a verification email right after account creation and must complete it (a 6-digit code typed in-flow, or the mailed link) before the session completes; `'nag'` lets login through immediately and shows a dismissible toast with a resend link instead. Either credential completes verification — one shared token pair per pending verification, issued by new `UserModel.issueEmailVerification()` (bcrypt-hashed in Redis, link 24h TTL / code 30m TTL) and consumed by `verifyEmailByToken()`/`verifyEmailByCode()`. The mailed link (`GET /api/1/user/email-verify/confirm?token=...`, no auth required — the token proves identity on its own) can finish a login started on a *different* device/browser: the originating tab detects this via a new, dedicated `GET /api/1/auth/pending-status` endpoint, deliberately kept outside both the Node-level per-IP login rate limiter and nginx's stricter `login` zone, since a status poll guesses no secret and shouldn't share either budget with real credential submissions — found necessary only after manual testing showed the original design (sharing `POST /api/1/auth/login`) tripped `RATE_LIMITED` after a few minutes of background polling. Resend/verify attempts are separately rate-limited (Redis-backed, fail-open): 3 sends / 10 min and 5 verify attempts / 15 min, per account. New `emailVerified` (boolean) + `emailVerifiedAt` (date, nullable) fields on the user schema; `emailVerifiedAt: null` alongside `emailVerified: true` unambiguously means grandfathered (backfilled) rather than actually proven — only successful verification stamps a real date. A one-time, idempotent startup backfill (`UserModel.ensureIndexes()`) normalizes any pre-existing account with an absent `emailVerified` to `true`/`emailVerifiedAt: null`, replacing W-198's original "absent reads as verified" convention with an explicit, queryable state. **SMTP safety valve**: `'required'` transparently degrades to `'nag'` at runtime whenever `EmailController.isConfigured()` is false, so a not-yet-configured (or later-broken) mail server can never lock every new signup out; a loud, non-mutating warning is logged once at startup (`checkEmailVerificationSafety()`) so the gap isn't silent, and full enforcement resumes immediately once SMTP is configured, with no restart. Admin UI: a verified/unverified badge in `admin/users.shtml`'s email cell, an `emailVerified` checkbox plus a read-only "verified on" line in `admin/user-profile.shtml` (both hidden entirely when the policy is `'off'`); an admin changing a user's `email` resets `emailVerified`/`emailVerifiedAt` by default (an admin-typed address is a belief, not proof) unless the same request explicitly asserts `emailVerified: true` — sends an informational email (with a verify link) to the new address and a security alert to the old one, and the response's `emailVerifiedReset` flag lets the admin UI explain a checkbox that came back unchecked. User-facing: a verification status line in Settings (hidden when the policy is `'off'`), and a new shared `/auth/email-verify.shtml` page serving three contexts with one URL — mid-login (`pendingAuth`), authenticated self-service (`'nag'` mode), and the confirm link's own `?status=verified|expired|invalid` landing, with cross-device polling every 8s that stops after 3 consecutive failures and falls back to a manual "Check now" button.

Found and folded in beyond the original spec, all discovered during implementation or manual testing: **(1)** signup's hardcoded `preferences.language: 'en'` (unrelated pre-existing bug found while wiring recipient-language email delivery) — now honors the browser-negotiated language like every other new-session default. **(2)** New `EmailController.sendEmailFromTranslation(req, { user, key, context, to, cc, bcc, replyTo, from })` sends a whole email — envelope headers plus body — from one translation key, unix-mail style (`Subject: ...` header line(s), blank line, body), rendered in the recipient's language via new `i18n.translateForUser()`. This superseded an earlier, file-based `webapp/static/assets/email/*.tmpl` approach that turned out broken twice over: `webapp/static/` is served raw by nginx in production with no `.tmpl` filtering (framework template files would have been readable in prod), and the `templatePath` values passed to `PathResolver.resolveAsset()` were missing the required `assets/` prefix, so all three sends were silently failing (`TEMPLATE_ERROR`). `EmailController.ALLOWED_EMAIL_HEADERS` was broadened from `Subject`-only to the common envelope headers (`Subject`/`To`/`Cc`/`Bcc`/`Reply-To`/`From`, case-insensitive), each individually overridable via a matching `sendEmailFromTranslation()` option; header values are substituted then stripped of `\r`/`\n` before use, so a `{{token}}` context value can never inject a fake header. `EmailController`'s auto-derived-HTML branch (escape → linkify → `<br/>`) was removed entirely — emails are text-only unless explicit HTML is supplied. **(3)** Fixed a latent `i18n.js` bug: `_translate()`'s substitution fell back to the literal `{{token}}` placeholder for legitimately falsy values (e.g. an empty `firstName`); extracted a new `i18n.substitute()` helper with the corrected `p1 in context ? context[p1] : match` logic. **(4)** New `CommonUtils.isSafeRedirectUrl(req, url)` (server-side counterpart to `jPulse.url.isInternal()`) and `CommonUtils.maskEmail(email)` for the toast/resend UI; the mailed confirm link carries no `redirect` param itself — the eventual destination rides `session.pendingAuth.redirect`, captured once at the credentials step or SSO callback and re-validated immediately before the confirm route's own redirect. **(5)** Manual testing surfaced two more bugs after the cross-device-poll fix above: a same-session second tab/window (e.g. two tabs of the same browser profile) that completed login via the confirm link left the *first* tab's poll seeing no `pendingAuth` (already consumed) and reporting a misleading `NO_PENDING_AUTH` "please sign in again" — fixed by having `pendingStatus()` check `req.session.user?.isAuthenticated` first. **(6)** Also from manual testing: the MFA-not-enabled nag (and any other `onAuthGetWarnings` toast) never reached the user when login completed via a plain server redirect (`confirmEmailVerify()`, or the pre-existing `completeExternalAuth()` for OAuth/LDAP/SAML) — the client's only toast queue is `sessionStorage`-based and unreachable from a server-issued `302`. Fixed generically with new `CommonUtils.appendToastsToUrl(url, warnings)` (base64-encoded `toasts` query param, no-op when empty), consumed by `jpulse-common.js`'s `dom.ready()` bootstrap. **(7)** That fix still didn't surface the nag, for two further reasons: `webapp/routes.js`'s `GET /` handler discarded the `toasts` query string along with everything else on its hard-coded redirect to `/home/` (now forwards its incoming query string); and the *waiting* tab's `pendingStatus()` poll is a separate HTTP request from the confirm-link tab's `_completeLoginSession()` call, so it never saw that call's `warnings` return value — `_completeLoginSession()` now also stashes non-empty warnings onto `req.session.pendingWarnings` (self-cleaning), which the already-authenticated shortcut in `pendingStatus()` drains and returns.

Verified via the full unit/integration suite (121 suites / 3014 tests via `npx jest --runInBand`), no regressions; extensive manual end-to-end testing across multiple accounts/browsers/incognito windows covering: signup → verify by code, signup → verify by mailed link (same browser and cross-device), resend + rate limiting, expired/invalid link landing states, the SMTP-not-configured degrade-to-nag path, the `'nag'` toast and settings-page status line, admin badge/checkbox/reset behavior (including the security alert to the old address and notice to the new one), and the same-session multi-tab / cross-device polling fixes above (MFA nag now shown correctly in all observed scenarios).

**Key features**:
- `appConfig.controller.user.emailVerification`: `'off'` / `'nag'` / `'required'` (default), evaluated live via `UserModel.getEmailVerificationPolicy()` — no restart needed for a config change or for the SMTP safety-valve degrade to take effect
- Dual verification path (6-digit code or mailed link, either completes it), with a dedicated, rate-limiter-exempt `GET /api/1/auth/pending-status` for cross-device completion detection
- SMTP safety valve: `'required'` never locks out signups when mail isn't configured, degrading transparently to `'nag'` with a one-time startup warning
- One-time idempotent grandfathering backfill for accounts predating this feature; admin badge/checkbox/reset UI with notice + security-alert emails on an admin-driven email change
- New `EmailController.sendEmailFromTranslation()` — whole email (envelope + body) from one recipient-language translation key, unix-mail style
- Generic post-login warning delivery across server-issued redirects (`CommonUtils.appendToastsToUrl()`), fixing a previously-silent MFA nag loss on the OAuth/LDAP/SAML and email-confirm-link paths alike

**Files changed**:
- `webapp/model/user.js`: `emailVerified`/`emailVerifiedAt` schema fields; `issueEmailVerification()`, `verifyEmailByToken()`, `verifyEmailByCode()`, `_completeEmailVerification()`, `sendEmailChangedNotice()`/`sendEmailChangedAlert()`, `getEmailVerificationPolicy()`; `ensureIndexes()` absent-field backfill
- `webapp/controller/auth.js`: `_getRequiredSteps()` email-verify step injection; `login()` handling for the `email-verify` step and resend; nag toast + `pendingWarnings` stash in `_completeLoginSession()`; new `pendingStatus()` (own endpoint) plus shared `_getExpectedStep()`/`_pendingAuthTimeoutMs()` helpers; `completeExternalAuth()` now carries warnings across its redirect
- `webapp/controller/user.js`: `confirmEmailVerify()`, `emailVerify()`, `emailVerifySend()`; `signup()` auto-send; `update()` admin email-change reset (+ `emailVerifiedReset` response flag)
- `webapp/controller/email.js`: `sendEmailFromTranslation()`, broadened `ALLOWED_EMAIL_HEADERS`, `_parseEmailMessage()` header parsing + header-injection guard; derived-HTML branch removed
- `webapp/controller/markdown.js`: unrelated pre-existing bug surfaced by the `i18n.substitute()` fix (was passing `baseDir` instead of `namespace` into its own error message)
- `webapp/utils/bootstrap.js`: `checkEmailVerificationSafety()` (non-mutating startup warning)
- `webapp/utils/common.js`: `isSafeRedirectUrl()`, `maskEmail()`, `appendToastsToUrl()`
- `webapp/utils/i18n.js`: `substitute()` (extracted, falsy-value bug fixed); `translateForUser()`
- `webapp/routes.js`: new email-verify + pending-status routes; `GET /`'s redirect now forwards its query string
- `webapp/app.conf`: `controller.user.emailVerification` (default `'required'`)
- `webapp/translations/en.conf`, `webapp/translations/de.conf`: `model.user.emailVerify`/`emailChangedNotice`/`emailChangedAlert` (unix-mail-style messages); `controller.auth.emailVerify*`/`controller.user.emailVerify.*`/view strings
- `webapp/view/auth/email-verify.shtml` (new): shared mid-login/self-service/confirm-link page with cross-device polling
- `webapp/view/jpulse-common.js`: `dom.ready()` bootstrap decodes/shows/strips a `toasts` URL query param via shared `showQueuedToasts()`
- `webapp/view/user/settings.tmpl`, `webapp/view/user/index.shtml`: verification status line; `webapp/view/admin/users.shtml`: verified/unverified badge; `webapp/view/admin/user-profile.shtml`: checkbox + "verified on" line
- `templates/deploy/nginx.prod.conf`: comment clarifying `/api/1/auth/pending-status` deliberately stays out of the stricter `login` zone

**Documentation**:
- `docs/security-and-auth.md`, `docs/api-reference.md`: new "Email Verification" sections (policy modes, SMTP safety valve, grandfathering, admin email-change reset, endpoints, rate limits)
- `docs/sending-email.md`: new "Email from a Translation Key" section
- `docs/plugins/plugin-hooks.md`: note on `completeExternalAuth()` now carrying `onAuthGetWarnings` toasts across its redirect
- `docs/dev/design/W-205-auth-email-confirmation.md` (new): full design doc, including deviations found during implementation and manual testing
- `docs/dev/work-items.md`: W-205 objectives/prerequisites/rationale/features/deliverables
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.7.9 / W-205
- `docs/CHANGELOG.md`: this section

**Release**:
- Work Item: W-205
- Version: v1.7.9
- Release Date: 2026-08-07

________________________________________________
## v1.7.8, W-204, 2026-08-02

**Commit:** `W-204, v1.7.8: auth: rate limit login endpoint (DoS/brute-force protection)`

**Objective**: Give `/api/1/auth/login` real, working rate limiting — both a new per-IP app-level control and a fix to the reference nginx config's existing, but silently non-functional, stricter zone for this exact endpoint — closing a DoS/credential-stuffing/brute-force gap ahead of W-202 (per-account `locked` status), which will need IP-based limiting as a complementary control anyway.

**Summary**: Discovered while scoping W-202: `auth.js`'s `login()` had zero rate limiting at the app layer, unlike the `auth-oauth` plugin's `apiInit`/`apiCallback`, which already use `RedisManager.cacheCheckRateLimit()`. A second, independent gap surfaced alongside it: the reference nginx `login` zone's `location ~ ^/(login|signup|auth)/` never matched `/api/1/auth/login` or `/api/1/user/signup` — those credential-submission POSTs silently fell through to the ~100x looser generic `/api/` zone — and the `login|signup` alternatives never matched anything real either, since framework pages only ever live under `/auth/*`. Fixed both: `login()` now runs a new IP-keyed rate-limit check (via `RedisManager.cacheCheckRateLimit()`, path `controller:auth:rateLimit:login`) right after logging the request and before the `disableLogin` check, covering the whole multi-step login flow (not just `'credentials'`, since W-109's multi-step posts land on the same endpoint); configurable via new `appConfig.controller.auth.loginRateLimit` (`enabled`/`maxAttempts`/`windowSeconds`, default `true`/20/300), fails open if Redis/`RedisManager` is unavailable so a broken cache never locks every user out, and fires the `onAuthFailure` hook (`reason: 'RATE_LIMITED'`) before returning `429` with a translated message and `retryAfter` (seconds). The nginx `login` zone's `location` regex was simplified to `^(/auth/|/api/1/auth/login$|/api/1/user/signup$)`, matching the real auth view pages plus the two credential-submission API paths, and dropping the dead `login|signup` alternatives — no third, duplicated `proxy_pass` block needed. Along the way, corrected a second, unrelated stale-doc bug found in both `docs/api-reference.md` and `docs/security-and-auth.md`: the Login endpoint's error-response list still cited W-201's removed `ACCOUNT_LOCKED`/`ACCOUNT_DISABLED` codes instead of the real per-status codes W-201 actually shipped. `docs/security-and-auth.md`'s Rate Limiting section was substantially rewritten to give site admins a full two-layer picture (nginx zones vs. app-level Redis limiters), including a table of all 4 nginx zones and a new "App-Level (Node) Rate Limiting" table, and `docs/deployment.md` gained a matching 429 troubleshooting entry. Verified via the full unit suite (123 suites / 3013 tests via `npx jest --runInBand`) plus a live manual test against real Redis: 25 rapid `POST /api/1/auth/login` requests from the same IP returned `401 INVALID_CREDENTIALS` for the first 20 and `429 RATE_LIMITED` (with `retryAfter: 299`) for the remaining 5, confirmed via the Redis key's TTL/counter, with a fresh request succeeding again once the key was cleared.

**Key features**:
- `POST /api/1/auth/login` returns `429` (translated message, `RATE_LIMITED` code, `retryAfter` seconds) once a single IP exceeds 20 requests / 5 minutes across the whole login flow; fires `onAuthFailure` (`reason: 'RATE_LIMITED'`)
- Reference nginx `login` zone (5 req/min, burst 5) now actually applies to real login/signup credential submissions, not just page loads
- `docs/security-and-auth.md`'s Rate Limiting section gives site admins a clear two-layer picture (nginx zones vs. app-level Redis limiters) of what is and isn't protected

**Files changed**:
- `webapp/controller/auth.js`: `login()` — new IP-keyed rate-limit check right after `logRequest()`, before the `disableLogin` check
- `webapp/app.conf`: new `controller.auth.loginRateLimit` (`enabled: true`, `maxAttempts: 20`, `windowSeconds: 300`)
- `webapp/translations/en.conf`, `webapp/translations/de.conf`: new `controller.auth.rateLimited` string
- `templates/deploy/nginx.prod.conf`: `login` zone `location` regex simplified to `^(/auth/|/api/1/auth/login$|/api/1/user/signup$)`, dropping the dead `login|signup` top-level alternatives
- `webapp/tests/unit/controller/auth-controller.test.js`: new `W-204: login rate limiting` block (4 tests — under-limit, over-limit + `onAuthFailure`, `enabled: false` skip, fail-open when `RedisManager` is absent)

**Documentation**:
- `docs/security-and-auth.md`: rewritten Rate Limiting section (two-layer framing, nginx zones table, app-level table); fixed Login error-code list (pre-W-201 `ACCOUNT_LOCKED`/`ACCOUNT_DISABLED` → real per-status codes + `429`/`RATE_LIMITED`)
- `docs/api-reference.md`: login endpoint error list — same W-201 correction + new `429`/`RATE_LIMITED`
- `docs/deployment.md`: new troubleshooting entry for rate-limiting / 429s (both layers)
- `docs/dev/work-items.md` — W-204 objectives/prerequisites/rationale/features/deliverables/tests/tech-debt
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.7.8 / W-204
- `docs/CHANGELOG.md` — this section

**Release**:
- Work Item: W-204
- Version: v1.7.8
- Release Date: 2026-08-02

________________________________________________
## v1.7.7, W-203, 2026-08-02

**Commit:** `W-203, v1.7.7: infrastructure: fix trustProxy - documented app.conf setting had zero implementation, making req.protocol/req.ip/req.secure unreliable behind a reverse proxy`

**Objective**: Make Express's `trust proxy` setting actually work. `docs/deployment.md`/`templates/deploy/README.md` documented a `trustProxy: true` app.conf setting for reverse-proxy deployments, but `webapp/app.js` never called `app.set('trust proxy', ...)` anywhere — a documented-but-nonfunctional setting.

**Summary**: Discovered while fixing W-197 Gap 9 (`plugins/auth-oauth`'s `computeRedirectUri()` sent Google an `http://` redirect_uri on `bubblemap.net`'s first live login attempt, a `req.protocol` behind-reverse-proxy bug) — traced one level further per the "root cause before fixes" debugging discipline, since the plugin's own bug looked like it might be a symptom of a framework-level gap rather than a plugin-only mistake, which it was. Confirmed via repo-wide search: `webapp/app.js` never called `app.set('trust proxy', ...)` anywhere, and `trustProxy` wasn't defined in any config schema either — not validated, not surfaced in the admin Config UI, and setting it in `app.conf` did precisely nothing. Net effect on any deployment behind a TLS-terminating reverse proxy (the framework's own reference `templates/deploy/nginx.prod.conf`, which does correctly set `X-Forwarded-Proto` on every location block, and is the *standard* `npx jpulse setup` path, not a rare one): Express's `req.protocol` always resolved to `http`, `req.secure` was always `false`, and `req.ip` returned the proxy's own address rather than the real client's — all silently, with no error or warning anywhere. `webapp/utils/common.js` already worked around the `req.ip` half of this by reading `X-Forwarded-For`/`X-Real-IP` directly instead of trusting `req.ip` — the framework had an established, working pattern for IP, just never extended it (or real `trust proxy` support) to protocol/secure. Fixed by wiring a new `middleware.trustProxy` config setting straight through to `app.set('trust proxy', ...)`, so any value Express itself accepts works (boolean, hop count, or a trusted IP/CIDR string or array), not just a plain boolean. Config key is `middleware.trustProxy`, not the previously-documented `app.trustProxy` — `app` is reserved for jPulse/site branding metadata, while `middleware` already holds every other Express-level setting (`cors`, `session`, `bodyParser`, `setHeaders`); nothing could have relied on the old `app.trustProxy` location's behavior, since it never did anything. Default value is split by layer: `webapp/app.conf` (framework core default, ships with every install) stays `false` — matching Express's own default, since the framework itself doesn't know how a given site will be deployed and must not silently start trusting client-supplied headers on a directly-exposed server; `templates/webapp/app.conf.tmpl` (used by `npx jpulse configure` for every new site) and `site/webapp/app.conf.tmpl` (the manual-copy starter template) both default to `true` instead, since the framework's standard, documented deployment path always terminates TLS at nginx — so every newly configured site is correct out of the box, while the framework package itself remains safe-by-default for the unknown case. `plugins/auth-oauth`'s own `getRequestProtocol()` (W-197 v1.0.3) is deliberately left in place rather than simplified to bare `req.protocol` — the plugin's `jpulseVersion` floor (`>=1.7.6`) predates this fix, so older-but-still-compatible framework installs (or any site admin who hasn't set `middleware.trustProxy`) still need the plugin's own header-reading fallback; complementary defense-in-depth, not redundant. Verified via the full unit/integration suite (123 suites / 3009 tests via `npx jest --runInBand` — a plain parallel `npx jest` run shows spurious cross-test failures unrelated to this change, a pre-existing test-isolation artifact of this repo's suite, not a regression), independently confirmed via `bin/test-all.js` (3038 passed, 0 failed, 0 skipped).

**Key features**:
- `middleware.trustProxy` is a real, working `app.conf` setting — any deployment behind a TLS-terminating reverse proxy gets correct `req.protocol`/`req.secure`/`req.ip`/`req.hostname` once set, with no other code changes needed anywhere in the framework or its plugins
- Every newly configured site (`npx jpulse configure`) is correct out of the box for the standard nginx-fronted deployment path, with an inline comment explaining when to turn it off

**Files changed**:
- `webapp/app.conf`: added `middleware.trustProxy: false` (framework default) with an inline comment explaining the setting and its accepted value types
- `webapp/app.js`: `app.set('trust proxy', appConfig.middleware.trustProxy)`, called immediately after `express()` creation, before any middleware/route that might read those properties
- `templates/webapp/app.conf.tmpl`, `site/webapp/app.conf.tmpl`, `site/webapp/app.conf` (this repo's own dogfooding site, which also runs `jpulse-net-prod` behind nginx): all three set `middleware.trustProxy: true` with an explanatory comment

**Documentation**:
- `docs/deployment.md`: fixed a broken `app.trustProxy`/`app.port` example in "Custom Web Server Setup" (didn't even match `app.conf`'s real structure) to the correct `middleware.trustProxy: true`; added a callout in "Deployment Architecture" explaining why the standard nginx path needs this and that `npx jpulse configure` sets it by default
- `templates/deploy/README.md`: corrected the config key/path in "Custom Deployment Scenarios"

________________________________________________
## v1.7.6, W-198, 2026-07-31

**Commit:** `W-198, v1.7.6: users: fix email/username uniqueness not DB-enforced (email also case-sensitive and unverified) - closes duplicate-account race and OAuth pre-linking account-takeover`

**Objective**: Close two related gaps in `UserModel`'s uniqueness/email handling — (a) neither `email` nor `username` uniqueness is enforced at the database level (only a non-atomic app-level check-then-insert), which is a real, empirically-confirmed race, not just theoretical, plus `email` has an additional, independent case-sensitivity gap on top of that shared race; and (b) neither signup nor profile email-change verifies actual ownership of the address, which combined with the auth-oauth plugin's (W-197) `link-by-email`/`jit-create` strategies enables a pre-authentication account-takeover attack.

**Summary**: Discovered while manually testing W-197's auth-oauth plugin end-to-end against a live Google IdP, then investigating whether duplicate-email accounts are possible in the framework at all; broadened after manually testing W-201 surfaced a live duplicate-`username` account in a dev database (`ptester8`, two documents with `createdAt` timestamps exactly 1ms apart), empirically confirming the check-then-insert race is real for both fields, not just email. Root cause (a): `UserModel.create()` does `findByUsername()` → `findByEmail()` → `insertOne()` with no MongoDB transaction and no unique index behind either field — `unique: true` in the schema was declarative only; `findByEmail()` additionally did an exact case-sensitive match, unlike `findByUsername()`, which already normalized to lowercase, so `peter@thoeny.org` and `Peter@Thoeny.org` could coexist as separate accounts. Root cause (b): grepping the entire `webapp/` tree for `emailVerified`/`verifyEmail`/`confirmEmail` found no actual implementation, only a single hook-extension-point comment — no verification email is ever sent, no confirmation flow exists. Combined with auth-oauth's `link-by-email`/`jit-create` strategies, this is a real pre-authentication account-takeover primitive: an attacker signs up (ordinary, unauthenticated, self-service) using the victim's real email; when the victim later does their first Google/OIDC SSO login, `OauthAuthController._resolveUser()`'s email lookup finds exactly one match (the attacker's account, not a duplicate) and links the victim's verified IdP identity to it — `AMBIGUOUS_EMAIL_MATCH` doesn't catch this because there's only ever one account holding that email string. A secondary, lower-severity variant (no OAuth involved) is email-squatting as denial-of-service: anyone can pre-claim an arbitrary real email on a dummy local account, permanently blocking the real owner from ever signing up locally. Scope decision: this work item ships only the DB-integrity fix (root cause a, fully closed) plus the minimal `emailVerified` schema primitive needed for a future auth-oauth fix to fail closed — root cause (b)'s account-takeover is closed by the mere existence of a default-`false` field; no email ever needs to be sent from this item. The full verification *experience* (send a code, verify it, resend, rate-limit, nag-vs-block login UX) is deferred to a new future work item, using the multi-step login infrastructure already built for exactly this scenario in W-109. Existing accounts are grandfathered: a **missing** `emailVerified` field is treated as implicitly verified; only an **explicit** `false` (stamped by `applyDefaults()` for brand-new signups going forward) means "not yet verified" — avoids a disruptive migration and avoids breaking any site's already-working OAuth `link-by-email` linking for existing users. Email case normalization uses plain lowercase-and-store (mirroring the existing `username` pattern) rather than a MongoDB collation-based index, at the cost of a one-time backfill of already-stored mixed-case values, bundled with the pre-existing-duplicate detection since normalizing old data may reveal new case-only collisions. Pre-existing-duplicate handling before adding the new unique indexes follows the existing `checkLocalAuthRestrictionSafety()` (W-195) precedent: log a loud, actionable warning and skip creating the index until an admin resolves the duplicates, never crash server startup. Verified via the full unit suite (111 suites / 2828 tests) plus the integration suite (11 suites / 108 tests), all passing, and manually via a live `npm start` boot confirming `UserModel: Indexes ensured` at startup with no errors.

**Key features**:
- `email` lowercase-normalized everywhere it's read/written/compared (`findByEmail()`, `create()`, `updateById()`), mirroring the existing `username` normalization
- `UserModel.ensureIndexes()` (mirrors `PluginModel.ensureIndexes()`), called at startup: one-time backfill of already-stored mixed-case `email` values, then creates real MongoDB unique indexes on both `users.email` and `users.username` — skips (warns, doesn't crash) if pre-existing duplicates are found
- `create()` catches MongoDB's own `E11000` duplicate-key error as an authoritative backstop against the check-then-insert race, translated to the existing friendly `'Username already exists'`/`'Email address already registered'` errors
- New `emailVerified` boolean field (default `false`) on `UserModel.baseSchema` — grandfathered (treated as verified) when absent on existing documents, stamped `false` by `applyDefaults()` for every new signup; already admin-editable (`adminFields`) as an immediate manual override
- New `controller.user.emailVerification: 'required'` config flag scaffold (`'off' | 'nag' | 'required'`) reserving the setting for the deferred future verification feature
- Tech-debt notes captured for that future work item: core (not plugin) feature, 3-way policy flag, reuse of existing Redis token/rate-limit infrastructure, `EmailController`, and the W-109 multi-step-login `email-verify` step already stubbed in `login.shtml`

**Files changed**:
- `webapp/model/user.js`:
  - `baseSchema`: added `emailVerified: { type: 'boolean', default: false }`
  - `applyDefaults()`: explicitly stamps `emailVerified: false` for new documents
  - `findByEmail()`, `create()`, `updateById()`: lowercase-and-trim email before every read/write/comparison
  - `create()`: catches `E11000` duplicate-key errors, translating `keyPattern.username`/`keyPattern.email` to the existing friendly error messages
  - new `static async ensureIndexes(isTest)`: mixed-case email backfill, then unique-index creation on `email`/`username` with duplicate pre-check (skip-and-warn, not crash)
- `webapp/utils/bootstrap.js`:
  - calls `UserModel.ensureIndexes(isTest)` at startup, right after `PluginModel.ensureIndexes()`
- `webapp/controller/user.js`:
  - admin `update()`: lowercase-and-trim `filteredData.email` before the duplicate check
  - `adminFields` gains `emailVerified` for manual admin override
- `webapp/app.conf`:
  - added `controller.user.emailVerification: 'required'` config scaffold (not yet wired to an actual flow)
- `webapp/tests/unit/user/user-email-verified-schema.test.js` (new): `emailVerified` defaults to `false` in `baseSchema`, stamped `false` by `applyDefaults()` for new signups, preserves an explicit `true`, and a missing field is treated as implicitly verified
- `webapp/tests/unit/model/user-uniqueness-db.test.js` (new): `findByEmail()`/`create()`/`updateById()` normalization, `E11000` translation for both fields, `ensureIndexes()` index creation/backfill/skip-on-duplicate/graceful-DB-unavailable behavior

**Documentation**:
- `docs/dev/design/W-197-auth-oauth-plugin.md` — corrected the mistaken claim that a unique index on email/username already existed and healed concurrent JIT races
- `docs/security-and-auth.md` — corrected the "Unique constraint checking" description to reflect real DB-level enforcement, email normalization, and the one-time backfill
- `docs/api-reference.md` — `PUT /api/1/user` admin-editable field list now includes `emailVerified`
- `.cursor/rules/no-work-item-numbers-in-user-docs.mdc` (new) — permanent rule: don't reference internal `W-xxx` work item numbers in user/admin-facing docs (exempt: `docs/dev/**`, `docs/CHANGELOG.md`); omit the reference or use the jPulse version number instead
- `docs/dev/work-items.md` — W-198 objectives/rationale/features/deliverables/tech-debt, reorganized into the standardized work-item template
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.7.6 / W-198
- `docs/CHANGELOG.md` — this section

**Release**:
- Work Item: W-198
- Version: v1.7.6
- Release Date: 2026-07-31

________________________________________________
## v1.7.5, W-201, 2026-07-30

**Commit:** `W-201, v1.7.5: auth: fix auth login controller checking account status against non-existing enum 'locked'/'disabled'`

**Objective**: Replace `webapp/controller/auth.js`'s dead `user.status === 'locked'` / `'disabled'` checks with a single controller-layer status gate against `UserModel`'s actual status enum, shared by both the internal (username/password) and external (`skipPasswordCheck`) login paths — and move status enforcement out of `UserModel.authenticate()` entirely, since leaving it there is what currently preempts the controller-layer check for local login and produces a 500 Internal Server Error instead of a clean, actionable, per-status response.

**Summary**: Discovered while fixing the identical (but live/exploitable, not dead) bug in the auth-oauth plugin (W-197) — its own account-status gate literally commented "mirrors the existing locked/disabled convention used elsewhere in auth.js," which is exactly where the stale enum values were copied from. Two separate, compounding bugs, not one: (1) `UserModel`'s real, enforced status enum is `'pending' | 'active' | 'inactive' | 'suspended' | 'terminated'` — there is no `'locked'` or `'disabled'` value, so `auth.js`'s `login()` checks for exactly those two nonexistent values, each with its own translated error message, none of which can ever fire for any account created through the current schema; (2) even once the enum values are fixed, the checks still couldn't fire for *local password login*, because `UserModel.authenticate()` already threw a generic `Error('User account is ${status}')` for any `status !== 'active'` *before* execution ever reached the controller-layer checks — caught by `login()`'s outer catch-all and surfaced to the end user as a 500 `INTERNAL_ERROR` ("Internal server error during login: User account is suspended"), not a 403 with a specific, translated, actionable message. A real user with a `pending`/`inactive`/`suspended`/`terminated` account who enters the *correct* password saw what looked like a system failure, not a clear explanation of why they were rejected. Any future external-auth integration hooking into `onAuthBeforeLogin` with `skipPasswordCheck: true` (bypassing `UserModel.authenticate()`, the same way auth-oauth's own `completeExternalAuth()` call does) would inherit whichever of these two bugs applies to it — the dead code was a trap for the next integration, not just harmless cruft. Fixed by centralizing ALL account-status enforcement in `auth.js`'s `login()`, not `UserModel.authenticate()` — matching the precedent W-195 already established for `completeExternalAuth()` ("no implicit framework-side gate on `user.status` — the caller must check it explicitly"), and the only way for internal and external login to share one status gate with one set of outcomes. `UserModel.authenticate(identifier, password)` is now credentials-only: verifies username/email + password, returns the full user document (whatever its status) or `null` — it no longer inspects/throws on `status` at all (single call site in the whole codebase, confirmed via repo-wide search, so a safe, self-contained contract change). A side effect of verifying the password before status is ever inspected: closes a minor account-status-enumeration timing/response-shape side channel (a caller who doesn't know the password could previously learn a given username/email's exact non-active status without the request ever reaching the password check) — not the primary motivation, but a genuine hardening bonus. `auth.js`'s existing "Check account status" block gets 4 sequential `if` checks against the real enum — `'pending'`, `'suspended'`, `'terminated'`, `'inactive'`, in that order — mirroring `plugins/auth-oauth/webapp/controller/oauthAuth.js` `_handleLoginCallback()`'s existing style/order exactly (same reason codes), so the two systems behave identically from an admin/end-user perspective. Also bundled into this release, an unrelated bug found while preparing test accounts for manual verification below: `UserController._filterPublicProfileFields()`'s admin branch never computed the derived, session-only `initials` field (never part of `UserModel.baseSchema`, never persisted), so the admin users list (`admin/users.shtml`) fell back to `?` for every row's avatar; fixed by computing it the same way the non-admin branch already does.

**Key features**:
- Local password login and any current/future external-auth plugin using `onAuthBeforeLogin`/`skipPasswordCheck` now get identical, correct 403 responses for every non-active status — a specific translated message + machine-readable code, never a 500
- `docs/plugins/plugin-hooks.md`'s `onAuthBeforeLogin`/`skipPasswordCheck` example gets a short note clarifying that (unlike `completeExternalAuth()`, already documented as NOT gating on status) `context.user`'s status IS enforced automatically by the framework for this integration path
- Bonus: closes a minor account-status-enumeration timing/response-shape side channel, since the password is now always verified before status is ever inspected
- Bundled fix: admin users list avatar `initials` (previously fell back to `?` for every row)

**Files changed**:
- `webapp/model/user.js`:
  - `authenticate()`: removed the `status !== 'active'` throw; now purely verifies username/email + password and returns the user (any status) or `null`
- `webapp/controller/auth.js`:
  - `login()`: replaced the `'locked'`/`'disabled'` checks with 4 sequential checks against `'pending'`/`'suspended'`/`'terminated'`/`'inactive'`, each with its own translated message + code; each branch also fires `onAuthFailure` (reason matching the code) before returning, matching the existing `INVALID_CREDENTIALS`/`LOCAL_AUTH_RESTRICTED` branches above it
- `webapp/translations/en.conf`, `webapp/translations/de.conf`:
  - replaced `controller.auth.accountLocked` / `accountDisabled` with `accountPendingApproval` / `accountSuspended` / `accountTerminated` / `accountInactive`
- `webapp/controller/user.js`:
  - `_filterPublicProfileFields()`'s admin branch now computes `initials` the same way the non-admin branch does (bundled bug fix, see Summary above)
- `webapp/tests/unit/controller/auth-controller.test.js` (9 new tests):
  - new `W-201: account status enforcement` block — `describe.each` over all 4 statuses, covering both the internal (`UserModel.authenticate` mocked to return a non-active user) and external (`skipPasswordCheck` hook) paths, plus a `status: 'active'` regression guard — correct 403/code/message and confirms `req.session.user` is never set
- `webapp/tests/unit/user/user-controller-profile-fields.test.js` (new, 4 tests):
  - regression coverage for the `initials` fix — admin viewer gets computed `initials` matching the non-admin branch's formula, still gets every other raw field minus `passwordHash`, and the empty-name-part fallback behavior
- `plugins/auth-oauth/webapp/controller/oauthAuth.js`:
  - already corrected in a prior session to check `'suspended'`/`'terminated'`/`'inactive'`/`'pending'` directly against the real enum — this work item's design decision adopts that same convention, so this release is about the framework catching up to the plugin, not the other way around

**Documentation**:
- `docs/plugins/plugin-hooks.md` — added the status-enforcement clarification note to the `skipPasswordCheck` section
- `docs/dev/work-items.md` — W-201 objective/features/deliverables/test-verify; new W-202 (`locked` status, PENDING) and broadened W-198 (username uniqueness, in addition to email) backlog entries
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.7.5 / W-201
- `docs/CHANGELOG.md` — this section

**Release**:
- Work Item: W-201
- Version: v1.7.5
- Release Date: 2026-07-30

________________________________________________
## v1.7.4, W-200, 2026-07-30

**Commit:** `W-200, v1.7.4: plugins: add onPluginConfigBeforeSave hook so plugin config saves can transform/encrypt values before persistence`

**Objective**: Let a plugin's `type: "custom"` config field (W-194) participate in the page's single generic "Save Changes" action for anything that needs server-side processing before persistence (most importantly: encrypting a secret), instead of being forced into its own fully separate save path/button as the only safe option today.

**Summary**: Discovered while building W-197's auth-oauth plugin — its "Identity Providers" custom-rendered field (a CRUD table of OAuth provider configs, each with a Client Secret) hit this gap directly and shipped a real usability bug because of it. Today, `type: "custom"` fields are documented to expose exactly `{ container, value, onChange, schema, config, disabled }` to the renderer, with `onChange(v)` as the only channel back to the framework and "framework persists it as JSON" verbatim — no field-specific processing of any kind. The page's own generic "Save Changes" button hits a fully plugin-agnostic endpoint (`PluginController.updateConfig()`) that only does schema-shape validation before one whole-document `PluginModel.upsert()` — it has no hook for "transform/encrypt this one field's value before it touches storage." Net effect: any custom renderer whose value contains something that must never be written as-is (e.g. a plaintext secret) cannot safely rely on the generic Save button at all — it must own a fully separate, plugin-specific write path to get a chance to intercept and transform the value server-side first, forcing a confusing two-Save-buttons-on-one-page UX (auth-oauth's v1.0.0 shipped a stopgap warning-banner fix, not a structural one). Fixed by a new `onPluginConfigBeforeSave` hook, fitting the framework's existing plugin hook system (W-105) rather than bolting a new concept onto the `type: "custom"` client contract. This required a new `HookManager.executeForPlugin(hookName, pluginName, context)` method rather than the existing `execute()`/`executeWithCancel()`/`executeFirst()`, all three of which broadcast to every plugin registered for the hook and swallow (log-and-continue) any thrown error — exactly wrong for this use case, since a swallowed encryption failure would leave `configData` still containing the raw secret for `PluginModel.upsert()` to happily persist in the clear. `executeForPlugin()` instead scopes to a single plugin's handlers and does **not** catch errors — they propagate straight to the caller, which is the abort mechanism. `oldConfig` in the hook context (already fetched unconditionally by `updateConfig()` for change-logging, just passed through) is what makes the established "leave the field blank to keep the existing secret" convention actually implementable — without it a handler can't tell "admin left this blank, keep the old encrypted ref" apart from "admin wants to clear it." `PluginController.updateConfig()` calls the hook right after the existing `oldConfig` fetch and before `PluginModel.upsert()`; a thrown error aborts the whole save with a 400 `CONFIG_SAVE_REJECTED` response, showing the admin the thrown message verbatim (plugin authors must throw a user-facing, non-sensitive message, never a raw crypto/library error). Migrating `auth-oauth` onto the new hook (to retire its W-197 stopgap banner and collapse its two Save buttons into one) is an explicit, optional follow-up — not part of this release, since its existing dedicated-endpoint pattern is already correct and secure. Verified via the full unit suite (119 suites / 2905 tests, including 6 new `hook-manager.test.js` tests and 4 new `plugin-controller.test.js` tests) and manually via a live `npm start` + Admin → Plugins session using a throwaway test plugin registering a handler that throws on one input value and mutates on another — both the rejection path (save blocked, thrown message shown, nothing persisted) and the mutation path (persisted value is the handler-mutated one, not the raw submitted value) confirmed working as designed.

**Key features**:
- `HookManager.executeForPlugin(hookName, pluginName, context)` — filters registered handlers down to just the ones registered by `pluginName` (not a broadcast to every plugin), and does **not** catch handler errors — they propagate straight to the caller, which is the abort mechanism
- `onPluginConfigBeforeSave` registered in `getAvailableHooks()`: `context: '{ req, pluginName, configData, oldConfig }'`, `canModify: true`, `canCancel: true` — its description explicitly calls out that "cancel" here means "handler throws," not "handler returns `false`" (unlike every other `canCancel: true` hook in the registry)
- `PluginController.updateConfig()` calls the hook after the existing `oldConfig` fetch and before `PluginModel.upsert()`; a thrown error aborts the whole save with `CommonUtils.sendError(req, res, 400, hookError.message, 'CONFIG_SAVE_REJECTED')`
- New "Plugin Config Hooks" documentation section (`plugin-hooks.md`) and a worked "Encrypting a Plugin Config Secret" example demonstrating the handler pattern, the "throw to abort" contract, and the `oldConfig`-based "leave blank to keep existing secret" convention

**Files changed**:
- `webapp/utils/hook-manager.js`:
  - added `executeForPlugin(hookName, pluginName, context)` (single-plugin scope, propagates errors instead of swallowing them)
  - registered `onPluginConfigBeforeSave` in `getAvailableHooks()`
  - bumped the stale "Phase 8: ... (13 hooks total)" docblock comment (already stale at 14 since W-195 added `onAuthGetLoginProviders`) to 15
- `webapp/controller/plugin.js`:
  - `updateConfig()` now invokes the hook right after the existing `oldConfig` fetch and before `PluginModel.upsert()`; a thrown error maps to a 400 `CONFIG_SAVE_REJECTED` response
- `webapp/tests/unit/utils/hook-manager.test.js` (6 new tests):
  - `executeForPlugin()` single-plugin scoping, error propagation (not swallowed/logged-and-continued), stop-at-throwing-handler, no-handlers-registered no-op case, and the hook's `getAvailableHooks()` registration shape
- `webapp/tests/unit/controller/plugin-controller.test.js` (4 new tests):
  - `updateConfig()`'s new hook call — correct `{ req, pluginName, configData, oldConfig }` context, happy path (handler-mutated `configData` is what's passed to `PluginModel.upsert()`), rejection path (handler throws → 400 `CONFIG_SAVE_REJECTED`, `PluginModel.upsert()` never called), and the hook still firing even when the plugin declares no config schema

**Documentation**:
- `docs/plugins/plugin-hooks.md` — new "Plugin Config Hooks" section using the `%DYNAMIC{plugins-hooks-list-table namespace="onPluginConfig"}%` mechanism, plus a new "Encrypting a Plugin Config Secret" worked example in "Common Use Cases"
- `docs/plugins/plugin-api-reference.md` — cross-referenced the new hook from the `type: "custom"` section
- `docs/plugins/creating-plugins.md` — "Available Hooks" bullet list gains `**Plugin Config (1):** onPluginConfigBeforeSave`
- `docs/dev/work-items.md` — W-200 objective/features/deliverables/test-verify
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.7.4 / W-200
- `docs/CHANGELOG.md` — this section

**Release**:
- Work Item: W-200
- Version: v1.7.4
- Release Date: 2026-07-30

________________________________________________
## v1.7.3, W-199, 2026-07-30

**Commit:** `W-199, v1.7.3: infrastructure: fix startup race conditions in .jpulse/*.json caches and Redis connection-availability tracking`

**Objective**: Eliminate startup race conditions that write/sample shared state on every process boot with no locking or per-connection accuracy, under PM2 cluster mode's N-independent-processes model.

**Summary**: Discovered post-Node.js-24-upgrade (W-196) rollout — `auth-mfa` was found silently disabled, unexplained, in three separate environments within 24 hours (dev Mac, jpulse.net prod, bubblemap.net prod). A broader audit (grep for `fs.writeFileSync`/`fs.writeFile` across `webapp/`, plus a full re-read of `redis-manager.js`'s connection lifecycle) found two more related instances. The shared architectural root cause: PM2 `exec_mode: 'cluster'` runs N fully independent OS processes (no leader election, no shared memory — confirmed no `cluster.isPrimary` guard anywhere in `bootstrap.js`); any module that reads a `.jpulse/*.json` file, regenerates its content, and unconditionally re-persists it via a bare `fs.writeFileSync()` (no file lock, no atomic temp+rename) on every process boot is exposed to concurrent read/write races when multiple instances restart close together. Instance (a), HIGH severity — `webapp/utils/plugin-manager.js` (`.jpulse/plugins.json`): `PluginManager.registry` is a per-process, in-memory singleton; a missing/unreadable registry file reset it to empty, causing `discoverPlugins()` to re-default every plugin to its own `autoEnable` value (`false` for `auth-mfa`/`auth-oauth`); with zero locking across instances, one instance's stale in-memory copy could also silently clobber a peer instance's more recent write (e.g. an admin-GUI enable) on its own next `saveRegistry()` call — reproduced independently on both jpulse.net and bubblemap.net during the overlapping `pm2 update`/`start`/`reload` cycles of the W-196 VM rollout. Instance (b), lower severity — `webapp/app.js` (`loadAppConfig()`, `.jpulse/app.json` + `.jpulse/config-sources.json`): the regenerated content is a pure, deterministic function of the source `.conf` files, so a race here couldn't silently corrupt security-relevant state — but if one instance's cached-load `JSON.parse()` caught another instance mid-write, the enclosing `catch` called `process.exit(1)`, crashing that instance outright (self-healing via PM2 auto-respawn, but a startup crash/flap on any multi-instance restart). Instance (c), MEDIUM severity — `webapp/utils/redis-manager.js` (shared `isAvailable` flag, not a file race): `RedisManager.isAvailable` is a single shared static boolean mutated by all 7 independently-lifecycled connections' event handlers; `getClient(service)` only checked this one shared flag, never the specific client's own ioredis `.status`. With `lazyConnect: true`, two connections (`broadcast.subscriber`, `metrics`) actively connect in the same narrow boot window as `session`'s awaited `ping()` — a transient blip on either could flip the shared flag to `false` even though `session` itself was healthy, silently dooming that instance's session persistence to `MemoryStore`/Mongo fallback for its entire lifetime (no later re-check). Fixed by: a new shared `CommonUtils.writeFileAtomic()` helper (temp file + `fs.renameSync()`, best-effort temp-file cleanup on error) used by both `plugin-manager.js` and `app.js`; `plugin-manager.js`'s `saveRegistry()` made atomic, its corrupt/missing-registry `catch` now logging loudly via `LogController.logError` instead of a silent `console.error`, and a new `_reloadRegistryFromDisk()` re-reading the on-disk registry fresh immediately before `enablePlugin()`/`disablePlugin()`/`rescan()` merge their change and save — closing the cross-instance clobbering hole without a lockfile or leader election; `app.js` extracting a `regenerateConfig()` helper (atomic writes for both files) shared by the existing `needsRegeneration` path and a new fallback path, so the cached-load branch's `JSON.parse` failure now self-heals instead of crashing; and `redis-manager.js`'s `getClient(service, type)` now checking the specific resolved client's own `.status` first (`'ready'`/`'end'` authoritative, otherwise falls back to the shared flag), scoped narrowly to `getClient()` only. As a complementary process guardrail (not a code fix, but directly motivated by the same incident — the original dev-environment `auth-mfa`/`auth-oauth` disablement was ultimately traced to an agent directly editing/deleting `.jpulse/` state): added a `.cursor/rules/` rule forbidding any agent from running `rm`/`mv`/edits against `.jpulse/` directly. Verified via three new unit test files (23 tests total) plus the full suite (2924 tests, 0 failures) and a manual `npm start` smoke test confirming a clean boot with `auth-mfa`/`auth-oauth` still enabled and the Redis session store selected, with no leftover `.tmp.*` files in `.jpulse/` after boot. Also bundled into this release, unrelated fixes left uncommitted from earlier sessions: a CI fix replacing `.github/workflows/publish.yml`'s archived `actions/create-release@v1` step with `gh release create` (eliminates a lingering Node 20 deprecation warning the W-196 Node 24 upgrade didn't reach, since only `actions/checkout`/`actions/setup-node` were bumped); `package.json` npm 11 `allowScripts` approvals for `bcrypt`, `unrs-resolver`, `shellcheck`, and `fsevents` (each package's install script reviewed before approving); and a `webapp/app.conf`/`docs/site-administration.md` cleanup removing the obsolete `controller.auth.mode: 'internal'` switch and its unused `ldap`/`oauth2` placeholder blocks, since external authentication is now provided by plugins (e.g. `auth-oauth`, W-195/W-197) rather than a built-in `mode`.

**Key features**:
- New `CommonUtils.writeFileAtomic()` (temp file in the same directory + `fs.renameSync()`) eliminates torn reads for `.jpulse/plugins.json`, `app.json`, and `config-sources.json`
- `plugin-manager.js`: `saveRegistry()` now atomic; `initialize()`'s corrupt/missing-registry `catch` now logs loudly instead of silently resetting; new `_reloadRegistryFromDisk()` re-read-before-merge in `enablePlugin()`/`disablePlugin()`/`rescan()` closes a cross-instance clobbering hole
- `app.js`: atomic writes for `app.json`/`config-sources.json`; cached-load `JSON.parse` failure now self-heals via a new `regenerateConfig()` helper instead of `process.exit(1)`
- `redis-manager.js`: `getClient(service, type)` now checks the specific client's own ioredis `.status` (`'ready'`/`'end'` authoritative) before falling back to the shared `isAvailable` flag
- New `.cursor/rules/` guardrail: agents must never directly edit/delete `.jpulse/` files
- **CI fix**: `.github/workflows/publish.yml` release step now uses `gh release create` instead of the archived `actions/create-release@v1`
- `package.json`: npm 11 `allowScripts` approvals for `bcrypt`, `unrs-resolver`, `shellcheck`, `fsevents`
- `webapp/app.conf`, `docs/site-administration.md`: removed the obsolete `controller.auth.mode`/`ldap`/`oauth2` placeholder config in favor of the plugin-based external-auth model (W-195/W-197)

**Files changed**:
- `webapp/utils/common.js`:
  - new `writeFileAtomic(filePath, data)` — temp file + `fs.renameSync()`, best-effort temp-file cleanup on error; added to both the default export and the named-export destructure list
- `webapp/utils/plugin-manager.js`:
  - `saveRegistry()`: atomic write via `CommonUtils.writeFileAtomic()`
  - `initialize()`: corrupt/missing-registry `catch` now logs via `LogController.logError` before resetting to an empty registry
  - new `_reloadRegistryFromDisk()`: re-reads `plugins.json` fresh, re-points `discovered` entries' `registryEntry` references; on read/parse failure, logs a warning and keeps the current in-memory registry
  - `enablePlugin()`, `disablePlugin()`, `rescan()`: now call `_reloadRegistryFromDisk()` before merging their change and saving
- `webapp/app.js`:
  - `loadAppConfig()`: extracted `regenerateConfig()` helper (atomic writes for `app.json`/`config-sources.json`), shared by the `needsRegeneration` path and a new fallback path; cached-load branch's `JSON.parse` wrapped in its own try/catch calling `regenerateConfig()` instead of falling through to the outer catch's `process.exit(1)`
- `webapp/utils/redis-manager.js`:
  - `getClient(service, type)`: checks the resolved client's own `.status` (`'ready'`/`'end'` authoritative, otherwise falls back to the shared `isAvailable` flag)
- `webapp/tests/unit/utils/plugin-manager.test.js` (new, 6 tests):
  - atomic `saveRegistry()` leaves no leftover temp file; corrupt-registry `catch` logs via `LogController.logError`; `enablePlugin()`/`disablePlugin()` preserve a simulated peer instance's concurrent change; `_reloadRegistryFromDisk()` resiliency
- `webapp/tests/unit/utils/common-utils-file.test.js` (new, 6 tests):
  - `writeFileAtomic()` create/overwrite/no-leftover-temp-file/large-payload/missing-target-dir-cleanup/distinct-temp-filenames
- `webapp/tests/unit/utils/redis-get-client.test.js` (new, 11 tests):
  - regression coverage for the exact reported race — `getClient()` honors the requested client's own status (`'ready'`/`'end'`) over the shared `isAvailable` flag, falls back to the shared flag for ambiguous statuses
- `.cursor/rules/jpulse-core-standards.mdc`:
  - new "NEVER MOVE, DELETE, OR EDIT FILES IN .jpulse/" rule section
- `.github/workflows/publish.yml`:
  - Create Release step: `actions/create-release@v1` → `gh release create` (`run:` step with heredoc release notes); `github.ref` → `github.ref_name`
- `package.json`:
  - new `allowScripts` block: `bcrypt@6.0.0`, `unrs-resolver@1.12.2`, `shellcheck@1.1.0`, `fsevents@2.3.3`
- `webapp/app.conf`:
  - `controller.auth`: removed `mode: 'internal'` and the `ldap`/`oauth2` placeholder blocks; added a comment pointing to the `auth-oauth` plugin
- `docs/site-administration.md`:
  - removed the `mode: 'internal'` line from the `app.conf` example; added a paragraph on external auth being plugin-provided; "Controller Settings" bullet reworded from "Authentication mode" to "Local-auth restriction policy"

**Documentation**:
- `docs/dev/work-items.md` — W-199 objective/features/deliverables/test-verify (also includes unrelated, already-applied edits from prior sessions: W-196 status marked DONE, W-192/W-193 `type` field typo fix, W-197 entry refinements, new W-198/W-200/W-201 pending backlog stubs)
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.7.3 / W-199
- `docs/CHANGELOG.md` — this section

**Release**:
- Work Item: W-199
- Version: v1.7.3
- Release Date: 2026-07-30

________________________________________________
## v1.7.2, W-196, 2026-07-27

**Commit:** `W-196, v1.7.2: infrastructure: Node.js 24 upgrade; fix startup secret leakage & Redis session race condition`

**Objective**: Upgrade the framework's supported Node.js runtime to v24 (Active LTS) — fixing GitHub Actions' Node.js 20 deprecation warning and the Jest 30 upgrade this requires — and fix bugs discovered while upgrading and reviewing a fresh `npm start` startup log: a CLI docs-copy regression, cleartext secrets in the startup log, and a Redis session-store fallback race condition.

**Summary**: A GitHub Actions build failure ("Node.js 20 is deprecated ... actions/checkout@v4, actions/setup-node@v4") triggered a Node.js runtime upgrade to v24 across the framework. `package.json`'s `engines.node` moved from `>=16.0.0` to `>=24.0.0`, and `.github/workflows/publish.yml` now runs CI on Node 24 with `actions/checkout`/`actions/setup-node` bumped from v4 to v7. The Node 24 upgrade required moving Jest from `^29.7.0` to `^30.4.0`: Jest 29's `globalSetup`/`globalTeardown` loader can't handle ESM files under Node 24 when `package.json` declares `"type": "module"`, failing with `ReferenceError: exports is not defined in ES module scope`; renaming `webapp/tests/setup/global-setup.js`/`global-teardown.js` to `.mjs` forces Jest's loader to use native `import()` instead of CJS `require()`, resolving the error. Running the CLI test suite after the upgrade surfaced a pre-existing bug: `bin/configure.js`/`bin/jpulse-update.js`'s docs-copy step failed with `ENOENT: no such file or directory, mkdir 'webapp/static/assets/jpulse-docs'` — a dev-only symlink (`jpulse-docs -> ../../../docs`) gets copied into new sites, and once copied its relative target no longer resolves (dangling symlink); `fs.rmSync(dest, { recursive: true, force: true })` stats the symlink's *target* to decide whether to recurse, so that failed stat (ENOENT) is silently treated as "already removed" by `force: true` without actually unlinking the symlink itself, leaving a stale entry that then blocks the subsequent `mkdirSync`. Fixed by detecting symlinks via `fs.lstatSync().isSymbolicLink()` and removing them directly with `fs.unlinkSync()`, which operates on the link entry regardless of the target. A routine review of a fresh `npm start` startup log then surfaced two more issues, both fixed in this release. First, a security issue: the "App configuration:" log line printed the fully-resolved `appConfig` object in cleartext at INFO level, including `middleware.session.secret`, `redis.single.password`, `redis.cluster.password`, `controller.auth.ldap.bindPass`, and `controller.auth.oauth2.clientSecret`. `CommonUtils.sanitizeObject()` was extended with `**.`-prefixed deep-wildcard path support — a pattern like `**.password` now matches that leaf pattern (prefix\*, \*suffix, \*contains\*, or exact) at *any* nesting depth in the object tree, not just one specific dot-notation path, which is what makes it practical to sanitize a whole config object of unknown/variable shape before logging it; the same change added `*contains*` matching (a pattern like `*secret*` previously matched nothing, since the old suffix-detection logic treated the trailing `*` as a literal character). `webapp/app.js` now redacts `appConfig` via a hardcoded `APP_CONFIG_LOG_SECRET_PATTERNS` array (`**.*secret`, `**.*password`, `**.*pass`, `**.*key`, `**.*token`, `**.*credential`) before logging it. These patterns are deliberately suffix-matched rather than substring-matched: live testing against the real config showed that a substring pattern like `**.*password*` would have false-positively redacted `model.user.passwordPolicy` (an unrelated config object, not a secret) purely because its name contains the substring "password"; suffix matching also correctly leaves `redis.connections.*.keyPrefix` and `controller.auth.oauth2.clientID` visible. Second, a session-store bug: sessions were silently falling back to in-memory storage (`MemoryStore`) on every fresh startup, even when Redis was fully reachable — verified by comparing a real startup log's ordering, where `RedisManager: Initialized ... Available: false` and `Session store: Memory (fallback mode)` were logged *before* the later `Redis connection test successful - Redis available` message. Root cause: `RedisManager._createConnections()` calls `_testConnection()` — the async function whose `sessionClient.ping()` call actually flips `isAvailable` to `true`, necessary because `lazyConnect: true` doesn't trigger `connect` events until the client is first used — without awaiting it (fire-and-forget). `bootstrap.js` calls `configureSessionStore()` immediately after `await RedisManager.initialize(...)` resolves, but since `initialize()` wasn't genuinely `async` either, that `await` returned before the ping had actually completed, so `RedisManager.getClient('session')` always returned `null` on the very first boot. Fixed by making `initialize()` and `_createConnections()` properly `async` and having both `await` the connection test before resolving, so `isAvailable` reflects reality by the time `configureSessionStore()` runs; the singleton guard (`RedisManager.instance = RedisManager`) was moved to before the `await` so it's still set synchronously for any caller that doesn't await `initialize()` (a few unit tests call it fire-and-forget). All fixes were verified against a real `npm start` run, not just unit tests.

**Key features**:
- CI: `.github/workflows/publish.yml` — `actions/checkout@v4→v7`, `actions/setup-node@v4→v7`, build/publish Node version `'18'→'24'`
- Runtime: `package.json` `engines.node` `>=16.0.0→>=24.0.0`; `jest`/`babel-jest`/`@jest/globals` `^29.7.0→^30.4.0`; new `.nvmrc` pinned to `24`
- Bug fix: `bin/configure.js`/`bin/jpulse-update.js` docs-copy step now removes dangling symlinks via `fs.unlinkSync()` instead of relying on `fs.rmSync({ force: true })`
- **Security fix**: `CommonUtils.sanitizeObject()` gains `**.`-prefixed deep-wildcard path support and new `*contains*` matching; `webapp/app.js` redacts secrets from the startup `App configuration:` log line
- Bug fix: `RedisManager.initialize()`/`_createConnections()` now `await` the connection-availability test before resolving, fixing a race that caused sessions to silently fall back to Memory storage on every fresh startup even when Redis was reachable

**Files changed**:
- `.github/workflows/publish.yml`:
  - `actions/checkout`/`actions/setup-node` v4→v7; Node build version `'18'→'24'`
- `package.json`, `package-lock.json`:
  - `engines.node` →`>=24.0.0`; `jest`/`babel-jest`/`@jest/globals` →`^30.4.0`; `jest.globalSetup`/`globalTeardown` paths →`.mjs`
- `.nvmrc` (new):
  - pinned to `24`
- `webapp/tests/setup/global-setup.mjs`, `webapp/tests/setup/global-teardown.mjs`:
  - renamed from `.js` (forces Jest's `requireOrImportModule` to use native `import()`)
- `bin/configure.js`, `bin/jpulse-update.js`:
  - docs-copy step: detect symlinks via `fs.lstatSync().isSymbolicLink()`, remove with `fs.unlinkSync()` instead of `fs.rmSync({ force: true })`
- `webapp/utils/common.js`:
  - `sanitizeObject()` / `_sanitizeObjectApplyPath()`: `**.`-prefixed deep-wildcard support (matches a leaf pattern at any nesting depth)
  - new `_sanitizeObjectApplyLeafPattern()` / `_sanitizeObjectApplyLeafPatternDeep()` helpers (leaf-matching logic factored out, now shared by exact-path and deep-wildcard cases)
  - new `*contains*` leaf-pattern matching (substring, case-insensitive)
- `webapp/app.js`:
  - redact `appConfig` via `CommonUtils.sanitizeObject()` + hardcoded `APP_CONFIG_LOG_SECRET_PATTERNS` before the `App configuration:` startup log line
- `webapp/utils/redis-manager.js`:
  - `initialize()` and `_createConnections()` made properly `async`; both now `await` `_testConnection()` before resolving
  - singleton guard (`RedisManager.instance = RedisManager`) moved to before the `await` so it's still set synchronously for unawaited callers

**Documentation**:
- `docs/deployment.md`, `docs/installation.md`, `docs/getting-started.md`, `docs/dev/installation.md`, `docs/dev/requirements.md`, `docs/dev/README.md`, `docs/dev/roadmap.md`, `README.md` (Deployment Requirements) — Node.js version requirement updated to v24+
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.7.2 / W-196
- `docs/CHANGELOG.md` — this section
- `docs/dev/work-items.md` — W-196 objective/features/deliverables/test-verify

**Release**:
- Work Item: W-196
- Version: v1.7.2
- Release Date: 2026-07-27

________________________________________________
## v1.7.1, W-195, 2026-07-26

**Commit:** `W-195, v1.7.1: auth: jPulse enhancements for external auth plugins (OAuth, LDAP, SAML)`

**Objective**: Provide the framework-level hooks and helpers external auth plugins need — browser-redirect login completion, login page button injection, local-auth policy, and a break-glass path for SSO outages — so OAuth/LDAP/SAML plugins can stay small and don't each reinvent the same primitives.

**Summary**: OAuth/LDAP/SAML plugins all need the same three things: (1) a way to finish a login after a browser redirect back from the identity provider (the existing multi-step login flow was AJAX-only, ending in `res.json(...)`), (2) a way to inject a "Sign in with ..." button onto the login page without the framework hard-coding provider branding, and (3) a site-wide way to restrict or disable local username/password login once an external provider is trusted, without risking a total self-lockout. New `AuthController.completeExternalAuth(req, res, user, authMethod, redirectUrl)` is the browser-redirect-friendly counterpart to the AJAX `login()` flow: it runs the same multi-step (`onAuthGetSteps`) continuation logic, then either 302-redirects to the next step's `page` (a new optional field on step objects, since a redirect flow needs a URL, not just a step name) or finishes the session and 302-redirects to `redirectUrl`. Implementation required extracting `_completeLoginSession()` (session creation + hooks, no `res` calls) out of the existing `_completeLogin()`, so both the JSON and redirect flows share the same core — no behavior change for the existing AJAX flow. New `onAuthGetLoginProviders` hook lets plugins push `{ label, icon, initUrl, buttonColor, order }` provider buttons; `HandlebarController._buildInternalContext()` collects them into `authProviders` only when rendering `/auth/login.shtml` and only if a handler is registered, so sites without an external-auth plugin pay zero cost. New `controller.auth.localAuthRestriction` config (`'none' | 'admins-only' | 'disabled'`) is enforced in `AuthController.login()`'s credentials step, after `UserModel.authenticate()`, and only for internal auth (external auth already proved identity via its own hook/provider). A bootstrap safety check (`checkLocalAuthRestrictionSafety()`, extracted as a standalone, unit-testable function) downgrades `'disabled'` to `'admins-only'` at startup if no plugin has registered `onAuthGetLoginProviders`, preventing a config-only total lockout; `/auth/login.shtml?localFallback=1` reveals the local form with a "Recovery mode" banner even when restricted, as a UI convenience for ops teams (the server-side restriction is still enforced regardless of the URL param). New `hasLocalPassword` user-schema primitive (`{ type: 'boolean', default: true }`, identified during W-196 design review) is a general marker for "does this user know a real, usable local password" — useful to any external-auth plugin, not just OAuth. External-auth plugins set it to `false` when they JIT-create a user with a synthetic/unknown `passwordHash`; `UserController.changePassword()` skips the (unsatisfiable-by-construction) `currentPassword` check when it's `false` and resets it to `true` on success; the settings page Security panel relabels "Change Password" → "Set Password" and hides the `currentPassword` field to match. No migration/backfill needed — an absent field reads as `true` via `!== false` checks everywhere, matching existing local-signup users. Two independent sanitizer bugs, found while building the W-196 auth-oauth plugin's provider-icon rendering but generic and unrelated to OAuth specifically, were also fixed: `CommonUtils.sanitizeHtml()`'s attribute-extraction regex didn't support hyphenated attribute names (`stroke-width`, `aria-*`, `data-*` were silently dropped even when allow-listed), and the client-side `jPulse.string.sanitizeHtml()` compared `node.tagName` case-sensitively, so `<svg><script>...</script></svg>` bypassed the dangerous-tag filter entirely because SVG/MathML elements report `tagName` in authored (lowercase) case rather than uppercased like HTML elements — a real XSS bypass, now fixed.

**Key features**:
- `AuthController.completeExternalAuth(req, res, user, authMethod, redirectUrl)` — browser-redirect login completion for external-auth plugin callbacks (multi-step continuation + final session + 302)
- `onAuthGetSteps` step objects gain an optional `page` field (e.g. `/auth/mfa-verify.shtml`) so browser-redirect flows know where to send the user for a pending step; falls back to `/auth/login.shtml` with a warning log if a plugin omits it
- `onAuthGetLoginProviders` hook (`{ req, providers }`) — plugins inject login page buttons; rendered into `authProviders` only on `/auth/login.shtml`, sorted by `order`
- `controller.auth.localAuthRestriction: 'none' | 'admins-only' | 'disabled'` — site-wide policy for the internal username/password login path only
- Bootstrap safety check downgrades `'disabled'` → `'admins-only'` when no external-auth plugin is enabled, to prevent self-lockout
- `/auth/login.shtml?localFallback=1` — reveals the local login form ("Recovery mode" banner) regardless of `localAuthRestriction`; server-side restriction still enforced
- `hasLocalPassword` user-schema primitive (default `true`) — external-auth plugins set `false` at JIT-creation time; `changePassword()` skips `currentPassword` when `false`, resets to `true` on success; settings Security panel shows "Set Password" vs "Change Password" accordingly
- New "Break-Glass Account Runbook" section in `docs/deployment.md` — recovery steps for an SSO outage, including a database-level password reset recipe when no usable local admin account exists
- **Security fix**: `jPulse.string.sanitizeHtml()` (client) now normalizes `tagName` case, closing an XSS bypass via `<script>`/`<iframe>`/`<style>` nested inside `<svg>`/MathML
- Bug fix: `CommonUtils.sanitizeHtml()` (server) attribute-extraction regex now supports hyphenated attribute names (`stroke-width`, `aria-*`, `data-*`, etc.)

**Files changed**:
- `webapp/controller/auth.js`:
  - Extracted `_completeLoginSession()` (session creation + hooks) from `_completeLogin()` (which now just wraps it and sends JSON) — no behavior change for the AJAX flow
  - New `completeExternalAuth()` static helper (302-based login completion for external-auth plugin callbacks)
  - `localAuthRestriction` enforcement in `login()`'s credentials step (internal auth only)
  - `login()`'s JSON `nextStep` responses now include the step's `page` field
- `webapp/utils/hook-manager.js` — register `onAuthGetLoginProviders` hook definition
- `webapp/utils/bootstrap.js` — new exported `checkLocalAuthRestrictionSafety()` (Step 7.5), called from `bootstrap()`
- `webapp/model/user.js` — `hasLocalPassword: { type: 'boolean', default: true }` added to `baseSchema`
- `webapp/controller/user.js` — `changePassword()`: fetch user first, skip `currentPassword` verification when `hasLocalPassword === false`, set `hasLocalPassword: true` on success
- `webapp/controller/handlebar.js` — `_buildInternalContext()`: collect `authProviders` from `onAuthGetLoginProviders` (guarded by path + `hasHandlers()`)
- `webapp/view/auth/login.shtml` — dynamic provider buttons from `authProviders`; hide/show local form based on `localAuthRestriction` + `?localFallback=1`; "Recovery mode" banner; "Restricted" notice
- `webapp/view/user/settings.tmpl` — Security panel: "Set Password" vs "Change Password" heading/note, `currentPassword` field hidden when `hasLocalPassword === false`
- `webapp/app.conf` — `controller.auth.localAuthRestriction: 'none'` (default)
- `webapp/translations/en.conf`, `webapp/translations/de.conf` — new strings for restriction messages, recovery mode banner, restricted notice, and Set/Change Password labels
- `webapp/tests/unit/controller/auth-controller.test.js` — `completeExternalAuth()` (next-step redirect with/without `page`, final redirect, default redirect target) and `localAuthRestriction` enforcement (admins-only, disabled, none, absent config, external-auth bypass)
- `webapp/tests/unit/utils/hook-manager.test.js` — `onAuthGetLoginProviders` registration, accumulation, `hasHandlers()`
- `webapp/tests/unit/utils/bootstrap.test.js` — new: `checkLocalAuthRestrictionSafety()` standalone unit tests
- `webapp/tests/unit/controller/handlebar-auth-providers.test.js` — new: `authProviders` context injection (login-page-only, empty by default, sorted by `order`)
- `webapp/tests/unit/user/user-change-password.test.js` — new: `changePassword()` hasLocalPassword branching
- `webapp/tests/unit/user/user-has-local-password-schema.test.js` — new: `baseSchema.hasLocalPassword` declaration and `applyDefaults()` behavior
- `webapp/utils/common.js` — `sanitizeHtml()` attribute regex: `\w+` → `[\w-]+` (hyphenated attribute names)
- `webapp/view/jpulse-common.js` — `jPulse.string.sanitizeHtml()`: uppercase `node.tagName` before dangerous-tag/allowlist comparison (SVG/MathML security fix)
- `webapp/tests/unit/utils/common-utils-sanitize.test.js` — hyphenated attribute allow/strip regression tests
- `webapp/tests/unit/utils/jpulse-common.test.js` — new `jPulse.string.sanitizeHtml` describe block: dangerous-tag stripping, event-handler/URL stripping, SVG passthrough, and the `<svg><script>`/`<iframe>`/`<style>` bypass regression (non-strict and strict modes)

**Documentation**:
- `docs/plugins/plugin-hooks.md` — document `onAuthGetLoginProviders` (context, provider shape, example), `completeExternalAuth()` usage from a plugin callback, the `page` field on `onAuthGetSteps` step objects, and `localAuthRestriction`/`hasLocalPassword`
- `docs/deployment.md` — new "Break-Glass Account Runbook" section (scenario, built-in safety net, recovery steps including a DB-level password reset recipe, preventive practices)
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.7.1 / W-195
- `docs/CHANGELOG.md` — this section
- `docs/dev/work-items.md` — W-195 status, objective/rationale/features/deliverables

**Release**:
- Work Item: W-195
- Version: v1.7.1
- Release Date: 2026-07-26

________________________________________________
## v1.7.0, W-194, 2026-07-23

**Commit:** `W-194, v1.7.0: plugins: add custom renderer field type in plugin.json config schema`

**Objective**: Provide a universal escape hatch for plugin config fields that don't fit the flat `plugin.json` schema — lists of objects, nested structures, bespoke widgets (e.g. an OAuth provider list, LDAP attribute mappings, theme color pickers, notification recipient rules) — so each plugin doesn't have to build its own admin page just to manage one non-flat field.

**Summary**: New field type `type: "custom"` in the plugin config schema. The plugin declares `renderer: "namespace.functionName"`, a dotted name resolved against `window.jPulse.plugins.*` (or a name registered via `jPulse.schemaForm.register()`). The schema-driven config form renders a mount-point `<div>` plus a hidden JSON proxy input for the field, then — once the form is in the DOM — resolves and invokes the renderer exactly once with a context object: `{ container, value, onChange, schema, config, disabled }`. The renderer owns all UI, interaction, and validation inside `container`, and reports changes via `onChange(newValue)`; the framework treats the value as opaque JSON, JSON-stringifying it into the hidden field for `getFormData`/save and JSON-parsing it back into `value` on the next render. Values persist through the existing `PUT /api/1/plugin/:name/config` endpoint into `pluginConfigs.config.{fieldId}` — no per-plugin schema or separate collection required. The `hello-world` plugin ships a small demo renderer (`renderLinkList`, a mini list editor of label/URL pairs) as a working reference implementation.

Two bugs were found and fixed during manual end-to-end testing (both covered by new regression tests): **(1)** the renderer-resolution path only resolved dotted `renderer` names against bare `window.*`, but the documented contract (and the `hello-world` demo itself) requires resolution against `window.jPulse.plugins.*` — the field's label/container/help text still rendered, but the widget stayed empty with a console warning; fixed with a dedicated `jPulse.schemaForm._resolveCustomRenderer()` that tries `jPulse.plugins.<name>` first, then falls back to the existing registry/bare-`window` `resolve()`. **(2)** `jPulse.schemaForm.pluginSchemaToBlocks()` skipped any field with no `id` before adding it to the tab's block, silently dropping every `type: "help"`/`type: "separator"` field in a multi-tab `plugin.json` (pre-existing, unrelated to this work item but found while testing it) — fixed by assigning a synthetic key (`__field<N>`) to id-less fields so they still reach the block and render; `_walkSchemaFields` already excludes `help`/`separator`/`button` inputTypes from its `'data'`-context walk, so this only affects rendering, never `getFormData`/`setFormData`/save.

**Key features**:
- New field type `type: "custom"` in plugin config schema, with a required `renderer` string
- Renderer resolved against `window.jPulse.plugins.*` (documented convention) or the `jPulse.schemaForm` registry
- Framework renders a mount point + hidden JSON proxy field; invokes the renderer once with the full context object after the form is in the DOM
- Renderer owns all UI/interaction/validation; framework treats the value as opaque JSON
- Values persist through the standard plugin config save path — no new endpoint or collection
- `hello-world` plugin demo: `renderLinkList` mini list editor (label + URL pairs, add/remove)
- Bug fix: `renderer` names now resolve against `window.jPulse.plugins.*` as documented
- Bug fix: `help`/`separator` fields with no `id` no longer silently dropped from multi-tab plugin config schemas

**Files changed**:
- `webapp/view/jpulse-common.js`:
  - `jPulse.schemaForm._normalizePluginFieldDef` — normalize `type: "custom"` → `{ type: 'custom', inputType: 'custom' }`
  - `jPulse.UI.tabs._renderSchemaBlockFields` — render mount-point container + hidden JSON proxy input for `inputType === 'custom'`
  - `jPulse.UI.input.setFormData` / `getFormData` — JSON stringify/parse the opaque value through the hidden proxy field
  - `jPulse.UI.tabs._runSchemaPostRender` — resolve and invoke the renderer with `{ container, value, onChange, schema, config, disabled }`
  - `jPulse.schemaForm._resolveCustomRenderer` — new: resolve `renderer` strings against `jPulse.plugins.*` first, falling back to the registry/bare-`window` `resolve()`
  - `jPulse.schemaForm.pluginSchemaToBlocks` — assign synthetic keys to id-less (help/separator) fields so they aren't dropped
- `webapp/utils/plugin-manager.js` — `validatePluginJson`: require a `renderer` string for `type: "custom"` fields
- `webapp/model/plugin.js` — `validateConfig`: skip type/pattern validation for `type: "custom"` fields
- `plugins/hello-world/plugin.json` — `quickLinks` demo field (`type: "custom"`, `renderer: "helloWorld.renderLinkList"`) + intro `help` block
- `plugins/hello-world/webapp/view/jpulse-common.js` — `helloWorld.renderLinkList` demo renderer
- `plugins/hello-world/webapp/view/jpulse-common.css` — styles for the demo list editor (`.plg-link-*`)
- `webapp/tests/unit/utils/plugin-config-renderer.test.js`, `webapp/tests/unit/utils/jpulse-schema-form-pipeline.test.js`, `webapp/tests/unit/model/plugin.test.js` — normalization, render/save round-trip, post-render renderer invocation, help/separator field survival, backend validation coverage

**Documentation**:
- `docs/plugins/creating-plugins.md` — new "Custom Field Renderers" section documenting the `renderer` contract and context object
- `docs/plugins/plugin-api-reference.md` — document `type: "custom"` and the renderer context contract
- `docs/jpulse-ui-reference.md` — add `custom` to the supported schema `inputType` list and the legacy `type` → unified `(type, inputType)` normalization table; note synthetic keys for id-less help/separator fields
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.7.0 / W-194
- `docs/CHANGELOG.md` — this section
- `docs/dev/work-items.md` — W-194 objective/rationale/features/bug fixes/deliverables/manual test steps

**Release**:
- Work Item: W-194
- Version: v1.7.0
- Release Date: 2026-07-23

________________________________________________
## v1.6.50, W-193, 2026-07-07

**Commit:** `W-193, v1.6.50: deployment: pm2 reload unnecessarily slow due to missing process.send('ready')`

**Objective**: Make `pm2 reload` cut over to a new cluster worker within milliseconds of it actually being ready, instead of stalling for the full `listen_timeout` fallback, and make the generated `ecosystem.prod.config.cjs`'s `wait_ready: true` setting behave as documented.

**Summary**: The generated production PM2 config (`templates/deploy/ecosystem.prod.config.cjs`) sets `wait_ready: true`, which tells PM2 to disable its automatic "port is listening" readiness detection (available in `cluster` exec mode) and instead wait for the app to explicitly call `process.send('ready')` over the PM2 IPC channel. `webapp/app.js` never sent that signal — it only called `app.listen()` and initialized the WebSocket server — so PM2 had no way to know a worker was actually ready and fell back to a blind wait bounded by `listen_timeout` before killing the old worker during a rolling reload. Observed impact in production (bubblemap.net, 2026-07-07): each replaced instance was demonstrably ready (HTTP server bound, `🎉 App initialization complete!` logged) in about 1 second, but PM2 didn't kill the corresponding old worker until roughly 58 seconds later — the same gap repeated once per cluster instance, so a 3-instance `pm2 reload` wasted well over a minute of pure, avoidable waiting. **Fix:** `webapp/app.js` now sends `process.send('ready')` once startup is fully complete (HTTP server bound *and* WebSocket server initialized), guarded with `typeof process.send === 'function'` so it's a no-op when not running under PM2 / no IPC channel is present (local `npm start`, `npm run dev`, tests). No template change needed — `wait_ready: true` is kept since the framework now actually sends the signal it depends on.

**Key features**:
- **Instant rolling-reload cutover** — PM2 kills the old worker within a second or two of the new one being ready, instead of after the `listen_timeout`-bounded stall.
- **Guarded, no-op outside PM2** — `typeof process.send === 'function'` check keeps local dev and tests unaffected.
- **`wait_ready: true` now behaves as documented** — no template changes required.

**Files changed**:
- `webapp/app.js` — after `await WebSocketController.initialize(server, sessionMiddleware);` in `startApp()`, added a guarded `process.send('ready')` call

**Documentation**:
- `docs/deployment.md` — note on fast rolling-reload cutover via `process.send('ready')` under Process Management
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.6.50 / W-193
- `docs/CHANGELOG.md` — this section
- `docs/dev/work-items.md` — W-193 objectives/root cause/features/deliverables

**Release**:
- Work Item: W-193
- Version: v1.6.50
- Release Date: 2026-07-07

________________________________________________
## v1.6.49, W-192, 2026-06-28

**Commit:** `W-192, v1.6.49: schema form fieldGrid: auto-appended rows start with blank select (no column default leak)`

**Objective**: Make auto-appended `fieldGrid` rows visually consistent with the server-rendered empty rows — an otherwise-empty trailing row's `select` cell must start **blank**, not pre-filled with the column `default` — so a default never leaks in as apparent data on rows the user never touched.

**Summary**: Empty `fieldGrid` rows are created by two code paths that disagreed on how `select` cells start out. Initial / server-rendered empty rows are blanked by the `initAll` init pass (`cell.value = ''`, forcing `<select>` to `selectedIndex = -1`). Auto-appended rows (created when the user types and the grid grows by `emptyRows`) are built by the client-side `buildRow()` helper, which pre-selected the column's `default` option and was never run through that blanking pass. Visible symptom: with `emptyRows: 2`, after entering data in the first row, the first trailing empty row (server-rendered) showed a blank dropdown while the second (auto-appended) showed the column default — inconsistent. **Fix:** `buildRow()`'s `select` branch now drops the per-option `default` `selected` flag and explicitly blanks the control (`cell.value = ''`) after appending options, matching the server-rendered empty rows. Low-risk: empty rows are skipped by `serializeRows()`, so a blank trailing `select` is never serialized; columns whose options include a `{ value: '' }` entry are unaffected. Server-rendered HTML output is unchanged (`_renderSchemaBlockFields` still pre-selects `col.default` on initial rows before `initAll` blanks the empty ones); only client-side auto-appended rows change.

**Key features**:
- **Consistent empty rows** — auto-appended `select` cells start blank like the server-rendered ones.
- **No default leakage** — a column `default` no longer appears as data on untouched rows.
- **Single fix covers all consumers** — gridPivot, gridSmooth, gridModify, gridToTable, etc.
- **+1 unit test** — asserts an auto-appended row's `select` has `selectedIndex === -1` / `value === ''` (42 tests total).

**Files changed**:
- `webapp/view/jpulse-common.js` — `initAll` → `buildRow()` `select` branch: removed `o.selected = true` default pre-selection from the options loop; added `cell.value = ''` after the loop with an explanatory comment
- `webapp/tests/unit/utils/jpulse-ui-input-fieldgrid.test.js` — new test in the `initAll — adjustRows` group: "auto-appended row select starts blank (no column default leaks in)"

**Documentation**:
- `docs/jpulse-ui-reference.md` — fieldGrid: clarify that empty/trailing rows render a blank `select` (default does not pre-fill otherwise-empty rows)
- `docs/front-end-development.md` — fieldGrid: note empty rows start with a blank `select`
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.6.49 / W-192
- `docs/CHANGELOG.md` — this section
- `docs/dev/work-items.md` — W-192 objectives/root cause/features/deliverables

**Release**:
- Work Item: W-192
- Version: v1.6.49
- Release Date: 2026-06-28

________________________________________________
## v1.6.48, W-191, 2026-05-23

**Commit:** `W-191, v1.6.48: schema form: fieldGrid input type — dynamic typed-column grid`

**Objective**: Add a schema-form `inputType` for structured multi-row grids — filter rules, column mappings, pipeline options — without hand-rolling table HTML or custom save/load glue. Value is a JSON array of row objects; the UI grows and shrinks organically as the admin types.

**Summary**: New **`inputType: 'fieldGrid'`** renders a full-width `.jp-field-grid` table with configurable typed columns (`text`, `number`, `select`, `checkbox`). One hidden `<input class="jp-edit-field" data-field-grid>` holds the serialized JSON; cell inputs are pure UI. `initAll` parses saved data, maintains `emptyRows` (default 2) trailing empty rows, caps at `maxRows` (default 16), filters empty rows on serialize, and dispatches bubbling `change`. `setFormData` JSON-stringifies array values (with `maxRows` slice); `getFormData` parses back to `[]` on error. Column definitions stored on `<table data-columns="…">` with `"` escaped as `&quot;` so dynamic row creation works in JSDOM and browsers. Native controls only inside cells (no nested jpSelect/jpCombo).

**Key features**:
- **`fieldGrid` schema field** — `columns[]`, `emptyRows`, `maxRows`, optional `help`.
- **Organic row growth/shrinkage** — no Add/Delete buttons; empty rows never persisted.
- **Hidden proxy pattern** — compatible with existing `setFormData`, `getFormData`, `getAllValues`, `initAll`.
- **41 unit tests** — render, init, adjustRows, serializeRows, setFormData/getFormData round-trip.

**Files changed**:
- `webapp/view/jpulse-common.js` — `_renderSchemaBlockFields` fieldGrid case; `initAll` `input[data-field-grid]` handler; `setFormData`/`getFormData` array↔JSON conversion
- `webapp/view/jpulse-common.css` — `.jp-field-grid-wrap`, `.jp-field-grid` layout rules
- `webapp/tests/unit/utils/jpulse-ui-input-fieldgrid.test.js` — new (41 tests)

**Documentation**:
- `docs/jpulse-ui-reference.md` — fieldGrid section, inputType table row, setFormData/getFormData notes, initAll
- `docs/front-end-development.md` — fieldGrid subsection under schema-driven config forms
- `docs/genai-instructions.md` — fieldGrid in schema-form inputType list
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.6.48 / W-191
- `docs/CHANGELOG.md` — this section
- `docs/dev/work-items.md` — W-191 objectives/features/deliverables

**Release**:
- Work Item: W-191
- Version: v1.6.48
- Release Date: 2026-05-23

________________________________________________
## v1.6.47, W-190, 2026-05-06

**Commit:** `W-190, v1.6.47: deployment: nginx sample — dedicated /assets/ rate-limit zone & docs (avoid 429 / MIME pitfalls)`

**Objective**: Give `/assets/` (proxied to Node, unlike `/static/` served by nginx disk `alias`) its own nginx rate-limit class so parallel legitimate asset requests do not exhaust the `general` zone (**30 r/s**, burst 50) and return HTTP **429**. Document correct `proxy_pass` shape and multi-vhost `limit_req_zone` hygiene.

**Summary**: Add `limit_req_zone $binary_remote_addr zone=assets:10m rate=150r/s` and insert `location ^~ /assets/` **before** `location /` with `limit_req zone=assets burst=200 nodelay`, `limit_req_status 429`, and the same Upgrade/Connection/forwarded headers and timeouts as `location /`. Use `proxy_pass http://%UPSTREAM_NAME%;` with **no** URI suffix after the upstream name so the full `/assets/...` path reaches the app (a trailing slash on `proxy_pass` would strip the prefix and cause 404 / wrong `Content-Type`). Comments note shared-include deployments: each zone is defined once at `http` level; site-specific files only reference zones via `limit_req` inside `location` blocks.

**Key features**:
- Dedicated **`assets`** rate-limit zone at **150 r/s** with **burst 200** for `/assets/`.
- **`location ^~ /assets/`** precedence before catch-all `/`.
- Template comments: **`proxy_pass`** trailing-slash pitfall; **duplicate `limit_req_zone`** pitfall for multi-vhost.

**Files changed**:
- `templates/deploy/nginx.prod.conf` — zones comment; `assets` zone; `location ^~ /assets/` block
- `docs/security-and-auth.md` — Rate Limiting snippet (`assets` zone + location); canonical pointer; production checklist bullet on `/assets/` vs general limits
- `docs/deployment.md` — Static file troubleshooting: 429 on `/assets/` / assets zone note

**Documentation**:
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.6.47 / W-190
- `docs/CHANGELOG.md` — this section
- `docs/dev/work-items.md` — W-190 objectives/features/deliverables

**Release**:
- Work Item: W-190
- Version: v1.6.47
- Release Date: 2026-05-06

________________________________________________
## v1.6.46, W-189, 2026-05-04

**Commit:** `W-189, v1.6.46: jPulse.UI: schema-form generator, async loadOptions, onInit lifecycle hook, showWhen conditional visibility, jpSelect/jpCombo input types; plugin-config consolidation`

**Objective**: Make the schema-form generator (`jPulse.UI.tabs.renderTabsAndPanelsFromSchema` + `_renderSchemaBlockFields`) the single source of truth for dynamic forms across `/admin/config.shtml` and `/admin/plugin-config.shtml`. Expose `jpSelect` / `jpCombo` widgets as schema `inputType`s, add a declarative async option loader (`loadOptions`), a generic lifecycle hook (`onInit`), and a first-class conditional-visibility attribute (`showWhen`). Consolidate the previously-separate plugin-config renderer onto the unified surface.

**Summary**: New `jPulse.schemaForm` namespace exposes a handler registry (`register` / `unregister` / `resolve`) that lets `plugin.json` (which can't carry functions) reference loadOptions / onInit handlers by name. The unified renderer gains nine new `inputType` cases (`jpSelect`, `jpCombo`, `radio`, `checkboxGroup`, `help`, `separator`, `email`, `url`, `tel`, plus `multiselect` as an alias rewritten internally to `jpSelect` + `multiple`) and reads flat widget-tuning keys (`search`, `searchPlaceholder`, `selectAll`, `allowCustom`, `multiple`) directly from the field def — no nested `widgetOptions` wrapper, matching the existing `slider` precedent (`min` / `max` / `step` / `default` / `suffix` are flat). `loadOptions` and `onInit` accept either a function (JS schemas) or a registry-name string (`plugin.json`), resolved via `jPulse.schemaForm._resolveHandler`. The post-render pipeline runs `loadOptions → option swap (or error state) → onInit → widget init` per field, in parallel via `Promise.allSettled`; the returned tabs handle now exposes a `ready` Promise that resolves after every deferred field settles. `showWhen` accepts `equals` / `notEquals` (scalar or array) leaves and `all` / `any` compounds; the framework wires up delegated `change` + `input` listeners on the form root, toggles `.jp-schema-field-hidden`, and removes/restores the `required` attribute via `data-jp-required-cache` so HTML5 validation auto-skips hidden fields. `pluginSchemaToBlocks` adapter normalizes legacy plugin.json `type` keys to the unified `(type, inputType)` pair via a documented table; the `flattenBlockValues` inverse flattens block-keyed save data back to plugin's flat shape.

**Key features**:
- **`jPulse.schemaForm` namespace** — `register` / `unregister` / `resolve` (handler registry); `applyOptions` / `setLoading` / `setError` (render helpers); `evalShowWhen` / `setupShowWhen` (conditional visibility); `runPostRender` (public alias for the post-render pipeline); `pluginSchemaToBlocks` / `flattenBlockValues` (plugin.json adapter).
- **New `inputType` cases** — `jpSelect`, `jpCombo`, `radio`, `checkboxGroup`, `help`, `separator`, `email`, `url`, `tel` (+ `multiselect` alias rewritten to `jpSelect`+`multiple`). Existing `text` / `password` / `number` / `slider` / `select` / `textarea` / `tagInput` / `checkbox` / `button` unchanged.
- **Flat widget tuning keys** — `search`, `searchPlaceholder`, `selectAll`, `allowCustom`, `multiple` live as top-level keys on the field def (no `widgetOptions` wrapper). Emitted on the rendered `<select>` as `data-jp-search` / `data-jp-search-placeholder` / `data-jp-select-all` / `data-jp-allow-custom`. `initAll` reads them via `_widgetOptionsFromDataAttrs(el)`.
- **Async `loadOptions(ctx)`** — function or registry-name string; while pending wrapper has `.jp-form-input-loading` (spinner); rejection sets `.jp-schema-field-error` with inline message and original options remain as fallback.
- **Generic `onInit(ctx)`** — runs after `loadOptions` settles and before widget init; mutate `ctx.widgetOptions` (passed to `jpSelect.init` / `jpCombo.init`) for advanced widget callbacks (`onOptionPreview`, `onCustomValue`, etc.) not exposed as flat keys.
- **`ready` Promise** — `renderTabsAndPanelsFromSchema(...)` handle now has a `.ready` Promise that resolves after every deferred field has been processed and `setupShowWhen` has run.
- **Declarative `showWhen`** — `{ field, equals/notEquals, all/any }`; bare field paths resolve to the current block, dotted paths are taken as-is; cross-block references work both ways. Hidden fields preserve their value (predictable HTML-form behavior); HTML5 `required` is auto-skipped (cached on `data-jp-required-cache`); widget instance preserved (no teardown).
- **Plugin-config consolidation** — `webapp/view/admin/plugin-config.shtml` rewritten to use `pluginSchemaToBlocks` + the unified renderer; the previous custom field-renderer (`renderField` / `renderTextInput` / `renderSelect` / etc., ~200 lines) deleted. Single-tab plugins still render flat (no tabs UI); multi-tab plugins go through `renderTabsAndPanelsFromSchema`.
- **`pluginSchemaToBlocks` normalization table** — legacy plugin.json `type` → unified `(type, inputType)`: text/password/email/url/tel/textarea/select/radio/jpSelect/jpCombo → `string` + `inputType=<same>`; number → `number`; slider → `number`+`inputType:slider`; boolean/checkbox → `boolean`; multiselect → `array`+`inputType:multiselect`; checkbox-group → `array`+`inputType:checkboxGroup`; tagInput → `array`+`inputType:tagInput`; help/separator → `inputType:<same>`; hidden → skipped.
- **`required` attribute support** — renderer emits HTML5 `required` for text/select/textarea/number inputs and the first radio in a group when `fieldDef.required === true`; auto-skipped for hidden fields (see `showWhen`).
- **`radio` and `checkboxGroup` setAllValues/getAllValues** — `setAllValues` checks/unchecks the right inputs by `name` (radio: scalar value; checkboxGroup: array value); `getAllValues` reads radio's checked input value, checkboxGroup's array of checked values.
- **CSS additions** — `.jp-form-input-loading` (spinner via `::after` + `@keyframes jp-schema-field-spin`); `.jp-schema-field-error` (red border via `--jp-theme-color-danger`); `.jp-schema-field-error-msg`; `.jp-schema-field-hidden` (`display: none`); `.jp-form-radio-group` (+ `-horizontal` modifier); `.jp-form-checkbox-group`. All colors via `--jp-theme-*` variables.
- **`type` vs `inputType` clarification** — orthogonal: `type` for value coercion (`getFormData`), `inputType` for rendering (`_renderSchemaBlockFields`); both keys explicit in JS schemas; plugin.json's single-`type` style normalized via the adapter.
- **Polish & regression fixes (same release)** — `inputType: 'help'` renders with `.jp-schema-help` instead of `.jp-alert` (toast positioning) for correct inline layout. After tab `register()` moves panels, `_runSchemaPostRender` scans the tab root (`rootEl`) so deferred `loadOptions` fields are found and loading clears. `_runSchemaPostRender` yields one microtask then runs `setupShowWhen` before awaiting `loadOptions`, removing a visible flash for initially hidden fields. `enum` / `options` arrays whose items are `{ value, label }` objects map correctly (no `[object Object]` labels). `getFormData` / `setFormData` skip display-only `help`, `separator`, and `button` paths. **jpCombo**: text input `click` opens the dropdown; `openDropdown` keeps focus on the text input (dialog focus-trap compatibility); modal `_trapFocus` bypass / Tab extension includes jpCombo portal; option commit uses `mousedown`; `focusout` ignores `relatedTarget === null` for portaled options; arrow button `mousedown` prevents focus for ARIA. **Plugin-config** `saveConfiguration()` calls `form.reportValidity()` before `getFormData`. **Example**: `webapp/view/jpulse-examples/ui-widgets.shtml` custom dialog demonstrates schema tabs, `loadOptions`, `showWhen`, `reportValidity`, and `flattenBlockValues`.
- **Tests** — extended `jpulse-ui-tabs-schema.test.js` with `_resolveInputType` (multiselect alias, type inference), `_buildSelectOptionsHtml` (scalar/array selection), `_resolveShowWhenPaths` (path resolution + compound recursion), and one branch per new inputType + flat tuning keys + `loadOptions` defer + `showWhen` JSON emission + `required` attr. New `jpulse-schema-form.test.js` covers the registry, `evalShowWhen` (equals scalar/array, notEquals, all/any, missing field), `_collectShowWhenDeps`, `setupShowWhen` integration (initial visibility, change-event re-eval, required-attr toggle, idempotent re-call), and helper API. New `jpulse-schema-form-pipeline.test.js` exercises `_runSchemaPostRender` end-to-end in JSDOM (`loadOptions`, `onInit`, `ready`, `showWhen`, tab-root regression). New `plugin-config-renderer.test.js` covers the normalization table (one row per legacy type), tab grouping, default values, `type:hidden` skip, tab-label-to-block-key normalization, `flattenBlockValues`, and a render→setFormData→getFormData→flatten round-trip. New `plugin-config-view.test.js` asserts `reportValidity` before save. `jpcombo.test.js` updated for defer-init filter, `mousedown` selection, and relatedTarget guard. Full unit suite: **86 suites, 2359 tests passing** (at release prep).

**Files changed**:
- `webapp/view/jpulse-common.js` — new `jPulse.schemaForm` namespace; `_renderSchemaBlockFields` refactor (helpers + new inputTypes + flat tuning keys + data-jp-* emission); `renderTabsAndPanelsFromSchema` post-render pipeline + `ready` Promise; `setAllValues` / `getAllValues` radio + checkboxGroup support; `initAll` `:not([data-jp-defer-init])` filter; `required` attr emission; jpCombo + dialog focus-trap fixes; display-only field walk for form data
- `webapp/view/jpulse-common.css` — schema-form loading / error / hidden / radio-group / checkbox-group / `.jp-schema-help` styles
- `webapp/view/admin/plugin-config.shtml` — rewritten to use `pluginSchemaToBlocks` + unified renderer; `reportValidity` before save; ~250 lines of bespoke field-rendering code deleted
- `webapp/view/jpulse-examples/ui-widgets.shtml` — schema-driven custom dialog example (W-189)
- `webapp/tests/unit/utils/jpulse-ui-tabs-schema.test.js` — extended with W-189 cases (renderer + helpers)
- `webapp/tests/unit/utils/jpulse-schema-form.test.js` — new (registry + showWhen runtime + helper API)
- `webapp/tests/unit/utils/jpulse-schema-form-pipeline.test.js` — new (post-render pipeline + tab-root + display-only fields)
- `webapp/tests/unit/utils/plugin-config-renderer.test.js` — new (adapter + normalization table + integration round-trip)
- `webapp/tests/unit/view/plugin-config-view.test.js` — new (`reportValidity` before `getFormData`)
- `webapp/tests/unit/controller/jpcombo.test.js` — updated for `:not([data-jp-defer-init])`, `mousedown` behavior, `relatedTarget` guard

**Documentation**:
- `docs/jpulse-ui-reference.md` — new "Schema-Driven Form Generator (W-189)" section: type vs inputType callout, full inputType table (including `.jp-schema-help` for `help`), flat widget tuning keys table, `loadOptions` / `onInit` lifecycle (function and string forms), `ctx` shape, `showWhen` (operators, paths, hidden-field behavior), `jPulse.schemaForm.*` API surface, plugin.json normalization table
- `docs/front-end-development.md` — extended "Schema-driven config forms" section with "Async options & lifecycle", "Conditional visibility", and "Plugin.json schemas" subsections
- `docs/genai-instructions.md` — schema-form authoring rules in Core Directives (use schema-driven flow over hand-rolling, flat tuning keys, loadOptions/onInit/showWhen guidance, type vs inputType)
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.6.46 / W-189
- `docs/CHANGELOG.md` — this section
- `webapp/view/jpulse-examples/ui-widgets.shtml` — live + quoted schema-dialog example aligned with W-189 patterns

**Release**:
- Work Item: W-189
- Version: v1.6.46
- Release Date: 2026-05-04

________________________________________________
## v1.6.45, W-188, 2026-04-23

**Commit:** `W-188, v1.6.45: jPulse.UI: fix input.jpCombo blur vs save issue`

**Objective**: jpCombo defers `commitInputValue` by 150ms after the text input `blur` so a list-item `click` in the open dropdown is processed first. A dialog **Save** (or any) button that reads the native `<select>`.value in its **`click`** handler could run before that timeout — showing a stale value.

**Summary**: A **`mousedown`** listener on `document` commits immediately when the pointer goes down **outside** the combo wrap and the portaled dropdown while the text input is still focused. **`mousedown` fires before `blur` and before `click`**, so `el.value` / `getAllValues` is correct by the time Save’s handler runs. The 150ms blur path still exists for other cases; after a successful mousedown commit, `commitInputValue` is a no-op. Site code no longer needs to read the visible text input to avoid a race (e.g. T-070 workarounds).

**Key features**:
- **Synchronous outside commit** — `if (!wrap... && !dropdown... && document.activeElement === textInput) commitInputValue()`.
- **No duplicate `change`** when value already matches after early commit.
- **Tests** — structural test in `jpcombo.test.js` for the mousedown + `commitInputValue` path.

**Files changed**:
- `webapp/view/jpulse-common.js` — jpCombo: `document` `mousedown` listener
- `webapp/tests/unit/controller/jpcombo.test.js` — mousedown synchronous-commit test

**Documentation**:
- `docs/jpulse-ui-reference.md` — jpCombo: mousedown vs blur note (v1.6.45+)
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.6.45 / W-188
- `docs/CHANGELOG.md` — this section

**Release**:
- Work Item: W-188
- Version: v1.6.45
- Release Date: 2026-04-23

________________________________________________
## v1.6.44, W-187, 2026-04-23

**Commit:** `W-187, v1.6.44: jPulse.UI: new input.jpCombo combo-box widget to select and/or edit a value`

**Objective**: Add a new `jPulse.UI.input.jpCombo` widget that enhances a native `<select>` element with combo-box behavior — the user can pick from the dropdown list, pick and then modify, or type a value from scratch. The widget follows the existing jpulse 1:1 enhancement pattern (one widget per native element; the native `<select>` stays in the DOM as value source) and integrates with `setAllValues` / `getAllValues` transparently.

**Summary**: The widget renders an `<input type="text">` (always editable) and a dropdown arrow `<button>` composited as a single field. An **extra-option state machine** keeps `.value` truthful: when the committed value is not in the original `<option>` list, a `[data-jpcombo-extra]` option is added and selected; when the user picks an original list option, the extra option is removed. `setAllValues` detects the `_jpComboSetValue` hook and calls it instead of the plain `el.value = ...` assignment, so a previously saved custom value survives the load/save roundtrip without requiring the caller to pre-populate the option list. The dropdown reuses all `jp-jpselect-dropdown` CSS classes for visual consistency. `initAll` discovers via `select[data-jpcombo]`.

**Key features**:
- **Combo-box editing** — text input always editable; dropdown is a suggestion list, not a gate.
- **Extra-option state machine** — two states, two transitions; `.value` always reflects the actual committed value.
- **`setAllValues` hook** — `_jpComboSetValue` adds the extra option for non-list values before selecting; no silent failures.
- **`allowCustom: false`** — optional strict mode that reverts to the last committed list value on blur/Enter.
- **`onOptionPreview`** — hover/keyboard-navigate callback fills the text input for live preview; `(null, null)` reverts.
- **`onCustomValue`** — callback fired when a non-list value is committed.
- **`search`** — optional search filter in the dropdown, reusing jpSelect search UI.
- **`initAll` discovery** — `select[data-jpcombo]` → `jpCombo.init`, placed after the `jpSelect` discovery block.

**Files changed**:
- `webapp/view/jpulse-common.js` — new `jPulse.UI.input.jpCombo` block; `initAll` discovery; `setAllValues` hook
- `webapp/view/jpulse-common.css` — `.jp-jpcombo-wrap`, `.jp-jpcombo-input`, `.jp-jpcombo-arrow` styles

**Tests**:
- `webapp/tests/unit/controller/jpcombo.test.js` (new) — structural tests covering widget definition, guard conditions, DOM structure, extra-option state machine, setAllValues hook, initAll discovery, dropdown behavior, commitInputValue, onOptionPreview, search, allowCustom, and CSS class presence

**Documentation**:
- `docs/jpulse-ui-reference.md` — new `### jpCombo widget` section (after jpSelect); `setAllValues` description updated; `initAll` description updated; convention note updated
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.6.44 / W-187
- `docs/CHANGELOG.md` — this section

**Release**:
- Work Item: W-187
- Version: v1.6.44
- Release Date: 2026-04-23

________________________________________________
## v1.6.43, W-186, 2026-04-22

**Commit:** `W-186, v1.6.43: WebSocket: fix health-check terminate race (ctx lost in onDisconnect)`

**Objective**: When the server **terminates a WebSocket** because the client **stopped responding to server pings** (pong timeout), the framework must still run **`_onDisconnect`** with the **real connection context** (`ctx`). A premature `namespace.clients.delete(clientId)` right after `ws.terminate()` in `_startHealthChecks` raced the asynchronous `close` event: `_onDisconnect` sometimes read the client as already gone, so **`ctx` was `null`**. That broke application `onDisconnect` behavior (e.g. presence, `user-left` broadcasts) that depends on `ctx.username`, `ctx.params`, and logging with `LogController` context.

**Summary**: The unresponsive-client branch in `_startHealthChecks` now calls `client.ws.terminate()` **only** and returns. **Client map removal** remains **solely in `_onDisconnect`**, which runs on `close` **after** `const client = namespace.clients.get(clientId)` and `ctx` extraction, then deletes the entry. Inline comments document why the delete must not be duplicated in the health-check path.

**Key features**:
- **Correct `ctx` on health-driven disconnect** — `namespace._onDisconnect(conn)` receives the same `conn.ctx` as for normal socket closes.
- **No API change** — public WebSocketController behavior for apps is unchanged except fixing the bad edge case.

**Files changed**:
- `webapp/controller/websocket.js` — health-check unresponsive path: no `namespace.clients.delete` before `close`

**Documentation**:
- `README.md`, `docs/README.md` — Latest Release Highlights — v1.6.43 / W-186
- `docs/CHANGELOG.md` — this section
- `docs/websockets.md` — Connection health: implementation note (v1.6.43+)

**Release**:
- Work Item: W-186
- Version: v1.6.43
- Release Date: 2026-04-22

________________________________________________
## v1.6.42, W-185, 2026-04-21

**Commit:** `W-185, v1.6.42: view: add jPulse.date.formatFromNow(); handlebars: improve {{date.fromNow}} helper`

**Objective**: Let `.js` views embed a whole i18n namespace as one JSON literal (`{{i18n.path.to.subtree}}`), share the same translation strings between server Handlebars helpers and client utilities, and keep relative-time output consistent everywhere.

**Summary**: `i18n.translate()` can return a nested object when the key path resolves to a subtree; `{{name}}` context substitution applies only to string leaves. `i18n.expandI18nHandlebars` / `_expandI18nExpression` serialize non-string translation results with `JSON.stringify` so they embed as valid JavaScript object literals. The `controller.handlebar.date.fromNow` subtree is migrated from `{{value}}` / `{{range}}` to `%VALUE%` / `%RANGE%` in `en.conf` and `de.conf`; helpers substitute after translate. New `thisMoment` key (en/de). `_handleDateFromNow` and `jPulse.date.formatFromNow` share the same rules: long format — if **|Δ| ≤ 1s** → `thisMoment`; if **1s < |Δ| ≤ 5s** → `pastMoment` / `futureMoment`; otherwise → `long.*` units, `separator`, and `pastRange` / `futureRange`; short format — always `short.*` segments with `pastRange` / `futureRange` (sub-second uses `short.second` at 0). `jPulse.date._i18nFromNow` is filled at serve time via `{{i18n.controller.handlebar.date.fromNow}}`. Unit tests cover subtree embedding, Handlebars date helpers, `formatFromNow`, and `isValidKey` prefix matching for subtree audit paths; tests that load raw `jpulse-common.js` strip the unquoted embed token where needed.

**Key Features**:
- **Subtree embedding** — `{{i18n.path.to.subtree}}` → JSON literal; leaf `{{i18n.path.leaf}}` unchanged.
- **Client relative time** — `jPulse.date.formatFromNow(date, nowOrOptions)` with the same output semantics as `{{date.fromNow}}`.
- **Placeholder migration** — `%VALUE%` / `%RANGE%` for values consumed after the main Handlebars pass.
- **Relative-time bands** — Long: “just now” / “moments ago” / “in a moment” vs full units; short: always unit abbreviations including `0s` when needed.

**Files changed** (high level):
- `webapp/utils/i18n.js` — subtree return; stringify on expand; string-only context replace
- `webapp/controller/handlebar.js` — `_handleDateFromNow` refactor
- `webapp/view/jpulse-common.js` — `_i18nFromNow` embed; `formatFromNow`
- `webapp/translations/en.conf`, `webapp/translations/de.conf` — `date.fromNow` keys + `thisMoment`
- `webapp/tests/unit/translations/i18n-variable-content.test.js`, `webapp/tests/unit/controller/handlebar-date-helpers.test.js`, `webapp/tests/unit/utils/jpulse-common.test.js`, `webapp/tests/unit/i18n/utils/key-validator.js`, multiple tests that `vm`‑load `jpulse-common.js`

**Documentation**:
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.6.42 / W-185
- `docs/CHANGELOG.md`: this section
- `docs/handlebars.md` — Subtree Embedding; `{{date.fromNow}}` client mirror and Past vs Future
- `docs/template-reference.md` — Embedding a Translation Subtree
- `docs/front-end-development.md` — Date Utilities / `formatFromNow`
- `docs/api-reference.md` — `/api/1/handlebar/expand` context `i18n` bullet
- `docs/genai-instructions.md` — `formatFromNow` snippet

**Release**:
- Work Item: W-185
- Version: v1.6.42
- Release Date: 2026-04-21

________________________________________________
## v1.6.41, W-184, 2026-04-20

**Commit:** `W-184, v1.6.41: WebSocket client: suppress reconnect loop on a WebSocket close 4403 (access denied)`

**Objective**: Treat WebSocket close code **4403** (access denied) as a **terminal authorization decision**, same as **4401** (session expired): the client must not enter the reconnect-with-backoff loop with the same identity, because retry cannot succeed without re-authentication or a different principal.

**Summary**: In `jPulse.ws` `_createWebSocket`, the `onclose` handler now branches on `event.code === 4401 || event.code === 4403`. Both paths set `shouldReconnect = false`, remove the path from `jPulse.ws._connections`, call `_updateStatus(..., 'auth-required')`, and return (skipping `_scheduleReconnect`). The console warning is generalized to `Auth-terminal close (${event.code})`. Inline comments document auth-terminal codes vs transport/transient codes that still fall through to backoff (e.g. 1000, 1001, 1006, 1011).

**Key Features**:
- **4403 parity with 4401** — `'auth-required'` status and no auto-reconnect for access-denied closes.
- **Unchanged transport recovery** — Normal disconnects and unknown codes still use progressive reconnect backoff.

**Files changed**:
- `webapp/view/jpulse-common.js`: `connection.ws.onclose` auth-terminal branch and comments

**Documentation**:
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.6.41 / W-184
- `docs/CHANGELOG.md`: this section
- `docs/websockets.md`: `onStatusChange` — `'auth-required'` describes 4401 and 4403; session expiry section notes 4403 variant

**Release**:
- Work Item: W-184
- Version: v1.6.41
- Release Date: 2026-04-20

________________________________________________
## v1.6.40, W-183, 2026-04-12

**Commit:** `W-183, v1.6.40: utility: add concat to CommonUtils.deepMerge for layered app.conf`

**Objective**: Let site (and future plugin) configuration **append** to framework **arrays** instead of replacing them entirely, so sites do not have to copy long framework lists (for example `controller.handlebar.contextFilter.alwaysAllow`) that drift on upgrades. Use a single `CommonUtils.deepMerge` implementation when building consolidated config.

**Summary**: A merge directive `{ $concat: [...] }` (exactly one key, array value) appends to the existing array from an earlier layer or starts a new array if the key was absent. Invalid combinations throw at merge time. `webapp/app.js` removes its local `deepMerge` and merges site and `app-secret` layers with `CommonUtils.deepMerge`. Client `jPulse.utils.deepMerge` implements the same `$concat` rules (and keeps `null` as a delete marker). Unit tests cover append, missing key, non-array target, and invalid payload. Documentation: `docs/site-customization.md` (Configuration Merging — `$concat`), `docs/api-reference.md` (`CommonUtils.deepMerge`), `docs/front-end-development.md` (`jPulse.utils.deepMerge`); `site/webapp/app.conf.tmpl` shows an optional `alwaysAllow` / `$concat` example.

**Key Features**:
- **`{ $concat: [...] }`** — Append-only array merge for layered `app.conf`; plain arrays still replace earlier layers.
- **Single merge implementation** — Framework + site + secrets consolidation uses `CommonUtils.deepMerge`.
- **Client parity** — `jPulse.utils.deepMerge` supports `$concat` for the same semantics in views.

**Files changed**:
- `webapp/utils/common.js`: `_isConcatDirective`, `_deepMergeRecursive` `$concat` handling, `deepMerge` JSDoc
- `webapp/app.js`: remove local `deepMerge`; `CommonUtils.deepMerge` for site and secrets
- `webapp/view/jpulse-common.js`: `$concat` in `jPulse.utils.deepMerge`
- `webapp/tests/unit/utils/common-utils.test.js`: `$concat` tests
- `docs/site-customization.md`, `docs/api-reference.md`, `docs/front-end-development.md`: documentation
- `site/webapp/app.conf.tmpl`: optional sample for `alwaysAllow` + `$concat`

**Documentation**:
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.6.40 / W-183
- `docs/CHANGELOG.md`: this section

**Site-level (optional)**: Use `{ $concat: [ 'controller.yourSettings' ] }` under `controller.handlebar.contextFilter.alwaysAllow` to expose site controller config in Handlebars without copying the framework list.

**Note**: `site/webapp/app.conf` must be valid JavaScript (e.g. commas between top-level object properties); a syntax error prevents the site layer from loading and merged arrays will not update.

**Release**:
- Work Item: W-183
- Version: v1.6.40
- Release Date: 2026-04-12

________________________________________________
## v1.6.39, W-182, 2026-04-12

**Commit:** `W-182, v1.6.39: jPulse.UI: fix nested dialog z-index issue with mixed types`

**Objective**: Nested `jPulse.UI.confirmDialog` modals must paint in open order. Previously, z-index was chosen from dialog `type` (`alert` / `info` / `success` vs `confirm`), so a child `confirm` could end up **under** a parent `info` (or similar) because confirms used `_baseZIndex` (~1000) and simple dialogs used `_alertZIndex` (~2000).

**Summary**: When `_dialogStack` already has an open dialog, the new overlay’s z-index is **top overlay’s z-index + 10** (with a safe fallback if parsing fails). The **first** dialog in a stack still uses the existing type-based tiers. **`options.zIndex`** is applied when `!= null`, including **`0`** (replacing `config.zIndex || …` which treated `0` as unset).

**Key Features**:
- **Nested stacking** — Each additional modal sits above the previous, regardless of `type` mix.
- **Explicit z-index** — Callers can still force a layer; `0` is a valid explicit value.

**Files changed**:
- `webapp/view/jpulse-common.js`: `confirmDialog` z-index assignment

**Documentation**:
- `README.md`, `docs/README.md`: Latest Release Highlights — v1.6.39 / W-182
- `docs/jpulse-ui-reference.md`: Dialog Features — stacking and `zIndex` (v1.6.39+)

**Site-level (optional)**: Apps that passed manual `zIndex` only to work around mixed-type nesting may remove those overrides after upgrading.

**Release**:
- Work Item: W-182
- Version: v1.6.39
- Release Date: 2026-04-12

________________________________________________
## v1.6.38, W-181, 2026-04-12

**Commit:** `W-181, v1.6.38: redis: support distributed locks for multi-instance jobs`

**Objective**: Give site and plugin code safe, atomic distributed locks backed by Redis so multi-instance deployments can coordinate background work (for example snapshot or import tasks) without framework-level hacks. Required for BubbleMap T-063 Phase A–style coordination.

**Summary**: `RedisManager.cacheLockAcquire(path, key, instanceId, ttlSeconds)` uses `SET` with `NX` and `EX`; `cacheLockRelease` uses a Lua script so only the owning instance deletes the key. When Redis is unavailable, acquire returns success for single-instance safety and release is a no-op success so try/finally stays balanced. `getMetrics()` adds `stats.cache.locks` (eight counters) with cluster aggregation metadata. Admin System Status splits **Redis Cache** and **Redis Lock** cards; the lock summary shows six counters; instance details show all eight. Documentation in `docs/cache-infrastructure.md` (Distributed locks); `docs/api-reference.md` links server-side callers to that section. Unit tests in `redis-cache.test.js` cover lock paths and Lua `eval`.

**Key Features**:
- **Distributed locks** — `cacheLockAcquire` / `cacheLockRelease` with path/key convention aligned to other cache APIs; TTL auto-releases crashed holders.
- **Owner-safe release** — Lua compares stored value to `instanceId` before `DEL`.
- **Graceful degradation** — Documented behavior when the Redis cache client is down.
- **Metrics** — `stats.cache.locks` counters and dashboard field metadata; contention guidance (`acquireDenied` vs successes).
- **System Status** — Separate lock card and full lock rows in instance metrics.
- **Tests** — Redis cache unit tests extended for locks and `eval`.

**Files changed**:
- `webapp/utils/redis-manager.js`: `cacheLockAcquire`, `cacheLockRelease`, lock stats and metrics aggregation
- `webapp/view/admin/system-status.shtml`: Redis Cache vs Redis Lock cards; lock metric labels in component health
- `webapp/tests/unit/utils/redis-cache.test.js`: distributed lock and metrics tests
- `docs/cache-infrastructure.md`: Distributed locks section (usage, degradation, metrics, admin summary vs instance)
- `docs/api-reference.md`: Server-side Redis methods — distributed locks pointer to cache infrastructure

**Tech debt / deferred**: Optional `cacheLockExtend` (TTL refresh) not implemented; short ticks do not require it.

**Release**:
- Work Item: W-181
- Version: v1.6.38
- Release Date: 2026-04-12

________________________________________________
## v1.6.37, W-180, 2026-04-12

**Commit:** `W-180, v1.6.37: mobile: dialog viewport sizing; plugin settings field grid on narrow screens`

**Objective**: (1) Modal dialogs must not overflow narrow or short viewports: inline `minWidth` / `minHeight` from `confirmDialog` / `_createDialogElement` must not defeat stylesheet `max-width` / media queries. (2) Extension-schema plugin cards in the user settings SPA and admin Manage User must keep sliders and text inputs usable on phones; the fixed two-column label grid (`180px` + `1fr`) left too little width for controls.

**Summary**: `_createDialogElement` applies viewport-aware caps: when `window.innerWidth < 600`, effective `minWidth` is capped to `max(280, vw - 16)` with matching inline `maxWidth` / `width`; when `window.innerHeight < 800`, effective `minHeight` is capped to `max(200, vh - 80)` with inline `maxHeight`. `.jp-dialog` mobile rules use `@media (max-width: 600px)` with `width` / `max-width` `calc(100vw - 16px)`, `min-width: 0`, `margin: 8px`, and 16px horizontal padding in header / content / buttons. User SPA (`user/index.shtml`) and admin user profile (`admin/user-profile.shtml`) add `@media (max-width: 500px)` so `.local-plugin-field-grid` becomes a single column (label row, then full-width control).

**Key Features**:
- **Dialog viewport capping** — Inline dialog dimensions align with small viewports so `min-width` cannot force horizontal overflow.
- **Dialog CSS** — Narrow-screen `.jp-dialog` block aligned to 600px breakpoint and 16px total horizontal inset (8px margin each side).
- **Plugin settings grid** — On viewports ≤500px, label stacks above control; sliders and inputs use full content width.

**Files changed**:
- `webapp/view/jpulse-common.js`: `_createDialogElement` viewport-aware min width/height and inline max dimensions
- `webapp/view/jpulse-common.css`: `.jp-dialog` mobile responsive block
- `webapp/view/user/index.shtml`: `.local-plugin-field-grid` narrow-screen stacking (inline styles)
- `webapp/view/admin/user-profile.shtml`: same `.local-plugin-field-grid` media query
- `docs/jpulse-ui-reference.md`: Dialog Features — mobile viewport bullet

**Site-level (optional)**: After deploy, sites may remove redundant dialog `onOpen` width workarounds where the framework now handles sizing.

**Release**:
- Work Item: W-180
- Version: v1.6.37
- Release Date: 2026-04-12

________________________________________________
## v1.6.36, W-179, 2026-03-25

**Commit:** `W-179, v1.6.36: user API: return data with extend schema defaults; jPulse.UI: modal scroll lock, fix textarea keys, UI widgets dialog demo`

**Objective**: (1) Plugins and sites that call `UserModel.extendSchema()` to add top-level blocks expect `GET /api/1/user` `data` to include schema defaults when Mongo never stored them. (2) Finish modal UX from the W-178 train: native **textarea** line/caret movement inside dialogs, **page scroll lock** while a modal is open, and a **richer Custom Dialog** example for manual testing.

**Summary**: `UserModel.applyExtensionSchemaDefaults()` merges extension defaults on read; `UserController.get` applies after stripping `passwordHash`. Client-side: `_trapFocus` no longer calls `preventDefault` on Arrow/Page keys for `<textarea>` (separate branch from `<input>`); `number`/`range` inputs keep native arrow behavior. First modal on stack applies `_applyDialogBodyScrollLock()` (`html`/`body` overflow hidden, `overscroll-behavior: none`, scrollbar-gap padding); `_closeDialog` releases when the stack is empty. UI Widgets **Custom Dialog** demo uses `confirmDialog` with text field, 3-line textarea, checkbox, and jpSelect with search.

**Key Features**:
- **Extension defaults on GET** — For each top-level key in merged `UserModel.schema` not in `baseSchema`, missing nested values are filled from schema `default` (function defaults supported). Applies with or without `includeSchema`. Stored Mongo values win.
- **Modal textarea keys** — `_trapFocus`: early return for `<textarea>` (non-Tab) so Arrow/Page keys perform native caret and in-field scrolling; `<input>` still uses `preventDefault` on scroll keys except `type="number"` / `type="range"`.
- **Modal background scroll lock** — `_applyDialogBodyScrollLock` / `_releaseDialogBodyScrollLock` on first/last modal in stack so trackpad/wheel/touch does not scroll the page behind the overlay.
- **UI Widgets example** — `jpulse-examples/ui-widgets.shtml`: Custom Dialog button opens a form (intro copy, text, textarea, checkbox, country jpSelect with search), `onOpen` initializes jpSelect then `initAll`; OK summarizes fields in a toast.
- **Tests** — `webapp/tests/unit/user/user-extension-schema-defaults.test.js`: missing block, override, partial merge with nested default.
- **Docs** — `docs/api-reference.md`, `docs/plugins/plugin-api-reference.md`, `docs/jpulse-ui-reference.md` (Dialog Features: background scroll lock; keyboard bullets for textarea vs input).

**Files changed**:
- `webapp/model/user.js`: `_defaultsTreeFromSchema`, `applyExtensionSchemaDefaults`
- `webapp/controller/user.js`: `get` applies extension defaults after removing `passwordHash`
- `webapp/view/jpulse-common.js`: `_dialogBodyScrollLockSnapshot`; `_applyDialogBodyScrollLock` / `_releaseDialogBodyScrollLock`; `_trapFocus` textarea vs input branches
- `webapp/view/jpulse-examples/ui-widgets.shtml`: Custom Dialog form demo, `.local-custom-dialog-form` CSS, source panel snippet
- `webapp/tests/unit/user/user-extension-schema-defaults.test.js`
- `docs/api-reference.md`, `docs/plugins/plugin-api-reference.md`, `docs/jpulse-ui-reference.md`

**Limitation (user API)**: Only **top-level** extension blocks (keys not in `baseSchema`). Fields merged deeper under core objects like `profile` via `deepMerge` are not hydrated by this pass.

**Release**:
- Work Item: W-179
- Version: v1.6.36
- Release Date: 2026-03-25

________________________________________________
## v1.6.35, W-178, 2026-03-24

**Commit:** `W-178, v1.6.35: jPulse.UI.input.tagInput: add tag suggestions dropdown; keyboard support in modal dialogs`

**Objective**: Let site code pass a list of suggestions to a tag input field — the user sees a filtered dropdown as they type, can pick with keyboard or mouse, and no fragile synthetic-event workarounds are needed. As part of the same release, keyboard handling inside modal dialogs was improved so tag suggestions, normal text inputs, and jpSelect dropdowns all behave correctly without site-level patches.

**Summary**: Added `tagInput.setSuggestions()` for live tag auto-complete, and fixed the dialog focus-trap so that input widgets receive keyboard events properly.

**Key Features**:
- **Tag suggestions** — Call `jPulse.UI.input.tagInput.setSuggestions(el, suggestions)` after `initAll()` to attach a suggestion pool. A dropdown appears while the user types (minimum 2 characters, configurable via `data-suggest-min`), filtered to exclude tags already added. ArrowDown always opens the full list; ArrowUp/Down navigate; Enter picks the highlighted item; Escape closes. Clicking a row also adds the tag. Pass `null` or `[]` to remove suggestions and clean up.
- **Modal dialog keyboard fix** — Previously, the dialog's capture-phase handler returned early for `<input>` / `<textarea>` but called `preventDefault` on Arrow/Page keys to stop the page behind the modal from scrolling. That broke native behavior: **`<textarea>`** needs those keys for moving the caret between lines. **Fix:** for `<textarea>`, return without `preventDefault` on those keys. For `<input>`, keep `preventDefault` on scroll keys except `type="number"` / `type="range"` (native spinner). Tag suggestions and jpSelect still receive keys as before.
- **jpSelect keyboard in dialogs** — The same fix extends to jpSelect: the trigger button and open dropdown now receive Enter, Space, and arrow keys correctly. ArrowDown/Up on the trigger opens the list (or moves focus to it). Previously, pressing Enter on a jpSelect trigger would incorrectly click the dialog's default button.
- **CSS** — New `.jp-taginput-suggest-*` classes, all styled with `--jp-theme-*` variables for light/dark theme support.
- **Tests** — Seven new scenarios in `jpulse-ui-input-taginput.test.js` covering filtering, exclusion of existing tags, keyboard navigation, mouse pick, idempotent re-call, and teardown.
- **Docs** — `docs/jpulse-ui-reference.md` updated with `setSuggestions` API, dialog keyboard notes, and jpSelect keyboard guidance.
- **Modal background scroll lock** — While a dialog is open, `jPulse.UI._applyDialogBodyScrollLock()` sets `overflow: hidden` on `html`/`body` and `overscroll-behavior: none` (with scrollbar-width padding on `body` when needed) so the page behind the overlay does not scroll with trackpad/wheel/touch. Released when the dialog stack becomes empty (`_releaseDialogBodyScrollLock` from `_closeDialog`).

**Files changed**:
- `webapp/view/jpulse-common.js`: `tagInput.setSuggestions`; `addTag` extracted and exposed; `_trapFocus` keyboard fix; jpSelect trigger arrow keys; `_applyDialogBodyScrollLock` / `_releaseDialogBodyScrollLock`
- `webapp/view/jpulse-common.css`: tag suggestion dropdown styles
- `webapp/tests/unit/utils/jpulse-ui-input-taginput.test.js`: setSuggestions test suite
- `docs/jpulse-ui-reference.md`: new API docs

**Release**:
- Work Item: W-178
- Version: v1.6.35
- Release Date: 2026-03-24

________________________________________________
## v1.6.34, W-177, 2026-03-23

**Commit:** `W-177, v1.6.34: jPulse.UI.tabs: support SVG in tab icons, for My Settings & admin user profile`

**Objectives**:
- Fix SVG/tab icons broken by previous `escapeHtml(tab.icon)` behavior
- Single field `tab.icon` (trusted HTML); align My Settings and admin user profile with schema `meta.icon`

**FEATURE RELEASE**: **(1) Tab icons as markup:** `jPulse.UI.tabs` (`_createTabStructure`) inserts optional `tab.icon` without HTML-escaping into `<span class="jp-tab-icon jp-tab-icon-html">`, so inline SVG and emoji from server-side schema render correctly; `jp-tab-label` still uses `escapeHtml(tab.label)`. **(2) CSS:** `.jp-tab-icon.jp-tab-icon-html` uses inline-flex; nested `svg` gets `display: block` and `flex-shrink: 0` for alignment with labels. **(3) User settings:** `buildSettingsTabs()` sets `tab.icon` from trimmed `userCard.icon` for each visible core (`coreSchema`) and plugin (`schemaMetadata`) block. **(4) Admin Manage User:** `buildAdminTabs()` sets `tab.icon` from trimmed `adminCard.icon` for core and plugin tabs; plugin tab `label` is only `meta.label` (icon no longer concatenated into the label string). **(5) Documentation:** `docs/jpulse-ui-reference.md` — tab object `icon` described as trusted HTML; Features bullet updated. `docs/plugins/plugin-api-reference.md` — note on tab-bar icon trust boundary.

**Key Changes**:
- `webapp/view/jpulse-common.js`: trusted `tab.icon` in tab row HTML
- `webapp/view/jpulse-common.css`: `.jp-tab-icon.jp-tab-icon-html` + nested `svg` rules
- `webapp/view/user/settings.tmpl`: `buildSettingsTabs()` — optional `tab.icon` from `userCard`
- `webapp/view/admin/user-profile.shtml`: `buildAdminTabs()` — optional `tab.icon` from `adminCard`
- `docs/jpulse-ui-reference.md`: Tab API + Features (trusted `icon`)
- `docs/plugins/plugin-api-reference.md`: Tab icons / trusted HTML note (W-177)


**Release**:
- Work Item: W-177
- Version: v1.6.34
- Release Date: 2026-03-23

________________________________________________
## v1.6.33, W-176, 2026-03-22

**Commit:** `W-176, v1.6.33: WebSocket: public session re-validation helper for write handlers`

**FEATURE RELEASE**: **(1) Public API:** `WebSocketController.revalidateClientSession(namespacePath, clientId)` returns `Promise<boolean>`. Resolves namespace and client from `namespaces` / `clients`; fail-closed (`false`) if missing namespace, client, `client.req`, or `sessionMiddleware`. Otherwise runs the same `sessionMiddleware(fakeReq, fakeRes, next)` pattern as `_startHealthChecks` using `client.req.headers.cookie`; resolves `true` only when `fakeReq.session?.user?.isAuthenticated` is truthy. **(2) Use case:** For `requireAuth` namespaces, `ctx` is fixed at WebSocket upgrade; if the user logs out elsewhere, the TCP connection can remain until the next health-check cycle. Apps that perform **writes** in `onMessage` can opt in by awaiting this helper before mutating state to reject work immediately; read-only / notification traffic need not call it. **(3) Logging:** `LogController.logInfo` on session no longer valid (aligned with health-check expiry style); **no log on success** (avoids noise). Errors in middleware callback wrapped with `logError`. **(4) Documentation:** `docs/websockets.md` — new "Session security (server-side)" (stale `ctx`, existing health-check 4401 behavior, example `onMessage` usage, non-goals). `docs/api-reference.md` — WebSocket Controller API guide blurb and bullet linking to that section. **(5) Tests:** `webapp/tests/unit/controller/websocket.test.js` — `describe('revalidateClientSession (W-176)')` for missing namespace/client, no middleware, authenticated path (assert no success log), unauthenticated path (assert `logInfo`). **Test harness:** `global.LogController` assigned **before** dynamic import of `websocket.js` because the controller captures `global.LogController` at module load.

**Objectives**:
- Close the "stale ctx after logout" window for WebSocket-driven mutations when apps need immediate consistency
- Provide a canonical, DRY helper instead of each site duplicating `fakeReq` / `sessionMiddleware` wiring

**Key Changes**:
- **webapp/controller/websocket.js**: `static revalidateClientSession` after `_onDisconnect`, before `_startHealthChecks`
- **docs/websockets.md**: Session security (server-side) section
- **docs/api-reference.md**: WebSocket section — session re-validation link and W-176 bullet
- **webapp/tests/unit/controller/websocket.test.js**: W-176 tests; `beforeAll` import order for `LogController` mock

**Work Item**: W-176
**Version**: v1.6.33
**Release Date**: 2026-03-22

________________________________________________
## v1.6.32, W-175, 2026-03-21

**Commit:** `W-175, v1.6.32: user admin: UX improvement; data-driven core settings; enforce lowercase usernames`

**FEATURE RELEASE**: **(1) Lowercase usernames:** Signup and user create normalize username (trim + toLowerCase). Validation uses `usernameNorm` with regex `^[a-z0-9_.-]+$`; reserved check uses normalized value. `UserModel.create` normalizes before validate/uniqueness; `findByUsername` normalizes query. Signup form: `text-transform: lowercase` + `oninput` toLowerCase. **(2) Data-driven core settings:** `UserModel.coreDisplaySchema` defines `profile` and `preferences` blocks with per-context `adminCard`/`userCard` metadata and `{{i18n.*}}` labels. GET `/api/1/user?includeSchema=1` returns `schema` (plugin extensions) and `coreSchema`, both passed through `global.i18n.expandI18nDeep`. User settings (`settings.tmpl`) and admin Manage User (`user-profile.shtml`): empty `panel-profile` / `panel-preferences`; `renderCoreSchemaBlock()` builds markup with `data-path`; tab labels from `_meta`; `getAllValues`/`setAllValues` scoped per panel for load/save/revert/dirty baseline (admin: order `loadUser` before language/theme; baseline after `buildAdminTabs`). **(3) Admin/user UX:** Plugin cards use jp-card primary (no gray `.local-plugin-card` background); `renderPluginCard` omits header so tab label is sole title. Checkbox/boolean plugin fields: `isPluginCardCheckboxField` + `jp-checkbox-group` (checkbox first, label next); grid full width for checkbox row. **(4) User settings theme:** Instant theme preview via delegated `change` on `.local-user-profile` when `data-path === 'preferences.theme'`; `revertChanges` restores preview using `querySelector('[data-path="preferences.theme"]')`.

**Objectives**:
- Enforce lowercase usernames at signup and on create; case-insensitive username lookup
- Align Manage User plugin tab panels with User Settings (card styling; no duplicate tab title in panel)
- Drive core profile/preferences UI from schema; consistent checkbox layout; reliable theme preview after schema-driven preferences

**Key Changes**:
- **webapp/controller/user.js**: signup username from `usernameRaw` normalized; `includeSchema` response includes `expandI18nDeep` plugin `schema` + `coreSchema`
- **webapp/model/user.js**: `coreDisplaySchema` static; validate/create/findByUsername lowercase username rules
- **webapp/view/admin/user-profile.shtml**: core panels + `renderCoreSchemaBlock`; `buildAdminTabs` merges coreSchema + Security + plugins; per-panel get/set values; checkbox row CSS; plugin card header removed; load order fix
- **webapp/view/user/settings.tmpl**: same core schema pattern; delegated theme preview; `revertChanges` theme via `data-path`
- **webapp/view/auth/signup.shtml**: username lowercase UI
- **webapp/tests/unit/user/settings-plugin-fields.test.js**: `isPluginCardCheckboxField` helper aligned with views

**Work Item**: W-175
**Version**: v1.6.32
**Release Date**: 2026-03-21

________________________________________________
## v1.6.31, W-174, 2026-03-20

**Commit:** `W-174, v1.6.31: user admin: tab interface; roles from config; security tab; admin search fix`

**FEATURE RELEASE**: User admin (Manage User) page overhaul and related fixes. **(1) Tab interface:** Replaced stacked sections with tabs: Administrative | Personal Information | Preferences | Security | one tab per adminCard.visible plugin block. buildAdminTabs(), renderPluginCards(buildPanels) for plugin panels; adminTabsHandle; jp-page-header with avatar + name + status on right. **(2) Roles from config:** GET /api/1/user/enums?fields=roles returns ConfigModel.getEffectiveRoles() so newly defined roles in Site Config appear in admin; roles picker is single <select multiple> with jpSelect.init(..., { search: true, selectAll: true }); loadRoles() populates options; getRolesFromSelect() for form/save. **(3) Security tab:** Admin can set another user's password (newPassword + confirmPassword, "Set Password" button inside panel); jp-info-box note (override + session caveat); min length from {{appConfig.model.user.passwordPolicy.minLength}} (app.conf alwaysAllow); setAdminPassword() validates and PUT /api/1/user with { password }; controller allows filteredData.password when isAdmin. **(4) Admin user search:** Name and email search work: name wrapped as *term* on client for substring (multiFieldSearch); controller passes { substringEmail: isAdmin } to UserModel.search; model builds email $regex (escaped) when substringEmail, merges via _mergeUserSearchQueryFragment; paginatedSearch gets {} not queryBuildOptions (fix options pollution). users.shtml: serialize from getElementById('searchForm'). **(5) Other:** app.conf alwaysAllow model.user.passwordPolicy.minLength; user-profile jp-container-1000; jpulse-common.js jpSelect scroll listener closes dropdown; user/index.shtml .local-spa-main padding; settings.tmpl class quote fix. en.conf/de.conf: securitySection, securityNote, securityMinHint, newPassword, confirmPassword, setPassword, passwordRequired, passwordMismatch, passwordTooShort, passwordSetSuccess, passwordSetFailed.

**Objectives**:
- Align user admin with user settings UX (tab interface, compact header)
- Roles list always from site config; jp-select multi for roles
- Security tab: admin password override
- Fix admin user search for name and email

**Key Changes**:
- **webapp/app.conf**: alwaysAllow add 'model.user.passwordPolicy.minLength'
- **webapp/controller/user.js**: getEnums roles from ConfigModel.getEffectiveRoles(); update admin filteredData.password; search(req.query, { substringEmail: isAdmin })
- **webapp/model/user.js**: search(queryParams, modelOptions); substringEmail → emailFragment $regex; queryBuildOptions; _mergeUserSearchQueryFragment; paginatedSearch(..., {})
- **webapp/view/admin/user-profile.shtml**: tabs (panel-admin, panel-personal-info, panel-preferences, panel-security, adminPluginPanels, adminTabs); roles select multi + jpSelect; buildAdminTabs() with Security; renderPluginCards(buildPanels); setAdminPassword(); Security panel HTML + i18n
- **webapp/view/admin/users.shtml**: searchUsers formEl getElementById('searchForm'); name *wrap* for substring
- **webapp/translations/en.conf, de.conf**: userProfile Security keys (securitySection, securityNote, securityMinHint, newPassword, confirmPassword, setPassword, passwordRequired, passwordMismatch, passwordTooShort, passwordSetSuccess, passwordSetFailed)
- **webapp/view/jpulse-common.js**: jpSelect scroll listener closes dropdown (passive)
- **webapp/view/user/index.shtml**: .local-spa-main padding-left/right 60px (20px on mobile)
- **webapp/view/user/settings.tmpl**: class="local-user-profile" (quote fix)

**Work Item**: W-174
**Version**: v1.6.31
**Release Date**: 2026-03-20

________________________________________________
## v1.6.30, W-173, 2026-03-10

**Commit:** `W-173, v1.6.30: jPulse.UI confirmDialog onOpen; jpSelect dropdown in modals`

**FEATURE RELEASE**: Framework enhancements for site projects. **(1) confirmDialog onOpen:** The `onOpen(dialog)` callback is now invoked **synchronously** after the dialog element is appended to the DOM and **before** any open animation. Use it to call `jPulse.UI.input.initAll(dialog)` when the dialog `message` contains dynamically injected HTML with jpSelect, slider, or other input widgets — without onOpen, those widgets could not be initialized inside the dialog. **(2) jpSelect in modals:** The jpSelect dropdown panel is always appended to `document.body` and positioned with `position: fixed` via the trigger's `getBoundingClientRect()`, so it appears above modal overlays and is not clipped by `overflow: hidden` on the dialog or other containers. Z-index is set above dialogs. When there is insufficient space below the trigger, the dropdown opens upward (viewport-aware flip). Click-outside close correctly ignores clicks on the dropdown (which is no longer inside the trigger's wrapper). **(3) jpSelect close on focus/mousedown:** Dropdown closes on focus loss (focusout on wrap and dropdown; if focus leaves both, close) and on mousedown outside wrap/dropdown so that dragging the dialog title (or clicking outside) closes the dropdown. **(4) Modal focus trap:** Tab can no longer move focus to the underlying page; focus is trapped inside the dialog and any open jpSelect dropdown. Extended focusable list includes dialog focusables plus focusables from open jpSelect dropdowns (search input, select-all button, list); Tab/Shift+Tab always preventDefault and move within that list (wrap at ends); if focus has escaped, next Tab snaps it back. INPUT/TEXTAREA no longer skip Tab handling so the jpSelect search box is included in the trap. jpSelect wrap stores `_jpSelectDropdown` so the trap can find open dropdowns.

**Key Changes**:
- **webapp/view/jpulse-common.js**: confirmDialog — call `config.onOpen(dialog)` immediately after `document.body.appendChild(overlay)`, before the setTimeout that adds `jp-dialog-show`. jpSelect — append dropdown to `document.body` with class `jp-jpselect-dropdown-portal`; set `wrap._jpSelectDropdown = dropdown`; in openDropdown set position fixed, left/width/top or bottom from getBoundingClientRect(), z-index above dialogs; add viewport flip (open upward when space below < 200px and space above > space below); closeDropdown removes `jp-jpselect-dropdown-open-up`; document click handler closes only when click is outside both wrap and dropdown; focusout on wrap and dropdown with shared closeOnFocusLoss; document mousedown closes dropdown when target outside wrap and dropdown. _trapFocus — Tab branch: build extended focusable list (dialog + open jpSelect dropdown focusables via dialog.querySelectorAll('.jp-jpselect-wrap') and wrap._jpSelectDropdown); always preventDefault on Tab; move focus next/prev in extended list, wrap at ends; if activeElement not in list, focus first or last to snap back; early return for INPUT/TEXTAREA changed to skip only when `e.key !== 'Tab'` so Tab is trapped from search box.
- **webapp/view/jpulse-common.css**: `.jp-jpselect-dropdown-portal` for fixed positioning (left/width/top/bottom set by JS).
- **webapp/tests/unit/utils/jpulse-ui-widgets.test.js**: confirmDialog test that onOpen is called once, synchronously, before overlay has `jp-dialog-show`.
- **webapp/tests/unit/utils/jpulse-ui-input-jpselect.test.js**: init test updated for dropdown in body with `jp-jpselect-dropdown-portal`; tests that reference dropdown/list/search/select-all use `document.querySelector('.jp-jpselect-dropdown')`; new tests: dropdown in document.body when open, dropdown gets `jp-jpselect-dropdown-open-up` when trigger near bottom of viewport.
- **docs/jpulse-ui-reference.md**: confirmDialog `onOpen` description clarified (synchronous, before animation; use for initAll). jpSelect section: note on dropdown placement (body, fixed positioning, works in modals, viewport flip).

**Work Item**: W-173
**Version**: v1.6.30
**Release Date**: 2026-03-10

________________________________________________
## v1.6.29, W-172, 2026-03-09

**Commit:** `W-172, v1.6.29: configuration: separate app.conf and app-secret.conf`

**FEATURE RELEASE**: Split site configuration into committed `app.conf` and gitignored `app-secret.conf` for a better developer experience. **(1) Config split:** `site/webapp/app.conf` is now committed to the repo (no secrets); `site/webapp/app-secret.conf` is gitignored and holds per-environment secrets plus `deployment.mode`. **(2) Three-layer merge chain:** `webapp/app.conf` (framework defaults) → `site/webapp/app.conf` (shared site config) → `site/webapp/app-secret.conf` (per-environment secrets); `webapp/app.js` `shouldRegenerateConfig()` and `generateConsolidatedConfig()` updated accordingly. **(3) Zero-setup dev:** `deployment.mode: 'dev'` and a dev-safe session secret placeholder in the committed `app.conf` mean `npm start` works immediately after cloning, with no `app-secret.conf` required. **(4) Templates:** Unified `templates/webapp/app.conf.tmpl` replaces the separate `app.conf.dev.tmpl` and `app.conf.prod.tmpl`; new `app-secret.conf.dev.tmpl` and `app-secret.conf.prod.tmpl` for `configure.js`. **(5) configure.js:** `createSiteConfiguration()` now generates both `app.conf` and `app-secret.conf` from separate templates. **(6) DB names:** `config-registry.js` adds `DB_NAME_DEV` variable (default `${siteId}-dev`, prompted); `DB_NAME` prompt default updated to `${siteId}-prod`. **(7) Bug fix — `date.add` DST:** `_handleDateAdd()` in Handlebars helper now uses UTC methods (`getUTC*`/`setUTC*`) throughout, preventing a 1-hour offset error when server timezone differs from UTC and date arithmetic crosses a DST boundary. **(8) Bundled slider fix:** `jpulse-common.js` moves `track.focus()` before `e.preventDefault()` in `onPointerDown` (modal dialogs block same-cycle focus after preventDefault); modal keydown handler skips `stopPropagation` when target is inside `.jp-slider-wrap` or is INPUT/TEXTAREA.

**Objectives**:
- Allow `site/webapp/app.conf` to be committed to the repository (no secrets)
- Isolate per-environment secrets (deployment mode, session secret, DB auth, Redis passwords) in gitignored `app-secret.conf`
- Zero-setup `npm start` for local development after cloning

**Key Changes**:
- **.gitignore**: remove `site/webapp/app.conf` (now committed); add `site/webapp/app-secret.conf` (gitignored)
- **webapp/app.js**: `shouldRegenerateConfig()` checks `app-secret.conf` mtime; `generateConsolidatedConfig()` adds Step 4 deep-merge of `app-secret.conf`; appends to `_sources`
- **site/webapp/app.conf** (new committed example): dev-ready framework example config; enables `npm start` immediately after cloning
- **site/webapp/app.conf.tmpl**: dev-safe session secret placeholder; both `deployment.dev` + `deployment.prod` sections; comment pointing to `app-secret.conf.tmpl`
- **site/webapp/app-secret.conf.tmpl** (new): reference template with `deployment.mode`, session secret, DB auth, Redis passwords
- **templates/webapp/app.conf.tmpl** (unified, replaces dev+prod): both deployment sections; `%DB_NAME_DEV%` for dev DB; `mode: 'dev'` as safe default; no secrets
- **templates/webapp/app.conf.dev.tmpl**: deleted (replaced by unified template)
- **templates/webapp/app.conf.prod.tmpl**: deleted (replaced by unified template)
- **templates/webapp/app-secret.conf.dev.tmpl** (new): `mode: 'dev'`, session secret, Redis password
- **templates/webapp/app-secret.conf.prod.tmpl** (new): `mode: 'prod'`, session secret, DB auth, Redis passwords, `cookie.secure: true`
- **bin/config-registry.js**: `DB_NAME_DEV` added (default `${siteId}-dev`); `DB_NAME` prompt default → `${siteId}-prod`
- **bin/configure.js**: `createSiteConfiguration()` generates both `app.conf` and `app-secret.conf`; `checkRootOwnership()` includes `app-secret.conf`
- **site/README.md**: directory structure, Configuration Merging section (three-layer chain), Getting Started updated
- **templates/deploy/README.md**: Configuration Files table updated with committed/gitignored column
- **webapp/controller/handlebar.js**: `_handleDateAdd()` — all `get*`/`set*` → `getUTC*`/`setUTC*` (DST fix)
- **webapp/tests/unit/controller/handlebar-date-helpers.test.js**: "should add months to a date" expected value uses UTC literal
- **webapp/view/jpulse-common.js**: slider `onPointerDown` focus before preventDefault; modal keydown early-return for `.jp-slider-wrap` and INPUT/TEXTAREA

**Work Item**: W-172
**Version**: v1.6.29
**Release Date**: 2026-03-09

________________________________________________
## v1.6.28, W-171, 2026-03-08

**Commit:** `W-171, v1.6.28: user settings: tabs interface instead of stacked cards`

**FEATURE RELEASE**: Complete UX redesign of the user settings page and My Dashboard header. **(1) Settings tabs:** Replaced the vertical card stack with a slick tab interface: Personal Info | Preferences | Security | one tab per schema-extension plugin block (emoji icon + label). Tabs are built once from static HTML panels (built-in sections) plus dynamic JS panels (plugin blocks); re-navigation reuses the existing tab structure without rebuild. **(2) Page header:** `jp-page-header` layout with icon + title on left; user avatar circle + full name + ACTIVE status badge on right; unique element IDs prevent `querySelector` finding sibling SPA template elements. **(3) Personal Info panel:** Username and Email (both read-only) share the top grid row; First/Last Name in their own grid row; Nickname standalone below. **(4) Security tab:** Password fields always visible (collapsible removed); `jp-info-box` note replaces `jp-alert` (which is the toast component); all three password fields included in `getCurrentFormValues()` for dirty-state tracking; `setTimeout(150)` re-baselines `originalValues` after autofill-clear to prevent spurious dirty state; `isChangingPassword` uses `!!(newPassword || confirmPassword)` to ignore browser-pre-filled `currentPassword`. **(5) Plugin checkboxes:** Boolean fields rendered as span-both-columns `jp-checkbox-group` div (`[✓] Label` inline) using `local-plugin-field-checkbox` CSS class. **(6) My Dashboard:** User avatar + name + status badge added to `jp-page-header` right side on `/user/me`; `loadMeUserData()` refreshes header elements from API. **(7) i18n:** de.conf `settings.title` → 'Einstellungen'; `settings.preferences` → 'Darstellung' (resolves title/preferences conflict); new `settings.username` key in both locales; `settings.securityNote` updated to remove "expand this section" wording.

**Objectives**:
- Replace vertical card stack on user settings page with tabbed interface matching site config style
- Redesign page header: compact jp-page-header with user info (avatar + name + status) on the right
- Fix i18n conflict: German 'Einstellungen' used for both page title and Preferences tab

**Key Changes**:
- **webapp/view/user/settings.tmpl**: Complete HTML/JS overhaul — jp-page-header with unique IDs; static jp-panel divs for Personal Info (username+email grid), Preferences, Security (jp-info-box, always-visible password fields); settingsPluginPanels staging div; settingsTabs container; settingsTabsHandle + buildSettingsTabs(); renderPluginCards(buildPanels) build/repopulate modes; initAll(tabsContainer); getCurrentFormValues() includes passwords; setTimeout(150) autofill re-baseline; isCheckbox inline jp-checkbox-group rendering
- **webapp/view/user/index.shtml**: local-settings-header-info + local-header-name CSS (header info layout); local-plugin-field-checkbox CSS (grid-column: 1 / -1, muted color)
- **webapp/view/user/me.tmpl**: local-settings-header-info block (meAvatarHeader, meNameHeader, meStatusHeader) in jp-page-header; loadMeUserData() updates header elements
- **webapp/translations/en.conf**: settings.username: 'Username'; settings.securityNote updated
- **webapp/translations/de.conf**: settings.title → 'Einstellungen'; settings.preferences → 'Darstellung'; settings.username: 'Benutzername'; settings.securityNote updated

**Work Item**: W-171
**Version**: v1.6.28
**Release Date**: 2026-03-08

________________________________________________
## v1.6.27, W-170, 2026-03-07

**Commit:** `W-170, v1.6.27: user settings: support jPulse.UI.input.* widgets; site config sliders`

**FEATURE RELEASE**: Multiple improvements to user settings and site config UI. **(1) User settings: schema-extension blocks:** Regular users can now save schema-extension blocks they own (`userCard.visible: true`) via PUT /api/1/user; previously, extension blocks were silently dropped on regular-user self-update. **(2) User settings: widget support:** Plugin/schema-extension cards on the settings page now support `inputType: 'slider'` (data-slider number input with min/max/step/default/suffix) and `inputType: 'tagInput'` (data-taginput text input, value stored as `string[]`); `renderPluginCards()` calls `jPulse.UI.input.initAll(container)` after insertion. **(3) Site config sliders:** broadcast.nagTime (0–8 h, step 1) and broadcast.disableTime (0–48 h, step 3) converted from select dropdowns to sliders. **(4) Slider improvements:** Default tick position stabilized using cached initial thumb width (prevents drift on re-layouts); deferred layout calls (100/250/450 ms) ensure correct thumb position in dialogs and late-layout containers; default tick CSS height increased for better visibility. `activateTab()` re-layouts all sliders in newly activated panel after adding `jp-panel-active` class (fixes position = 0 when slider initialized in hidden panel). **(5) Docs:** plugin-api-reference.md expanded with full inputType table including slider and tagInput with schema attributes. **(6) Unit tests:** 10 tests for schema-extension block filtering; 22 tests for settings plugin field rendering, syncing, and initAll.

**Objectives**:
- Allow regular users to save schema-extension blocks they own (userCard.visible: true) via PUT /api/1/user
- Support jPulse.UI.input.* widgets (slider, tagInput) in user settings plugin/schema-extension cards
- Convert site config broadcast.nagTime and broadcast.disableTime from select dropdowns to sliders

**Key Changes**:
- **webapp/controller/user.js**: update(): regular-user self-update path also passes through schema-extension blocks where `_meta.userCard.visible` is true, mirroring admin logic
- **webapp/view/user/settings.tmpl**: renderSettingsPluginFieldInput() slider and tagInput branches; syncSettingsPluginFieldFromElement() data-taginput branch (tagInput.parseValue → string[]); renderPluginCards() calls initAll(container) after forEach
- **webapp/model/config.js**: broadcast.nagTime → slider (min: 0, max: 8, step: 1, default: 4, suffix: 'h'); broadcast.disableTime → slider (min: 0, max: 48, step: 3, default: 0, suffix: 'h')
- **webapp/view/jpulse-common.js**: activateTab() re-layouts input[data-slider] in newly activated panel via _jpSliderSetValue(el.value) — both animated and instant paths; slider.init() caches defaultTickRefThumbW for stable default tick position on re-layouts; deferred updateUI calls (100/250/450 ms via runWhenConnected) for dialogs
- **webapp/view/jpulse-common.css**: .jp-slider-default-tick margin-top/margin-bottom extended from -5px to -7px for improved tick visibility
- **docs/plugins/plugin-api-reference.md**: full inputType table (text, textarea, number, checkbox, select, slider, tagInput); slider schema attributes (min, max, step, default, suffix) with example
- **webapp/tests/unit/user/user-update-schema-extension.test.js**: 10 tests for schema-extension block filtering logic
- **webapp/tests/unit/user/settings-plugin-fields.test.js**: 22 tests for slider/tagInput rendering, sync, and initAll

**Work Item**: W-170
**Version**: v1.6.27
**Release Date**: 2026-03-07

________________________________________________
## v1.6.26, W-169, 2026-03-07

**Commit:** `W-169, v1.6.26: toast: dismiss early; jPulse.UI.input.slider: add data-slider-suffix`

**FEATURE RELEASE**: Two small enhancements. **(1) Toast dismiss button:** Every toast has a small [×] button in the upper-right; click dismisses that toast immediately (same slide-up animation as auto-hide). Button has aria-label "Dismiss" and is keyboard-focusable. Error toasts no longer obstruct the UI for their full duration. **(2) Slider suffix:** Optional `data-slider-suffix` (and `options.suffix`) appends a string to the value shown in the thumb only (e.g. `"%"` → "120%", `" ms"` → "500 ms"); stored value stays numeric. Schema: field def `suffix` renders as `data-slider-suffix` for schema-driven slider fields.

**Objectives**:
- Let users dismiss any toast immediately so error toasts do not obstruct the UI
- Allow slider thumb label to show a suffix (e.g. %, " ms") for readability; stored value stays numeric

**Key Changes**:
- **webapp/view/jpulse-common.js**: Toast: content wrapped in .jp-toast-content; add .jp-toast-close button (×, aria-label Dismiss), click → _hideToast. Slider: suffix from data-slider-suffix or options.suffix; setLabel uses value + suffix; schema slider branch adds data-slider-suffix from fieldDef.suffix
- **webapp/view/jpulse-common.css**: .jp-toast padding-right 36px for button; .jp-toast-close (absolute top-right, 24×24, transparent bg, opacity on hover, focus ring)
- **docs/jpulse-ui-reference.md**: Toast: Features bullet for dismiss button. Slider: element and options document data-slider-suffix and suffix; schema slider field may include suffix

**Work Item**: W-169
**Version**: v1.6.26
**Release Date**: 2026-03-07

________________________________________________
## v1.6.25, W-168, 2026-03-06

**Commit:** `W-168, v1.6.25: jPulse UI: new jPulse.UI.input.slider widget`

**FEATURE RELEASE**: New horizontal slider widget for a single integer value. **(1) Widget:** `jPulse.UI.input.slider.init(selectorOrElement, options?)` with options min, max, step (default 1), default (optional; for reset + tick), showValue (default true). Element: `<input type="number">` with `data-slider`; optional `data-slider-min`, `data-slider-max`, `data-slider-step`, `data-slider-default`. Value always shown in thumb (pill/rounded rect); optional small vertical tick on track at default position (only when default is set). **(2) Behavior:** Pixel-based positioning so thumb stays flush at track left/right; edge dead zones (cutoff from thumb width) so first/last value-steps keep thumb at edges. Click on track focuses track so Arrow Left/Right work without tabbing. Step default 1 when attribute missing or 0/NaN. **(3) Integration:** initAll inits all `input[data-slider]`; setAllValues calls `_jpSliderSetValue` so thumb/fill/tick update. **(4) Schema:** `inputType: 'slider'` in _renderSchemaBlockFields renders slider input with min, max, step, default from field def; doc lists slider in Schema inputTypes and Schema-driven forms. **(5) Styling:** Wrap margin 6px + padding 3px; thumb box-shadow for prominence. Demo in UI Widgets (Volume slider); unit tests in jpulse-ui-input-slider.test.js.

**Objectives**:
- Horizontal slider for single integer with min/max/step/default; value in thumb; no separate value box
- Default value distinct from initial; optional tick on track; keyboard (Left/Right by step)
- Integrate with setAllValues/getAllValues and other jPulse.UI.input.* widgets; schema inputType discoverable

**Key Changes**:
- **webapp/view/jpulse-common.js**: slider.init (track, fill, thumb, optional default tick); pixel positioning (flush min/max, cutoff); track.focus() on pointer down; step default 1 when 0/NaN; _jpSliderSetValue; initAll and setAllValues slider handling; _renderSchemaBlockFields inputType === 'slider' branch
- **webapp/view/jpulse-common.css**: .jp-slider-wrap (margin, padding), .jp-slider-track, .jp-slider-fill, .jp-slider-default-tick, .jp-slider-thumb (box-shadow), .jp-slider-value
- **docs/jpulse-ui-reference.md**: slider widget API, options, data attributes, default tick, keyboard, form integration; Schema-driven forms and inputType 'slider'; setAllValues/getAllValues/Convention; Schema inputTypes paragraph
- **webapp/view/jpulse-examples/ui-widgets.shtml**: Volume slider demo; init and setAllValues with sliderValue: 75; source snippet
- **webapp/tests/unit/utils/jpulse-ui-input-slider.test.js**: unit tests (init, _jpSliderSetValue, getAllValues, initAll)

**Work Item**: W-168
**Version**: v1.6.25
**Release Date**: 2026-03-06

________________________________________________
## v1.6.24, W-167, 2026-03-06

**Commit:** `W-167, v1.6.24: jPulse.UI jpSelect: optional onOptionPreview hook & keyboard navigation`

**FEATURE RELEASE**: jpSelect gains an optional `onOptionPreview(value, label)` callback and full keyboard navigation. **(1) onOptionPreview:** When provided, fired when the user hovers over or keyboard-navigates to an option (value and label); called with `(null, null)` when leaving the list, clicking an option, or closing the dropdown — so consumers can show live previews (e.g. icon) without changing the selected value. Implemented via delegation on the list DOM so it works with search filtering and re-built lists. **(2) Keyboard navigation:** ArrowUp/ArrowDown move highlight between options; Home/End jump to first/last; Enter or Space select the highlighted option; Escape closes and returns focus to the trigger; Tab closes the dropdown. From the search field: ArrowDown/ArrowUp move focus to the list and set highlight. No-search mode: opening focuses the list directly. `.jp-jpselect-option-highlighted` CSS for keyboard focus styling.

**Objectives**:
- Allow consumers to show live preview while browsing options (hover or keyboard)
- Full keyboard accessibility for jpSelect dropdown

**Key Changes**:
- **webapp/view/jpulse-common.js**: `onOptionPreview` option; delegated mouseover/mouseleave on listEl; (null, null) on option click and in closeDropdown; highlightedIndex, updateHighlight, scrollOptionIntoView, selectHighlightedOption; listEl tabindex=0; keydown handlers for ArrowUp/Down, Home, End, Enter, Space, Escape, Tab; search keydown for ArrowDown/ArrowUp to focus list
- **webapp/view/jpulse-common.css**: .jp-jpselect-option-highlighted (light/dark theme)
- **docs/jpulse-ui-reference.md**: onOptionPreview documented (hover + keyboard); Keyboard subsection
- **webapp/view/jpulse-examples/ui-widgets.shtml**: country select demo with onOptionPreview; label row with preview span (local-country-label-row)
- **webapp/tests/unit/utils/jpulse-ui-input-jpselect.test.js**: tests for hover/leave and empty value

**Work Item**: W-167
**Version**: v1.6.24
**Release Date**: 2026-03-06

________________________________________________
## v1.6.23, W-166, 2026-02-27

**Commit:** `W-166, v1.6.23: site: configurable logo; admin user profile UX; plugin card editable fields`

**FEATURE RELEASE**: Three improvements for site branding and admin/user profile UX. **(1) Configurable logo:** Site logo and alt text are now configurable via `app.site.logoUrl` and `app.site.logoAlt` in app.conf; default `/images/jpulse-logo/jpulse-logo-reverse.svg` and `jPulse`; sites override in site/webapp/app.conf; expected size 22×22 px documented. **(2) Admin user profile UX:** Aligned with /user/settings — always-edit mode (no view/edit toggle); Back (→ /admin/users.shtml), Discard, Save Changes; Discard/Save disabled when not dirty, enabled on input/change; revertChanges() with confirm dialog; beforeunload and pageshow (bfcache) handling to clear dirty state on browser Back. **(3) Plugin card editable fields:** When `adminCard.readOnly` or `userCard.readOnly` is not true (missing or false), profile pages render inputs (text, textarea, number, checkbox, select) instead of display-only divs; event delegation syncs values to currentUserData on input/change; data-plugin-block and data-plugin-field attributes for identification.

**Objectives**:
- Make site logo configurable via app.conf (no hard-coded path)
- Align admin user profile UX with /user/settings (always-edit, Back/Discard/Save)
- Support editable input fields in plugin cards when schema sets readOnly to false or omits it

**Changes**:
- **webapp/app.conf**, **site/webapp/app.conf.tmpl**: Added app.site.logoUrl, app.site.logoAlt defaults
- **webapp/view/jpulse-footer.tmpl**: img src/alt use {{app.site.logoUrl}}, {{app.site.logoAlt}}
- **webapp/view/admin/user-profile.shtml**: Replaced Edit/Save/Cancel with Back, Discard, Save; fields editable on load; revertChanges(); updateAdminActionButtons(); syncPluginFieldFromElement; renderPluginFieldInput when adminCard.readOnly !== true
- **webapp/view/user/settings.tmpl**: renderSettingsPluginFieldInput when userCard.readOnly !== true; syncSettingsPluginFieldFromElement
- **webapp/translations/en.conf**, **webapp/translations/de.conf**: admin.userProfile: added back, discard; removed edit, cancel
- **docs/handlebars.md**: Added app.site.logoUrl, logoAlt, shortName to app.site list
- **docs/site-customization.md**: New "Site Identity and Branding" section (name, shortName, logoUrl, logoAlt, 22×22 px)
- **docs/plugins/plugin-api-reference.md**: Documented editable fields (readOnly not true), supported inputType (text, textarea, number, checkbox, select)
- **templates/webapp/bump-version.conf.tmpl**: Added bin directory file patterns (bin/*.conf, bin/*.js, bin/*.sh, bin/*.py, bin/*.md) for version bumping of scripts
- **webapp/view/jpulse-common.js**: ESC key in _trapFocus — early return for Escape so bubble-phase handleEscape runs (fixes ESC not closing dialogs)
- **webapp/view/jpulse-common.css**: Toast z-index above dialog overlay (`body:has(.jp-dialog-overlay.jp-dialog-show) .jp-toast { z-index: 2100 }`)
- **site/webapp/view/jpulse-common.css.tmpl**: Added "See examples" comment

**Work Item**: W-166
**Version**: v1.6.23
**Release Date**: 2026-02-27

________________________________________________
## v1.6.22, W-165, 2026-02-22

**Commit:** `W-165, v1.6.22: jPulse.UI dialog: keyboard nav with default behavior`

**FEATURE RELEASE**: All dialog types (`confirmDialog`, `alert`, `info`, `success`) are now fully keyboard-navigable. Enter activates the default button (last button, or explicit `defaultButton: index|label` option; excluded inside `<textarea>`); letter keys activate buttons by first letter (underlined in label; first-button-wins on conflict; inactive when focus is in an input/select/textarea); Left/Right arrows cycle button focus within the button row; Up/Down arrows blocked to prevent page scroll behind the dialog; Tab/Shift+Tab cycles all focusable elements (inputs + buttons) wrapping at dialog boundaries. Initial focus auto-detects: first `<input>`/`<select>` if present, else the default button. Stacked dialogs handled correctly — each dialog's keyboard handler checks it is the topmost in the stack before acting. Default button has a visible at-rest ring indicator so the user always knows which button Enter will activate. All buttons have an enhanced focus ring (white inner gap + primary outer ring). Shortcut letter is underlined in button text. Critical fix: dialog overlay changed from `visibility:hidden` to `pointer-events:none` so dialog elements are focusable immediately at DOM-insertion time (`visibility:hidden` was silently blocking all `focus()` calls on the overlay's descendants).

**Objectives**:
- Full keyboard navigation for all dialog types
- Consistent default button behavior (Enter key, initial focus, visual at-rest indicator)
- Per-button letter-key shortcuts with underline visibility
- Left/Right arrow navigation between buttons in button row
- Correct stacked-dialog keyboard isolation

**Key Changes**:
- **webapp/view/jpulse-common.js**: `confirmDialog` adds `defaultButton` option (index|label; default = last button); collects `buttonEls`; marks default with `jp-dialog-btn-default`; assigns letter shortcuts (underlined, first-button-wins on conflict). `_trapFocus` rewritten: top-of-stack guard; immediate focus on first input/select or default button; Enter activates default (not textarea/button); ArrowUp/Down block page scroll; Left/Right cycle buttons; letter-key shortcuts; Tab/Shift+Tab wraps.
- **webapp/view/jpulse-common.css**: overlay `visibility:hidden` → `pointer-events:none` (immediate focusability); `.jp-dialog-btn:focus` enhanced ring; `.jp-dialog-btn-default` at-rest + focused rings; `.jp-dialog-btn u` shortcut underline.
- **docs/jpulse-ui-reference.md**: `defaultButton` option documented; "Dialog Features" section expanded with full keyboard navigation reference.

**Work Item**: W-165
**Version**: v1.6.22
**Release Date**: 2026-02-22

________________________________________________
## v1.6.21, W-164, 2026-02-21

**Commit:** `W-164, v1.6.21: websocket: fix _startHealthChecks crash due to incomplete fakeReq/fakeRes`

**BUGFIX RELEASE**: Hotfix for Node.js process crash introduced in v1.6.20 WebSocket session re-validation. `_startHealthChecks` constructed a minimal `fakeReq = { headers: { cookie } }` and bare `fakeRes = {}` to pass to `express-session` for re-validating authenticated WebSocket client sessions on each ping cycle. `express-session` internally calls `parseUrl.original(req)` which reads `req.url` or `req.originalUrl` — both were missing, causing `TypeError: Cannot read properties of undefined (reading 'pathname')` and a full Node.js process crash on the first health-check cycle after any authenticated client connected. Additionally, `express-session` may call `res.setHeader`, `res.getHeader`, and `res.end` when refreshing the session cookie; the bare `{}` fakeRes would crash on these too. Fix: `fakeReq` now includes `url: '/'` and `originalUrl: '/'`; `fakeRes` now stubs `setHeader()`, `getHeader()`, and `end()`.

**Objective**:
- Fix Node.js process crash introduced by W-163 `_startHealthChecks` session re-validation

**Key Changes**:
- **webapp/controller/websocket.js**: `fakeReq` adds `url: '/'` and `originalUrl: '/'`; `fakeRes` stubs `setHeader`/`getHeader`/`end` to satisfy express-session

**Work Item**: W-164
**Version**: v1.6.21
**Release Date**: 2026-02-21

________________________________________________
## v1.6.20, W-163, 2026-02-20

**Commit:** `W-163, v1.6.20: auth: add status endpoint; WS: add session-expiry signal; jPulse.UI: confirmDialog onClose fix`

**FEATURE + BUGFIX RELEASE**: Three improvements surfaced by T-009 site app feedback. **(1) Auth status endpoint:** New `GET /api/1/auth/status` — lightweight REST endpoint that reads only `req.session`, zero DB queries, always returns HTTP 200. Authenticated: `{ success:true, data:{ authenticated:true, username, roles } }`. Unauthenticated: `{ success:true, data:{ authenticated:false } }`. Ideal for polling session state from client apps. **(2) WebSocket session-expiry signal (Option B — heartbeat auth check):** Server re-validates the session cookie on every ping cycle for clients on a `requireAuth` namespace. On expiry: sends `{ success:false, code:'SESSION_EXPIRED' }` message then closes socket with WS close code 4401. Client library maps 4401 → `'auth-required'` status, removes connection from registry, suppresses auto-reconnect. Apps handle `onStatusChange('auth-required')` with a redirect to login. **(3) confirmDialog onClose bug fix:** `config.onClose` was silently ignored on all close paths because `_closeDialog` had no reference to the config object. Fix: store callback as `overlay._onCloseCallback` at dialog creation time; `_closeDialog` invokes and clears it (with try/catch) before the animate-out sequence. Now fires on button click, ESC key, and programmatic close.

**Objectives**:
- Ability to query login status without DB queries via a clean, documented REST endpoint
- Ability to detect expired sessions in WebSocket clients without polling
- Fix `confirmDialog({ onClose })` callback being silently ignored

**Key Changes**:
- **webapp/controller/auth.js**: `static async getStatus(req, res)` — pure session read, no logging, always 200
- **webapp/routes.js**: `GET /api/1/auth/status` → `AuthController.getStatus`
- **webapp/controller/websocket.js**: `_onConnection` stores upgrade `req` on client; `_startHealthChecks` re-validates session per ping cycle for `requireAuth` namespaces; sends `SESSION_EXPIRED` + `ws.close(4401)` on expiry
- **webapp/view/jpulse-common.js**: `onclose` detects code 4401, surfaces `'auth-required'`, suppresses reconnect; `onmessage` swallows `SESSION_EXPIRED` notice; `confirmDialog` stores `config.onClose` as `overlay._onCloseCallback`; `_closeDialog` invokes and clears `overlay._onCloseCallback`
- **docs/api-reference.md**: Authentication Status endpoint section with request/response examples
- **docs/websockets.md**: `onStatusChange`/`getStatus` updated with `'auth-required'`; new "Handle Session Expiry" best-practices section
- **docs/security-and-auth.md**: `GET /api/1/auth/status` added to Public Endpoints list
- **docs/jpulse-ui-reference.md**: `confirmDialog` onClose description clarified — fires on all close paths
- **webapp/tests/unit/controller/auth-controller.test.js**: `getStatus (W-163)` describe block with 6 tests; fixed pre-existing `HookManager.clear()` guard
- **webapp/tests/unit/utils/jpulse-ui-widgets.test.js**: `confirmDialog - onClose callback (W-163)` describe block with 4 tests

**Work Item**: W-163
**Version**: v1.6.20
**Release Date**: 2026-02-20

________________________________________________
## v1.6.19, W-162, 2026-02-19

**Commit:** `W-162, v1.6.19: jPulse.UI: programmatically dismiss jPulse tooltips`

**FEATURE RELEASE**: New public API `jPulse.UI.tooltip.closeActive()` to programmatically dismiss the active tooltip immediately without synthesizing keyboard events. **(1) API:** `jPulse.UI.tooltip.closeActive()` — cancels any pending show/hide timers, removes `jp-tooltip-show` class, and resets `_activeTooltip`/`_activeTrigger` state; safe no-op when no tooltip is active. Delegates to the existing private `_hideTooltipImmediate()`. Works regardless of trigger type (hover, focus, touch tap). **(2) Docs:** `docs/jpulse-ui-reference.md` — new `closeActive()` API section with parameters (none), return value (nothing), and two practical examples (canvas pan via `pointerdown`, sidebar open via custom event). **(3) Tests:** `jpulse-ui-widgets.test.js` — new `jPulse.UI Tooltip Widget (W-162)` describe block with 6 tests across 3 groups: no active tooltip (safe no-op); active visible tooltip (removes show class, clears `_activeTooltip`, clears `_activeTrigger`); pending show timer (timer cancelled, tooltip does not appear after close). All tests pass.

**Objective**: Provide a clean, supported way to dismiss tooltips from app code without synthesizing Escape key events, eliminating side effects in applications that use canvas panning, sidebar interactions, or other UI gestures.

**Key Changes**:
- **webapp/view/jpulse-common.js**: `jPulse.UI.tooltip.closeActive()` added as a public method (after `init`); delegates to `_hideTooltipImmediate(this._activeTooltip)` with null guard.
- **docs/jpulse-ui-reference.md**: `closeActive()` section added after `init()` in the Tooltip API Reference; parameters, return value, and two usage examples.
- **webapp/tests/unit/utils/jpulse-ui-widgets.test.js**: `jPulse.UI Tooltip Widget (W-162)` describe block with 6 unit tests; file header updated to v1.6.19.

**Work Item**: W-162
**Version**: v1.6.19
**Release Date**: 2026-02-19

________________________________________________
## v1.6.18, W-161, 2026-02-18

**Commit:** `W-161, v1.6.18: user view: user settings with single edit mode`

**FEATURE RELEASE**: User settings page has a single always-edit mode (no view/edit toggle). **(1) Settings UI:** Back, Discard, Save Changes; Discard and Save buttons disabled when form is not dirty, enabled on input/change. **(2) In-SPA navigation:** When leaving /user/settings with unsaved changes, jPulse confirm dialog (Keep Editing / Discard Changes); on Discard Changes, revertChanges({ skipConfirm: true }) runs to clear dirty state then navigate so reload on profile does not prompt. **(3) Browser Back:** When returning via Back from another page (e.g. docs), page may be restored from bfcache with old dirty state; pageshow(persisted) calls revertChanges({ skipConfirm: true }) to clear dirty so reload does not prompt. **(4) beforeunload:** Only runs when pathname === '/user/settings' so reload on profile never prompts. **(5) Breadcrumb:** /user/settings shows User > Me > Settings (settings nested under me in jpulse-navigation.js). **(6) Other:** User SPA route titles (document.title per route); view.user.me i18n section; dashboard cards and translations use view.user.me.*; obsolete view.user.index keys removed.

**Objective**: Settings is the place to change things; single mode, clear discard/save behavior, no stale dirty state after discard or Back.

**Key Changes**:
- **webapp/view/user/settings.tmpl**: View mode removed; originalValues after load; revertChanges(), hasFormChanges(), updateSettingsActionButtons(); beforeunload with pathname check; pageshow(persisted) to clear dirty on Back; revertChanges({ skipConfirm }) for SPA and pageshow; Discard and Save Changes buttons disabled when not dirty; plugin actions without toggleEditMode.
- **webapp/view/user/index.shtml**: getSettingsDirty() on in-SPA link click; confirm dialog (Keep Editing / Discard Changes); on Discard Changes call revertChanges({ skipConfirm: true }) then navigateTo(); USER_SPA_ROUTE_TITLES and document.title in loadRoute().
- **webapp/view/jpulse-navigation.js**: settings nested under me for breadcrumb User > Me > Settings.
- **webapp/view/user/dashboard.tmpl**, **webapp/translations/en.conf**, **webapp/translations/de.conf**: dashboard cards use view.user.me.*; view.user.me section; obsolete view.user.index keys removed.
- **docs/template-reference.md**, **docs/mpa-vs-spa.md**: Examples updated to view.user.me.*.

**Work Item**: W-161
**Version**: v1.6.18
**Release Date**: 2026-02-18

________________________________________________
## v1.6.17, W-160, 2026-02-14

**Commit:** `W-160, v1.6.17: redis: get cache object by key pattern`

**FEATURE RELEASE**: Get cache values by key pattern. **(1) cacheGetByPattern(path, keyPattern):** Returns array of string values for all keys matching the pattern; uses SCAN + MGET internally; keys sorted for stable order; updates _cacheStats.gets/hits/misses per key; returns [] when Redis unavailable or invalid path/keyPattern. **(2) cacheGetObjectsByPattern(path, keyPattern):** Returns array of parsed JSON objects; calls cacheGetByPattern then JSON.parse per value; invalid JSON entries skipped and logged. Same path convention as existing cache (component:namespace:category); keyPattern supports wildcards (e.g. mapId + ':*'). Placed below cacheGet and cacheGetObject in redis-manager.js. **(3) Docs:** cache-infrastructure.md "Get by pattern (W-160)" with path/keyPattern rules and presence example; api-reference.md cache snippet; genai-instructions.md one-liner. **(4) Tests:** redis-cache.test.js — mock mget; describe "Get by pattern (W-160)" for both methods (values, empty when no match/Redis down/invalid path/empty keyPattern, stats, objects parse/skip invalid); graceful fallback assertions.

**Objective**: Allow listing cache entries by key pattern via Redis wrapper only (e.g. all occupants for a map / presence); no raw Redis in site/plugins.

**Key Changes**:
- **webapp/utils/redis-manager.js**: cacheGetByPattern(path, keyPattern) below cacheGet; cacheGetObjectsByPattern(path, keyPattern) below cacheGetObject; JSDoc; SCAN + MATCH same as cacheDelPattern, keys.sort(), MGET in batches of 100; return [] on error or Redis down.
- **docs/cache-infrastructure.md**: Subsection "Get by pattern (W-160)" with both methods, path/keyPattern, example (presence list for mapId).
- **docs/api-reference.md**: Cache snippet — cacheGetByPattern, cacheGetObjectsByPattern with return types.
- **docs/genai-instructions.md**: One-line example cacheGetObjectsByPattern for presence occupants.
- **webapp/tests/unit/utils/redis-cache.test.js**: mock mget; Get by pattern (W-160) describe (cacheGetByPattern 6 tests, cacheGetObjectsByPattern 3 tests); graceful fallback lines for both.

**Work Item**: W-160
**Version**: v1.6.17
**Release Date**: 2026-02-14

________________________________________________
## v1.6.16, W-159, 2026-02-12

**Commit:** `W-159, v1.6.16: view: disable sidebars per page via body data attribute`

**FEATURE RELEASE**: Disable left/right sidebars per page. **(1) Data attribute:** View sets `<body data-jp-disable-sidebars="true">` on pages that do not need sidebars (e.g. login, full-width dashboards). **(2) View load scan:** ViewController reads view source before Handlebars expand, detects the attribute in the body tag via _detectBodyDisableSidebars(content), sets req.pageDisableSidebars. **(3) Handlebars context:** baseContext includes pageDisableSidebars so footer template can conditionally omit markup. **(4) Footer:** {{#unless pageDisableSidebars}} wraps left sidebar, right sidebar, and backdrop so they are not emitted when flag is true. In jPulse.dom.ready(), check document.body.getAttribute('data-jp-disable-sidebars') === 'true' and skip moving sidebar elements into .jp-main and jPulse.UI.sidebars.init(). **(5) Docs:** sidebars.md — new section "Disable sidebars per page" with usage and example. **(6) Example:** home/index.shtml uses the attribute for a full-width welcome page. **(7) Tests:** view.test.js W-159 _detectBodyDisableSidebars (body with/without attribute, attribute elsewhere, non-string). No new globals; declarative; CSP-friendly.

**Objective**: Allow individual pages to disable sidebars without changing global config; omit sidebar markup when possible and skip init.

**Key Changes**:
- **webapp/controller/view.js**: After reading view content (for .shtml), call _detectBodyDisableSidebars(content), set req.pageDisableSidebars; add static _detectBodyDisableSidebars(content) (find <body> tag, check for data-jp-disable-sidebars="true").
- **webapp/controller/handlebar.js**: baseContext.pageDisableSidebars = !!req.pageDisableSidebars.
- **webapp/view/jpulse-footer.tmpl**: {{#unless pageDisableSidebars}} around left sidebar, right sidebar, backdrop; in ready(), disableSidebars check, skip move and sidebars.init() when true.
- **webapp/view/home/index.shtml**: <body data-jp-disable-sidebars="true"> (example).
- **docs/sidebars.md**: Quick link; section "Disable sidebars per page" (how, behavior, example).
- **webapp/tests/unit/controller/view.test.js**: describe "W-159: _detectBodyDisableSidebars()" (returns true/false for body tag, attribute elsewhere, non-string).

**Work Item**: W-159
**Version**: v1.6.16
**Release Date**: 2026-02-12

________________________________________________
## v1.6.15, W-158, 2026-02-11

**Commit:** `W-158, v1.6.15: websocket: rate limit messages; whitelist status for non-administrators`

**FEATURE RELEASE**: WebSocket public access and DoS protection. **(1) Public access:** When `controller.websocket.publicAccess.enabled` is true, unauthenticated or non-admin clients may connect to whitelisted namespaces (path patterns: exact suffix e.g. `jpulse-ws-status`, or prefix e.g. `hello-*`). Server sets **ctx.isPublic** for such connections. **(2) Whitelist filter:** For jpulse-ws-status, clients with ctx.isPublic receive stats filtered by the same whitelist (namespaces and activityLog only include whitelisted paths); no field-level sanitization. **(3) Message limits:** `controller.websocket.messageLimits` (maxSize default 64 KB, interval, maxMessages per client per interval). _onMessage enforces size before JSON.parse and per-client rate limit; excess messages dropped (not processed), logged at info. **(4) Config:** app.conf adds publicAccess (enabled, whitelisted) and messageLimits (maxSize, interval, maxMessages). **(5) Docs:** websockets.md — Public Access, Message Limits; api-reference.md — conn/ctx (isPublic), config bullet, link to websockets. **(6) Tests:** websocket.test.js — W-158 public access whitelist (_isPathWhitelisted, _filterStatsByWhitelist), W-158 message limits (oversized drop, rate limit). **Other:** Handlebar broadcast: jpulse-footer.tmpl uses date.parse(siteConfig.broadcast.enabledAt) for math.subtract; _handleMathVariadic coerces Date/ISO string to timestamp. Admin logs: formatDetailedChanges escapes HTML and formats change values safely. jpulse-ui-tabs-schema.test.js: four tests unskipped (assert on _renderSchemaBlockFields/_renderSchemaBlockActions and block sort).

**Objective**: Safe demo/read-only WebSocket exposure via whitelist; no leak of non-whitelisted namespace data; DoS mitigation via message size and rate limits.

**Key Changes**:
- **webapp/app.conf**: controller.websocket.messageLimits (maxSize, interval, maxMessages), publicAccess (enabled, whitelisted).
- **webapp/controller/websocket.js**: _isPathWhitelisted(path), _filterStatsByWhitelist(metrics); _completeUpgrade allowPublic path, ctx.isPublic; client.messageTimestamps; _onMessage maxSize and rate limit; jpulse-ws-status send filtered stats when conn.ctx.isPublic.
- **docs/websockets.md**: Public Access (enabled, whitelisted), Message Limits; ctx.isPublic in Accessing User and Context.
- **docs/api-reference.md**: WebSocket subsection — conn/ctx (isPublic), config (publicAccess, messageLimits), link to websockets.md.
- **webapp/controller/handlebar.js**: _handleMathVariadic coerces Date or ISO string to timestamp before Number().
- **webapp/view/jpulse-footer.tmpl**: math.subtract uses (date.parse siteConfig.broadcast.enabledAt).
- **webapp/view/admin/logs.shtml**: formatChangeValueForDisplay, escapeHtml in formatDetailedChanges; white-space: pre-wrap for change detail.
- **webapp/tests/unit/controller/websocket.test.js**: W-158 public access whitelist (5 tests), W-158 message limits (2 tests).
- **webapp/tests/unit/utils/jpulse-ui-tabs-schema.test.js**: four tests unskipped; assert on _renderSchemaBlockFields/_renderSchemaBlockActions and block sort.

**Work Item**: W-158
**Version**: v1.6.15
**Release Date**: 2026-02-11

________________________________________________
## v1.6.14, W-157, 2026-02-11

**Commit:** `W-157, v1.6.14: config bugfix: type-preserving sanitization and server-side config load`

**BUGFIX RELEASE**: Follow-up to W-156 config sanitization. **(1) Type-preserving sanitization:** Sanitized config was replacing all values with string `'********'`, so numeric fields (e.g. smtpPort) became strings and broke clients and email transporter verification (getaddrinfo ENOTFOUND ********). Fixed: CommonUtils.sanitizeObject now uses options.stringPlaceholder (default `'********'`) and options.numberPlaceholder (default 9999); _sanitizeObjectPlaceholderForValue preserves type (string, number, boolean, null, object, array). Config and log models use defaults only (no explicit placeholder). **(2) Server-side config load:** Email initialize, handlebar globalConfig, and health globalConfig were calling findById/getEffectiveConfig without the admin flag and received sanitized config. Fixed: email getEffectiveConfig(defaultDocName, true); handlebar and health findById(defaultDocName, true) in initialize and refreshGlobalConfig. **(3) Plugin pattern:** hello-world plugin uses AuthController.isAdmin(req) and findById(defaultDocName, isAdmin) for educational consistency. **Docs:** api-reference.md updated for type-preserving placeholders. **Tests:** common-utils smtpPort expects 9999 and typeof number; config-model same; custom stringPlaceholder/numberPlaceholder test.

**Objective**: Preserve field types when obfuscating; ensure server-side code that needs real config loads full doc.

**Key Changes**:
- **webapp/utils/common.js**: stringPlaceholder, numberPlaceholder; _sanitizeObjectPlaceholderForValue; _sanitizeObjectApplyPath uses placeholders object.
- **webapp/model/config.js**, **webapp/model/log.js**: sanitizeObject with { mode: 'obfuscate' } only (use util defaults).
- **webapp/controller/email.js**: getEffectiveConfig(defaultDocName, true).
- **webapp/controller/handlebar.js**: findById(defaultDocName, true) in initialize and refreshGlobalConfig.
- **webapp/controller/health.js**: findById(defaultDocName, true) in initialize and refreshGlobalConfig.
- **plugins/hello-world/webapp/controller/helloPlugin.js**: AuthController import; isAdmin(req); findById(defaultDocName, isAdmin).
- **webapp/tests/unit/utils/common-utils.test.js**: sanitizeObject type-preserving and custom placeholders tests.
- **webapp/tests/unit/config/config-model.test.js**: Response sanitization smtpPort 9999 and typeof number.
- **docs/api-reference.md**: Config Sanitization type-preserving note; CommonUtils.sanitizeObject stringPlaceholder, numberPlaceholder.

**Work Item**: W-157
**Version**: v1.6.14
**Release Date**: 2026-02-11

________________________________________________
## v1.6.13, W-156, 2026-02-10

**Commit:** `W-156, v1.6.13: config: sanitize sensitive fields for non-administrators`

**FEATURE RELEASE**: Config sanitization and authz. **(1) Config API:** Getters (get, getEffective, list) return sanitized data when caller is not admin: sensitive fields (per schema _meta.contextFilter.withoutAuth, e.g. data.email.smtp*, data.email.*pass, data.manifest.license.key) are obfuscated to ********. **(2) Authz:** Config create, update, upsert, delete routes use AuthController.requireAdminRole(). **(3) Log safety:** LogModel.logChange sanitizes oldDoc/newDoc for docType === 'config' before createFieldDiff so stored log entries and console never contain raw secrets. **(4) Utility:** CommonUtils.sanitizeObject(obj, pathPatterns, options) — deep-clone and apply path patterns (obfuscate or remove); dot notation with last-segment wildcards (prefix*, *suffix); case-insensitive; named export. ConfigModel._sanitizeForResponse(doc); findById/getEffectiveConfig/find(idOrFilter, isAdmin); internal callers use findById(id, true). **(5) Docs:** api-reference.md — Config Get Sanitization paragraph, new subsection CommonUtils.sanitizeObject (signature, parameters, path rules, example). **(6) Tests:** common-utils.test.js sanitizeObject; config-model.test.js _sanitizeForResponse; log-basic.test.js logChange config sanitization; config-manifest.test.js findById(id, true).

**Objective**: Do not expose sensitive config data (e.g. SMTP credentials) to non-admins; provide reusable sanitize utility for site/plugin code.

**Key Changes**:
- **webapp/utils/common.js**: sanitizeObject(obj, pathPatterns, options), _sanitizeObjectApplyPath; named export sanitizeObject.
- **webapp/model/config.js**: _sanitizeForResponse(doc); findById(id, isAdmin), getEffectiveConfig(id, isAdmin), find(filter, isAdmin); internal findById(id, true) for create/update/delete/ensureDefaults/upsert; getEffectiveConfig merge shape (data spread).
- **webapp/model/log.js**: logChange sanitizes config oldDoc/newDoc via contextFilter.withoutAuth and sanitizeObject before createFieldDiff.
- **webapp/controller/config.js**: AuthController.isAdmin(req); findById(id, isAdmin), getEffectiveConfig(id, isAdmin), find(filter, isAdmin) for getters; findById(id, true) for update/upsert/delete (old doc).
- **webapp/routes.js**: Config create/update/upsert/delete use AuthController.requireAdminRole().
- **docs/api-reference.md**: Config Get Sanitization note; CommonUtils.sanitizeObject subsection (signature, params, path rules, example).
- **webapp/tests/unit/utils/common-utils.test.js**: describe sanitizeObject (exact, prefix*, *pass, mode remove, no mutation).
- **webapp/tests/unit/config/config-model.test.js**: describe Response sanitization (_sanitizeForResponse).
- **webapp/tests/unit/log/log-basic.test.js**: describe logChange config sanitization.
- **webapp/tests/unit/config/config-manifest.test.js**: findById(id, true) expectation.

**Work Item**: W-156
**Version**: v1.6.13
**Release Date**: 2026-02-10

________________________________________________
## v1.6.12, W-155, 2026-02-09

**Commit:** `W-155, v1.6.12: websocket: dynamic namespace with path pattern, one namespace per resource/room`

**FEATURE RELEASE**: WebSocket dynamic namespaces and conn refactor. **(1) Dynamic namespaces:** Path pattern with `:param` (e.g. `/api/1/ws/hello-rooms/:roomName`). Framework registers pattern; on first connect to a matching path, get-or-create namespace, run `onCreate(req, ctx)` (return ctx to accept, null to reject). **ctx** includes **params** extracted from path (e.g. `{ roomName: 'lobby' }`). **removeNamespace(path, { removeIfEmpty })**, **namespace.removeIfEmpty()** for teardown when empty. No sticky sessions required for multi-instance. **(2) Conn refactor:** **conn** = `{ clientId, ctx }` only (onMessage adds `message`); no `conn.user`. **ctx** = `{ username, ip, roles, firstName, lastName, initials, params }` built once at upgrade. All handlers and app code use `conn.ctx` only. **(3) Reference app:** Dynamic Rooms in `/hello-websocket/` — room select, chat, Redis-based room user count (room-stats, user-left), fallback to local clientCount when Redis unavailable. **(4) Docs:** websockets.md v1.6.12 — Dynamic Namespaces (Per-Resource Rooms), Handling Reconnect and Missed Updates, Multi-instance behavior; app-layer responsibilities (catch-up via REST on reconnect). api-reference.md, front-end-development.md blurbs updated. **(5) Tests:** websocket.test.js — beforeEach clear patternNamespaces; describe "W-155 Dynamic Namespaces" (pattern registration, param extraction, removeNamespace, removeIfEmpty). All unit tests pass.

**Objective**: Enable one WebSocket namespace per resource (e.g. per room or per map); natural broadcast scoping; clean conn API (ctx-only identity).

**Key Changes**:
- **webapp/controller/websocket.js**: ctx built at _completeUpgrade; client.ctx; conn = { clientId, ctx } / { clientId, message, ctx }. patternNamespaces array; createNamespace with :param registers pattern; _handleUpgrade pattern match, extract params, get-or-create, onCreate; removeNamespace(path, { removeIfEmpty }), namespace.removeIfEmpty(). _onDisconnect removes client from namespace.clients before app handler.
- **webapp/controller/appCluster.js**: conn shape comments (no conn.user).
- **site/webapp/controller/helloWebsocket.js**: All handlers conn.ctx only. Dynamic Rooms namespace /api/1/ws/hello-rooms/:roomName, onCreate; room chat; Redis cacheIncr/cacheDecr room count; room-stats, user-left broadcasts.
- **site/webapp/view/hello-websocket/**: index.shtml Dynamic Rooms tab and .local-dynamic-rooms styles; routing.tmpl Dynamic Rooms route; dynamic-rooms.tmpl (new) room select, chat, message list, room-stats.
- **docs/websockets.md**: conn/ctx only; Dynamic Namespaces section; Reconnect/Missed Updates; Multi-instance behavior; all examples ctx-only.
- **docs/api-reference.md**, **docs/front-end-development.md**: WebSocket blurbs (dynamic namespaces, conn/ctx, reconnect).
- **docs/dev/design/W-154-websocket-namespace-as-object.md**: Note ctx-only follow-up is W-155.
- **docs/dev/design/W-155-websocket-dynamic-namespace.md**: Status Done; full implementation plan, reference app, tech debt (reconnect/replay).
- **webapp/tests/unit/controller/websocket.test.js**: W-155 Dynamic Namespaces tests (pattern, params, removeNamespace, removeIfEmpty).

**Work Item**: W-155
**Version**: v1.6.12
**Release Date**: 2026-02-09

________________________________________________
## v1.6.11, W-154, 2026-02-08

**Commit:** `W-154, v1.6.11: websocket: connection object for handlers; ctx in ws & pub/sub; logging with req or ctx`

**FEATURE RELEASE**: WebSocket API and logging alignment. **(1) Log context:** LogController and WebSocket use a consistent context: Express `req` or plain `{ username?, ip? }`. `CommonUtils.getLogContext(reqOrContext)`; each WebSocket client has `client.ctx` used for client-scoped log calls. **(2) Namespace as object:** `WebSocketController.createNamespace(path, options?)` returns a namespace instance; handlers receive a single **conn** param: `onConnect(conn)`, `onMessage(conn)`, `onDisconnect(conn)` with `conn = { clientId, user, ctx }` (onMessage also has `message`). Chainable `.onConnect().onMessage().onDisconnect()`. **(3) Payload and broadcast:** App payload shape `{ type, data, ctx }` with ctx mandatory at top level (default `{ username: '', ip: '0.0.0.0' }`). `broadcast(data, ctx)`, `sendToClient(clientId, data, ctx)`; handlers pass `conn.ctx`. Redis relay and _localBroadcast use payload.ctx for logging. `jPulse.appCluster.broadcast.*` public API unchanged; relay wire format `{ type, data, ctx }`. **Server:** websocket.js (createNamespace, WebSocketNamespace, conn, DEFAULT_CTX, broadcast/sendToClient with ctx); appCluster.js (relay message format, handleConnect/Message/Disconnect pass ctx, getBroadcastContext); helloWebsocket.js (createNamespace, destructured conn, all broadcast/sendToClient with ctx); helloTodo/helloClusterTodo pass req into broadcast helpers; RedisManager.getBroadcastContext(req). **Client:** onMessage receives single `message` with message.success, message.data (type, data, ctx). **Docs:** websockets.md, front-end-development.md, api-reference.md updated for createNamespace, conn, payload ctx, broadcast(data, ctx). **Tests:** websocket.test.js updated for new signatures and payload shape; log-basic.test.js getLogContext with context object. All unit tests pass.

**Objective**: (1) LogController accepts Express req or context object; WebSocket captures username and IP per client for logging. (2) WebSocket API: namespace as object (createNamespace), handlers receive single conn param. (3) Payload { type, data, ctx } with ctx mandatory; broadcast(data, ctx); Redis and logging use payload.ctx.

**Key Changes**:
- **webapp/controller/websocket.js**: createNamespace(path, options?), WebSocketNamespace class; handlers receive conn; broadcast(data, ctx), sendToClient(clientId, data, ctx); payload { type, data, ctx }; DEFAULT_CTX; _localBroadcast uses payload.ctx; LogController calls use request/ctx where available.
- **webapp/controller/appCluster.js**: relay { type, data, ctx }; handleConnect/handleMessage/handleDisconnect(conn); sendToClient with conn.ctx; broadcastPublish adds payload.ctx = getBroadcastContext(req).
- **webapp/utils/common.js**: getLogContext(reqOrContext) supports plain { username?, ip? }.
- **webapp/utils/redis-manager.js**: getBroadcastContext(req) for server-side broadcast context.
- **site/webapp/controller/helloWebsocket.js**: createNamespace for emoji, todo, notes; onConnect/onMessage/onDisconnect with destructured conn; all broadcast/sendToClient with ctx; broadcastTodoCreated/Updated/Deleted(todoOrId, username, req) using getBroadcastContext(req).
- **site/webapp/controller/helloTodo.js**: broadcastTodoCreated/Updated/Deleted now pass req.
- **site/webapp/controller/helloClusterTodo.js**: _broadcastChange adds payload.ctx = getBroadcastContext(req).
- **Client views**: jpulse-common.js, hello-websocket demos, admin websocket-status/websocket-test use single-arg onMessage(message) and message.success/message.data.
- **docs/websockets.md**: createNamespace, conn param, payload { type, data, ctx }, broadcast(data, ctx), sendToClient(clientId, data, ctx); client onMessage(message); all examples updated.
- **docs/front-end-development.md**, **docs/api-reference.md**: WebSocket client onMessage(message); api-reference WebSocket Controller API subsection.

**Work Item**: W-154
**Version**: v1.6.11
**Release Date**: 2026-02-08

________________________________________________
## v1.6.10, W-153, 2026-02-07

**Commit:** `W-153, v1.6.10: auth: utility functions for common role checks`

**FEATURE RELEASE**: Symmetrical AuthController utility methods for common role-checking patterns. **Request-based**: `isAdmin(req)` (admin check using config-based roles) and `isAuthorized(req, roleOrRoles)` (existing; second parameter renamed to `roleOrRoles`, accepts single string or array). **User-object-based** (for models/utilities when request is not available): `userIsAdmin(user)` and `userIsAuthorized(user, roleOrRoles)` (single string or array). All hide `ConfigModel.getEffectiveAdminRoles()` implementation detail. Unit tests: auth-controller.test.js — ConfigModel cache in beforeAll; isAuthorized (single string, _public); isAdmin; userIsAdmin; userIsAuthorized.

**Objective**: Provide symmetrical utility methods in AuthController for common role-checking patterns used throughout controllers and models.

**Key Changes**:
- **webapp/controller/auth.js**: isAuthorized second param `roleOrRoles` (JSDoc); add isAdmin(req), userIsAdmin(user), userIsAuthorized(user, roleOrRoles) in UTILITY FUNCTIONS section after isAuthorized(); version 1.6.10, release 2026-02-07.
- **webapp/tests/unit/controller/auth-controller.test.js**: beforeAll sets ConfigModel.setEffectiveGeneralCache for admin roles; new tests for isAuthorized (single string, _public), isAdmin (has/lacks admin), userIsAdmin (has/lacks/none), userIsAuthorized (single string, array, no match, no roles).

**Code Changes**:

webapp/controller/auth.js: isAuthorized(req, roleOrRoles) param name and JSDoc; add isAdmin, userIsAdmin, userIsAuthorized (W-153)

webapp/tests/unit/controller/auth-controller.test.js: ConfigModel cache in beforeAll; describe isAdmin, userIsAdmin, userIsAuthorized; isAuthorized tests (single string, _public)

**Documentation**:

README.md, docs/README.md: Latest Release Highlights — added v1.6.10 W-153 entry
docs/api-reference.md: Auth utility functions — add isAdmin, userIsAdmin, userIsAuthorized; isAuthorized roleOrRoles
docs/CHANGELOG.md: Added v1.6.10, W-153 entry

**Work Item**: W-153
**Version**: v1.6.10
**Release Date**: 2026-02-07

________________________________________________
## v1.6.9, W-152, 2026-02-06

**Commit:** `W-152, v1.6.9: log: fix database name in startup log`

**BUGFIX**: The "Database: ..." startup log line now shows the actual database name from deployment config instead of a wrong fallback. The server listen callback in app.js was using `appConfig.database[dbMode].name` (never set in config); it now uses `appConfig.deployment[mode].db` so the log matches the DB used by the database module. Fallback remains `'jp-dev'`.

**Objective**: Make the startup log "Database: ..." reflect the real DB name (from deployment config), not an incorrect fallback.

**Key Changes**:
- **webapp/app.js**: In the server listen callback, dbName set to `appConfig.deployment?.[mode]?.db || 'jp-dev'`; log line "Database: ${dbName} (${dbMode} mode)" now matches the database module (which uses `deployment[mode].db`).

**Code Changes**:

webapp/app.js: In server listen callback, dbName from `appConfig.database?.[dbMode]?.name` → `appConfig.deployment?.[mode]?.db` (fallback 'jp-dev' unchanged).

**Documentation**:

README.md, docs/README.md: Latest Release Highlights — added v1.6.9 W-152 entry
docs/CHANGELOG.md: Added v1.6.9, W-152 entry

**Work Item**: W-152
**Version**: v1.6.9
**Release Date**: 2026-02-06

________________________________________________
## v1.6.8, W-151, 2026-02-05

**Commit:** `W-151, v1.6.8: jPulse UI: jPulse.UI.input.jpSelect widget - enhanced select with search, select all`

**FEATURE RELEASE**: jpSelect widget for enhanced single and multi-select: optional search filter in dropdown, optional "Select all" / "Clear all" for multi-select, checkboxes per option in multi mode. Native `<select>` remains in the DOM and is the value source for setAllValues/getAllValues and setFormData/getFormData. Multi-select trigger caption: when selected labels fit (measured off-screen), shows them joined by locale separator; otherwise "N selected" or "All selected". initAll wires `select[data-jpselect]` to jpSelect.init. Demo in UI Widgets (Input Widgets & Form Data); forms.shtml links to it.

**Objective**: Better UX for single and multi-select (search, select all/clear all, checkboxes); keep native select as source of truth; work with jPulse UI form pipeline.

**Key Changes**:
- **jpSelect**: jPulse.UI.input.jpSelect.init(selectorOrElement, options) — options: search, searchPlaceholder, selectAll, placeholder, captionFormatSome, captionFormatAll, separator (i18n default). Single vs multi from select.multiple. Trigger caption: placeholder when none; single = selected option label; multi = comma list when fit, else captionFormatSome/captionFormatAll.
- **setAllValues/getAllValues**: SELECT multiple supported (value = array; setAllValues sets selected on options; getAllValues returns Array.from(selectedOptions).map(o => o.value)); setAllValues calls _jpSelectUpdateCaption when present for caption refresh.
- **initAll**: select[data-jpselect] → jpSelect.init.
- **CSS**: jp-jpselect-wrap, trigger (arrow, nowrap/ellipsis), dropdown, search, select-all, list (scrollable), option (checkbox multi); .jp-tabs:has(.jp-jpselect-open) z-index; h1–h6 z-index: 0; panel overflow visible.
- **i18n**: view.ui.input.jpSelect.* (searchPlaceholder, selectAll, clearAll, placeholder, captionFormatSome, captionFormatAll, separator) in en.conf, de.conf.
- **Tests**: jpulse-ui-input-jpselect.test.js — init (no-op, enhances, no double-init, search adds input, selectAll adds button, custom separator in caption); getAllValues/setAllValues multi; setAllValues on jpSelect form refreshes caption.
- **Docs**: jpulse-ui-reference.md (jpSelect subsection, options including separator, caption behavior, setAllValues/getAllValues SELECT/jpSelect); front-end-development.md (API link to input widgets, jpSelect).
- **Examples**: ui-widgets.shtml Input Widgets & Form Data section (tagInput + jpSelect demo, set sample/get values, source tab); forms.shtml paragraph to UI Widgets.

**Code Changes**:

webapp/view/jpulse-common.js: initAll select[data-jpselect] → jpSelect.init; setAllValues SELECT multi + _jpSelectUpdateCaption; getAllValues SELECT multi → array; jpSelect.init (wrap, trigger, dropdown, updateCaption with separator/comma list vs short caption, buildList, search, selectAll, list, events)

webapp/view/jpulse-common.css: jpSelect styles (wrap, native hidden, trigger, dropdown, search, select-all, list, option); .jp-tabs:has(.jp-jpselect-open) z-index 900; h1–h6 z-index 0; panel overflow visible

webapp/translations/en.conf, de.conf: view.ui.input.jpSelect.* (searchPlaceholder, selectAll, clearAll, placeholder, captionFormatSome, captionFormatAll, separator)

webapp/view/jpulse-examples/ui-widgets.shtml: Input Widgets & Form Data section 3.2 (form with tagInput, jpSelect single/multi, tabs Example/Source, init, set sample/get values); section renumber 3.2→3.6

webapp/view/jpulse-examples/forms.shtml: paragraph linking to UI Widgets → Input Widgets (tagInput, jpSelect, helpers)

webapp/tests/unit/utils/jpulse-ui-input-jpselect.test.js (NEW): init tests, init with search/selectAll, custom separator caption, getAllValues/setAllValues multi, setAllValues caption refresh

**Documentation**:

docs/jpulse-ui-reference.md: Input utilities section retitled; jpSelect widget subsection (init, options including separator, multi caption, value contract, example); setAllValues/getAllValues SELECT multiple and jpSelect caption refresh; convention data-jpselect

docs/front-end-development.md: jPulse.UI.input API link to input widgets, set/get form data (tagInput, jpSelect, helpers)

README.md, docs/README.md: Latest Release Highlights — added v1.6.8 W-151 entry

docs/CHANGELOG.md: Added v1.6.8, W-151 entry

**Work Item**: W-151
**Version**: v1.6.8
**Release Date**: 2026-02-05

________________________________________________
## v1.6.7, W-150, 2026-02-04

**Commit:** `W-150, v1.6.7: build: exclude hello examples from bump-version on site install`

**BUILD RELEASE**: When running `npx jpulse bump-version` on a site install, framework-shipped hello examples are now skipped so only site-owned versioned files are updated. Skip applies only when config is `site/webapp/bump-version.conf` (site context); framework and plugin context unchanged (all files bumped as before).

**Objective**: When a site deployment uses `npx jpulse bump-version <version>`, exclude framework-shipped hello example files so the site's version bump does not overwrite those files' version headers.

**Key Changes**:
- **bin/bump-version.js**: Hardcoded `SITE_SKIP_PATTERNS` list (site/webapp/controller/hello*.js, site/webapp/model/hello*.js, site/webapp/view/hello**, site/webapp/view/jpulse-common.js.tmpl, site/webapp/view/jpulse-common.css.tmpl, site/webapp/view/jpulse-navigation.js.tmpl, site/webapp/app.conf.tmpl). New `isSiteSkipPath(filePath)` using existing `matchesPattern()`. In `discoverFiles()`, use `findBumpConfig()` to detect site context (`configPath === 'site/webapp/bump-version.conf'`); skip paths matching SITE_SKIP_PATTERNS only when in site context. Framework/plugin runs unchanged.

**Code Changes**:

bin/bump-version.js:
- SITE_SKIP_PATTERNS constant; isSiteSkipPath(); discoverFiles() calls findBumpConfig(), sets isSiteContext, skipSiteHello = isSiteContext && isSiteSkipPath(relativePath); include file only when shouldInclude && !skipSiteHello

**Documentation**:

README.md, docs/README.md: Latest Release Highlights — added v1.6.7 W-150 entry
docs/CHANGELOG.md: Added v1.6.7, W-150 entry

**Work Item**: W-150
**Version**: v1.6.7
**Release Date**: 2026-02-04

________________________________________________
## v1.6.6, W-149, 2026-02-03

**Commit:** `W-149, v1.6.6: websocket: demonstrate and document CRUD operations`

**FEATURE RELEASE**: Two WebSocket usage patterns documented and demonstrated: **Pattern A** (REST for CRUD + WebSocket for sync) and **Pattern B** (WebSocket for CRUD). Framework supports async `onMessage` handlers (await Promise; send error to client on rejection). New **Sticky Notes** demo at `/hello-websocket/`: create/update/delete over WebSocket; server persists in Redis and broadcasts; all clients and instances stay in sync. Demo templates (overview, code-examples, architecture) updated for both patterns; client patterns: debounce text, focus on create, view-supplied username.

**Objective**: Teach that WebSockets can be used in two ways: (A) REST for CRUD with WebSocket for notifications so all views stay in sync; (B) WebSocket for CRUD (e.g. collaborative canvas where updates are saved in real time on the server).

**Key Changes**:
- **docs/websockets.md**: "Two Ways to Use WebSocket" section — Pattern A (REST for CRUD + WS for sync), Pattern B (WS for CRUD); comparison table; "When to use which"; async onMessage documented (framework awaits, sends errors on rejection); Pattern 2 labeled "(Pattern A)" with pointer to Pattern B; Hello WebSocket Demo lists three demos (Emoji Cursor, Collaborative Todo, Sticky Notes).
- **webapp/controller/websocket.js**: _onMessage is async; after calling namespace.onMessage(), if return value is thenable, await it; sync throws and async rejections caught and sent to client (same _formatMessage). Message handler uses void this._onMessage(...) so rejections handled inside _onMessage.
- **webapp/tests/unit/controller/websocket.test.js**: describe "Async onMessage" — test "should send error to client when async onMessage rejects" (mock namespace onMessage rejects; assert client receives success: false, error, code: 500, username: ''). All 27 websocket controller tests pass.
- **site/webapp/controller/helloWebsocket.js**: wsHandles.notes; NOTES_CACHE_PATH/KEY; _notesGetAll, _notesCreate, _notesUpdate, _notesDelete (RedisManager.cacheGetObject/cacheSetObject); _registerNotesNamespace() for /api/1/ws/hello-notes; onConnect sends notes-init with full list; onMessage async (note-create, note-update, note-delete → store then broadcast); view-supplied username (data.username when present). render passes notesStats.
- **site/webapp/view/hello-websocket/**: sticky-notes-demo.tmpl (NEW) — Vue component, canvas click to add, drag, debounce text (200ms), focus after create, notesUsername() from window.helloWebSocketUsername; routing.tmpl adds Sticky Notes tab and component; index.shtml sticky-note styles and dark mode; overview.tmpl three patterns (Emoji, Todo, Sticky Notes), Pattern A/B, Key Architectural Insight; code-examples.tmpl Pattern B server/client snippets, debounce pattern, Redis note; architecture.tmpl demo namespaces, Pattern 4 (WS for CRUD), Application state in Redis, Next Steps Sticky Notes.
- **docs/dev/design/W-149-websocket-crud-ops.md** (NEW): Design doc; status Phase 1/2/3 Complete.
- **docs/dev/work-items.md**: W-149 in DONE section; status ✅ DONE.

**Code Changes**:

webapp/controller/websocket.js:
- _onMessage async; check result of onMessage for thenable, await; void this._onMessage(...) in message handler

webapp/tests/unit/controller/websocket.test.js:
- describe "Async onMessage", test async onMessage rejects → client receives error

site/webapp/controller/helloWebsocket.js:
- wsHandles.notes; NOTES_CACHE_PATH, NOTES_CACHE_KEY; _notesGetAll, _notesCreate, _notesUpdate, _notesDelete; _registerNotesNamespace (onConnect notes-init, onMessage note-create/update/delete, onDisconnect); render notesStats

site/webapp/view/hello-websocket/templates/sticky-notes-demo.tmpl (NEW):
- Vue component: canvas, notes array, notesWs, textDebounce, pendingFocusAfterCreate; onCanvasClick, updateNoteText (debounce), deleteNote, drag; notesUsername(); note-created/updated/deleted/notes-init/error handlers

site/webapp/view/hello-websocket/templates/routing.tmpl:
- include sticky-notes-demo.tmpl; route sticky-notes, StickyNotesDemo; stickyNotesView; v-if sticky-notes

site/webapp/view/hello-websocket/index.shtml:
- Styles: .local-notes-canvas, .local-note, .local-note-header, .local-note-pin, .local-note-username, .local-note-close, .local-note-text; [data-theme="dark"] overrides

site/webapp/view/hello-websocket/templates/overview.tmpl, code-examples.tmpl, architecture.tmpl:
- Three demos, Pattern A/B, Sticky Notes (Redis; sync across instances); Pattern B server/client/debounce snippets; Pattern 4; Application state Redis; Next Steps Sticky Notes

**Documentation**:

docs/websockets.md: Two Ways to Use WebSocket; async onMessage; Pattern 2 (Pattern A); Hello WebSocket Demo three demos (Sticky Notes Pattern B)
docs/dev/design/W-149-websocket-crud-ops.md: Design doc (NEW), status Complete
docs/dev/work-items.md: W-149 DONE section

**Work Item**: W-149
**Version**: v1.6.6
**Release Date**: 2026-02-03

________________________________________________
## v1.6.5, W-148, 2026-02-02

**Commit:** `W-148, v1.6.5: jPulse UI: schema-driven config forms and tagInput widget`

**FEATURE RELEASE**: tagInput widget for list-in-one-input (e.g. roles), schema-driven config forms with one-line setFormData/getFormData, and unified Admin config UI driven by a single schema (tabs, panels, layout, virtual buttons). Config schema gains _meta (tabLabel, description, maxColumns), inputType, label/placeholder in handlebar format; i18n expandI18nDeep resolves schema before sending to client.

**Objective**: Easier way to enter list items (e.g. roles); single schema for tabs, panels, and form set/get; Admin config minimal view code.

**Key Changes**:
- **tagInput**: jPulse.UI.input.tagInput.init(selectorOrElement), parseValue(str), formatValue(arr); initAll(container); optional data-pattern (e.g. slug) for real-time character filter; roles/adminRoles normalized to lowercase in config.
- **Form helpers**: setFormData(form, data, schema), getFormData(form, schema) for one-line populate/get with schema defaults, coercion (number, boolean), normalize; setAllValues(form, data), getAllValues(form) by data-path (no schema).
- **Tabs/panels from schema**: renderTabsAndPanelsFromSchema(tabContainer, panelContainer, schema, data, options); flow layout (maxColumns, startNewRow, fullWidth); virtual buttons (type: 'button', action) wired via delegation.
- **Config model**: baseSchema blocks with _meta (order, tabLabel, description, maxColumns); fields with inputType (tagInput, text, password, checkbox, select, textarea), label/placeholder in {{i18n...}} format, startNewRow, fullWidth, help, scope (view/model); email testEmail button; broadcast.enabledAt scope ['model']; manifest select/options, password, readonly.
- **Config controller**: When includeSchema, call global.i18n.expandI18nDeep(req, fullSchema) before sending so client receives resolved labels.
- **i18n**: _expandI18nExpression(req, expression) shared by expandI18nHandlebars and expandI18nDeep; expandI18nDeep(req, obj) deep-walks and expands {{i18n...}} strings in objects/arrays.
- **Admin config view**: Single #config-all-panels; loadConfig calls renderTabsAndPanelsFromSchema; populateForm = setFormData(configForm, config.data, configSchema); getFormData = getFormData(configForm, configSchema); delegated button[data-action], button[data-callback].
- **app.conf**: controller.view.input.tagInput.maxChars (default 32).
- **ConfigModel.validate**: enabledAt strictly rejects non-Date, non-null (removed string coercion).
- **Translations**: view.admin.config.general.rolesPlaceholder, rolesInvalidChars; licenseTierEnterprise (en.conf, de.conf).
- **Tests**: jpulse-ui-input-taginput.test.js (init, parseValue, formatValue, initAll, setFormData/getFormData, data-pattern); jpulse-ui-tabs-schema.test.js (_walkSchemaFields, renderTabsAndPanelsFromSchema null/empty); i18n-variable-content.test.js (expandI18nDeep); config-model enabledAt validation.
- **Documentation**: front-end-development.md (Schema-driven config forms: renderTabsAndPanelsFromSchema, setFormData/getFormData, layout table, virtual buttons, reference); jpulse-ui-reference.md (Input utilities: input widgets, set/get form data); plugin-api-reference.md (plugin config schema blurb + link); genai-instructions.md (Config-style forms bullet); W-148 design doc (Phases 1–4 complete, Phase 6 Docs).

**Code Changes**:

webapp/view/jpulse-common.js:
- jPulse.UI.input.tagInput (init, parseValue, formatValue), initAll; setAllValues, getAllValues; _walkSchemaFields, setFormData, getFormData; jPulse.UI.tabs.renderTabsAndPanelsFromSchema, _renderSchemaBlockFields, _renderSchemaBlockActions (flow layout, input types, virtual buttons)

webapp/view/admin/config.shtml:
- Single #config-all-panels; renderTabsAndPanelsFromSchema; one-line setFormData/getFormData; delegated button[data-action], actionHandlers.testEmail

webapp/model/config.js:
- baseSchema: _meta (tabLabel, description, maxColumns) per block; general.roles/adminRoles inputType tagInput, pattern, normalize, label/placeholder; email/broadcast/manifest _meta and field defs (inputType, label, placeholder, startNewRow, fullWidth, help, options, scope); testEmail button; enabledAt scope ['model']; validate enabledAt no coercion

webapp/controller/config.js:
- includeSchema: expandI18nDeep(req, fullSchema) before sending

webapp/utils/i18n.js:
- _expandI18nExpression; expandI18nHandlebars refactored to use it; expandI18nDeep(req, obj)

webapp/app.conf:
- controller.view.input.tagInput.maxChars

webapp/translations/en.conf, de.conf:
- general.rolesPlaceholder, rolesInvalidChars; manifest.licenseTierEnterprise

webapp/tests/unit/utils/jpulse-ui-input-taginput.test.js (NEW), jpulse-ui-tabs-schema.test.js (NEW)
webapp/tests/unit/translations/i18n-variable-content.test.js: expandI18nDeep tests
webapp/tests/unit/config/config-model.test.js: enabledAt validation (no coercion)

**Documentation**:

docs/front-end-development.md: Schema-driven config forms section; Form Handling pointer
docs/jpulse-ui-reference.md: Input utilities: input widgets, set/get form data
docs/plugins/plugin-api-reference.md: Plugin config schema blurb + link
docs/genai-instructions.md: Config-style forms bullet
docs/dev/design/W-148-jPulse-UI-input-tagInput-widget.md: Phases 1–4 complete, Phase 6 Docs, flow control
docs/dev/work-items.md: W-148 deliverables (no version bump)

**Work Item**: W-148
**Version**: v1.6.5
**Release Date**: 2026-02-02

________________________________________________
## v1.6.4, W-147, 2026-02-01

**Commit:** `W-147, v1.6.4: config model: make config schema extensible for site and plugin developers`

**FEATURE RELEASE**: Extendable site config schema (tab scope) and roles/adminRoles in config model. Site and plugin developers can add new config tabs via ConfigModel.extendSchema(); admin roles are defined in site config (Admin → Site Configuration → General), not app.conf.

**Objective**: Extend the site config schema in a data-driven way (ConfigModel baseSchema + extendSchema, mirror UserModel); move roles and adminRoles into config model (General tab) so site admins can change them via Admin UI without editing app.conf.

**Key Changes**:
- **ConfigModel**: baseSchema, schemaExtensions, extendSchema(), initializeSchema(), getSchema(); data.general (roles, adminRoles). ensureGeneralDefaults(id); applyDefaults, validate, updateById for general; setEffectiveGeneralCache, getEffectiveAdminRoles(), getEffectiveRoles() (sync, cached). Sort roles/adminRoles on read and write.
- **HealthController**: Call ensureGeneralDefaults when data.general missing; set cache from globalConfig.data.general.
- **ConfigController**: Invalidate/update cache on PUT default doc; self-lockout validation (admin cannot remove own admin role).
- **Admin config UI**: Data-driven tabs and extension panels from ConfigModel.getSchema().data (_meta.order); extension blocks get generic panel (string, number, boolean, array); General tab first; validation adminRoles ⊆ roles.
- **Consumers**: routes.js, auth.js, user.js, cache.js, health.js, handlebar.js, websocket.js, user.js (model), site-controller-registry.js read adminRoles/roles from ConfigModel.getEffectiveAdminRoles(), ConfigModel.getEffectiveRoles() (no app.conf).
- **Bootstrap**: ConfigModel.initializeSchema() after UserModel.initializeSchema().
- **app.conf**: controller.user.adminRoles removed; comment notes W-147 and ConfigModel.getEffectiveAdminRoles().
- **Translations**: view.admin.config.general.* (en.conf, de.conf) for General tab labels and messages.
- **Tests**: Unit (config-model.test.js data.general validation; config-general.test.js schema, effective cache, sort on read/write, ensureGeneralDefaults, findById/updateById; config-manifest.test.js beforeAll schema init). Integration: config-admin-roles.test.js (requireAdminRole uses config cache; allow/deny by custom admin role).
- **Documentation**: docs/api-reference.md — admin roles from config note; requireAdminRole(); Config model subsection (extendSchema tab scope, getEffectiveAdminRoles, getEffectiveRoles); Configuration Schema data.general + extensible.

**Code Changes**:

webapp/model/config.js:
- baseSchema with data.general (roles, adminRoles); schemaExtensions, extendSchema(), initializeSchema(), getSchema(); applySchemaExtension() merges extension blocks into schema.data
- ensureGeneralDefaults(id); setEffectiveGeneralCache, clearEffectiveGeneralCache, getEffectiveAdminRoles(), getEffectiveRoles()
- findById/updateById sort data.general.roles and adminRoles on read/write; validate general (adminRoles ⊆ roles)

webapp/controller/health.js:
- ensureGeneralDefaults when data.general missing; setEffectiveGeneralCache(globalConfig.data.general)

webapp/controller/config.js:
- PUT: self-lockout check; after update setEffectiveGeneralCache for default doc

webapp/view/admin/config.shtml:
- Tab list and panels from schema (data-driven); General tab first; extension panels generic (string, number, boolean, array); getFormData/populateForm and updateById for extension blocks; dirty tracking via delegation

webapp/controller/handlebar.js:
- _buildInternalContext: isAdmin/adminRoles from ConfigModel.getEffectiveAdminRoles() with defensive fallback for tests

webapp/routes.js, auth.js, user.js, cache.js, health.js, websocket.js, model/user.js, site-controller-registry.js:
- adminRoles/roles from ConfigModel.getEffectiveAdminRoles(), ConfigModel.getEffectiveRoles()

webapp/utils/bootstrap.js:
- ConfigModel.initializeSchema() after UserModel.initializeSchema()

webapp/app.conf:
- controller.user.adminRoles removed; W-147 comment

webapp/translations/en.conf, de.conf:
- view.admin.config.general.* (label, description, roles, adminRoles, placeholders, adminRolesSubset, selfLockout)

webapp/tests/unit/config/config-model.test.js: W-147 data.general validation
webapp/tests/unit/config/config-general.test.js (NEW): schema, effective cache, sort on read/write, ensureGeneralDefaults, findById/updateById
webapp/tests/unit/config/config-manifest.test.js: beforeAll ConfigModel.initializeSchema()
webapp/tests/integration/config-admin-roles.test.js (NEW): requireAdminRole uses config cache; custom admin role allow/deny

**Documentation**:

docs/api-reference.md: Admin roles from config; requireAdminRole(); Config model subsection (extendSchema, getEffectiveAdminRoles, getEffectiveRoles); Configuration Schema data.general + extensible
docs/dev/work-items.md: W-147 deliverables updated (docs done)

**Work Item**: W-147
**Version**: v1.6.4
**Release Date**: 2026-02-01

________________________________________________
## v1.6.3, W-145, 2026-01-31

**Commit:** `W-145, v1.6.3: handlebars: load components from templates`

**FEATURE RELEASE**: Server-side API to load and extract registered components from a template file without rendering the full template.

**Objective**: Make it easy to load structured content (e.g. email subject/text/html, multi-language strings) from a single template file that uses the existing `{{#component "name"}}` syntax.

**Key Changes**:
- **HandlebarController.loadComponents(req, assetPath, context = {})**: Load template via PathResolver.resolveAsset() (site overrides supported), expand template to register components in req.componentRegistry, convert flat registry to nested object (e.g. "email.subject" → { email: { subject: "..." } }), expand each component with context, return `{ success, error?, components }`. API-style return (never throws).
- **_structureComponents(req, componentRegistrySnapshot, context)**: Private helper; saves/restores req.componentRegistry around each component expand; merges component.defaults into context.
- **Unit tests**: webapp/tests/unit/controller/handlebar-load-components.test.js with fixture under webapp/tests/fixtures/test-load-components.tmpl; PathResolver mocked via jest.mock so loadComponents reads from disk (no framework test hooks).
- **Documentation**: docs/api-reference.md full API (single source of truth); docs/template-reference.md, docs/sending-email.md, docs/genai-instructions.md short blurbs + links.

**Code Changes**:

webapp/controller/handlebar.js:
- Added static async loadComponents(req, assetPath, context = {})
- Added static async _structureComponents(req, componentRegistrySnapshot, context)

webapp/tests/unit/controller/handlebar-load-components.test.js (NEW):
- jest.mock path-resolver for fixture asset path → tests/fixtures path
- beforeAll dynamic import of handlebar.js so HandlebarController gets mock
- Success: API-style return, nested structure, context expansion
- Error: missing file, non-existent asset

webapp/tests/fixtures/test-load-components.tmpl (NEW):
- W-145 unit test fixture: email.subject, email.text, email.html components

**Documentation**:

docs/api-reference.md: Load Components (Server-Side) section with method, parameters, returns, example
docs/template-reference.md: Short blurb + link to api-reference
docs/sending-email.md: Single-File Email Templates subsection + link
docs/genai-instructions.md: Load components bullet and "How do I use Handlebars?" line + link
docs/dev/work-items.md: W-145 deliverables updated to document work done

**Work Item**: W-145
**Version**: v1.6.3
**Release Date**: 2026-01-31

________________________________________________
## v1.6.2, W-146, 2026-01-30

**Commit:** `W-146, v1.6.2: Redis site-specific namespacing for multi-site deployments`

**FEATURE RELEASE**: Site-specific namespace isolation for Redis keys to prevent cross-contamination when multiple jPulse installations share the same Redis instance.

**Objectives**:
- Prevent Redis key collision between multiple jPulse sites on same server/Redis database
- Enable clean isolation by site and deployment mode (dev/staging/prod)
- Fix metrics aggregation showing instances from wrong sites
- Extract and standardize string slugification utility

**Problem**:
Multiple jPulse sites (e.g., bubblemap.net + jpulse.net) on same server sharing Redis database were mixing data (sessions, cache, broadcasts, metrics), causing configuration changes to affect wrong site and metrics to aggregate incorrectly across sites.

**Solution**:
Auto-prepend `${siteId}:${mode}:` to all Redis keys, using `app.siteId` from config (or slugified `app.site.shortName` as fallback) + `deployment.mode` for complete isolation.

**Key Changes**:
- **CommonUtils Enhancement**:
  - Extracted `slugifyString(str)` from HandlebarController, made static and reusable
  - Two-step algorithm: preserve punctuation as word separators (`.,:;`), then convert to hyphens
  - Handles Unicode/accents with NFD normalization and diacritic removal
  - Returns lowercase alphanumeric + hyphens only
  - Examples: "My Site!" → "my-site", "Foo:Bar" → "foo-bar", "Café" → "cafe"
- **Redis Namespace Structure**:
  - Format: `${siteId}:${mode}:${prefix}${key}`
  - Example keys: `bubblemap-net:prod:sess:abc123`, `jpulse-net:dev:bc:controller:config:data:changed`
  - Computed from `appConfig.app.siteId` (first choice) or `CommonUtils.slugifyString(appConfig.app.site.shortName)` (fallback)
  - Mode from `appConfig.deployment.mode` (default 'dev')
- **Health Metrics Fix**:
  - Metrics aggregation now filters by matching `siteId:mode` namespace
  - `/api/1/health/metrics` shows only instances from current site+environment
- **Bug Fixes** (health.js):
  - Replaced 4 raw Redis operations with `RedisManager.cacheGetObject/SetObject()`:
    - `health:database:lastGoodStatus` (2 occurrences)
    - `health:cache:${instanceId}` (2 occurrences)
  - Benefits: cleaner code, automatic JSON handling, consistent namespace
- **Bug Fixes** (redis-manager.js):
  - Fixed 2 instances set key operations to use `RedisManager.getKey()` for proper namespacing
- **Configuration**:
  - Added `app.siteId: 'jpulse-framework'` to default app.conf for dev/test environments
  - Production sites use `JPULSE_SITE_ID` env var (already in deployment templates)

**Code Changes**:

webapp/utils/common.js:
- Lines 850-895: Added `static slugifyString(str)` method with JSDoc
- Two-step algorithm: preserve punctuation as separators, convert to hyphens
- Handle Unicode normalization (NFD), remove diacritics, collapse multiple hyphens
- Return lowercase alphanumeric + hyphens only

webapp/controller/handlebar.js:
- Line 2563: Refactored `string.slugify` helper to use `CommonUtils.slugifyString()`
- Maintained variadic argument concatenation logic
- Ensured backward compatibility with existing templates

webapp/utils/redis-manager.js:
- Lines 145-167: Modified `static getKey(connection, key)` to prepend namespace
- Compute `siteId` from `appConfig.app.siteId` or slugified `appConfig.app.site.shortName`
- Compute `mode` from `appConfig.deployment.mode` (default 'dev')
- Return `${siteId}:${mode}:${prefix}${key}`
- Added detailed comments explaining namespace structure
- Lines 892, 907: Fixed instances set key to use `getKey()` for proper namespacing

webapp/controller/health.js:
- Lines 1845, 1862: Replaced raw Redis get/set with `RedisManager.cacheGetObject/SetObject()` for `health:database:lastGoodStatus`
- Lines 2234, 2251: Replaced raw Redis get/set with `RedisManager.cacheGetObject/SetObject()` for `health:cache:${instanceId}`
- Updated metrics aggregation to filter by matching `siteId:mode` namespace

site/webapp/app.conf:
- Line 23: Added `app.siteId: 'jpulse-framework'` for framework's default site config

webapp/tests/unit/common.test.js:
- Lines 450-530: Added comprehensive unit tests for `CommonUtils.slugifyString()`
- Test cases: basic slugification, punctuation as separator, accents, special chars, collapse hyphens, trim ends, empty/null

webapp/tests/integration/redis-namespace.test.js (NEW):
- Lines 1-280: Integration tests for Redis namespace isolation
- Test multiple sites on same Redis → isolated sessions/cache/broadcasts
- Verify dev vs prod isolation (same siteId, different mode)
- Verify health metrics show only matching namespace instances

**Documentation**:

docs/cache-infrastructure.md:
- Lines 850-920: Added "Multi-Site Isolation" section explaining namespace structure
- Key format breakdown, configuration examples, migration notes

docs/installation.md:
- Lines 340-365: Documented `JPULSE_SITE_ID` env var requirement for production
- Added examples for different deployment scenarios

docs/deployment.md:
- Lines 580-620: Added migration notes explaining Redis key invalidation on upgrade
- Step-by-step upgrade instructions for multi-site deployments

docs/api-reference.md:
- Lines 1240-1275: Updated RedisManager.getKey() documentation with namespace examples
- Added key structure diagram and multi-site configuration guide

docs/genai-instructions.md:
- Lines 890-910: Updated Redis examples to show namespace format
- Added multi-site deployment considerations
- Updated version to v1.6.2

**Breaking Changes**:
- **Redis Key Invalidation**: All existing Redis keys invalidated on upgrade
  - Sessions cleared (users must re-login)
  - Cache rebuilt (automatic, no data loss)
  - Metrics reset (historical metrics lost)
  - Acceptable tradeoff for proper multi-site isolation

**Migration Notes**:
- Single-site deployments: No action required, keys auto-namespaced with site ID
- Multi-site deployments: Sessions cleared on first restart, inform users in advance
- Custom Redis integrations: Update to use `RedisManager.getKey()` for key building
- Monitoring: Metrics reset to zero, historical data not preserved

**Benefits**:
- **Multi-Site Support**: Multiple jPulse installations can safely share same Redis instance
- **Environment Isolation**: Dev/staging/prod environments fully isolated even with same site
- **Cleaner Metrics**: Health metrics show only relevant instances for current site+mode
- **Code Quality**: Consistent namespace handling, reduced raw Redis operations
- **Reusability**: CommonUtils.slugifyString() available for other framework components

**Work Item**: W-146
**Version**: v1.6.2
**Release Date**: 2026-01-30

________________________________________________
## v1.6.1, W-144, 2026-01-28

**Commit:** `W-144, v1.6.1: Redis cache infrastructure follow-up - polish and i18n`

**ENHANCEMENT RELEASE**: Polish and refinement of v1.6.0 Redis cache infrastructure with global naming consistency, i18n compliance, debug logging cleanup, and improved error handling.

**Objectives**:
- Fix global variable naming inconsistency (redisManager → RedisManager)
- Migrate hard-coded English error messages to i18n system
- Reduce debug logging noise in production
- Improve error handling and user feedback
- Consolidate translations for better reusability

**Key Changes**:
- **Global Variable Naming Consistency** (15 fixes):
  - Changed `global.redisManager` → `global.RedisManager` throughout codebase
  - webapp/controller/appCluster.js: 3 instances (cacheSetObject, cacheGetObject, cacheDel)
  - docs/dev/design/W-137-license-compliance-report.md: 2 instances
  - docs/dev/design/W-143-redis-based-cache-infrastructure.md: 12 instances in code examples
- **Controller i18n Migration** (health.js - 5 messages):
  - Migrated hard-coded English error messages to i18n system
  - Added controller.health.complianceReportSent, complianceReportFailed, healthCheckFailed, metricsCollectionFailed, adminAccessRequired
  - Updated apiSendComplianceReport: Better error handling with error details in response object
  - Updated _sendComplianceReport: Return error object instead of null for proper error reporting
- **Controller i18n Migration** (log.js - 1 message):
  - Updated controller.log.searchError translation to include {{error}} placeholder
  - Changed from passing error as 4th argument to including in i18n message
- **Debug Logging Cleanup** (health.js - 13 removals):
  - Removed verbose DEBUG log statements from cluster statistics aggregation
  - Removed logs from _buildClusterStatistics, _aggregateComponentStats, _aggregateFields
  - Kept only essential error/warning logs
  - Reduced production log noise while maintaining error visibility
- **View Error Handling** (logs.shtml):
  - Fixed error property access: result.message → result.error (consistent with API)
  - Updated toast call: jPulse.ui.showToast → jPulse.UI.toast.error (consistent with framework)
- **View Error Handling** (system-status.shtml):
  - Compliance report now uses server's i18n message (includes error details)
  - Extended error display duration to 10 seconds for better visibility
  - Better fallback chain: result.error || result.message || default
  - Consistent toast API: jPulse.UI.toast.success/error throughout
- **Translation Consolidation** (en.conf, de.conf):
  - Moved reportSent/reportFailed from view.admin.systemStatus.licenseCompliance to controller.health
  - Centralized error messages in controller namespace for reuse across API and UI
  - Added 5 new English translations in controller.health section
  - Added 5 new German translations with proper German localization

**Code Changes**:

webapp/controller/appCluster.js:
- Line 427: Changed global.redisManager → global.RedisManager in cacheSetObject
- Line 480: Changed global.redisManager → global.RedisManager in cacheGetObject
- Line 528: Changed global.redisManager → global.RedisManager in cacheDel

webapp/controller/health.js:
- Lines 257-259: Updated health check error to use i18n translation with error details
- Lines 267-269: Updated metrics collection error to use i18n translation
- Lines 276-279: Updated admin access check to use i18n translation
- Lines 286-293: Enhanced compliance report success with i18n message
- Lines 295-302: Enhanced compliance report failure with error details in i18n message
- Lines 305-308: Enhanced exception handling with i18n translation
- Line 2442: Changed _sendComplianceReport to return error object instead of null
- Lines 687-927: Removed 13 DEBUG log statements from cluster statistics aggregation

webapp/controller/log.js:
- Lines 455-458: Updated search error to include {{error}} placeholder in i18n message

webapp/translations/en.conf:
- Lines 128-133: Added controller.health section with 5 new translations
- Line 135: Updated controller.log.searchError to include {{error}} placeholder
- Lines 719-720: Removed view.admin.systemStatus.licenseCompliance.reportSent/reportFailed (moved to controller.health)

webapp/translations/de.conf:
- Lines 128-133: Added controller.health section with 5 new German translations
- Line 135: Updated controller.log.searchError to include {{error}} placeholder
- Lines 719-720: Removed view.admin.systemStatus.licenseCompliance.reportSent/reportFailed (moved to controller.health)

webapp/view/admin/logs.shtml:
- Line 633: Fixed error property: result.message → result.error
- Line 657: Updated toast: jPulse.ui.showToast → jPulse.UI.toast.error

webapp/view/admin/system-status.shtml:
- Line 225: Enhanced error fallback: result.error || result.message || default
- Lines 482-487: Updated compliance report success to use server's i18n message
- Lines 489-494: Updated compliance report failure with extended duration (10 seconds)
- Lines 496-500: Updated exception handling with extended error display

docs/dev/design/W-137-license-compliance-report.md:
- Line 97: Changed global.redisManager → global.RedisManager
- Line 105: Changed global.redisManager → global.RedisManager

docs/dev/design/W-143-redis-based-cache-infrastructure.md:
- 12 instances: Changed global.redisManager → global.RedisManager in all code examples

**Breaking Changes**: None

**Benefits**:
- **Consistency**: Global variable naming matches framework convention (PascalCase for singletons)
- **i18n Compliance**: All user-facing error messages properly internationalized
- **Better UX**: Error messages include specific error details, longer display for important errors
- **Reduced Noise**: Debug logs removed from production, cleaner log files
- **Code Quality**: Error handling patterns consistent across API and UI layers
- **Reusability**: Centralized translations can be used by both API and UI code

**Work Item**: W-144
**Version**: v1.6.1
**Release Date**: 2026-01-28

________________________________________________
## v1.6.0, W-143, 2026-01-27

**Commit:** `W-143, v1.6.0: Redis-based cache infrastructure for application data`

**FEATURE RELEASE**: Comprehensive Redis cache infrastructure with user-scoped caching, rate limiting, and multi-instance synchronization.

**Objectives**:
- Provide standardized cache API for application data (separate from file cache)
- Enable user-scoped caching with automatic isolation per authenticated user
- Support rate limiting for API protection
- Share cache across all application instances in cluster mode
- Graceful degradation when Redis unavailable

**Key Features**:
- **Dual Cache Architecture**:
  - File Cache: Framework-managed (templates, i18n, markdown) - unchanged
  - Redis Cache: Developer-controlled (application data) - NEW
- **Client-Side Cache API** (user-scoped, authenticated):
  - `POST /api/1/app-cluster/cache/set` - Set cache value with optional TTL
  - `POST /api/1/app-cluster/cache/get` - Get cached value
  - `POST /api/1/app-cluster/cache/delete` - Delete cached value
  - Automatic user isolation: keys scoped to `{userId}:{category}:{key}`
- **Server-Side Cache Methods** (RedisManager):
  - `cacheSet(category, key, value, ttl)` - Set simple string value
  - `cacheGet(category, key)` - Get value (returns null if not found)
  - `cacheDel(category, key)` - Delete value
  - `cacheSetObject(category, key, object, ttl)` - Set with JSON serialization
  - `cacheGetObject(category, key)` - Get with JSON parsing
  - `cacheIncr(category, key, ttl)` - Increment counter
  - `cacheDelPattern(category, pattern)` - Bulk delete with wildcards
  - `cacheCheckRateLimit(category, identifier, maxRequests, windowSeconds)` - Rate limiting helper
- **Key Naming Convention**:
  - Format: `category:key` (e.g., `'controller:health:last_run'`)
  - Category: Logical grouping (`'controller:name'`, `'model:name'`, `'feature:name'`)
  - Key: Specific identifier with optional context (e.g., `'user:123:prefs'`)
- **Cache Monitoring**:
  - System Status page split RedisManager into two cards:
    - **RedisManager**: Connection/pub-sub metrics (broker role)
    - **Redis Cache**: Performance metrics (cache role)
  - Metrics: Hit Rate, Gets, Sets, Deletes, Hits, Misses
  - Both cluster-wide and per-instance views
- **Migration to Cache Wrapper**:
  - HealthController migrated from direct Redis calls to cache wrapper
  - Compliance reporting now uses `cacheGet/Set/Object/Del` methods
  - Unit tests updated to mock `RedisManager` cache methods
- **Graceful Degradation**:
  - All cache operations check `RedisManager.isAvailable` first
  - Application continues normally if Redis unavailable
  - Cache operations return null/false on failure
- **Multi-Instance Synchronization**:
  - Cache shared across all instances in cluster mode
  - Rate limiting counts across all instances
  - Consistent cache invalidation across cluster

**Code Changes**:

**webapp/controller/appCluster.js**:
- Added `cacheSet` endpoint for client-side cache writes
- Added `cacheGet` endpoint for client-side cache reads
- Added `cacheDel` endpoint for client-side cache deletes
- All endpoints require authentication and scope to `req.session.user._id`
- Validation for category/key format and TTL values

**webapp/utils/redis-manager.js**:
- Added `cacheSet(category, key, value, ttl)` wrapper for SETEX/SET
- Added `cacheGet(category, key)` wrapper for GET
- Added `cacheDel(category, key)` wrapper for DEL
- Added `cacheSetObject(category, key, object, ttl)` with JSON.stringify
- Added `cacheGetObject(category, key)` with JSON.parse
- Added `cacheIncr(category, key, ttl)` for counters with INCR/EXPIRE
- Added `cacheDelPattern(category, pattern)` with SCAN for safe bulk delete
- Added `cacheCheckRateLimit(category, identifier, maxRequests, windowSeconds)` for throttling
- All methods use `category:key` naming convention for organization
- Cache statistics tracking (gets, sets, deletes, hits, misses, hit rate)

**webapp/controller/health.js**:
- Migrated compliance reporting from direct Redis to cache wrapper
- Updated `_initializeReportTiming()` to use `cacheGet/Set`
- Updated `_getComplianceState()` to use `cacheGetObject/SetObject`
- Updated `_updateComplianceState()` to use `cacheSetObject`
- Updated `_shouldSendReport()` availability check to use `RedisManager.isAvailable`
- All cache keys follow `controller:compliance:{category}:{key}` pattern

**webapp/tests/unit/controller/health-compliance.test.js**:
- Replaced `createFakeRedis` with `createFakeRedisManager`
- Mock now implements cache wrapper methods instead of raw Redis
- Updated initial data keys to match `category:key` format
- Updated assertions to check `RedisManager.cacheSet.mock.calls`

**webapp/view/admin/system-status.shtml**:
- Split RedisManager component into two cards in cluster-wide view:
  - **RedisManager**: Connection/broker metrics (5 metrics)
  - **Redis Cache**: Performance metrics (6 metrics)
- Added cache statistics extraction from `stats.cache` object
- Cache metrics: Hit Rate, Gets, Sets, Deletes, Hits, Misses
- Updated `formatFieldName()` with cache-specific labels
- Per-instance view also displays cache stats

**webapp/translations/en.conf**:
- Added `componentHealth.redisCache` translation: "Redis Cache"

**webapp/translations/de.conf**:
- Added `componentHealth.redisCache` translation: "Redis-Cache"

**docs/cache-infrastructure.md** (NEW):
- Comprehensive guide covering both file cache and Redis cache
- Architecture diagrams and decision flowcharts
- Client-side and server-side API documentation
- Complete method reference with parameters and examples
- Common usage patterns (preferences, rate limiting, temp data)
- Key naming conventions and best practices
- Performance considerations and TTL strategies
- Error handling and graceful degradation
- Multi-instance considerations
- Cache monitoring and interpreting metrics
- FAQ section

**docs/genai-instructions.md**:
- Added "Caching" subsection with quick reference
- Client-side API examples
- Server-side `RedisManager` patterns
- Key format: `category:key`
- Link to comprehensive cache-infrastructure.md guide
- Updated version to v1.6.0

**docs/application-cluster.md**:
- Added "Redis Cache API" section explaining dual cache architecture
- Quick examples of client-side and server-side cache usage
- When to use Redis cache vs file cache
- Multi-instance cache benefits
- Link to cache-infrastructure.md for complete guide
- Added cache-infrastructure.md to "See Also" section
- Updated version to v1.6.0

**docs/api-reference.md**:
- Added "🗄️ Cache API" section with two subsections:
  - File Cache API (admin endpoints for templates/i18n/markdown refresh)
  - Redis Cache API (user-scoped cache for application data)
- Complete endpoint documentation with request/response examples
- Server-side `RedisManager` method reference
- Key naming convention explanation
- Link to cache-infrastructure.md for patterns
- Updated version to v1.6.0

**docs/.markdown**:
- Added `cache-infrastructure.md` to publish list after `application-cluster.md`
- Positioned in "Core Concepts & Architecture" section

**Breaking Changes**: None (new functionality only)

**Migration Notes**:
- Existing code using direct Redis calls should migrate to cache wrapper for consistency
- Use `RedisManager.cacheSet/Get/Del` instead of `redis.set/get/del`
- Always check `RedisManager.isAvailable` before cache operations
- Follow `category:key` naming convention for better organization

**Documentation**:
- New: `docs/cache-infrastructure.md` (comprehensive guide)
- Updated: `docs/genai-instructions.md` (added caching patterns)
- Updated: `docs/application-cluster.md` (added Redis cache section)
- Updated: `docs/api-reference.md` (added cache API documentation)

**Work Item**: W-143
**Version**: v1.6.0
**Release Date**: 2026-01-27

________________________________________________
## v1.5.1, W-142, 2026-01-25

**Commit:** `W-142, v1.5.1: deployment: copy LICENSE file to site installations`

**BUG FIX**: LICENSE file now properly copied to site installations during `npx jpulse configure` and `npx jpulse update`.

**Issue**:
- LICENSE file exists in framework root and is included in npm package (package.json files array)
- LICENSE is referenced in admin-facing documentation (docs/license.md, docs/README.md)
- LICENSE was not being copied to site installations, making it unavailable to site administrators
- This was an oversight in the deployment scripts

**Fix**:
- LICENSE file is now copied verbatim (no template processing) to site root during initial configuration
- LICENSE file is updated during framework updates to ensure it stays current
- Test validation includes LICENSE in expectedFiles array

**Code Changes**:

**bin/configure.js**:
- Added LICENSE file copying in `copySiteTemplates()` function (after README.md)
- Copies LICENSE verbatim from framework package root to site root

**bin/jpulse-update.js**:
- Added LICENSE file update during framework sync (after ATTENTION_README.txt)
- Ensures LICENSE stays current with framework version

**bin/test-cli.js**:
- Added `LICENSE` to `expectedFiles` validation array
- Ensures LICENSE presence is verified during deployment testing

**docs/dev/work-items.md**:
- Added W-142 work item documentation

**Work Item**: W-142
**Version**: v1.5.1
**Release Date**: 2026-01-25

________________________________________________
## v1.5.0, W-141, 2026-01-25

**Commit:** `W-141, v1.5.0: search: boolean operators (AND/OR/NOT) with exact match (breaking change)`

**FEATURE RELEASE + BREAKING CHANGE**: Advanced search with boolean operators for all schema-based queries. Exact match replaces fuzzy search as the new default, with MongoDB collation optimization for 10-100x performance improvement on large collections.

**Objectives**:
- Enable complex searches with boolean logic (AND/OR/NOT) within the same field
- Improve search predictability with exact match default (breaking change)
- Optimize query performance with MongoDB collation for exact matches
- Provide regex support for power users with security safeguards

**Key Features**:
- **Boolean Operators Within Same Field**:
  - OR: `,` (comma) → `status=active,pending` matches "active" OR "pending"
  - AND: `;` (semicolon) → `tags=python;async` matches "python" AND "async"
  - NOT: `!` (prefix) → `status=!terminated` matches NOT "terminated"
  - Complex combinations: `lunch=sushi;soup,pizza;salad;!vinegar` = (sushi AND soup) OR (pizza AND salad AND NOT vinegar)
  - Precedence: AND binds tighter than OR (parentheses-like grouping)
  - Multi-field AND unchanged: `role=admin&status=active` (standard query string)
- **Exact Match Default (Breaking Change)**:
  - Before v1.5.0: `status=active` matched "active", "inactive", "reactivate" (fuzzy contains)
  - After v1.5.0: `status=active` matches only "active" (case-insensitive anchored)
  - Migration: Use wildcards to restore fuzzy behavior: `status=*active*`
- **Wildcard Search**:
  - `*` only (removed `%` SQL-style wildcard)
  - `*term*` (contains), `term*` (starts with), `*term` (ends with)
  - Anchored at boundaries: `storm*` → `/^storm.*/i`
- **Regex Support for Power Users**:
  - Syntax: `/pattern/flags` → e.g., `/^BC[0-9]{4}/i`
  - Supported flags: `i` (case-insensitive), `m` (multiline), `s` (dotall)
  - Security: Pattern validation and length limit (max 200 chars) to prevent ReDoS attacks
- **MongoDB Collation Optimization**:
  - Exact matches use collation (10-100x faster on large collections with indexes)
  - Pattern/regex searches use regex fallback (no collation)
  - Auto-detection in `paginatedSearch` (no code changes needed)
- **Enhanced schemaBasedQuery API**:
  - Returns `{ query, useCollation, collation }` instead of plain query
  - Backward compatible (auto-detected by `paginatedSearch`)
  - New options parameter: `{ ignoreFields, multiFieldSearch }`
- **Multi-Field Search Option**:
  - New `multiFieldSearch` option for searching across multiple fields
  - Example: `name` parameter searches `firstName`, `lastName`, `username`
  - Replaces ad-hoc model-level $or logic with declarative config
- **StringQueryParser Class**:
  - ~250 line parser supporting complex boolean logic
  - Token-based protection for regex patterns during parsing
  - Collation eligibility detection
  - Security validation for user-provided regex
- **Cursor Pagination Fixes**:
  - Fixed RegExp serialization in cursors (previously lost as `{}`)
  - Fixed Date serialization/deserialization in cursors
  - Added `_serializeQuery` and `_deserializeQuery` helpers
  - Pagination now works correctly with filtered queries

**Code Changes**:

**webapp/utils/common.js**:
- Added `StringQueryParser` class (~250 lines) with boolean operator parsing
- Enhanced `schemaBasedQuery()` to return `{ query, useCollation, collation }` format
- Added options parameter support (backward compatible with array syntax)
- Added `_buildMultiFieldOr()` helper for multi-field search
- Added `_mergeFieldQueries()` helper for combining field queries
- Enhanced `paginatedSearch()` with auto-detection of enhanced query format
- Added collation support to `_paginatedOffsetSearch()` and `_paginatedCursorSearch()`
- Added `_serializeQuery()` and `_deserializeQuery()` helpers for cursor pagination
- Fixed RegExp and Date serialization in pagination cursors
- Removed deprecated `_convertQueryDates()` function (replaced by `_deserializeQuery`)
- Updated version to 1.5.0, release date to 2026-01-25

**webapp/model/user.js**:
- Updated `search()` to use new `schemaBasedQuery` enhanced format
- Replaced ad-hoc `name` $or logic with `multiFieldSearch` option
- Updated genai attribution to Cursor 2.4, Claude Sonnet 4.5

**webapp/model/log.js**:
- Updated `search()` to use new `schemaBasedQuery` enhanced format
- Updated genai attribution to Cursor 2.4, Claude Sonnet 4.5

**webapp/view/admin/users.shtml**:
- Updated pagination buttons to use `.jp-btn jp-btn-outline` classes for consistent theming

**webapp/view/admin/logs.shtml**:
- Updated pagination buttons to use `.jp-btn jp-btn-outline` classes for consistent theming

**webapp/view/jpulse-common.css**:
- Added `.jp-status-terminated` style (gray badge for terminated status)
- Updated `.jp-pagination` button styles to use standard button classes
- Added `.jp-pagination .jp-btn-outline:disabled` style to ensure outline visibility when disabled

**webapp/tests/unit/utils/common-utils-boolean-search.test.js** (NEW):
- Created comprehensive test suite with 60+ tests for StringQueryParser
- Test categories: Basic operators, wildcards, regex, NOT operator, complex combinations
- Edge cases: Protected characters, collation detection, security validation
- Query serialization/deserialization tests
- Advanced boolean search edge cases
- Real-world search scenarios

**webapp/tests/unit/log/log-basic.test.js**:
- Updated 15 tests to handle new `schemaBasedQuery` return format (access `result.query`)
- Updated expectations for exact match default and anchored wildcards

**webapp/tests/unit/utils/common-utils-advanced.test.js**:
- Updated 9 tests to handle new return format and exact match behavior
- Updated genai attribution to Cursor 2.4, Claude Sonnet 4.5

**webapp/tests/unit/utils/common-utils.test.js**:
- Updated 13 tests to handle new return format and exact match behavior
- Updated genai attribution to Cursor 2.4, Claude Sonnet 4.5

**docs/api-reference.md**:
- Updated version from v1.4.18 to v1.5.0
- Added comprehensive "Advanced Search Syntax" section (~150 lines)
- Documented boolean operators, exact match, wildcards, regex, performance tips
- Updated User Search and Log Search sections with cross-references
- Added migration guide from v1.4.x fuzzy search
- Removed redundant wildcard/date sections (consolidated into Advanced Search)

**docs/dev/work-items.md**:
- Updated W-141 entry with complete specifications and deliverables
- Marked W-140 as DONE
- Moved W-141 to IN_PROGRESS section
- Updated release prep template for v1.5.0

**docs/dev/design/W-141-search-with-boolean-operators.md** (NEW):
- Complete technical specification (~1080 lines)
- Architecture, implementation details, testing strategy
- Tech debt section for future enhancements

**Test Results**:
- **2009 total tests** (up from 1981)
- **All passing** ✅
- Unit tests: 1875 (up from 1847, +28 net)
- Integration tests: 105
- Test execution time: ~20 seconds

**Breaking Changes**:
1. **Default Search Behavior Changed from Fuzzy to Exact Match**:
   - Before: `status=active` matched "active", "inactive", "reactivate" (fuzzy contains)
   - After: `status=active` matches only "active" (case-insensitive anchored)
   - Impact: All string searches in User Search, Log Search, and custom schemas
2. **Removed `%` Wildcard** (SQL-style):
   - Use `*` instead for wildcards
   - Migration: Replace `field=value%` with `field=value*`

**Migration Steps**:
1. **Update Search Queries to Exact Match**:
   - Review existing search filters in UI and API calls
   - Add wildcards where fuzzy behavior is needed: `field=*value*`
   - Test critical search workflows
2. **Replace `%` Wildcards with `*`**:
   - Find and replace any `%` wildcards in codebase
   - Update documentation and examples
3. **Update Tests**:
   - Update test expectations for exact match behavior
   - Add tests for new boolean operators if applicable
4. **Review Performance**:
   - Exact matches now use collation (10-100x faster)
   - Monitor query performance improvements

**Work Item**: W-141
**Version**: v1.5.0
**Release Date**: 2026-01-25

________________________________________________
## v1.4.18, W-140, 2026-01-24

**Commit:** `W-140, v1.4.18: plugins: make plugin installs self-contained (install deps in plugin dir)`

**FEATURE RELEASE**: Improved plugin installation reliability in site deployments by installing plugin runtime dependencies in the plugin directory (self-contained installs), plus admin config UX hardening and theme-safe user settings plugin cards.

**Objectives**:
- Prevent plugins from breaking after `npm install` / `npm prune` in the site root
- Reduce dependency surprises for site admins

**Key Features**:
- **Self-Contained Plugin Installs**: Plugin CLI installs plugin runtime npm dependencies into `plugins/<name>/node_modules` during install/update in site context
- **Admin Config Hardening**: Blocks password-manager autofill on sensitive fields (`smtpPass`, `licenseKey`) and stabilizes dirty tracking
- **Theme-Safe Settings UI**: Removes inline plugin-card styling and hard-coded colors; standardizes date rendering using `jPulse.date.formatLocalDate()` / `jPulse.date.formatLocalDateAndTime()`
- **Dependency Cleanup**: Removed `otplib` from framework root dependencies

**Code Changes**:

**bin/plugin-manager-cli.js**:
- Added plugin-local runtime dependency installation for site context installs/updates to keep plugin dependencies self-contained

**webapp/view/admin/config.shtml**:
- Added autofill-blocking attributes for sensitive fields and improved dirty snapshot tracking to avoid false “unsaved changes” and autofill-induced overwrites

**webapp/view/user/settings.tmpl**:
- Removed inline plugin-card styling and hard-coded muted placeholder styles for theme compatibility
- Centralized date/datetime display using `jPulse.date.formatLocalDate()` / `jPulse.date.formatLocalDateAndTime()`

**webapp/view/jpulse-common.js**:
- Enhanced time formatting utilities to support consistent date/time display behavior

**package.json / package-lock.json**:
- Removed `otplib` dependency from the framework root

**Test Results**:
- Manual testing: Verified plugin installs remain functional after root `npm install` / `npm prune` by installing runtime deps into plugin-local `node_modules` (site context). Verified admin config sensitive fields are protected from password-manager autofill and dirty tracking is stable. Verified user settings plugin cards are theme-safe and date fields display consistently.
- Automated tests: Not run as part of this release prep

**Breaking Changes**:
- None - fully backward compatible

**Migration Steps**:
- No migration needed - changes are automatic for site installs/updates

**Work Item**: W-140
**Version**: v1.4.18
**Release Date**: 2026-01-24

________________________________________________
## v1.4.17, W-137, 2026-01-23

**Commit:** `W-137, v1.4.17: deployment: send license compliance report to jpulse.net`

**FEATURE RELEASE**: Daily compliance reporting system for Business Source License 1.1 with Additional Terms, enabling automated license compliance monitoring during BSL period (2026-2030).

**Objectives**:
- Monitor BSL 1.1 compliance during 2026-2030 period
- Identify deployments requiring commercial licensing
- Understand deployment landscape for product development

**Key Features**:
- **Automated Daily Reporting**: Sends anonymous usage reports to jpulse.net/api/1/site-monitor/report once per day
- **Randomized Schedule**: Current hour + random minute (0-59), stored in Redis, consistent per site, 30-minute window for flexibility
- **UUID Management**: Auto-generated UUID v4 during configure, stored in MongoDB ConfigModel for cluster consistency, priority: MongoDB > .env > generate new
- **Manifest Configuration**: MongoDB-based manifest section (license key/tier, compliance siteUuid/adminEmailOptIn), cluster-safe single source of truth, editable via Admin Dashboard → Site Configuration → Manifest
- **Compliance UI**: Client-side rendered compliance section in Admin Dashboard → System Status, shows status (compliant/warning/exempt-dev/violation), scheduled time (local HH:MM), last/next report timestamps, monitor URL (if opted-in), collapsible Request/Response transparency widget
- **Manual Send API**: POST /api/1/health/compliance/send-report (admin-only, bypasses timing for testing/troubleshooting)
- **Exponential Backoff**: 1min → 5min → 30min → 1hr → 6hr → 24hr (max) for network failures, graceful handling for air-gapped deployments
- **Server-Side Classification**: jpulse.net determines compliance status (grace periods, thresholds, environment detection), returns status to client for UI display
- **Optional Dashboard Access**: Admin email opt-in enables deployment dashboard at jpulse.net/site-monitor/[uuid] showing compliance status, health insights, usage history

**Code Changes**:

**webapp/model/config.js**:
- Added `data.manifest` schema with `license` (key, tier) and `compliance` (siteUuid, adminEmailOptIn) sections
- Implemented `ConfigModel.ensureManifestDefaults()` method (schema-driven, atomic, race-safe initialization)
- Added contextFilter to hide `data.manifest.license.key` from client (sensitive data)
- Special handling for empty string siteUuid (treated as missing to allow UUID initialization)

**webapp/controller/health.js**:
- Added compliance reporting implementation with scheduling, payload building, and API integration
- UUID initialization: checks MongoDB first, then .env (from configure), then generates new
- Randomized report timing: `_initializeReportTiming()` sets current hour + random minute in Redis
- `_isReportTime()` checks 30-minute window around scheduled time
- `_shouldSendReport()` respects 24h interval and exponential backoff
- `_buildCompliancePayload()` builds report from existing health metrics
- `_sendComplianceReport()` sends to jpulse.net with User-Agent header
- `_recordReportSent()` stores full response object, report, and timestamps (scheduled vs manual)
- `_handleReportFailure()` implements exponential backoff with Redis state
- `_getComplianceData()` builds compliance data structure for API (admin-only)
- `sendComplianceReport()` public API method for manual triggering
- `refreshGlobalConfig()` reloads config on changes via Redis broadcast
- Registered for `controller:config:data:changed` broadcast to reload admin email

**webapp/view/admin/system-status.shtml**:
- Added compliance section with client-side rendering (`renderCompliance()` method)
- Status display with icons (✓, ⚠️, ℹ️, ❌) and human-readable text
- Warning banner (only if status === "warning")
- Reporting failed notice (if >48h since last report)
- Scheduled time display as local HH:MM (derived from scheduled HH:MM UTC)
- Last/next report timestamps with browser timezone formatting
- Monitor URL link (only if opted-in and UUID exists)
- Collapsible `<details>` widget with Request/Response side-by-side (responsive grid)
- Transparency text with privacy policy link

**webapp/view/admin/config.shtml**:
- Added tabbed interface (Email | Broadcast | Manifest)
- Manifest tab with license key (password field with toggle), license tier (select), site UUID (read-only), admin email opt-in (select with description)
- Generic form change detection using event delegation (input/change events on form)

**bin/config-registry.js**:
- Added `JPULSE_SITE_UUID` (auto-generated UUID v4, no prompting)
- Added `JPULSE_LICENSE_ACCEPTANCE` (mandatory prompt, exits if not accepted)
- Added `JPULSE_ADMIN_EMAIL_OPT_IN` (optional prompt for dashboard access)

**bin/configure.js**:
- Added compliance notice display at end of configuration
- Shows opt-in/opt-out status and monitor URL (if opted-in)
- Displays where to change opt-in setting (Admin Dashboard → Site Configuration)

**webapp/utils/bootstrap.js**:
- Added `initializeComplianceScheduler()` call at Step 11.1 (after HealthController.initialize())
- 15-minute check interval with random delay (0-14 min) to spread load
- Initial check after 5 minutes with random delay
- Skipped in test environments

**webapp/routes.js**:
- Added `POST /api/1/health/compliance/send-report` route (admin-only)

**webapp/tests/unit/controller/health-compliance.test.js**:
- New test file with unit tests for compliance scheduling and state management
- Tests for `_shouldSendReport()` (window gating, backoff behavior)
- Tests for `_recordReportSent()` (scheduled vs manual timestamp behavior)
- Tests for `_getComplianceData()` (next scheduled timestamp behavior)

**webapp/tests/unit/config/config-manifest.test.js**:
- New test file with unit tests for manifest defaults
- Tests for schema presence and contextFilter hiding license key
- Tests for `ensureManifestDefaults()` merge behavior

**LICENSE**:
- Added Section 11: USAGE REPORTING (BSL Period Only) with 5 subsections
- Time-limited compliance (automatically ends 2030-01-01 on AGPL conversion)
- Privacy-compliant (GDPR/CCPA addressed)
- Air-gapped deployment accommodation
- Graceful failure handling (network issues not violations)

**Documentation**:
- `docs/license.md`: Added "Site Monitoring (BSL Period Only)" section with technical details and enforcement
- `docs/site-administration.md`: Added Manifest section, updated System Status documentation
- `docs/installation.md`: Added license acceptance and compliance information
- `docs/getting-started.md`: Added license acceptance and compliance information
- `docs/deployment.md`: Added compliance reporting information for production deployments
- `docs/README.md`: Added License Guide crosslinks

**Breaking Changes**:
- None - fully backward compatible

**Migration Steps**:
- No migration needed - new feature automatically enabled
- Existing deployments will generate UUID on first startup
- Configure script prompts for license acceptance on next run

**Work Item**: W-137
**Version**: v1.4.17
**Release Date**: 2026-01-23

________________________________________________
## v1.4.16, W-136, 2026-01-16

**Commit:** `W-136, v1.4.16: handlebars: add array helpers, json.parse helper, logical block helpers, native type system`

**FEATURE RELEASE**: Comprehensive array manipulation system with 10 helpers, json.parse for explicit JSON parsing, native type system with performance-optimized value store, and block logical/comparison helpers.

**Objectives**:
- Provide comprehensive array manipulation capabilities in Handlebars templates
- Enable explicit JSON parsing to native types
- Implement native type system for correct boolean evaluation and efficient data passing
- Optimize performance by eliminating repeated JSON.stringify/parse cycles
- Add block-level logical and comparison helpers for conditional content

**Key Features**:
- **10 New Array Helpers**: All organized under `array.*` namespace
  - **Phase 1 - Array Access**:
    - `{{array.at}}` - Get element at index (0-based, positive only)
    - `{{array.first}}` - Get first element
    - `{{array.last}}` - Get last element
    - `{{array.includes}}` - Check if array contains value (returns native boolean)
    - `{{array.isEmpty}}` - Check if array/object is empty (returns native boolean)
    - `{{array.join}}` - Join array elements with separator
    - `{{array.length}}` - Get array/object length (returns string)
  - **Phase 2 - Array Manipulation**:
    - `{{array.concat}}` - Concatenate multiple arrays (returns native array)
    - `{{array.reverse}}` - Reverse array order (non-mutating, returns native array)
    - `{{array.sort}}` - Sort array with smart features:
      - Auto-detect type (number vs string)
      - Object sorting: `sortBy="property.path"` with nested path support
      - Type override: `sortAs="number"` or `sortAs="string"`
      - Reverse order: `reverse=true`
      - Locale-aware string sorting
      - Null-safe (null/undefined sort to end)
      - Uses `global.CommonUtils.getValueByPath()` for nested properties
- **JSON Parse Helper**: `{{json.parse '["a","b"]'}}` - Parse JSON strings to native arrays/objects
- **Native Type System**:
  - Boolean helpers return native `true`/`false` (not strings)
  - Array/object helpers return native arrays/objects
  - Numbers remain numbers
  - Final stringification only at render time
  - Prevents string "false" being truthy in conditionals
  - Enables efficient data passing between helpers
- **Value Store Performance Optimization**:
  - Native values stored with `__VALUE_N__` placeholders
  - Prevents repeated JSON.stringify/parse cycles in nested operations
  - Single stringification at end of processing
  - Optimized for complex nested expressions like `{{array.sort (array.concat (array.reverse arr1) arr2)}}`
- **Block Logical/Comparison Helpers**:
  - Logical: `{{#and}}`, `{{#or}}`, `{{#not}}`
  - Comparison: `{{#eq}}`, `{{#ne}}`, `{{#gt}}`, `{{#gte}}`, `{{#lt}}`, `{{#lte}}`
  - All support `{{else}}` for conditional content blocks

**Code Changes**:

**webapp/controller/handlebar.js**:
- Added 10 array helper descriptions to `HANDLEBARS_DESCRIPTIONS` array (lines 46-52)
- Added json.parse helper description to `HANDLEBARS_DESCRIPTIONS` array (line 72)
- Implemented `_handleArray` function with 10 operations (lines 2706-2946, ~240 lines):
  - `case 'at'`: Get element by index (0-based, positive only)
  - `case 'first'`: Get first element
  - `case 'last'`: Get last element
  - `case 'includes'`: Check membership (returns native boolean)
  - `case 'isEmpty'`: Check empty (supports arrays and objects, returns native boolean)
  - `case 'join'`: Join with separator
  - `case 'length'`: Get size (supports arrays and objects)
  - `case 'concat'`: Merge multiple arrays (returns native array)
  - `case 'reverse'`: Reverse order (non-mutating, returns native array)
  - `case 'sort'`: Smart sorting (primitive and object arrays, returns native array)
- Implemented `_handleJsonParse` function for parsing JSON strings (lines 2948-2978)
- Implemented `_handleBlockLogical` function for logical block helpers (lines 1590-1610)
- Implemented `_handleBlockComparison` function for comparison block helpers (lines 1612-1632)
- Native type system changes:
  - Final stringification in `HandlebarController.expandHandlebars` (lines 1053-1063)
  - Updated all boolean helpers to return native boolean (lines 2009-2168)
  - Fixed `file.list` to return native array (lines 3397-3627)
  - Updated `{{#each}}` to handle native arrays (lines 1702-1774)
  - Removed auto-parsing logic
- Value store performance optimization:
  - `valueStore` and `valueStoreCounter` as closure variables in `_expandHandlebars` (lines 1138-1139)
  - `_resolveSubexpression` stores non-string results in valueStore (lines 1400-1411)
  - `_resolveHandlebars` stores non-string results in valueStore (lines 3935-3947)
  - Final pass in `_expandHandlebars` replaces placeholders with JSON.stringify (lines 3977-3984)
  - `restoreValues` function preserves special object types (Date, RegExp) (lines 1542-1565)

**webapp/tests/unit/controller/handlebar-array-helpers.test.js**:
- New test file with 100 comprehensive tests for all array helpers
- Tests for phase 1 helpers (at, first, last, includes, isEmpty, join, length): 77 tests
- Tests for phase 2 helpers (concat, reverse, sort): 23 tests
  - concat: 4 tests (multiple arrays, single array, non-array skip, empty)
  - reverse: 4 tests (numeric, string, non-mutating, non-array)
  - sort: 15 tests (primitives auto-detect/sortAs/reverse/edge, objects sortBy/nested/sortAs/reverse/missing-props/nulls)
- All tests use `json.parse` for explicit JSON parsing
- All tests passing

**docs/handlebars.md**:
- Added "Type System" section explaining native types (lines 17-69)
- Added "Array Helpers" section with 10 helpers documented (lines 1129-1397)
  - Documented supported input types, shared behavior
  - Individual helper documentation with syntax, examples, notes
  - Common use cases with practical examples
- Added "JSON Helpers" section with json.parse documented (lines 1399-1444)
  - Note about json.stringify not needed (automatic at render time)
- Updated all examples to use `json.parse` for JSON strings
- Version bumped to v1.4.16 (line 1)

**Breaking Changes**:
- None - fully backward compatible

**Migration Steps**:
- No migration needed - purely additive feature

**Work Item**: W-136
**Version**: v1.4.16
**Release Date**: 2026-01-16

________________________________________________
## v1.4.15, W-135, 2026-01-15

**Commit:** `W-135, v1.4.15: handlebars: add string manipulation helpers`

**FEATURE RELEASE**: 10 powerful string manipulation helpers with variadic support for enhanced template flexibility.

**Objectives**:
- Provide comprehensive string manipulation capabilities in Handlebars templates
- Enable variadic support (1+ arguments) for all string helpers
- Implement smart English title casing with punctuation preservation
- Add HTML to text/markdown conversion helpers
- Maintain security with XSS prevention helper

**Key Features**:
- **10 New String Helpers**: All organized under `string.*` namespace
  - `{{string.length}}` - Returns string length as numeric string
  - `{{string.lowercase}}` - Converts to lowercase
  - `{{string.uppercase}}` - Converts to uppercase
  - `{{string.titlecase}}` - Smart English title case (preserves punctuation)
  - `{{string.slugify}}` - URL-friendly slugs (removes diacritics, handles punctuation)
  - `{{string.urlEncode}}` - URL encode string
  - `{{string.urlDecode}}` - URL decode string
  - `{{string.htmlEscape}}` - Escape HTML for XSS prevention
  - `{{string.htmlToText}}` - Smart HTML to text conversion
  - `{{string.htmlToMd}}` - HTML to Markdown conversion
- **Variadic Support**: All helpers accept 1+ arguments, concatenate first, then apply operation
  - Example: `{{string.lowercase user.firstName " " user.lastName}}` → `"john doe"`
- **Smart Titlecase**: English grammar rules, doesn't capitalize articles/prepositions unless first/last word
  - Preserves punctuation: periods, colons, slashes, quotes, parentheses, brackets
  - Example: `{{string.titlecase "the lord of the rings"}}` → `"The Lord of the Rings"`
- **Smart Slugify**: Removes diacritics, converts punctuation to hyphens, no length limit
  - Example: `{{string.slugify "Café: The Story!"}}` → `"cafe-the-story"`
- **HTML to Text**: Smart tag removal with word boundary preservation, entity decoding, whitespace normalization
- **HTML to Markdown**: Converts headings, lists (ul/ol), links, formatting (bold/italic/code), paragraphs, images (alt text), basic tables
  - Handles HTML attributes gracefully (class, style, etc. stripped correctly)
  - Documented limitations: no nested lists, basic table support, no code blocks

**Code Changes**:

**webapp/controller/handlebar.js**:
- Added 10 helper descriptions to `HANDLEBARS_DESCRIPTIONS` array (lines 83-92)
- Added case labels for new helpers in `_handleString` switch statement (lines 1247-1256)
- Implemented all 10 helper functions in `_handleString` (lines 2418-2638, ~250 lines)
  - `case 'length'`: Variadic, returns string length as string
  - `case 'lowercase'`: Variadic, converts to lowercase
  - `case 'uppercase'`: Variadic, converts to uppercase
  - `case 'titlecase'`: Variadic, smart English title case with punctuation preservation
  - `case 'slugify'`: Variadic, URL-friendly slugs with diacritic removal and punctuation handling
  - `case 'urlEncode'`: Variadic, URL encode
  - `case 'urlDecode'`: Variadic, URL decode with error handling
  - `case 'htmlEscape'`: Variadic, escape HTML entities for XSS prevention
  - `case 'htmlToText'`: Variadic, smart HTML to text conversion (tag removal, entity decoding, whitespace normalization)
  - `case 'htmlToMd'`: Variadic, HTML to Markdown conversion (headings, lists, links, formatting, images, tables)
- Bug fix (line 1437): Changed named argument regex from `/^(\w+)=(.+)$/` to `/^(\w+(?:\.\w+)*)=(.+)$/`
  - Now supports dot notation in named arguments (e.g., `config.theme="dark"`)
  - Prevents HTML attributes like `class="foo"` from being parsed as named arguments
- Bug fix (line 2528): Changed tag removal regex from `/<\w[^>]*>/g` to `/<\/?\w[^>]*>/g`
  - Now matches both opening (`<b>`) and closing (`</b>`) tags
  - Preserves word boundaries in `htmlToText` helper

**webapp/tests/unit/controller/handlebar-string-manipulation.test.js**:
- Created comprehensive test file with 80+ tests for all 10 helpers
- Single argument tests, multiple arguments (variadic) tests
- Empty string, null, undefined input tests
- Special characters, unicode, diacritics tests
- HTML entities, complex HTML structures tests
- Integration tests (chaining helpers, conditionals, custom variables)
- All tests passing

**docs/handlebars.md**:
- Added "Shared Behavior" section for string helpers (variadic support, empty handling)
- Documented all 10 helpers in alphabetical order with:
  - Description, syntax, examples, features, notes
  - `string.htmlEscape`: Security note about XSS prevention
  - `string.htmlToMd`: Documented limitations (nested lists, tables, code blocks)
  - `string.htmlToMd`: "Handles HTML attributes gracefully" section
- Updated "Common Use Cases" with examples using new helpers
- Enhanced `string.titlecase` documentation with punctuation examples
- Enhanced `string.slugify` documentation with punctuation handling

**Breaking Changes**:
- None - fully backward compatible

**Migration Steps**:
- No migration needed - purely additive feature

**Work Item**: W-135
**Version**: v1.4.15
**Release Date**: 2026-01-15

________________________________________________
## v1.4.14, W-134, 2026-01-14

**Commit:** `W-134, v1.4.14: user view: create SPA for public profiles, user dashboard and user settings`

**FEATURE RELEASE**: Complete Single Page Application (SPA) for user views with public profiles, user dashboard, and settings.

**Objectives**:
- Create intuitive UX for viewing user profiles and settings
- Enable public profile viewing for collaboration features
- Implement config-driven access control with field filtering
- Build pure HTML/JavaScript SPA without Vue.js (reference implementation)

**Key Features**:
- **Single Page Application (SPA)**: Client-side routing with `history.pushState()` and `popstate` events
  - `/user/` - dashboard/directory (config-driven, public or authenticated)
  - `/user/me` - my dashboard (authenticated, reserved route)
  - `/user/settings` - settings page (authenticated, renamed from profile.shtml)
  - `/user/{username}` - public profile view (config-driven visibility)
- **Reserved Username Validation**: Blocks 'settings' and 'me' on signup to protect routing
- **Config-Driven Public Profile Access**: `controller.user.profile` in `app.conf`
  - `withoutAuth.allowed`: Controls unauthenticated access (true/false)
  - `withAuth.allowed`: Controls authenticated access (true/false)
  - `fields`: Additional fields beyond always-included (email, bio, etc.)
  - Admins always have full access to all fields
- **Field Filtering**: Helper methods filter sensitive data from public profile responses
  - Always included: `_id`, `username`, `displayName`, `avatar`, `createdAt`
  - Admin-only fields: `email`, `role`, `lastLogin`, `status`, etc.
- **New API Endpoint**: `GET /api/1/user/public/:id` (supports ObjectId or username)
- **Updated API Endpoint**: `GET /api/1/user/search` changed from admin-only to policy-based access
- **Dynamic User Dropdown Menu**: Data-driven from `jpulse-navigation.js`
  - Desktop: hover to open, click link to navigate
  - Mobile: tap to toggle, tap link to navigate
- **Dashboard Configuration**: `view.user.index` in `app.conf`
  - Config-driven stats cards and nav cards
  - Separate configs for `withoutAuth` and `withAuth` states
- **Full i18n Support**: 18 new translation keys for all user-facing text
- **Search Limit**: User search limited to 50 results (no pagination)
- **i18n Audit Enhancements**: New `// i18n-audit-ignore` directive for legitimate dynamic keys

**Code Changes**:

**webapp/model/user.js**:
- Added reserved username validation in `validate()` method
  - Checks `appConfig.model.user.reservedUsernames` (default: ['settings', 'me'])
  - Case-insensitive validation
  - Only blocks on new user creation (not updates)

**webapp/controller/user.js**:
- Added `_checkPublicProfilePolicy(req)` private helper method
  - Determines if public profile access is allowed for authenticated/unauthenticated users
  - Preserves admin access regardless of policy
- Added `_filterPublicProfileFields(user, req)` private helper method
  - Filters user object fields based on `appConfig.controller.user.profile` policy
  - Always includes: `_id`, `username`, `displayName`, `avatar`, `createdAt`
  - Configurable fields: specified in `controller.user.profile.withoutAuth.fields` or `withAuth.fields`
  - Admin-visible fields: all fields for admins
  - Excludes sensitive data: `passwordHash`, `sessions`, etc.
- Updated `search()` method:
  - Added `_checkPublicProfilePolicy(req)` access control
  - Map results through `_filterPublicProfileFields(user, req)`
- Added `getPublic(req, res)` method:
  - New endpoint for public profile lookup by username or ObjectId
  - Incorporates access policy and field filtering
  - Returns 403 if policy disallows access

**webapp/routes.js**:
- Removed `AuthController.requireRole(adminRoles)` middleware from `GET /api/1/user/search`
- Added `router.get('/api/1/user/public/:id', UserController.getPublic)`

**webapp/view/user/index.shtml**:
- Created SPA entry point with client-side routing
- Routes: `/user/`, `/user/me`, `/user/settings`, `/user/{username}`
- Async functions for `initRouter()`, `loadRoute()`, `navigate()`
- `history.pushState()` and `popstate` event handling
- Dynamic content loading via `jPulse.api.get()`

**webapp/view/user/dashboard.tmpl**:
- Created dashboard template with config-driven cards
- User search form with 50 result limit
- Stats cards (authenticated state)
- Nav cards (login, signup, settings, admin)

**webapp/view/user/me.tmpl**:
- Created authenticated user dashboard template
- Displays current user info
- Links to settings and dashboard

**webapp/view/user/profile.tmpl**:
- Created public profile view template
- Displays username, display name, avatar, bio, joined date
- Config-driven field visibility

**webapp/view/user/settings.tmpl**:
- Created settings template (moved from profile.shtml)
- Profile editing form
- Password change form
- Theme preferences

**webapp/view/user/profile.shtml**:
- Deleted (replaced by SPA templates)

**webapp/view/jpulse-common.js**:
- Enhanced `navigation.init()` with `userDropdown` parameter
  - Desktop: hover to open dropdown
  - Mobile: tap to toggle dropdown
  - Click outside to close
  - Escape key to close

**webapp/view/jpulse-footer.tmpl**:
- Updated to dynamically render user dropdown from navigation data
- Removed hardcoded user menu structure

**webapp/view/jpulse-navigation.js**:
- Restructured user menu for dropdown and breadcrumb support
- Added `hideInDropdown: true` flag for user menu items
- Removed old `user.overview` and `user.profile` entries
- Added new `user.settings` entry

**webapp/app.conf**:
- Added `model.user.reservedUsernames: ['settings', 'me']`
- Added `controller.user.profile` configuration:
  - `withoutAuth.allowed`: false (default)
  - `withoutAuth.fields`: [] (default)
  - `withAuth.allowed`: true (default)
  - `withAuth.fields`: ['email'] (default)
- Added `view.user.index` configuration:
  - `withoutAuth.enabled`: true
  - `withoutAuth.statsCards`: true
  - `withoutAuth.navCards`: ['login', 'signup']
  - `withAuth.enabled`: true
  - `withAuth.statsCards`: true
  - `withAuth.navCards`: ['me', 'settings', 'admin']
- Fixed `controller.handlebar.contextFilter` paths (removed redundant `appConfig.` prefix)
  - `withoutAuth`: ['system'] instead of ['appConfig.system']
  - `alwaysAllow`: ['system.defaultTheme'] instead of ['appConfig.system.defaultTheme']

**webapp/controller/handlebar.js**:
- Added `// i18n-audit-ignore` comments for dynamic i18n keys (4 locations)
  - Line ~2730: `momentKey` in `_handleDateFromNow()`
  - Line ~2740: `separatorKey` in `_handleDateFromNow()`
  - Line ~2761: `i18nKey` in `_handleDateFromNow()`
  - Line ~2798: `rangeKey` in `_handleDateFromNow()`

**webapp/translations/en.conf**:
- Added 18 new i18n keys:
  - `view.user.index.dashboardTitle`: "User Dashboard"
  - `view.user.index.searchPlaceholder`: "Search users..."
  - `view.user.index.searchButton`: "Search"
  - `view.user.index.noResults`: "No users found."
  - `view.user.index.loginCard`: "Login"
  - `view.user.index.signupCard`: "Sign Up"
  - `view.user.index.meCard`: "My Dashboard"
  - `view.user.index.settingsCard`: "Settings"
  - `view.user.index.adminCard`: "Admin"
  - `view.user.settings.title`: "User Settings"
  - `view.user.settings.profileSection`: "Profile"
  - `view.user.settings.passwordSection`: "Password"
  - `view.user.settings.preferencesSection`: "Preferences"
  - `view.user.settings.saveButton`: "Save Changes"
  - `view.user.settings.cancelButton`: "Cancel"
  - `view.user.settings.savedToast`: "Settings saved successfully"
  - `view.user.settings.errorToast`: "Error saving settings: %ERROR%"
  - `view.user.settings.reservedUsernameError`: "Username '%USERNAME%' is reserved and cannot be used."

**webapp/translations/de.conf**:
- Added 18 new i18n keys with German translations

**webapp/tests/unit/model/user-reserved-usernames.test.js**:
- Created new unit test file with 18 tests for reserved username validation
  - Tests for rejection of reserved names
  - Tests for case-insensitivity
  - Tests for grandfathering on update
  - Tests for custom config
  - Tests for error message content

**webapp/tests/unit/i18n/utils/key-extractor.js**:
- Added support for `// i18n-audit-ignore` directive
  - Checks for directive on same line as `global.i18n.translate()` calls
  - Suppresses dynamic key warnings if directive found
  - Implemented in 3 places (variable, string concatenation, template literal patterns)

**webapp/tests/unit/utils/jpulse-ui-navigation.test.js**:
- Updated 49 test calls to use `siteNavigation` parameter instead of `navigation`

**webapp/tests/unit/controller/handlebar-appconfig-alwaysallow.test.js**:
- Fixed `contextFilter` paths in test (removed `appConfig.` prefix)

**docs/api-reference.md**:
- Added comprehensive documentation for `GET /api/1/user/public/:id`
  - Route, middleware, authentication, access control policies
  - Always-included and configurable fields
  - Admin access, URL parameters, example requests, success/error responses
- Updated `GET /api/1/user/search` documentation
  - Clarified middleware removal (access control handled in controller)
  - Mentioned configurable access policy
  - Added note about search results respecting field filtering

**docs/mpa-vs-spa.md**:
- Added new section: "SPA Implementation Reference: User Profile SPA"
  - Uses `/user/` SPA as practical example of pure HTML/JS SPA
  - Key features, routes, file structure, key implementation details
  - Code examples for SPA entry point and component template
- Updated comparison table to include `/user/` as SPA example

**Documentation**:
- Updated README.md and docs/README.md with v1.4.14 release highlights
- Updated CHANGELOG.md with W-134 details
- Updated work-items.md to mark W-134 as IN_PROGRESS with full deliverables

**Breaking Changes**:
- Removed `webapp/view/user/profile.shtml` (replaced by SPA at `/user/settings`)
- Changed `GET /api/1/user/search` from admin-only to policy-based access (configurable)
- Changed `contextFilter` paths format in `app.conf` (remove `appConfig.` prefix)

**Migration Steps**:
- Update any bookmarks from `/user/profile.shtml` to `/user/settings`
- Update `app.conf` if using custom `contextFilter` paths (remove `appConfig.` prefix)
- Configure `controller.user.profile` in `app.conf` if default access policies don't match requirements

**Work Item**: W-134
**Version**: v1.4.14
**Release Date**: 2026-01-14

________________________________________________
## v1.4.13, W-133, 2026-01-13

**Commit:** `W-133, v1.4.13: handlebars: add date.add, date.diff helpers, add user.timezone context, expand handlebars in broadcast messages`

**FEATURE RELEASE**: Enhanced Handlebars date helpers with date arithmetic and broadcast message Handlebars expansion.

**Objectives**:
- Ability for site admins to set a broadcast message like "Scheduled downtime in 3 days, 18 hours"
- Support date arithmetic operations in Handlebars templates
- Provide browser timezone in context for authenticated and unauthenticated users

**Key Features**:
- **New `{{date.add}}` Helper**: Add or subtract time units from a date
  - Symmetrical API: `value` and `unit` parameters (e.g., `value=7 unit="days"`)
  - Supports all time units: years, months, weeks, days, hours, minutes, seconds, milliseconds
  - Use negative values to subtract (e.g., `value=-7 unit="days"`)
  - Supports singular and plural unit names (e.g., `"day"` or `"days"`)
  - Returns timestamp in milliseconds
- **New `{{date.diff}}` Helper**: Calculate difference between two dates
  - Returns difference in specified unit (default: milliseconds)
  - Supports all time units: years, months, weeks, days, hours, minutes, seconds, milliseconds
  - If only one date provided, uses current time as second date
  - Returns negative values when first date is later than second date
- **Broadcast Message Handlebars Expansion**: Broadcast messages can now contain Handlebars expressions
  - Server-side expansion at context build time
  - Conditional expansion: only expands if message contains `{{` (performance optimization)
  - Caching: reuses expanded message if already computed (prevents re-expansion on recursive calls)
  - Error handling: falls back to raw message if expansion fails
  - Expanded message stored in `appConfig.system.broadcastMessage` for template use
- **`{{user.timezone}}` Context Variable**: Browser timezone available in Handlebars context
  - Shows IANA timezone (e.g., `America/Los_Angeles`)
  - Available for both authenticated and unauthenticated users
  - Falls back to server timezone if browser cookie not found
  - Used automatically by `{{date.format timezone="browser"}}` helper
- **Format Token Changes**: `%TIME%` and `%DATETIME%` now show `hours:minutes` (no seconds)
  - Simplified time display for better readability
  - Backward compatible with existing templates

**Code Changes**:

**webapp/controller/handlebar.js**:
- Added `{{date.add}}` helper: `_handleDateAdd()` function
  - Supports years, months, weeks, days, hours, minutes, seconds, milliseconds
  - Symmetrical API with `value` and `unit` parameters
  - Handles singular and plural unit names
  - Returns timestamp in milliseconds
- Added `{{date.diff}}` helper: `_handleDateDiff()` function
  - Calculates difference between two dates in specified unit
  - Default unit: milliseconds
  - Supports approximate calculations for years and months
  - Rounds results for non-millisecond units (2 decimal places)
- Added `_parseDateValue()` shared helper function
  - Centralizes date parsing logic for code reuse
  - Used by `_handleDateParse()`, `_handleDateFormat()`, `_handleDateFromNow()`, `_handleDateAdd()`, `_handleDateDiff()`
- Enhanced `_buildInternalContext()`:
  - Added `user.timezone` to context (from cookie, fallback to server timezone)
  - Added broadcast message Handlebars expansion logic
  - Conditional expansion only if message contains `{{`
  - Caching check to prevent re-expansion on recursive calls
  - Stores expanded message in `appConfig.system.broadcastMessage`
- Fixed timezone conversion bug: changed `const date` to `let date` in `_handleDateFormat()` to allow reassignment during timezone offset application
- Updated `_handleDateFormat()` to use `user.timezone` from context instead of reading cookie directly
- Changed `%TIME%` and `%DATETIME%` format tokens to show `hours:minutes` instead of `hours:minutes:seconds`

**webapp/view/jpulse-footer.tmpl**:
- Changed from `{{siteConfig.broadcast.message}}` to `{{appConfig.system.broadcastMessage}}` to use expanded message

**webapp/app.conf**:
- Added `'appConfig.system.broadcastMessage'` to `controller.handlebar.contextFilter.alwaysAllow` to ensure expanded message is visible to unauthenticated users

**webapp/tests/unit/controller/handlebar-date-helpers.test.js**:
- Added 17 unit tests for `{{date.add}}` helper:
  - All time units (years, months, weeks, days, hours, minutes, seconds, milliseconds)
  - Positive and negative values (addition and subtraction)
  - Current time fallback when no date provided
  - ISO date strings and timestamp numbers
  - Singular and plural unit names
  - Error handling (invalid dates, missing parameters, invalid units)
  - Month overflow handling
- Added 16 unit tests for `{{date.diff}}` helper:
  - All time units (years, months, weeks, days, hours, minutes, seconds, milliseconds)
  - Negative differences (when first date is later)
  - Current time fallback when only one date provided
  - ISO date strings and timestamp numbers
  - Singular and plural unit names, `ms` alias
  - Error handling (invalid dates)
  - Rounding for non-millisecond units
- Updated existing tests for `%TIME%` and `%DATETIME%` format changes (removed seconds)
- Updated timezone conversion tests to verify correct conversion (not showing UTC when browser timezone is set)

**docs/handlebars.md**:
- Added documentation for `{{date.add}}` helper with examples
- Added documentation for `{{date.diff}}` helper with examples
- Updated `{{date.format}}` documentation to reflect `%TIME%` and `%DATETIME%` format changes
- Added example showing scheduled downtime broadcast message with Handlebars expressions

**Documentation**:
- Updated README.md and docs/README.md with v1.4.13 release highlights
- Updated CHANGELOG.md with W-133 details
- Updated work-items.md to mark W-133 as completed with full deliverables

**Bug Fixes**:
- Fixed timezone conversion bug: `const date` prevented reassignment during timezone offset application
- Fixed broadcast message not visible to unauthenticated users (added to `alwaysAllow` context filter)

**Breaking Changes**:
- `%TIME%` and `%DATETIME%` format tokens now show `hours:minutes` instead of `hours:minutes:seconds` (simplified format)

**Migration Steps**:
- If templates rely on seconds in `%TIME%` or `%DATETIME%`, use `%H%:%MIN%:%SEC%` for full time display
- Broadcast messages with Handlebars expressions are now automatically expanded (no action needed)

**Work Item**: W-133
**Version**: v1.4.13
**Release Date**: 2026-01-13

________________________________________________
## v1.4.12, W-132, 2026-01-12

**Commit:** `W-132, v1.4.12: handlebars: add date.fromNow helper, add local timezone to date.format helper`

**FEATURE RELEASE**: Enhanced Handlebars date helpers with timezone support and new relative time formatting.

**Objectives**:
- Ability to specify a count down broadcast message like "scheduled downtime this Saturday, starting in 4 days, 23 hours"
- Support local timezone formatting for local server time and local browser time

**Key Features**:
- **New `{{date.fromNow}}` Helper**: Formats dates as relative time from now (e.g., "in 6 days, 13 hours" for future dates or "2 hours ago" for past dates)
  - Format parameter: `long`/`short` with units (1-3), default: `long 2`
  - Supports past and future dates with proper prefixes/suffixes
  - Full i18n support with translations for all time units and templates
  - Handles very recent times (< 1 second) with moment translations
- **Enhanced `{{date.format}}` Timezone Support**:
  - `timezone="server"` - Server's local timezone
  - `timezone="browser"` - Browser timezone (from cookie, fallback to server), also supports aliases: `"client"`, `"user"`, `"view"`
  - `timezone="America/Los_Angeles"` - Specific IANA timezone database name
  - Default: UTC (backward compatible)
- **Automatic Browser Timezone Detection**: Browser timezone automatically detected on page load and stored in cookie (30-day TTL, auto-updates when user travels)
- **ISO Format with Timezone Offset**: When timezone is specified, ISO format displays offset (e.g., `-08:00`, `+09:00`) instead of `Z`

**Code Changes**:

**webapp/view/jpulse-common.js**:
- Added browser timezone detection in `jPulse.dom.ready()` callback
- Uses `Intl.DateTimeFormat().resolvedOptions().timeZone` to detect browser timezone
- Sets/updates `timezone` cookie if changed (hybrid approach, 30-day TTL)
- Cookie persists across sessions and auto-updates when user travels

**webapp/controller/handlebar.js**:
- Added `{{date.fromNow}}` helper: `_handleDateFromNow()` function with i18n support
  - Calculates relative time from now (past/future)
  - Supports format parameter: `long`/`short` with units (1-3)
  - Handles years, months, weeks, days, hours, minutes, seconds
  - Returns "just now" / "in a moment" for very recent times (< 1 second) in long format
  - Returns "0s ago" / "in 0s" for very recent times in short format
  - Full i18n integration with translation lookups for units, separators, and templates
- Enhanced `{{date.format}}` helper with timezone support:
  - Added `_getTimezoneOffset(date, timezone)` function using sv-SE locale format
  - Added `_getServerTimezone()` function (Intl API or process.env.TZ fallback)
  - Added `_parseCookie(req, name)` function for manual cookie parsing fallback
  - Updated `_handleDateFormat()` to support timezone parameter
  - Simplified offset calculation: uses `toLocaleString('sv-SE')` and Date parsing
  - No caching of offset (calculated per call, handles DST correctly)
  - ISO format timezone offset handling (replaces `Z` with `+/-HH:MM` format)
  - Fallback: browser timezone falls back to server timezone if cookie not available

**webapp/translations/en.conf, de.conf**:
- Added `controller.handlebar.date.fromNow` translation keys:
  - `pastRange`, `futureRange` templates with `{{range}}` placeholder
  - `pastMoment`, `futureMoment` for very recent times
  - `long` object with singular/plural forms for all units (year, month, week, day, hour, minute, second)
  - `short` object with abbreviations (singular keys only)
  - `separator` for joining multiple units

**webapp/tests/unit/controller/handlebar-date-helpers.test.js**:
- Added 18 tests for `{{date.fromNow}}` helper:
  - Future and past dates with all format options (long/short, 1-3 units)
  - Very recent dates (< 1 second)
  - Different input types (Date, timestamp, ISO string)
  - Error handling (invalid, empty, null)
- Added 12 tests for `{{date.format}}` timezone support:
  - Server timezone, browser timezone (with/without cookie), specific IANA timezone
  - ISO format with positive/negative timezone offsets
  - Timezone aliases (client, user, view)
  - Invalid timezone handling
  - Format tokens with timezone

**docs/handlebars.md**:
- Updated `{{date.format}}` documentation with timezone examples and parameter table
- Added complete `{{date.fromNow}}` documentation section:
  - Format parameter table (long/short with 1-3 units)
  - Time units explanation
  - Past vs future behavior
  - Use cases and examples

**Documentation**:
- Updated README.md and docs/README.md with v1.4.12 release highlights
- Updated CHANGELOG.md with W-132 details
- Updated work-items.md to mark W-132 as completed with full deliverables

**Bug Fixes**:
- Fixed short format separator (uses space instead of comma)
- Fixed very recent time handling for short format (shows "0s" instead of moment text)
- Fixed seconds display in long 3 format (now includes seconds when available)

**Breaking Changes**:
- None

**Migration Steps**:
- None required - new features, backward compatible

**Work Item**: W-132
**Version**: v1.4.12
**Release Date**: 2026-01-12

________________________________________________
## v1.4.11, W-131, 2026-01-11

**Commit:** `W-131, v1.4.11: view: broadcast message system, add handlebars date helpers`

**FEATURE RELEASE**: Broadcast message system enabling site administrators to display important messages to all users.

**Objective**: Admin can broadcast message to all users, such as "scheduled downtime this Saturday 10am-12pm".

**Key Features**:
- **Fixed-Position Message**: Yellow broadcast message displayed just below banner with fixed positioning
- **Minimize Button**: `－` / `＋` button on left to minimize/restore message (always visible, minimal styling)
- **State Persistence**: Per-user minimize state remembered across page loads (localStorage)
- **Nag Time**: Configurable auto-expand after N hours (0, 1, 2, 4, 8 hours, per-user, client-side)
- **Auto-Disable Timer**: Server-side global timer to auto-disable message after N hours (0, 1, 2, 4, 8, 12, 24, 48 hours)
- **HTML Content Support**: Broadcast message supports HTML content (admin-controlled, no sanitization)
- **Smooth Animation**: Left-to-right animation (scaleX transform) for open/close transitions
- **Z-Index Hierarchy**: Proper layering (below site dropdown, above sidebar)
- **Admin Configuration**: Complete admin UI at `/admin/config` with enable checkbox, message textarea, nag time dropdown, and disable time dropdown
- **Handlebars Date Helpers**: New `{{date.now}}`, `{{date.parse}}`, and `{{date.format}}` helpers for Unix timestamp operations and date formatting
- **Context Normalization**: Generic `normalizeForContext()` utility converts Date objects to Unix timestamps for Handlebars math operations

**Code Changes**:

**webapp/model/config.js**:
- Added `broadcast` schema with `enable`, `message`, `nagTime`, `disableTime`, `enabledAt` fields
- Updated validation to check broadcast fields (enable boolean, message string, nagTime/disableTime >= 0, enabledAt Date or null)
- Updated `applyDefaults()` to set broadcast defaults
- Updated `updateById()` to handle `enabledAt` timestamp (set to `new Date()` when enable changes from false to true, set to `null` when disabled)
- Updated `getEffectiveConfig()` to include `disableTime` and `enabledAt` in merged broadcast configuration

**webapp/controller/config.js**:
- Removed hardcoded default config creation for `messages.broadcast` (lines 76-78)
- Now relies on `ConfigModel.applyDefaults()` for single source of truth

**webapp/controller/handlebar.js**:
- Added `{{date.now}}` helper returning current Unix timestamp in milliseconds
- Added `{{date.format}}` helper to format date value to string (UTC)
  - Tokens: `%DATE%`, `%TIME%`, `%DATETIME%`, `%Y%`, `%M%`, `%D%`, `%H%`, `%MIN%`, `%SEC%`, `%MS%`, `%ISO%` (default)'
- Added `{{date.parse}}` helper parsing Date objects, ISO strings, or timestamps to Unix timestamps
- Updated `_buildInternalContext()` to use `CommonUtils.normalizeForContext()` on `siteConfig.data` before passing to Handlebars context
- Registered `date.now`, `date.parse`, and `date.format` helpers in `HANDLEBARS_DESCRIPTIONS` array
- Added `_handleDateFormat()` function with flexible formatting options
- Added `_handleDateParse()` function with robust Date object handling

**webapp/utils/common.js**:
- Added `normalizeForContext()` static method for Handlebars context normalization
- Recursively converts Date objects to Unix timestamps (`.valueOf()`)
- Handles null/undefined, arrays, objects, RegExp, Error, Function, Symbol, BigInt, ObjectId
- Ensures all values passed to Handlebars are safe and usable for math operations

**webapp/view/admin/config.shtml**:
- Added broadcast message configuration section in "Messages Section"
- Enable checkbox for `broadcast.enable`
- Textarea for `broadcast.message` (HTML content, rows="5")
- Dropdown for `broadcast.nagTime` (options: 0, 1, 2, 4, 8 hours)
- Dropdown for `broadcast.disableTime` (options: 0, 1, 2, 4, 8, 12, 24, 48 hours)
- Updated `populateForm()` to read values from `config.data.broadcast`
- Updated `getFormData()` to save values to `config.data.broadcast`
- Added `jp-mt-15` class for gap between enable checkbox and message header

**webapp/view/jpulse-footer.tmpl**:
- Added broadcast message HTML structure with toggle button and message container
- Button always visible (separate from message container)
- Handlebars template checks `siteConfig.broadcast.enable` and `siteConfig.broadcast.message`
- Server-side disable time check using `{{date.now}}` and `{{date.parse}}` helpers
- JavaScript initialization for minimize/restore functionality with localStorage persistence
- Nag time logic to auto-expand message after configured hours

**webapp/view/jpulse-common.css**:
- Added `.jp-broadcast-toggle` styles (fixed position, 4px top/left margin, z-index 897)
- Added `.jp-broadcast-message` styles (fixed position, scaleX transform for animation, z-index 896)
- Added `.jp-broadcast-message.jp-broadcast-show` for visible state
- Added `.jp-broadcast-content` styles (yellow tooltip-like appearance, rounded corners, max-width)
- Adjusted sidebar z-indexes to maintain proper hierarchy (sidebar 895, separator 896, hover zone 894)
- Uses `--jp-header-height` CSS variable for dynamic positioning

**webapp/translations/en.conf, de.conf**:
- Added `view.admin.config.broadcastEnable`: "Enable Broadcast Message"
- Added `view.admin.config.broadcastMessage`: "Broadcast Message"
- Added `view.admin.config.broadcastNagTime`: "Nag Time (hours)"
- Added `view.admin.config.broadcastNagTimeDesc`: "Show minimized message again after N hours (0 = disable)"
- Added `view.admin.config.broadcastDisableTime`: "Auto-Disable Time (hours)"
- Added `view.admin.config.broadcastDisableTimeDesc`: "Automatically disable message after N hours (0 = no auto-disable)"

**docs/site-administration.md**:
- New documentation file for site administration features
- Overview of admin features and configuration types
- Distinction between Site Configuration (MongoDB) and Application Configuration (Files)
- Complete broadcast message documentation with features, configuration, UX, technical details, examples, and best practices
- Sections for Email Configuration, User Management, Plugin Management, System Monitoring, Application Configuration, and WebSocket Status
- Cross-links to other relevant documentation

**webapp/tests/unit/controller/handlebar-date-helpers.test.js**:
- New test file with 19 comprehensive tests for date helpers
- Tests for `{{date.now}}` (current timestamp, string format)
- Tests for `{{date.parse}}` (ISO strings, Date objects, timestamps, invalid inputs, null values, context usage)
- Tests for `{{date.format}}` (ISO format, all format tokens, custom combinations, timestamp/ISO string inputs, invalid/empty date handling)

**webapp/tests/unit/utils/common-utils-advanced.test.js**:
- Added 10 tests for `normalizeForContext()` method
- Tests for Date conversion, null/undefined handling, nested objects, arrays, RegExp, Error, functions, primitives, deep nesting

**webapp/tests/unit/config/config-model.test.js**:
- Added 6 tests for broadcast validation
- Tests for valid config, invalid types (enable, message), negative values (nagTime, disableTime), invalid enabledAt type

**webapp/tests/unit/config/config-basic.test.js**:
- Updated all references from `messages.broadcast` to `broadcast.message` (and related fields)
- Updated test data structures to use new broadcast schema
- Updated schema validation tests to check broadcast structure

**Documentation**:
- Updated README.md and docs/README.md with v1.4.11 release highlights
- Updated CHANGELOG.md with W-131 details
- Added "Date Helpers" section to docs/handlebars.md with complete documentation for all 3 helpers (`date.now`, `date.parse`, `date.format`)
- Updated docs/README.md to add "Site Administration" to documentation guide
- Updated docs/getting-started.md with note about accessing admin features
- Updated docs/sending-email.md with cross-link to site-administration.md
- Updated docs/site-customization.md with note about configuration types

**Bug Fixes**:
- Fixed failing tests by updating all references from `messages.broadcast` to `broadcast.message`
- Fixed `normalizeForContext()` recursive calls to use `CommonUtils.normalizeForContext()` explicitly
- Fixed test expectations for Date object parsing (allow timezone differences in string representation)

**Breaking Changes**:
- None

**Migration Steps**:
- None required - new feature, no existing functionality affected

**Work Item**: W-131
**Version**: v1.4.11
**Release Date**: 2026-01-11

________________________________________________
## v1.4.10, W-130, 2026-01-10

**Commit:** `W-130, v1.4.10: docs: syntax highlighting for code blocks`

**FEATURE RELEASE**: Prism.js syntax highlighting for all code blocks in markdown documentation.

**Objective**: Better way to understand code in documentation through automatic syntax highlighting.

**Key Features**:
- **Automatic Syntax Highlighting**: All triple backtick code blocks in markdown documentation get Prism.js syntax highlighting
- **Language Detection**: Automatic language detection from code block language tags (e.g., ```javascript)
- **Theme Integration**: Seamless integration with existing Prism theme system (light/dark themes)
- **No Custom Renderer Needed**: marked.js automatically adds `language-*` classes, so only `Prism.highlightAll()` call needed
- **Configurable ViewController**: Enhanced ViewController with configurable raw extensions and content types via `app.conf`

**Code Changes**:

**webapp/view/jpulse-common.js**:
- Added `Prism.highlightAll(viewer._contentEl)` call after markdown rendering in `jPulse.UI.docs._renderMarkdown()`
- No custom renderer needed - marked.js already adds `language-*` classes automatically

**webapp/view/jpulse-common.css**:
- Removed `!important` color override that was preventing Prism token colors from showing
- Allows Prism themes to handle text colors appropriately for light/dark modes

**webapp/controller/view.js**:
- Made raw extensions (binary/text) configurable via `app.conf controller.view.rawExtensions`
- Made content types configurable via `app.conf controller.view.contentTypes`
- Replaced hardcoded extension lists and content type mappings with configurable approach

**webapp/app.conf**:
- Added `controller.view.rawExtensions` configuration (binary and text arrays)
- Added `controller.view.contentTypes` configuration (mapping of extensions to MIME types)

**webapp/tests/unit/controller/view-static-assets.test.js**:
- Updated test setup to include `rawExtensions` and `contentTypes` configuration in `appConfig`
- Tests now pass with configurable content types

**Documentation**:
- Updated README.md and docs/README.md with v1.4.10 release highlights
- Updated CHANGELOG.md with W-130 details

**Bug Fixes**:
- Fixed test failures in view-static-assets.test.js by adding proper configuration to test setup

**Breaking Changes**:
- None

**Migration Steps**:
- None required - automatic syntax highlighting works out of the box

**Work Item**: W-130
**Version**: v1.4.10
**Release Date**: 2026-01-10

________________________________________________
## v1.4.9, W-129, 2026-01-09

**Commit:** `W-129, v1.4.9: view: create themes infrastructure`

**FEATURE RELEASE**: Comprehensive theme system enabling plugin and site developers to create custom themes.

**Objective**: Provide a framework where plugin and site developers can create and publish themes, with auto-discovery, dynamic loading, and comprehensive documentation.

**Key Features**:
- **Framework Themes**: Ships with light (default) and dark themes
- **CSS Variable Standardization**: 49 `--jp-theme-*` variables for consistent theming across all components
- **Auto-Discovery**: Automatic theme discovery from framework, plugins, and site with priority resolution (site > plugins > framework)
- **Dynamic Theme Loading**: Only selected theme CSS loaded at runtime (performance optimization)
- **Theme Metadata**: Separate JSON files with required fields (name, label, description, author, version, source)
- **Preview Images**: 500x200 PNG images for theme previews
- **Schema Extension**: Discovered themes automatically added to user preferences enum
- **Prism.js Theme Switching**: Automatic light/dark syntax highlighting based on theme color scheme
- **Instant Theme Preview**: Live theme switching on profile page without page reload
- **Config-Driven Default**: Default theme configurable via `appConfig.utils.theme.default`
- **Secure Context Filtering**: `appConfig.system.*` items safely exposed to unauthenticated users via `contextFilter.alwaysAllow`
- **Dynamic Documentation**: `%DYNAMIC{themes-list-table}%`, `%DYNAMIC{themes-list}%`, `%DYNAMIC{themes-count}%`, `%DYNAMIC{themes-default}%` tokens
- **Themes Example Page**: `/jpulse-examples/themes.shtml` with live selector, preview canvas, and installed themes table

**Code Changes**:

**webapp/view/jpulse-common.css**:
- Standardized 49 CSS variables (`--jp-theme-*`) replacing all hardcoded colors
- All components converted to use theme variables (buttons, cards, forms, alerts, tables, sidebars, dialogs, tooltips, etc.)
- Dark theme support with `[data-theme="dark"]` overrides
- Prism.js syntax highlighting theme variables
- Theme-friendly page author checklist added to style-reference.md

**webapp/view/themes/light.css, light.json, light.png**:
- Default light theme (uses `:root` defaults, empty CSS file)
- Theme metadata JSON with required fields
- 500x200 preview image

**webapp/view/themes/dark.css, dark.json, dark.png**:
- Dark theme with full CSS variable overrides (49 variables)
- Theme metadata JSON with required fields
- 500x200 preview image
- Dark-mode-only Prism.js tweaks (remove text-shadow, token backgrounds)

**webapp/utils/theme-manager.js** (new file):
- ThemeManager class with `initialize()`, `discoverThemes()`, `extendUserModelSchema()`, `getThemeColorScheme()` methods
- Auto-discovery from framework, plugins, and site with priority resolution
- Theme metadata validation (required fields: name, label, description, author, version, source)
- Color scheme detection from CSS (`--jp-theme-color-scheme` or `color-scheme`)
- Caching integration with cache-manager for performance

**webapp/utils/bootstrap.js**:
- ThemeManager initialization (Step 16.1)
- UserModel schema extension with discovered themes (Step 16.2)
- Error handling for theme discovery failures

**webapp/view/jpulse-header.tmpl**:
- Dynamic theme CSS loading using `string.default` and `string.concat` helpers
- Prism CSS selection based on `appConfig.system.colorScheme` (prism-light.css / prism-dark.css)
- Fallback to `appConfig.system.defaultTheme` for unauthenticated users

**webapp/controller/handlebar.js**:
- Added `appConfig.system.defaultTheme` (from `appConfig.utils.theme.default`, validated)
- Added `appConfig.system.htmlAttrs` (computed `lang=".." data-theme=".."` attributes)
- Added `appConfig.system.colorScheme` (theme's color scheme: 'light' or 'dark')
- Added `appConfig.system.themes` (safe list of discovered themes with metadata)
- Enhanced `contextFilter.alwaysAllow` for secure exposure to unauthenticated users
- Refactored `_filterContext()` to use `CommonUtils.getValueByPath/setValueByPath` (dot-notation utilities)

**webapp/model/user.js**:
- Updated `baseSchema.preferences.theme.default` to use validated `global.appConfig.utils.theme.default` (config-driven)
- Updated `applyDefaults()` to use config-driven default theme for new users

**webapp/controller/user.js**:
- Updated `signup` payload to use `global.appConfig.utils.theme.default` for new user creation

**webapp/controller/markdown.js**:
- Added `themes-list-table` generator (2-column Markdown table: Preview + Details)
- Added `themes-list` generator (bullet list format)
- Added `themes-count` generator (count with optional source filtering)
- Added `themes-default` generator (returns default theme ID from app.conf)
- Source filtering support (`source="framework"`, `source="plugin"`, `source="site"`)
- Proper sorting by source priority (framework=0, plugin=1, site=2) then name

**webapp/controller/view.js**:
- Static asset serving for `.png` and `.json` theme files (bypasses Handlebars processing)
- Proper content-type headers for theme preview images and metadata

**webapp/utils/common.js**:
- Added `getValueByPath(obj, keyPath)` for safe dot-notation object access
- Added `setValueByPath(obj, keyPath, value)` for safe dot-notation object assignment
- Added `deleteValueByPath(obj, keyPath)` for safe dot-notation object deletion
- Used by handlebar.js and i18n.js for consistent path resolution

**webapp/utils/i18n.js**:
- Refactored to use `CommonUtils.getValueByPath/setValueByPath` instead of local implementations

**webapp/static/common/prism/prism-light.css**:
- Renamed from `prism.css` (default light theme)

**webapp/static/common/prism/prism-dark.css** (new file):
- New dark theme CSS (Prism Okaidia theme) for syntax highlighting in dark mode

**webapp/view/user/profile.shtml**:
- Instant theme preview on dropdown change (updates `data-theme`, theme CSS, Prism CSS)
- Theme persists after save without page reload
- Dynamic theme color scheme detection for Prism CSS switching

**webapp/view/jpulse-examples/themes.shtml** (new file):
- New themes example page with live theme selector
- Theme preview canvas (500x200) for consistent screenshot generation
- Screenshot checklist and instructions for theme authors
- Installed themes table with previews and metadata
- Horizontal scroll support for mobile

**webapp/view/components/svg-icons.tmpl**:
- Added `jpIcons.themesSvg` component (moon/sun icon)

**webapp/view/jpulse-navigation.js**:
- Added themes.shtml entry to jPulseExamples.pages and jPulseExamplesSubTabs

**All .shtml files (25+ files)**:
- Updated `<html>` tag to use `{{appConfig.system.htmlAttrs}}` for centralized attributes
- Supports future extension (e.g., `dir` attribute for RTL)

**docs/themes.md** (new file):
- Complete theme system documentation
- Dynamic themes table using `%DYNAMIC{themes-list-table}%`
- Theme preference explanation
- Theme file locations and priority
- Theme structure and metadata requirements
- Creating themes guide with links

**docs/plugins/creating-themes.md** (new file):
- Plugin developer guide for creating themes
- Theme file structure (CSS, JSON, PNG)
- CSS variable reference
- Preview screenshot instructions (500x200, using themes example page)
- Theme naming conventions and metadata schema
- Color scheme configuration (`--jp-theme-color-scheme`)

**docs/style-reference.md**:
- Updated Theme System section with current implementation details
- Theme-friendly page author checklist (do/don't guidance)
- CSS variable documentation
- Prism CSS selection explanation
- Links to themes.md and creating-themes.md

**docs/api-reference.md**:
- Updated `/api/1/user/enums` section to document theme IDs (not full metadata)
- Clarified that full metadata is available via dynamic generators in docs

**webapp/tests/unit/utils/common-utils.test.js**:
- Comprehensive unit tests for `getValueByPath`, `setValueByPath`, `deleteValueByPath` (dot-notation utilities)

**webapp/tests/unit/controller/handlebar-appconfig-alwaysallow.test.js** (new file):
- Unit tests for `contextFilter.alwaysAllow` logic (secure exposure to unauthenticated users)

**webapp/tests/unit/controller/markdown-themes-dynamic.test.js** (new file):
- Unit tests for theme-related dynamic content generators (themes-list-table, themes-list, themes-count, themes-default)

**webapp/tests/unit/controller/view-static-assets.test.js**:
- Unit tests for static asset serving (.png, .json, .svg files)

**webapp/tests/unit/user/user-signup.test.js**:
- Updated to use config-driven default theme

**webapp/tests/unit/user/user-basic.test.js**:
- Updated to use config-driven default theme

**webapp/app.conf**:
- Added `utils.theme.default` configuration (default: 'light')
- Added `contextFilter.alwaysAllow` list for secure `appConfig.system.*` exposure
- Updated cache configuration path to `utils.theme.cache`

**Bug Fixes**:
- Fixed table text wrapping on mobile (removed `white-space: nowrap`, added `word-wrap: break-word`)
- Fixed inline code padding at wrap points (added `box-decoration-break: clone`, reduced padding to `0.2rem`)
- Fixed breadcrumb separator contrast in dark mode
- Fixed plugin card text contrast for custom background colors (luminance-based text color calculation)
- Fixed theme reversion after profile save (theme now persists without page reload)
- Fixed new user creation to use config-driven default theme (not hardcoded 'light')
- Fixed framework themes sorting last in dynamic table (changed `||` to `??` for proper `0` handling)

**Documentation**:
- docs/themes.md: Complete theme system documentation with dynamic content
- docs/plugins/creating-themes.md: Plugin developer guide for creating themes
- docs/style-reference.md: Updated Theme System section, added page author checklist
- docs/api-reference.md: Updated `/api/1/user/enums` section
- docs/dev/work-items.md: Updated W-129 deliverables

**Breaking Changes**:
- None

**Migration Steps**:
- None required - new feature with no impact on existing functionality

**Usage Examples**:
```handlebars
<!-- Theme CSS loading (automatic in header) -->
<link rel="stylesheet" href="/themes/{{string.default user.preferences.theme appConfig.system.defaultTheme}}.css">

<!-- HTML attributes (automatic in all .shtml files) -->
<html {{appConfig.system.htmlAttrs}}>

<!-- Dynamic themes table in markdown -->
%DYNAMIC{themes-list-table}%

<!-- Theme selector in profile -->
<select id="themeSelect">
    {{#each appConfig.system.themes}}
        <option value="{{this.name}}" data-color-scheme="{{this.colorScheme}}">
            {{this.label}} ({{this.name}})
        </option>
    {{/each}}
</select>
```

**Work Item**: W-129
**Version**: v1.4.9
**Release Date**: 2026-01-09

________________________________________________
## v1.4.8, W-128, 2026-01-08

**Commit:** `W-128, v1.4.8: handlebars: add string.* helpers namespace, refactor math.* helpers`

**FEATURE RELEASE**: String manipulation helpers organized under `string.*` namespace and math helpers refactored to `math.*` namespace for consistency.

**Objective**: Add string manipulation helpers organized under `string.*` namespace (consistent with `file.*`) and refactor existing math helpers to `math.*` namespace for consistency.

**Key Features**:
- **9 String Helpers** (all under `string.*` namespace):
  - `{{string.concat "themes/" user.preferences.theme ".css"}}` - concatenate strings (variadic, 1+ args)
  - `{{string.default user.preferences.theme "light"}}` - return first non-empty value (variadic, 1+ args)
  - `{{string.replace "hello world" "world" "jPulse"}}` - replace substring (3 args: string, search, replace)
  - `{{string.substring "hello world" 0 5}}` - extract substring (3 args: string, start, length)
  - `{{string.padLeft "5" 3 "0"}}` - pad left with character (3 args: string, length, padChar) → "005"
  - `{{string.padRight "5" 3 "0"}}` - pad right with character (3 args: string, length, padChar) → "500"
  - `{{string.startsWith "hello" "he"}}` - check if string starts with (2 args) → "true"/"false"
  - `{{string.endsWith "hello" "lo"}}` - check if string ends with (2 args) → "true"/"false"
  - `{{string.contains "hello" "ell"}}` - check if string contains substring (2 args) → "true"/"false"
- **Math Helpers Refactored** (all 10 helpers now under `math.*` namespace):
  - `{{math.add a b c ...}}` - sum all arguments (1+ args)
  - `{{math.subtract a b c ...}}` - first arg minus all subsequent args (1+ args)
  - `{{math.multiply a b c ...}}` - multiply all arguments (1+ args)
  - `{{math.divide a b c ...}}` - first arg divided by all subsequent args (1+ args)
  - `{{math.mod a b}}` - modulo operation (exactly 2 args)
  - `{{math.round value}}` - round to nearest integer (exactly 1 arg)
  - `{{math.floor value}}` - round down to integer (exactly 1 arg)
  - `{{math.ceil value}}` - round up to integer (exactly 1 arg)
  - `{{math.min a b c ...}}` - minimum of all arguments (1+ args)
  - `{{math.max a b c ...}}` - maximum of all arguments (1+ args)
- **Consistent Organization**: All helpers now organized under namespaces (`file.*`, `math.*`, `string.*`) for better organization and to prevent name collisions
- **Nested Subexpressions**: All helpers support complex nested expressions
- **Variable Support**: Works with Handlebars variables and custom variables

**Code Changes**:

**webapp/controller/handlebar.js**:
- Added `_handleString()` function with routing to specific operations based on helper name
- Added all 9 `string.*` helper cases to switch statement in `_evaluateRegularHandlebar()`
- Refactored all 10 math helper cases from standalone (`add`, `subtract`) to `math.*` namespace (`math.add`, `math.subtract`)
- Updated math handler functions (`_handleMathUnary`, `_handleMathBinary`, `_handleMathVariadic`) to extract operation name from `math.*` helper name
- Added individual `string.*` entries to `HANDLEBARS_DESCRIPTIONS` (one per helper, sorted alphabetically)
- Replaced single grouped math entry in `HANDLEBARS_DESCRIPTIONS` with 10 individual `math.*` entries (one per helper, sorted alphabetically)
- Reorganized `file.*` entries in `HANDLEBARS_DESCRIPTIONS` to list individually (one per helper, sorted alphabetically)

**webapp/tests/unit/controller/handlebar-string-helpers.test.js**:
- Created comprehensive unit test suite with 59 test cases
- Tests for all 9 string helpers, variadic operations, error handling, nested expressions, edge cases

**webapp/tests/unit/controller/handlebar-math-helpers.test.js**:
- Updated all test cases to use `math.*` namespace
- Updated test descriptions and version info

**docs/handlebars.md**:
- Added String Helpers section with complete documentation for all 9 helpers
- Listed all `string.*` helpers individually in helper table (sorted alphabetically)
- Updated all math helper examples to use `math.*` namespace
- Updated Math Helpers section examples to use `math.*` namespace

**webapp/view/jpulse-examples/handlebars.shtml**:
- Added interactive examples section for all 9 string helpers
- Updated all math helper examples to use `math.*` namespace
- Updated section numbering (string helpers = section 8, renumbered subsequent sections)

**Breaking Changes**:
- **Math helpers now require `math.*` namespace**: All math helpers must use `math.*` prefix (e.g., `{{math.add}}` instead of `{{add}}`)

**Migration Guide**:
- Update all math helper references in templates from standalone to `math.*` namespace:
  - `{{add a b}}` → `{{math.add a b}}`
  - `{{subtract a b}}` → `{{math.subtract a b}}`
  - `{{multiply a b}}` → `{{math.multiply a b}}`
  - `{{divide a b}}` → `{{math.divide a b}}`
  - `{{mod a b}}` → `{{math.mod a b}}`
  - `{{round value}}` → `{{math.round value}}`
  - `{{floor value}}` → `{{math.floor value}}`
  - `{{ceil value}}` → `{{math.ceil value}}`
  - `{{min a b}}` → `{{math.min a b}}`
  - `{{max a b}}` → `{{math.max a b}}`
- String helpers are new additions with no impact on existing templates

**Usage Examples**:
```handlebars
<!-- String helpers -->
{{string.concat "themes/" (string.default user.preferences.theme "light") ".css"}}
{{string.replace "hello world" "world" "jPulse"}}  <!-- "hello jPulse" -->
{{string.padLeft "5" 3 "0"}}  <!-- "005" -->
{{#if (eq (string.startsWith url.path "/admin") "true")}}Admin area{{/if}}

<!-- Math helpers (now with math.* namespace) -->
{{math.add 2 4 6}}              <!-- 12 -->
{{math.multiply 2 3 4}}         <!-- 24 -->
{{math.round 3.7}}              <!-- 4 -->

<!-- Nested expressions -->
{{string.replace (string.concat "hello" "-" "world") "world" "jPulse"}}
{{math.add 2 (math.multiply 4 6) (math.divide 20 2)}}  <!-- 36 -->
```

________________________________________________
## v1.4.7, W-127, 2026-01-07

**Commit:** `W-127, v1.4.7: handlebars: add math helpers`

**FEATURE RELEASE**: Math helpers for performing calculations in Handlebars templates.

**Objective**: Perform simple math operations in Handlebars templates with variadic helpers for consistency ("don't make me think" paradigm).

**Key Features**:
- **10 Math Helpers**:
  - `{{add a b c ...}}` - sum all arguments (1+ args)
  - `{{subtract a b c ...}}` - first arg minus all subsequent args (1+ args)
  - `{{multiply a b c ...}}` - multiply all arguments (1+ args)
  - `{{divide a b c ...}}` - first arg divided by all subsequent args (1+ args)
  - `{{mod a b}}` - modulo operation (exactly 2 args)
  - `{{round value}}` - round to nearest integer (exactly 1 arg)
  - `{{floor value}}` - round down to integer (exactly 1 arg)
  - `{{ceil value}}` - round up to integer (exactly 1 arg)
  - `{{min a b c ...}}` - minimum of all arguments (1+ args)
  - `{{max a b c ...}}` - maximum of all arguments (1+ args)
- **Type Coercion**: Automatically converts string numbers to numbers (e.g., "5" → 5)
- **Error Handling**: Returns 0 with warning log for invalid inputs or division by zero
- **Nested Subexpressions**: Supports complex nested expressions like `{{add 2 (multiply 4 6) (divide 20 2)}}`
- **Variable Support**: Works with Handlebars variables and custom variables

**Code Changes**:

**webapp/controller/handlebar.js**:
- Added `_handleMathUnary()` function for unary operations (round, floor, ceil)
- Added `_handleMathBinary()` function for binary operations (mod)
- Added `_handleMathVariadic()` function for variadic operations (add, subtract, multiply, divide, min, max)
- Added all 10 math helper cases to switch statement in `_evaluateRegularHandlebar()`
- Added all 10 helper entries to `HANDLEBARS_DESCRIPTIONS` array for auto-documentation

**webapp/tests/unit/controller/handlebar-math-helpers.test.js**:
- Created comprehensive unit test suite with 50+ test cases
- Tests for all 10 helpers, variadic operations, error handling, nested expressions, type coercion

**docs/handlebars.md**:
- Added Math Helpers section after Variable Helpers
- Documented all 10 helpers with syntax, descriptions, and examples
- Added notes on type coercion and error handling

**webapp/view/jpulse-examples/handlebars.shtml**:
- Added interactive examples section (section 7) with live demonstrations for all 10 helpers
- Reorganized sections: regular helpers (1-8) first, then block helpers (9-13)
- Moved Context Variables section to section 3 (after Basic Variables)
- Moved Nested Handlebars to section 13 (last, as advanced topic)

**Breaking Changes**: None

**Migration Guide**: No migration needed. Math helpers are new additions with no impact on existing templates.

**Usage Examples**:
```handlebars
<!-- Basic operations -->
{{add 2 4 6}}              <!-- 12 -->
{{subtract 10 3 2}}        <!-- 5 (10 - 3 - 2) -->
{{multiply 2 3 4}}         <!-- 24 -->
{{divide 100 4 2}}         <!-- 12.5 (100 / 4 / 2) -->
{{mod 17 5}}               <!-- 2 -->
{{round 3.7}}              <!-- 4 -->
{{floor 3.7}}              <!-- 3 -->
{{ceil 3.2}}               <!-- 4 -->
{{min 5 3 8 2}}            <!-- 2 -->
{{max 5 3 8 2}}            <!-- 8 -->

<!-- Nested expressions -->
{{divide (add 100 50) 3}}  <!-- 50 -->
{{add 2 (multiply 4 6) (divide 20 2)}}  <!-- 36 -->

<!-- With variables -->
{{let price=10 quantity=3}}
{{multiply vars.price vars.quantity}}  <!-- 30 -->

<!-- In conditionals -->
{{#if (gt (add user.score bonus) 100)}}
    High score!
{{/if}}
```

________________________________________________
## v1.4.6, W-126, 2026-01-06

**Commit:** `W-126, v1.4.6: view: create tooltip on any element with jp-tooltip class`

**FEATURE RELEASE**: Tooltip component for adding helpful tooltips to any element.

**Objective**: Easy way to add nice looking tooltips to any element with simple HTML attributes.

**Key Features**:
- **Tooltip Component**:
  - Add `class="jp-tooltip"` and `data-tooltip="..."` to any element
  - Supports HTML content in tooltips (all content treated as HTML)
  - Automatic smart positioning based on viewport (top/bottom/left/right)
  - Optional position override via `data-tooltip-position` attribute
  - Optional delay via `data-tooltip-delay` attribute (milliseconds)
  - Container support: initialize tooltips within specific containers (useful for dynamic content like dialogs)
- **Accessibility**:
  - Keyboard navigation support (tooltips appear on focus)
  - Automatic ARIA attributes (`aria-describedby`, `role="tooltip"`)
  - Escape key to dismiss tooltips
- **Mobile Support**:
  - Touch-friendly: tooltips appear on tap instead of hover
  - Dismiss by tapping outside or pressing Escape
- **Styling**:
  - Subtle yellow background (`#fff3cd`) matching warning-box style
  - Smooth fade-in/out animations
  - Arrow indicators pointing to trigger element
  - Responsive design with mobile adjustments

**Code Changes**:

**webapp/view/jpulse-common.css**:
- Added `.jp-tooltip-popup` styles with position variants and arrow indicators
- Mobile responsive adjustments

**webapp/view/jpulse-common.js**:
- Added `jPulse.UI.tooltip` API with `initAll()` and `init()` methods
- Container support: `initAll(container)` and `init(container)` for dynamic content
- Smart positioning logic with viewport boundary detection
- Event handlers for mouse, keyboard, and touch interactions
- Auto-initialization on DOM ready

**webapp/view/jpulse-examples/ui-widgets.shtml**:
- Added tooltip examples section with live demonstrations
- Examples for basic usage, HTML content, positioning, and delays

**docs/jpulse-ui-reference.md**:
- Added Tooltip Component section with complete API reference
- Usage examples and accessibility notes

**Breaking Changes**: None

**Migration Guide**: No migration needed. Tooltips are opt-in via `class="jp-tooltip"` attribute.

**Usage Example**:
```html
<!-- Basic tooltip -->
<button class="jp-tooltip" data-tooltip="Save your changes">Save</button>

<!-- HTML content -->
<span class="jp-tooltip" data-tooltip="<strong>Important:</strong> Read this">Info</span>

<!-- Position and delay -->
<button class="jp-tooltip"
        data-tooltip="Tooltip on top"
        data-tooltip-position="top"
        data-tooltip-delay="500">Hover</button>

<!-- Initialize tooltips in dynamic content (e.g., dialog) -->
<script>
jPulse.UI.tooltip.init('.my-dialog-container');
</script>
```

________________________________________________
## v1.4.5, W-125, 2026-01-05

**Commit:** `W-125, v1.4.5: docs: handlebar docs improvements, navigation improvements`

**FEATURE RELEASE**: Documentation usability and navigation improvements across desktop and mobile.

**Objective**: Make documentation and examples easier to navigate and improve site navigation UX (desktop dropdown + mobile hamburger).

**Key Features**:
- **Docs readability improvements**:
  - Restructured `docs/handlebars.md` for clearer TOC navigation and faster lookup of helpers and context variables
  - Removed outdated footer block from `docs/sending-email.md`
- **Examples UX improvements**:
  - Refactored `jpulse-examples/*` pages into numbered, long-form sections for better scanning and learning
- **Navigation improvements (desktop + mobile)**:
  - Desktop site navigation dropdown: flyout submenus become scrollable when too tall to fit the viewport
  - Desktop deep flyouts: portal overlay prevents clipping when a parent flyout is scrollable
  - jPulse Docs pulldown: fixed dynamic docs page registration so all docs groups render (not only the last one)
  - Mobile hamburger: fixed clipping for large and nested docs lists (full expansion without hiding bottom items)
- **TOC + accessibility improvements**:
  - TOC supports `h4` headings by default and includes a "Back to top" action
  - TOC supports opt-out for demo headings via `.jp-toc-ignore` / `data-toc-ignore="true"` (keeps heading anchor demos intact without polluting the sidebar TOC)
  - Improved accessibility with i18n-backed aria labels for hamburger and sidebar toggles

**Code Changes**:

**docs/handlebars.md**:
- Restructured and expanded sections for improved navigation and clarity

**webapp/view/jpulse-examples/*.shtml**:
- API, Forms, Handlebars, Layout, UI Widgets: converted to numbered, long-form section layout
- UI Widgets, Forms, Layout: marked heading-based demo sections so demo headings are omitted from the sidebar TOC

**webapp/view/jpulse-common.js**:
- Desktop dropdown: conditional flyout scrolling + deep-flyout portal overlay
- Docs pulldown: fixed directory key collisions in `convertFilesToPages()`
- Mobile hamburger: robust submenu expansion for tall and nested lists

**webapp/view/jpulse-common.css**:
- Added portal overlay styles for deep flyouts
- Updated mobile submenu expansion behavior to avoid clipping

**webapp/view/components/jpulse-sidebars.tmpl**:
- TOC: added "Back to top" link and behavior
- TOC: ignore headings inside `.jp-toc-ignore` / `data-toc-ignore="true"` containers (useful for heading-based demos)

**webapp/app.conf**:
- TOC selector updated to include `h4`

**webapp/view/jpulse-footer.tmpl**:
- Accessibility: aria-labels backed by i18n for hamburger and sidebar toggles

**webapp/translations/en.conf, webapp/translations/de.conf**:
- Added i18n strings for sidebar/mobile navigation aria-labels and TOC "Back to top"

**Breaking Changes**:
- None

**Migration Steps**:
- None required

**Work Item**: W-125
**Version**: v1.4.5
**Release Date**: 2026-01-05

________________________________________________
## v1.4.4, W-124, 2026-01-04

**Commit:** `W-124, v1.4.4: view: auto-discovery of sidebar and icon components at plugin and site level`

**FEATURE RELEASE**: Auto-discovery of component templates from framework, plugins, and site levels with proper override priority and enhanced `{{#each}}` helper support.

**Objective**: Enable automatic discovery and inclusion of component templates (icons, sidebars, etc.) at all three levels (framework, plugins, site) with proper override priority.

**Key Features**:
- **Component Auto-Discovery**:
  - Auto-discovery of component templates using `{{#each file.list "components/*.tmpl"}}`
  - Component files with the same name are overridden at higher levels (site > plugins > framework)
  - Simplified `jpulse-header.tmpl` to a single auto-discovery loop
- **Enhanced `{{#each}}` Helper**:
  - Direct support for `file.list` helper: `{{#each file.list "pattern"}}`
  - Subexpression support: `{{#each (file.list "pattern")}}` (parses JSON string results)
- **Plugin Support**:
  - `file.include` now uses `PathResolver.resolveModuleWithPlugins()` for plugin-aware path resolution
  - Plugin components are automatically discovered and included

**Bug Fixes**:
- Fixed `{{#each file.list "pattern"}}` not detecting `file.list` helper (was checking `args._helper` instead of `args._target`)
- Fixed `{{#each (file.list "pattern")}}` subexpression syntax not working (JSON string result not being parsed)
- Fixed `file.include` not using plugin-aware path resolution

**Code Changes**:

**webapp/controller/handlebar.js**:
- Fixed `_handleBlockEach()` to detect `file.list` in `args._target` instead of `args._helper`
- Added JSON string parsing for subexpression results in `{{#each}}` (handles `{{#each (file.list "pattern")}}`)
- Changed `_handleFileInclude()` to use `PathResolver.resolveModuleWithPlugins()` for plugin support

**webapp/view/jpulse-header.tmpl**:
- Simplified component includes to auto-discovery loop: `{{#each file.list "components/*.tmpl"}} {{file.include this}} {{/each}}`
- Removed individual `{{file.include}}` statements for `svg-icons.tmpl` and `jpulse-sidebars.tmpl`

**Documentation**:
- Updated `docs/sidebar-components.md` to confirm automatic plugin component discovery

**Work Item**: W-124
**Version**: v1.4.4
**Release Date**: 2026-01-04

________________________________________________
## v1.4.3, W-123, 2026-01-03

**Commit:** `W-123, v1.4.3: view: sidebars with open on hover mode and auto-close`

**FEATURE RELEASE**: Improved sidebar UX for long pages (especially docs) with hover mode, sticky positioning, and optional auto-close behavior.

**Objective**: Provide a quick way to access and use the Table of Contents in the right sidebar while reading long pages.

**Key Features**:
- **Hover mode (desktop)**:
  - New `mode: 'hover'` to open a sidebar when hovering the main edge hover zone
  - Toggle buttons are hidden in hover mode
- **Sticky positioning (desktop overlay/hover)**:
  - Overlay/hover sidebars use a sticky viewport layout (stable top/bottom margins) so the TOC stays accessible while scrolling
  - Inner scroll wrapper keeps top/bottom padding visible while content scrolls
- **Auto-close on click (optional)**:
  - Auto-close on sidebar link click and outside click when `autoCloseOnClick: true`
- **Resize support**:
  - Separator drag-to-resize is supported in hover mode (width is applied on drag end)

**Documentation**:
- Updated `docs/sidebars.md` with hover mode and sticky behavior details

**Work Item**: W-123
**Version**: v1.4.3
**Release Date**: 2026-01-03

________________________________________________
## v1.4.2, W-122, 2026-01-01

**Commit:** `W-122, v1.4.2: markdown: v1.4.1 bug fix for ignore files still accessible in jpulse-docs`

**BUG FIX RELEASE**: Fixed regression where files specified in `docs/.markdown` `[ignore]` section were still being copied to site deployments.

**Objective**: Fix regression bug discovered after v1.4.1 release where files that should be excluded according to `.markdown` `[ignore]` section were still accessible in site deployments.

**Issue**:
- Files and directories specified in `[ignore]` section of `docs/.markdown` were not excluded:
  - `docs/dev/roadmap.md`
  - `docs/dev/design/`
- These files were appearing in `webapp/static/assets/jpulse-docs/dev/` after fresh installs and upgrades

**Root Cause**:
- `bin/configure.js` (fresh installs) was copying entire `docs/` directory without filtering
- `bin/jpulse-update.js` (upgrades) was copying entire `docs/` directory without filtering
- Both scripts ignored the `.markdown` `[ignore]` section that the markdown controller uses

**Solution**:
- Implemented same filtering logic in both scripts as used by `webapp/controller/markdown.js`
- Added `loadMarkdownIgnorePatterns()` function to parse `.markdown` `[ignore]` section
- Added `shouldIgnore()` function to check if files/directories match ignore patterns
- Modified `copyDirectory()`/`syncDirectory()` to accept optional filter function
- Both scripts now filter files during copy based on `.markdown` `[ignore]` patterns
- Fixed symlink handling: use `lstatSync()` instead of `existsSync()` to detect symlinks without following them
- Added `isFrameworkDevRepo()` safeguard to prevent accidental execution in framework development repository

**Code Changes**:

**bin/configure.js**:
- Added `loadMarkdownIgnorePatterns()` function (lines ~527-584)
- Added `shouldIgnore()` function (lines ~586-620)
- Modified `copyDirectory()` to accept `baseDir` and `shouldSkip` parameters
- Added explicit docs copy section with filtering after webapp copy (lines ~1157-1183)
- Fixed symlink handling: use `lstatSync()` to detect and remove symlinks before creating directories
- Added `isFrameworkDevRepo()` check (checks `package.json` name === '@jpulse-net/jpulse-framework')
- Removes existing docs (symlink or directory) before copying filtered version

**bin/jpulse-update.js**:
- Added `loadMarkdownIgnorePatterns()` function (lines ~21-78)
- Added `shouldIgnore()` function (lines ~80-115)
- Modified `syncDirectory()` to accept `baseDir` and `shouldSkip` parameters
- Updated docs copy section to use filtering (lines ~259-285)
- Fixed symlink handling: use `lstatSync()` to detect and remove symlinks before creating directories
- Added `isFrameworkDevRepo()` check at script start (before npm operations)
- Removes existing docs before copying filtered version

**Testing**:
- All automated tests pass (CLI Tools, Enhanced CLI, MongoDB, Unit, Integration)
- Tested upgrade path: `npx jpulse update` properly excludes ignored files
- Tested fresh install path: `npx jpulse configure` properly excludes ignored files
- Tested safeguard: Both scripts detect framework repo and exit with helpful error messages
- Verified symlink handling works in test environment (repo has symlinks, npm packages don't)
- Verified excluded files (`dev/roadmap.md`, `dev/design/`) are not present in site deployments
- Verified allowed files are still copied correctly

**Features Delivered**:
1. ✅ Fresh install filtering: `bin/configure.js` filters docs during new site setup
2. ✅ Upgrade filtering: `bin/jpulse-update.js` filters docs during framework updates
3. ✅ Consistent behavior: Both paths use same filtering logic as markdown controller
4. ✅ Pattern matching: Supports gitignore-like patterns (files, directories, wildcards)
5. ✅ Graceful fallback: Missing or invalid `.markdown` files fall back to no filtering

**Breaking Changes**:
- None

**Migration Steps**:
- None required
- Sites running `npx jpulse update` will automatically get filtered docs
- Fresh installs will automatically exclude ignored files

**Impact Summary**:
- Site Deployments: Excluded files no longer appear in site git repositories
- Consistency: All three paths (runtime, install, update) now use same filtering logic
- Maintenance: Single source of truth (`.markdown` `[ignore]` section) for exclusions

**Work Item**: W-122
**Version**: v1.4.2
**Release Date**: 2026-01-01

________________________________________________
## v1.4.1, W-068, 2025-12-31

**Commit:** `W-068, v1.4.1: view: create left and right sidebars with components`

**FEATURE RELEASE**: Complete sidebar infrastructure with component-based architecture, responsive design, and extensive configuration options.

**Objective**: Define a flexible and extensible sidebar system that works seamlessly on desktop and mobile, supports multiple display modes, and provides a component-based architecture for maximum flexibility.

**Key Features**:

**Dual Sidebar System**:
- Independent left and right sidebars with full configuration control
- Each sidebar can be independently enabled/disabled
- Per-sidebar configuration: mode, initState, width, behavior, component list
- Mobile-specific settings: breakpoint, width, swipe gestures

**Display Modes**:
- **'toggle'**: User controls open/closed state via toggle buttons, double-click, or API
- **'always'**: Sidebar always visible, no toggle controls shown
- **initState**: 'open' or 'closed' for toggle mode initial state

**Behaviors**:
- **'reflow'**: Content reflows when sidebar opens (adds padding to main content)
- **'overlay'**: Sidebar overlays content (no content reflow)
- Configurable per sidebar for desktop (mobile always uses overlay)

**Built-in Components**:
- **sidebar.siteNav**: Site navigation from `jPulse.UI.navigation` with automatic updates
- **sidebar.toc**: Table of contents with configurable heading selectors, exclude patterns, heading normalization, and SPA integration
- **sidebar.pageComponentLeft/Right**: Generic containers for page-specific dynamic content

**Component Architecture**:
- Reusable components defined via `{{#component "sidebar.*"}}` syntax
- Components rendered in sequence defined by `app.conf`
- Framework components in `webapp/view/components/jpulse-sidebars.tmpl`
- Site-specific components in `site/webapp/view/components/site-sidebars.tmpl`
- Plugin components via standard path resolution (site → plugins → framework)
- Dynamic component loading via enhanced `{{components name=(this)}}` helper

**Desktop User Experience**:
- Visual separator bars with rounded corners matching sidebar
- Toggle buttons with `[◄]` and `[►]` icons, vertical offset from top
- Drag separator to resize sidebar width (persistently stored in localStorage)
- Double-click separator to toggle open/closed
- Smooth animations for open/close transitions
- Separator bar positioned flush with sidebar edge when open, at .jp-main edge when closed
- Reflow behavior adds gap between sidebar and content
- Overlay behavior with white gradient fade at sidebar edge

**Mobile User Experience** (<768px default):
- Fixed overlay mode regardless of desktop behavior setting
- Sidebar slides in from edge, covering full height below header
- Configurable width (default 85%, supports px or %)
- Visual separator bar in closed state (3px wide, semi-transparent, vertically centered)
- Touch-optimized toggle buttons (44x44px touch target, 30x30px visual)
- Swipe gestures to open/close (configurable, enabled by default)
- Semi-transparent backdrop when sidebar open (click to close)
- Smooth slide animations (250ms open, 200ms close)
- Only one sidebar open at a time
- Automatic hamburger menu close when sidebar opens

**User Preferences**:
- Custom sidebar widths stored in localStorage per user/browser
- `jpulse-allow-programmatic-toggle` preference to disable page-requested state changes
- User manual toggles always work regardless of preferences

**Page Integration**:
- `jPulse.UI.sidebars.setPreferredState(side, state)`: Pages can request sidebar state
- Preferred state applied on page load if user allows programmatic toggle
- Manual toggles override programmatic requests
- Integration with SPA navigation (state persists/resets appropriately)
- Custom sidebar containers: `attachLeftSidebarTo(selector)`, `attachRightSidebarTo(selector)`

**JavaScript API** (`jPulse.UI.sidebars`):
- `init(config)`: Initialize sidebar system
- `open(side)`, `close(side)`, `toggle(side)`: Control sidebar state
- `getState(side)`: Get current state ('open' or 'closed')
- `setPreferredState(side, state)`: Set page preferred state
- `initComponent(componentName, options)`: Initialize dynamic component content
- `attachLeftSidebarTo(selector)`, `attachRightSidebarTo(selector)`: Custom positioning
- `getUserPreference(key)`, `setUserPreference(key, value)`, `getUserPreferences()`: Preference management
- `layoutAll(options)`: Force layout recalculation (clears cache by default; set `useCache: true` for performance optimization)

**Client-Side Event System**:
- Created `jPulse.events` pub/sub for single-tab ephemeral UI events
- Used for TOC updates on SPA navigation
- Distinct from server-side `jPulse.appCluster.broadcast`

**Styling & CSS**:
- ~650 lines of sidebar CSS with desktop and mobile media queries
- Sidebar component classes: `jp-sidebar-component`, `jp-sidebar-component-title`
- Utility classes: `jp-sidebar-empty`, `jp-sidebar-error`, `jp-sidebar-loading`
- TOC styles: `jp-sidebar-toc-*` classes for navigation tree
- SiteNav styles: `jp-sidebar-nav-*` classes matching docs nav
- Component separators: horizontal dividers between components

**Internationalization**:
- i18n strings for sidebar components in en.conf and de.conf
- Empty state, TOC title, TOC no headings, siteNav title, siteNav no navigation

**Documentation Integration**:
- Migrated `/jpulse-docs/` to new sidebar infrastructure
- Docs pages set preferred state 'open' for better navigation UX
- Sidebar positioned below tab bar for natural integration
- Dynamic doc tree rendering in sidebar.pageComponentLeft

**Code Changes**:

**webapp/app.conf**:
- Added complete sidebar configuration structure under `view.pageDecoration.sidebar`
- Left sidebar: enabled, toggle mode, closed initState, 250px width, reflow behavior, pageComponentLeft
- Right sidebar: enabled, toggle mode, closed initState, 250px width, overlay behavior, toc + pageComponentRight
- TOC component settings: selector, excludeSelector
- Mobile settings: breakpoint (768px), width (85%), swipeEnabled (true)

**webapp/controller/handlebar.js**:
- Enhanced `{{components}}` helper to support dynamic component access
- New syntax: `{{components name="sidebar.toc"}}` or `{{components name=(this)}}`
- Enables component iteration with `{{#each}}` loops
- Backward compatible with existing `{{components.name}}` syntax

**webapp/view/jpulse-header.tmpl**:
- Added sidebar component loading (jpulse-sidebars.tmpl and optional site-sidebars.tmpl)

**webapp/view/jpulse-footer.tmpl**:
- Added sidebar HTML structure (left/right sidebars, separators, toggle buttons, backdrop)
- Added sidebar initialization script with config from app.conf
- Added empty sidebar content detection with MutationObserver

**webapp/view/jpulse-common.js**:
- Implemented complete `jPulse.UI.sidebars` API (~2,500 lines)
- Sidebar control, state management, preferred state, component initialization
- Custom container positioning, user preferences
- Desktop drag-to-resize, double-click toggle, visual toggle buttons
- Mobile fixed overlay, swipe gestures, touch targets, backdrop
- MutationObserver and ResizeObserver for dynamic layout updates
- Created `jPulse.events` pub/sub system for client-side component communication

**webapp/view/jpulse-common.css**:
- Added complete sidebar styling (~650 lines)
- Base sidebar styles: absolute positioning, transitions, backgrounds
- Desktop layout: separator bars, toggle buttons, drag handles, reflow padding
- Mobile layout: fixed overlay, transforms, backdrop, touch-optimized buttons
- Component styles: TOC, siteNav, utility states, component separators
- Mode-specific styles: toggle with controls, always without controls

**webapp/view/components/jpulse-sidebars.tmpl**:
- Created framework sidebar components (496 lines)
- `sidebar.siteNav`: Site navigation with icons, hierarchy, polling for updates
- `sidebar.toc`: Table of contents with heading extraction, normalization, active state
- `sidebar.pageComponentLeft/Right`: Generic containers for page-specific content

**webapp/view/jpulse-navigation.js**:
- Fixed URLs to include `index.shtml` for consistency (admin, user, examples)

**webapp/view/jpulse-docs/index.shtml**:
- Migrated to new sidebar infrastructure
- Replaced `.jp-docs-nav` with `sidebar.pageComponentLeft` integration
- Added `setPreferredState('left', 'open')` for better UX
- Added `attachLeftSidebarTo()` for positioning below tab bar

**webapp/translations/en.conf, de.conf**:
- Added i18n strings for sidebar components (empty, TOC, siteNav)

**site/webapp/view/hello/site-development.shtml**:
- Added setup card for site CSS/JS file detection
- Added JavaScript to hide card when both files loaded

**Documentation**:
- **docs/sidebars.md**: Complete user guide (726 lines) - configuration, modes, components, API, UX, examples
- **docs/sidebar-components.md**: Developer guide (703 lines) - component structure, creation, patterns, best practices
- **docs/README.md**: Added sidebars cross-links
- **docs/template-reference.md**: Added sidebar cross-link
- **docs/jpulse-ui-reference.md**: Added complete API reference section
- **docs/front-end-development.md**: Added to UI widgets list
- **docs/site-customization.md**: Added sidebar customization section
- **docs/.markdown**: Added new docs to publish list

**Features Delivered**:
1. ✅ Left and right sidebar support with independent configuration
2. ✅ Display modes: 'toggle' and 'always'
3. ✅ Behaviors: 'reflow' and 'overlay'
4. ✅ Component-based architecture with site override support
5. ✅ Built-in components: siteNav, toc, pageComponentLeft/Right
6. ✅ Desktop UX: drag-resize, toggle buttons, double-click, smooth animations
7. ✅ Mobile UX: fixed overlay, swipe gestures, touch targets, backdrop
8. ✅ User preferences: width customization, programmatic toggle control
9. ✅ Page integration: preferred state API, custom containers
10. ✅ Complete JavaScript API (`jPulse.UI.sidebars`)
11. ✅ Plugin support via path resolution
12. ✅ i18n support (en, de)
13. ✅ Comprehensive documentation (1,429 lines)

**Breaking Changes**:
- None (new feature, no API changes to existing code)

**Migration Steps**:
- None required (opt-in feature via `app.conf`)
- To enable: Set `view.pageDecoration.sidebar.left.enabled` or `right.enabled` to `true` in `app.conf`
- See [Sidebars Guide](sidebars.md) for configuration details

**Impact Summary**:
- **User Experience**: Professional sidebar navigation with intuitive controls
- **Developer Experience**: Flexible component system for custom sidebar content
- **Mobile**: Touch-optimized overlay navigation with swipe gestures
- **Documentation**: Complete guides for configuration and component development
- **Extensibility**: Plugin support for custom sidebar components

**Work Item**: W-068
**Version**: v1.4.1
**Release Date**: 2025-12-31

________________________________________________
## v1.3.22, W-121, 2025-12-21

**Commit:** `W-121, v1.3.22: markdown: v1.3.21 bug fix for ignore files are accessible in jpulse-docs`

**BUG FIX RELEASE**: Fixed issue where files specified in `docs/.markdown` `[ignore]` section were still accessible in published npm package.

**Objective**: Fix bug discovered after v1.3.21 release where ignored files were still included in the npm package despite being specified in the `[ignore]` section.

**Issue**:
- Bug: Files and directories specified in the `[ignore]` section of `docs/.markdown` were not excluded from npm package:
  - `docs/dev/roadmap.md`
  - `docs/dev/design/`
- These files were accessible in the published package even though they should have been excluded

**Solution**:
- Added excluded files to `.npmignore` to exclude them at package build time
- Simplified `bin/jpulse-update.js` to basic recursive copy (no filtering needed since package already contains pre-filtered docs)

**Code Changes**:

**.npmignore**:
- Added `docs/dev/roadmap.md` and `docs/dev/design/` to exclude from npm package
- Added comment noting sync requirement with `docs/.markdown` `[ignore]` section
- Files specified in `[ignore]` section are now excluded at build time

**bin/jpulse-update.js**:
- Simplified `syncDirectory()` function to basic recursive copy
- Removed all filtering and ordering logic (no longer needed)
- Package already contains filtered docs (excluded files removed at build time via `.npmignore`)
- Updated comment to reflect `.npmignore` approach instead of prepack filtering
- No need to filter or reorder - just copy everything from package

**Bugs Fixed**:
1. Fixed ignored files appearing in npm package: Files specified in `docs/.markdown` `[ignore]` section are now properly excluded via `.npmignore`

**Test Results**:
- Verified excluded files are not in npm package
- Verified `bin/jpulse-update.js` correctly copies filtered docs
- All existing tests passing

**Breaking Changes**:
- None

**Migration Steps**:
- None required

**Impact Summary**:
- Reliability: Ignored files are now properly excluded from npm package
- Simplicity: Simplified `bin/jpulse-update.js` by removing unnecessary filtering logic
- Consistency: `.npmignore` ensures build-time exclusion matches runtime filtering

**Work Item**: W-121
**Version**: v1.3.22
**Release Date**: 2025-12-21

________________________________________________
## v1.3.21, W-120, 2025-12-21

**Commit:** `W-120, v1.3.21: markdown: publishing directives for sort order and page titles`

**FEATURE RELEASE**: Comprehensive control over markdown documentation publishing with new `.markdown` configuration file, replacing `.jpulse-ignore` with unified configuration system.

**Objective**: Provide more control over markdown docs publishing with custom sort order for important documents, custom page titles, unified ignore patterns, and title case fix overrides.

**Key Features**:

**`.markdown` Configuration File**:
- Single configuration file in docs root directory (e.g., `docs/.markdown`)
- Three optional sections: `[publish-list]`, `[ignore]`, `[title-case-fix]`
- Simple regex-based parser (no 3rd party dependencies)
- Graceful error handling: missing or invalid files fall back to defaults (no warnings)

**`[publish-list]` Section**:
- Partial list: Explicitly listed files appear first in specified order
- Remaining files published alphabetically after listed ones
- Custom titles: Optional title specification per file (format: `filepath [optional-title]`)
- Subdirectories: Must list each file explicitly (e.g., `plugins/README.md`, not `plugins/`)
- Whitespace separator: Spaces or tabs between filepath and title

**`[ignore]` Section**:
- Gitignore-like pattern syntax (exact files, wildcards, directories)
- Takes precedence over `[publish-list]` - ignored files excluded even if listed
- Whitelist mode: Use `*` to only publish files in `[publish-list]`
- Replaces deprecated `.jpulse-ignore` file

**`[title-case-fix]` Section**:
- Word substitutions for auto-generated titles (format: `from-word    to-word`)
- Merged with `app.conf controller.markdown.titleCaseFix` (framework defaults + site overrides)
- Only applies to auto-generated titles (not custom titles in `[publish-list]`)

**Navigation & Display**:
- Sidebar navigation follows `[publish-list]` order (explicit files first, then alphabetical)
- Directories with only README.md display as regular document links (not expandable directories)
- Virtual README generation for directories without physical README.md
- Code block rendering fixed to preserve `.md` extensions in documentation examples
- Sidebar structure flattened: Removed redundant "Documentation" heading, top-level directory title (e.g., "jPulse Docs") now serves as sidebar heading
- Dynamic page titles: Page `<title>` updates automatically based on active sidebar link, formats as `"[docTitle] - [shortName]"`
- Initial page title: Set from top-level directory title on SPA load (e.g., "jPulse Docs - jPulse")

**Code Changes**:

**webapp/controller/markdown.js**:
- Added `_initializeDocsConfig(baseDir)` method: Parses `.markdown` file, extracts all sections, merges titleCaseFix, caches per baseDir
- Added `_applyPublishListOrdering(files, docsConfig)` method: Implements partial ordering logic
- Updated `_scanMarkdownFiles()`: Applies ordering, filtering, and custom titles from docsConfig
- Updated `_extractTitle()`: Uses merged titleCaseFix from docsConfig
- Updated `_getDirectoryListing()`: Cache invalidation with `.markdown` mtime
- Updated `_getMarkdownFile()`: Virtual README generation for directories
- Removed `_loadIgnorePatterns()` method (replaced by `_initializeDocsConfig()`)
- Updated `_transformMarkdownLinks()`: Preserves `.md` extensions in code blocks (```...```)

**webapp/tests/unit/controller/markdown-ignore.test.js**:
- Updated to use new `.markdown` file instead of `.jpulse-ignore`
- Modified beforeEach to create unique test directories to prevent cache issues
- Updated assertions to reflect new behavior (config object structure)
- Fixed deprecated `substr()` to `slice()` for string manipulation

**webapp/tests/unit/controller/markdown-publish-list.test.js** (NEW):
- Comprehensive tests for `[publish-list]` ordering functionality
- Tests for custom titles in `[publish-list]`
- Tests for interaction between `[publish-list]` and `[ignore]` sections
- Tests for partial ordering (explicit files first, then alphabetical)
- Fixed deprecated `substr()` to `slice()` for string manipulation

**webapp/view/jpulse-common.js**:
- Updated `_loadNavigation()`: Flattens top-level directory structure, uses directory title as sidebar heading, sets initial page title
- Updated `_renderNavigation()`: Accepts optional `headingTitle` parameter to update sidebar heading dynamically
- Added `_setInitialPageTitle()`: Sets initial page title from top-level directory title on SPA load (e.g., "jPulse Docs - jPulse")
- Added `_updatePageTitle()`: Updates page title from active sidebar link on navigation, formats as `"[docTitle] - [shortName]"`
- Updated `_updateActiveNav()`: Calls `_updatePageTitle()` after setting active navigation state to update title on SPA navigation

**webapp/view/jpulse-docs/index.shtml**:
- Updated sidebar heading to use dynamic `id="docs-nav-heading"` instead of static translation
- Heading now populated from top-level directory title via JavaScript

**bin/jpulse-update.js**:
- Updated `loadIgnorePatterns()` → `loadMarkdownConfig()`: Parses both `[publish-list]` and `[ignore]` sections
- Updated `syncDirectory()`: Applies `[publish-list]` ordering (explicit files first, then alphabetical) with `[ignore]` filtering
- Matches markdown controller behavior for consistent publishing
- Graceful error handling: missing or invalid `.markdown` files return empty config

**docs/.markdown** (NEW):
- Configuration file with comprehensive comments and examples
- Organized sections logically for site admins/developers
- Includes helpful tips and use cases

**Documentation Updates**:

**docs/markdown-docs.md**:
- Updated to reflect new `.markdown` configuration system
- Added comprehensive documentation for all three sections
- Updated examples to use `.markdown` instead of `.jpulse-ignore`
- Fixed code block rendering (preserves `.md` extensions)

**docs/api-reference.md**:
- Updated "File Filtering" section to reference `.markdown` instead of `.jpulse-ignore`
- Added complete example showing all three sections

**docs/site-customization.md**:
- Updated references to use `.markdown` configuration
- Updated file filtering section with new syntax

**Bugs Fixed**:
1. Section header regex fixed to allow hyphens: `/^\[([\w-]+)\]$/` (was `/^\[(\w+)\]$/`)
2. Fixed "Assignment to constant variable" error: Changed `const otherFiles = []` to `let otherFiles = []` in `_applyPublishListOrdering()`
3. Fixed sidebar ordering: Sidebar now correctly follows `[publish-list]` order instead of alphabetical
4. Fixed directories with only README.md: Display as regular document links (isDirectory: false) instead of expandable directories
5. Fixed code block rendering: `.md` extensions now preserved in code blocks (```...```)

**Test Results**:
- All tests passing
- Comprehensive unit tests for `[publish-list]` ordering and `[ignore]` filtering
- Extensive manual testing performed
- All features verified working correctly

**Breaking Changes**:
- **`.jpulse-ignore` file replaced by `.markdown` `[ignore]` section**: No backwards compatibility. Sites must migrate ignore patterns from `.jpulse-ignore` to `.markdown` `[ignore]` section.

**Migration Steps**:
1. Create `.markdown` file in `docs/` directory
2. Copy ignore patterns from `.jpulse-ignore` to `[ignore]` section
3. Optionally add `[publish-list]` section with desired order
4. Optionally add `[title-case-fix]` section (merges with app.conf defaults)
5. Remove `.jpulse-ignore` file

**Impact Summary**:
- **Control**: Complete control over documentation publishing, ordering, and titles
- **Developer Experience**: Single unified configuration file instead of separate ignore file
- **Flexibility**: Partial ordering allows important docs first, remaining alphabetical
- **Maintainability**: Clear, well-documented configuration format
- **Consistency**: `bin/jpulse-update.js` and markdown controller use same configuration

**Work Item**: W-120
**Version**: v1.3.21
**Release Date**: 2025-12-21

________________________________________________
## v1.3.20, W-119, 2025-12-20

**Commit:** `W-119, v1.3.20: i18n: usage audit tests for translations, controllers, views`

**TESTING RELEASE**: Comprehensive automated tests for translation key consistency and i18n usage validation across the framework.

**Objective**: Ensure translation key consistency across all language files, validate that all i18n references in views and controllers use valid translation keys, prevent runtime errors from missing or broken translation references, and provide clear reporting of issues for easy debugging.

**Key Features**:

**Translation Key Comparison Test**:
- Loads all `.conf` files in `webapp/translations/` as JavaScript objects
- Recursively flattens nested structure to dot-notation paths (e.g., `controller.auth.loginDisabled`)
- Compares key sets between `en.conf` (reference) and other language files
- Reports missing keys (in `en.conf` but not in other languages)
- Reports extra keys (in other languages but not in `en.conf`)

**View i18n Usage Validation**:
- Scans all view files (.js, .css, .tmpl, .shtml) for `{{i18n.*}}` references
- Validates all referenced keys exist in translation files
- Reports file path, line number, and match context for invalid references

**Controller i18n Usage Validation**:
- Scans all controller files for `global.i18n.translate()` calls
- Validates static string keys exist in translation files
- Detects and reports dynamic keys (variables, string concatenation, template literals) as warnings
- Reports file path, line number, match context, and reason for dynamic keys

**Performance**:
- Full audit completes in < 2 seconds
- In-memory flattened key arrays (no file caching needed)
- Single combined test file for all three test types

**Test Utilities**:

**webapp/tests/unit/i18n/utils/translation-loader.js**:
- Loads, parses, and flattens translation files into sorted dot-notation key arrays
- Returns structure: `{ en: ['controller.auth.loginDisabled', ...], de: [...] }`
- Handles nested objects recursively

**webapp/tests/unit/i18n/utils/key-validator.js**:
- Validates keys against reference set (en.conf)
- Reports missing and extra keys

**webapp/tests/unit/i18n/utils/key-extractor.js**:
- Extracts i18n keys from view and controller files using regex patterns
- Detects static keys and dynamic keys (variables, string concatenation, template literals)
- Returns structured references with file path, line number, and match context

**webapp/tests/unit/i18n/find-dynamic-keys.js**:
- Standalone script to find dynamic i18n keys across the codebase
- Useful for discovering keys that cannot be statically validated

**Warning Standardization System**:
- Standardized "WARNING:" format across all bin/ scripts
- Format: `WARNING: {message} [file-path]`
- Enhanced `bin/test-all.js` to extract and aggregate warnings from all test suites
- Single aggregated warning summary displayed at end of test run, just before "📊 TEST SUMMARY"
- Modified `webapp/tests/setup/global-teardown.js` to skip warning summary when running from test-all.js

**Code Changes**:

**webapp/tests/unit/i18n/i18n-usage-audit.test.js** (NEW):
- Combined test file with three test suites
- Translation Key Comparison test
- View i18n Usage Validation test
- Controller i18n Usage Validation test

**bin/test-all.js**:
- Added `extractWarnings()` function to parse test output for "WARNING:" lines
- Modified `runCommand()` to extract warnings from all test suites
- Added warning aggregation logic before "📊 TEST SUMMARY" section
- Set `JEST_RUN_FROM_TEST_ALL=true` environment variable when running Jest tests

**webapp/tests/setup/global-teardown.js**:
- Added check for `JEST_RUN_FROM_TEST_ALL` environment variable
- Skips warning summary when running from test-all.js (prevents duplicate summaries)

**bin/configure.js, bin/config-registry.js, bin/plugin-manager-cli.js**:
- Converted all warnings to standardized "WARNING: ... [file-path]" format
- Added `SCRIPT_FILE` constants for consistent file path reporting

**Test Results**:
- All tests passing
- Translation key comparison: PASSED
- View i18n usage: PASSED (512 references validated)
- Controller i18n usage: Validated all static keys, detected dynamic keys as warnings

**Documentation**:
- Updated `docs/dev/work-items.md` with W-119 deliverables
- All warnings now use standardized format for easy discovery via `npm test | grep WARNING:`

**Impact Summary**:
- **Quality**: Automated validation prevents runtime translation errors
- **Maintainability**: Easy to discover missing or broken translation references
- **Developer Experience**: Clear reporting with file paths and line numbers
- **Consistency**: Standardized warning format across all test suites
- **Performance**: Fast execution (< 2 seconds) enables CI/CD integration

**Work Item**: W-119
**Version**: v1.3.20
**Release Date**: 2025-12-20

________________________________________________
## v1.3.19, W-118, 2025-12-19

**Commit:** `W-118, v1.3.19: view: headings with anchor links for copy & paste in browser URL bar`

**FEATURE RELEASE**: GitHub-style anchor links automatically added to all headings (h1-h6) across all jPulse pages, enabling deep linking and easy content sharing.

**Objective**: Enable users to share deep links to specific sections, copy direct links to headings via clipboard, and navigate to specific content via URL fragments (#anchors).

**Key Features**:

**GitHub-Compatible Slugification**:
- Lowercase conversion, spaces to hyphens, punctuation removal
- Unicode preservation (non-English characters kept intact)
- Duplicate handling with `-1`, `-2`, etc. suffixes
- No length limit (matches GitHub behavior)

**Universal Implementation**:
- Works on ALL page types: `.shtml` templates, markdown docs, dynamically rendered content
- Single JavaScript solution handles ID generation and link behavior
- No npm dependencies (custom implementation)
- Automatic initialization on page load and SPA navigation

**User Experience**:
- Hover-to-reveal 🔗 icon on the left of headings
- Click-to-copy URL with anchor fragment to clipboard
- i18n toast notification on successful copy
- URL automatically updates with anchor fragment
- Target highlighting animation when navigating to anchor

**Configuration** (via `app.conf`):
```javascript
view: {
    headingAnchors: {
        enabled: true,                  // Enable/disable feature
        levels: [1, 2, 3, 4, 5, 6],     // Which heading levels (all by default)
        icon: '🔗'                      // Link icon (default: 🔗)
    }
}
```

**Robust ID Conflict Resolution**:
- Checks against ALL existing DOM IDs (not just headings)
- Prevents conflicts with existing elements
- Ensures HTML validity and feature integrity

**Code Changes**:

**webapp/view/jpulse-common.js** (lines 4465-4625):
- Implemented `jPulse.UI.headingAnchors` object with:
  - `_slugify()`: GitHub-style slug generation with Unicode support
  - `_ensureHeadingIds()`: Automatic ID generation with conflict resolution
  - `_addLinks()`: Anchor link creation with click handlers
  - `init()`: Configuration and initialization method
- Integrated with `jPulse.UI.docs._renderMarkdown` for dynamic content

**webapp/view/jpulse-common.css** (lines 3750-3867):
- `.heading-anchor` styling with hover effects and positioning
- Markdown-specific spacing adjustments
- h1 icon vertical alignment fixes
- Icon-only hover highlight (jPulse button style)
- Target highlighting animation

**webapp/view/jpulse-footer.tmpl** (lines 185-220):
- Auto-initialization on page load and SPA navigation
- Configuration passed from `app.conf`

**webapp/app.conf** (lines 380-384):
- Default `headingAnchors` configuration

**webapp/translations/en.conf, de.conf** (lines 291-295):
- i18n strings: `linkCopied`, `linkFailed`, `linkToSection`, `copyLinkTitle`

**webapp/tests/unit/utils/jpulse-ui-heading-anchors.test.js** (NEW):
- 33 comprehensive unit tests:
  - 11 tests for `_slugify` function (Unicode, punctuation, edge cases)
  - 6 tests for ID generation (duplicates, conflicts, configuration)
  - 6 tests for anchor link creation (attributes, icons, duplicates)
  - 4 tests for click behavior (URL update, clipboard, toast messages)
  - 3 tests for configuration (enabled/disabled, defaults, partial config)
  - 3 tests for edge cases (long headings, whitespace, Unicode)

**Documentation**:
- `docs/jpulse-ui-reference.md`: Complete widget documentation with API reference, examples, configuration
- `docs/site-customization.md`: Configuration guide for `headingAnchors` settings
- `docs/style-reference.md`: CSS documentation for heading anchor links
- `docs/front-end-development.md`: Brief mention and link to detailed reference
- `docs/markdown-docs.md`: Feature mention in overview
- `webapp/view/jpulse-examples/ui-widgets.shtml`: Live interactive example
- `docs/images/anchor-link-on-hover-700.png`: Screenshot for documentation

**Test Results**:
- 33 new unit tests, all passing
- Works on all page types (Markdown, Handlebars, dynamic content)
- SPA navigation integration tested

**Files Modified**: 11
- webapp/view/jpulse-common.js: Heading anchors implementation
- webapp/view/jpulse-common.css: Anchor link styling
- webapp/view/jpulse-footer.tmpl: Auto-initialization
- webapp/app.conf: Default configuration
- webapp/translations/en.conf, de.conf: i18n strings
- webapp/tests/unit/utils/jpulse-ui-heading-anchors.test.js: NEW (33 tests)
- docs/jpulse-ui-reference.md: Widget documentation
- docs/site-customization.md: Configuration guide
- docs/style-reference.md: CSS documentation
- docs/front-end-development.md: Brief mention
- docs/markdown-docs.md: Feature mention
- webapp/view/jpulse-examples/ui-widgets.shtml: Live example

**Breaking Changes**: None

**Documentation**:
- Updated `docs/jpulse-ui-reference.md` with heading anchor links documentation
- Updated `docs/site-customization.md` with configuration guide
- Updated `docs/style-reference.md` with CSS documentation
- Updated `docs/front-end-development.md` with feature mention
- Updated `docs/markdown-docs.md` with feature mention
- Updated `docs/dev/work-items.md` with W-118 features, implementation, and deliverables
- Updated `README.md` and `docs/README.md` latest release highlights
- Updated `docs/CHANGELOG.md` with v1.3.19 entry

**Impact Summary**:
- **User Experience**: Easy deep linking and content sharing via anchor links
- **Accessibility**: ARIA labels, keyboard navigable, screen reader friendly
- **Compatibility**: GitHub-compatible slugification standard
- **Flexibility**: Configurable per site (enable/disable, heading levels, icon)
- **Quality**: Comprehensive test coverage (33 tests), works on all page types
- **Documentation**: Complete guides for users and developers

**Work Item**: W-118
**Version**: v1.3.19
**Release Date**: 2025-12-19

________________________________________________
## v1.3.18, W-117, 2025-12-18

**Commit:** `W-117, v1.3.18: refactoring: handlebar optimization, security unit tests`

**REFACTORING RELEASE**: Performance optimization through context caching, comprehensive security hardening with 206 new unit tests, technical debt removal (16 skipped tests eliminated), and documentation enhancements for client-side Handlebars and site developer helpers.

**Objective**: Optimize Handlebars performance for nested template expansions, harden security with comprehensive unit tests for critical functions, eliminate technical debt from skipped tests, and enhance documentation for developer experience.

**Key Features**:

**Performance Optimization - Context Caching**:
- Moved `_buildInternalContext()` from `_expandHandlebars()` to `expandHandlebars()` (depth 0 only)
- Cached `baseContext` on `req.baseContext` for reuse across nested `{{file.include}}` calls
- Eliminated redundant context rebuilds on every recursive call
- Significant performance improvement for templates with many includes
- Added 7 unit tests for context caching validation

**Security Hardening - Unit Tests** (206 new tests):
1. **sanitizeHtml() - 55 tests** (XSS Prevention):
   - Script/style tag removal (basic, with attributes, case-insensitive, nested, multiple)
   - Event handler stripping (onclick, onerror, onload, all 15+ common handlers)
   - JavaScript/data protocol removal (href, src, base64 URLs)
   - HTML comment removal (basic, multiline, with scripts)
   - Tag/attribute filtering (allow safe, remove dangerous)
   - Custom options (allowedTags, allowedAttributes)
   - Edge cases (empty, null, undefined, numbers, objects, malformed HTML)
   - Complex attack vectors (nested attacks, SVG-based XSS, mixed case, URL encoding)
   - Real-world scenarios (plugin descriptions with formatting, malicious content)

2. **_validatePluginName() - 68 tests** (Path Traversal Prevention):
   - Valid plugin names (lowercase, hyphens, numbers, length variations)
   - Path traversal attacks (`../`, `./`, `../../etc/passwd`, absolute paths)
   - Special characters (uppercase, underscores, spaces, @, ., /, \, |, ;, &)
   - Command injection patterns (backticks, $(), pipes, shell redirects)
   - SQL injection patterns (single/double quotes, SQL keywords)
   - Unicode/emoji characters
   - Edge cases (empty, null, undefined, whitespace, very long names)
   - Error messages (proper req object usage, i18n validation)

3. **MetricsRegistry - 47 tests** (Infrastructure Reliability):
   - register() validation (name, function, options)
   - Sync and async provider support
   - unregister() functionality
   - getRegisteredNames() accuracy
   - isRegistered() checking
   - getProvider() retrieval
   - Error handling for invalid inputs
   - Provider priority and overriding
   - Integration scenarios with HealthController

4. **ContextExtensions - 36 tests** (W-014 Context System):
   - registerProvider() with priorities, cache options, timestamps
   - getExtendedContext() merging, priority ordering, caching
   - getCacheKey() generation (username:path format)
   - clearCache() patterns (all, specific, regex)
   - getMetrics() structure (provider count, cache size)
   - Async provider support
   - Error handling (failed providers continue execution)
   - Complex nested objects and functions

**Technical Debt Removal**:
- Removed 16 skipped unit tests (0 skipped tests remaining)
- health.test.js: Removed 6 skipped tests (health() and metrics() methods)
  - Tests were marked "Jest ES module mocking complexity"
  - All functionality covered by health-api.test.js integration tests
- admin-view.test.js: Deleted entire file (10 skipped tests in skipped describe block)
  - Tests attempted complex view rendering with heavy mocking
  - All admin functionality covered by admin-routes.test.js integration tests
- Improved code quality without reducing coverage

**Documentation Enhancements**:
1. **Client-Side Handlebars Clarification** (template-reference.md):
   - Distinguished jPulse Handlebars (server-side, `{{variable}}` without spaces) vs Vue.js (client-side, `{{ variable }}` with spaces)
   - Clarified syntax distinction and processing flow
   - Added "Vue.js Templates (Client-Side Only)" subsection
   - Explained processing order (jPulse server-side first, then Vue.js client-side)

2. **Site Developer Helpers Guide** (site-customization.md):
   - Added "Creating Custom Handlebars Helpers" subsection under "Controller Customization"
   - Complete examples for regular and block helpers
   - Documented args structure (\_target, \_args[], named parameters)
   - Explained context utilities (context.\_handlebar.*)
   - Documented helper priority (site → plugin → core)
   - Included JSDoc auto-documentation information
   - Cross-reference to handlebars.md

3. **Cross-References** (handlebars.md):
   - Added link to site-customization.md for site developers

**Code Changes**:

**webapp/controller/handlebar.js**:
- Moved `_buildInternalContext()` call from `_expandHandlebars()` to `expandHandlebars()`
- Cache `baseContext` on `req.baseContext` at depth 0
- `_expandHandlebars()` retrieves cached context (with fallback for direct calls)
- Performance: Context built once per request instead of on every recursive call

**webapp/tests/unit/controller/handlebar-context-caching.test.js** (NEW):
- 7 tests for context caching optimization:
  - `_buildInternalContext()` called only once per request
  - `baseContext` cached on req.baseContext
  - Cached context reused across nested calls (depth 0 and 1)
  - `additionalContext` can override cached properties
  - Multiple sequential requests handled independently
  - `context._handlebar` utilities preserved across nested calls
  - Fallback rebuilds context if baseContext missing

**webapp/tests/unit/utils/common-utils-sanitize.test.js** (NEW):
- 55 comprehensive tests for `CommonUtils.sanitizeHtml()`
- Covers all XSS attack vectors and edge cases
- Validates security against script injection, event handlers, malicious protocols
- Tests custom options and real-world scenarios

**webapp/tests/unit/utils/metrics-registry.test.js** (NEW):
- 47 comprehensive tests for `MetricsRegistry`
- Validates registration, retrieval, validation logic
- Tests sync/async providers, error handling
- Ensures health monitoring system reliability

**webapp/tests/unit/controller/plugin-controller-validation.test.js** (NEW):
- 68 comprehensive tests for `PluginController._validatePluginName()`
- Validates security against path traversal, command injection, SQL injection
- Tests valid formats, special characters, unicode, error messages

**webapp/tests/unit/utils/context-extensions.test.js** (NEW):
- 36 comprehensive tests for `ContextExtensions` (W-014)
- Validates provider registration, priority ordering, caching
- Tests async support, error handling, metrics
- Ensures Handlebars context extension system reliability

**webapp/tests/unit/controller/health.test.js**:
- Removed 6 skipped tests (health() and metrics() methods)
- Added comment noting integration test coverage

**webapp/tests/unit/controller/admin-view.test.js** (DELETED):
- Removed entire file (10 skipped tests)
- Functionality covered by admin-routes.test.js

**docs/template-reference.md**:
- Enhanced "Client-Side Handlebars Expansion" section
- Added "Vue.js Templates (Client-Side Only)" subsection
- Clarified syntax distinction and processing flow

**docs/site-customization.md**:
- Added "Creating Custom Handlebars Helpers" subsection
- Complete examples for regular and block helpers with JSDoc

**docs/handlebars.md**:
- Added cross-reference link to site-customization.md

**Test Results**:
- Before: 51 suites, 1064 tests passed, 16 skipped (1080 total)
- After: 55 suites, 1270 tests passed, 0 skipped (1270 total)
- Integration: 10 suites, 105 tests passed
- Grand Total: 65 suites, 1375 tests passed, 0 skipped
- Net Change: +213 tests, -16 skipped = +197 net improvement

**Files Modified**: 8
- webapp/controller/handlebar.js: Context caching optimization
- webapp/tests/unit/controller/handlebar-context-caching.test.js: NEW (7 tests)
- webapp/tests/unit/utils/common-utils-sanitize.test.js: NEW (55 tests)
- webapp/tests/unit/utils/metrics-registry.test.js: NEW (47 tests)
- webapp/tests/unit/controller/plugin-controller-validation.test.js: NEW (68 tests)
- webapp/tests/unit/utils/context-extensions.test.js: NEW (36 tests)
- webapp/tests/unit/controller/health.test.js: Removed 6 skipped tests
- webapp/tests/unit/controller/admin-view.test.js: DELETED (10 skipped tests)

**Files Modified (Documentation)**: 3
- docs/template-reference.md: Vue.js vs jPulse Handlebars clarification
- docs/site-customization.md: Site developer helper creation guide
- docs/handlebars.md: Cross-reference link

**Breaking Changes**: None

**Impact Summary**:
- **Performance**: Context caching eliminates redundant rebuilds in nested templates
- **Security**: 123 tests (sanitizeHtml: 55, _validatePluginName: 68) protect against XSS and path traversal
- **Infrastructure**: 83 tests (MetricsRegistry: 47, ContextExtensions: 36) ensure platform reliability
- **Quality**: Zero skipped tests (was 16), 100% test pass rate, technical debt eliminated
- **Documentation**: Clear distinction between jPulse and Vue.js Handlebars, comprehensive site developer guide

**Work Item**: W-117
**Version**: v1.3.18
**Release Date**: 2025-12-18

________________________________________________
## v1.3.17, W-116, 2025-12-17

**Commit:** `W-116, v1.3.17: handlebars: define plugin interface for custom helpers`

**FEATURE RELEASE**: Enable site developers and plugin developers to define custom Handlebars helpers using auto-discovery pattern consistent with existing plugin architecture (API endpoints, hooks).

**Objective**: Enable site developers and plugin developers to define their own handlebar helpers using auto-discovery pattern, providing a unified interface for regular and block helpers with consistent argument structure and access to framework utilities.

**Key Features**:

**Auto-Discovery Pattern**:
- Methods starting with `handlebar*` in controllers are automatically registered during bootstrap
- Works for sites: `site/webapp/controller/*.js` with `handlebar*` methods
- Works for plugins: `plugins/*/webapp/controller/*.js` with `handlebar*` methods
- No manual registration needed - follows existing `api*` (endpoints) and `on*` (hooks) patterns
- Helper name derived from method name: `handlebarUppercase` → `{{uppercase}}`

**Unified Interface**:
- Regular helpers: `(args, context)` - 2 parameters
- Block helpers: `(args, blockContent, context)` - 3 parameters
- Helper type automatically detected from function signature (`function.length`)
- Both helper types receive parsed `args` object with pre-evaluated subexpressions

**Consistent Argument Structure**:
- `args._helper` - Helper name (e.g., "uppercase")
- `args._target` - First positional argument or property path value
- `args._args[]` - Array of all positional arguments
- `args.{key}` - Named arguments (e.g., `args.count` from `count=3`)
- Subexpressions are pre-evaluated (no need to parse manually)

**Internal Utilities Access**:
- Framework utilities available via `context._handlebar.*` namespace
- `context._handlebar.req` - Express request object
- `context._handlebar.depth` - Current recursion depth
- `context._handlebar.expandHandlebars(template, additionalContext)` - Expand nested Handlebars
- `context._handlebar.parseAndEvaluateArguments(expression, ctx)` - Parse helper arguments
- `context._handlebar.getNestedProperty(obj, path)` - Get nested property
- `context._handlebar.setNestedProperty(obj, path, value)` - Set nested property
- `context._handlebar` is filtered out before templates see the context (security)

**Auto-Documentation with JSDoc**:
- Helpers are automatically documented when JSDoc comments include `@description` and `@example` tags
- Framework extracts these tags during helper registration via `_extractJSDoc()` method
- Documentation is automatically included in helper lists via dynamic content generation
- Examples should show actual template syntax (e.g., `{{uppercase "text"}}`)

**Dynamic Documentation**:
- Helper lists generated automatically via `%DYNAMIC{handlebars-list-table}%` tokens
- Supports filtering by type (`type="regular"` or `type="block"`) and source (`source="jpulse"`, `source="site"`, or plugin name)
- Helper list format via `%DYNAMIC{handlebars-list}%` token
- All helpers tracked in `HANDLEBARS_DESCRIPTIONS` array with metadata (name, type, description, example, source)

**Helper Priority**:
- Site helpers override plugin helpers, which override built-in helpers
- Priority enforced by registration order: Site → Plugin 1 → Plugin 2 → Core
- Last registered helper wins (Map.set() behavior)

**Refactored Built-in Helpers**:
- All existing regular helpers refactored to use `args` parameter instead of `expression` string
- All existing block helpers refactored to use `args` parameter instead of `params` string
- Consistent interface across all helpers (built-in and custom)

**Code Changes**:

**webapp/controller/handlebar.js**:
- Added `helperRegistry` Map storing handler, type, source, description, example metadata
- Added `registerHelper(name, handler, options)` method with validation
- Added `initializeHandlebarHandlers()` method for auto-discovery from controllers
- Added `_registerHelpersFromFile(filePath, source, pathToFileURL)` for registering helpers from controller files
- Added `_extractJSDoc(fileContent, methodName)` for extracting `@description` and `@example` from JSDoc
- Replaced `REGULAR_HANDLEBARS` and `BLOCK_HANDLEBARS` arrays with `HANDLEBARS_DESCRIPTIONS` array
- Updated `_evaluateRegularHandlebar()` to check registry first (plugin/site helpers override built-ins)
- Updated `_evaluateBlockHandlebar()` to check registry first and use parsed args
- Refactored all existing regular helpers to use `args` parameter
- Refactored all existing block helpers to use `args` parameter
- Added `context._handlebar` namespace with internal utilities in `_buildInternalContext()`
- Filter out `_handlebar` from context in `_filterContext()` before template exposure
- Updated `getMetrics()` to derive helper lists from `HANDLEBARS_DESCRIPTIONS`

**webapp/utils/path-resolver.js**:
- Added `collectControllerFiles()` method for collecting controller files in load order (site → plugins)

**webapp/utils/bootstrap.js**:
- Call `HandlebarController.initializeHandlebarHandlers()` after `SiteControllerRegistry.initialize()`
- Helper auto-discovery moved to `HandlebarController` for better separation of concerns

**webapp/controller/markdown.js**:
- Added `handlebars-list-table` dynamic content generator with type and source filters
- Added `handlebars-list` dynamic content generator with type filter
- Generators import `HandlebarController` to access `HANDLEBARS_DESCRIPTIONS`

**plugins/hello-world/webapp/controller/helloPlugin.js**:
- Added example regular helper (`handlebarUppercase`) with JSDoc
- Added example block helper (`handlebarRepeat`) with JSDoc
- Demonstrate usage of `context._handlebar.expandHandlebars()` for nested expansion
- Include `@description` and `@example` tags for auto-documentation

**webapp/tests/unit/controller/handlebar-plugin-interface.test.js**:
- New test file with 22 unit tests:
  - Helper registration via `registerHelper()`
  - JSDoc extraction from source files
  - Auto-discovery from controllers
  - Regular helper invocation with `args` parameter
  - Block helper invocation with `args` parameter
  - Internal utilities access via `context._handlebar`
  - `HANDLEBARS_DESCRIPTIONS` integration
  - Helper override priority

**webapp/tests/integration/plugin-handlebars-helpers.test.js**:
- New test file with 5 integration tests:
  - Plugin helper registration and discovery
  - Helper invocation in real bootstrap flow
  - Helper priority (site > plugin > built-in)
  - Helpers with property access and subexpressions

**Files Modified**: 8
- `webapp/controller/handlebar.js`: Registry, auto-discovery, JSDoc extraction, helper refactoring, context utilities
- `webapp/utils/path-resolver.js`: Controller file collection utility
- `webapp/utils/bootstrap.js`: Helper auto-discovery integration
- `webapp/controller/markdown.js`: Dynamic content generators for helper documentation
- `plugins/hello-world/webapp/controller/helloPlugin.js`: Example helpers with JSDoc
- `docs/handlebars.md`: Custom helpers documentation section
- `docs/plugins/creating-plugins.md`: Step 3.5 with helper examples and JSDoc documentation
- `docs/dev/work-items.md`: Updated features, implementation, and deliverables

**Breaking Changes**: None

**Documentation**:
- Updated `docs/handlebars.md` with comprehensive custom helpers section
- Updated `docs/plugins/creating-plugins.md` with Step 3.5: Add Handlebars Helpers
- Updated `docs/dev/work-items.md` with W-116 features, implementation, and deliverables
- Updated `docs/dev/design/W-116-handlebars-plugin-interface.md` with implementation details and JSDoc extraction
- Updated `README.md` and `docs/README.md` latest release highlights

________________________________________________
## v1.3.16, W-115, 2025-12-15

**Commit:** `W-115, v1.3.16: handlebars: config context enhancements & security, fixes for let and subexpressions`

**REFACTORING RELEASE**: Improved handlebars context clarity and security with config context renaming and sensitive field filtering.

**Objective**: Make handlebars context more intuitive by renaming `config` to `siteConfig`, and enhance security by filtering sensitive configuration fields based on authentication status.

**Key Features**:

**Context Renaming**:
- Renamed `config` context property to `siteConfig` for better distinction
- Two configuration structures now clearly separated:
  - `siteConfig`: system config from ConfigModel (database)
  - `appConfig`: webapp/app.conf configuration
- Breaking change: `{{config.*}}` → `{{siteConfig.*}}` (no backward compatibility)

**Security Enhancement - Sensitive Field Filtering**:
- Added `_meta.contextFilter` to ConfigModel schema with `withoutAuth` and `withAuth` arrays
- Filters sensitive fields like SMTP credentials based on authentication status
- Supports wildcard patterns: `data.email.smtp*`, `data.email.*pass`
- Enhanced `_removeWildcardPath()` to support property name patterns:
  - Prefix patterns: `smtp*` matches `smtpServer`, `smtpPort`, `smtpUser`, `smtpPass`
  - Suffix patterns: `*pass` matches any property ending with `pass`
- Unauthenticated users: all SMTP fields filtered
- Authenticated users: password fields still filtered (security best practice)

**New Context Features**:
- Added `user.hasRole.*` context object for role testing
- Example: `{{#if user.hasRole.root}}`, `{{#if user.hasRole.admin}}`
- Implemented as object with role keys set to `true` for user's roles

**API Enhancements**:
- Added `includeSchema` query parameter to config controller (like user controller)
- Returns schema and contextFilter metadata when requested: `GET /api/1/config/:id?includeSchema=1`

**Code Changes**:

**webapp/controller/handlebar.js**:
- Renamed `config` context property to `siteConfig` in `_buildInternalContext()`
- Updated `_filterContext()` to filter `siteConfig` using schema `_meta.contextFilter`
- Enhanced `_removeWildcardPath()` to support property name patterns (`smtp*`, `*pass`)
- Updated `REGULAR_HANDLEBARS` array with descriptive comments
- Updated `BLOCK_HANDLEBARS` array with descriptive comments

**webapp/model/config.js**:
- Added `_meta.contextFilter` to schema with `withoutAuth` and `withAuth` arrays
- Defined sensitive field patterns: `data.email.smtp*`, `data.email.*pass`, `data.email.smtpPass`

**webapp/controller/config.js**:
- Added `includeSchema` query parameter support (matching user controller pattern)
- Returns schema and contextFilter metadata when requested

**webapp/tests/unit/controller/handlebar-context-filter.test.js**:
- New test file with 4 unit tests:
  - Filter `smtp*` fields for unauthenticated users
  - Filter `*pass` fields for unauthenticated users
  - Filter `smtpPass` for authenticated users
  - Preserve non-sensitive fields

**webapp/tests/unit/controller/handlebar-variables.test.js**:
- Fixed test to use `siteConfig` instead of `config`

**Files Modified**: 7
- `webapp/controller/handlebar.js`: Context renaming, filtering logic, wildcard pattern enhancement
- `webapp/model/config.js`: Schema metadata for context filtering
- `webapp/controller/config.js`: Schema API support
- `docs/handlebars.md`: Updated all examples (9 occurrences)
- `webapp/view/jpulse-examples/handlebars.shtml`: Updated all examples (13 occurrences)
- `webapp/tests/unit/controller/handlebar-variables.test.js`: Test fix
- `webapp/tests/unit/controller/handlebar-context-filter.test.js`: New test file

**Breaking Changes**:
- `{{config.*}}` → `{{siteConfig.*}}` (all templates must be updated)
- No backward compatibility provided

**Documentation**:
- Updated `docs/dev/work-items.md` with W-115 deliverables
- Updated `docs/handlebars.md` with `siteConfig` examples and `user.hasRole.*` documentation
- Updated `webapp/view/jpulse-examples/handlebars.shtml` with `siteConfig` examples
- Updated `README.md` and `docs/README.md` latest release highlights

________________________________________________
## v1.3.15, W-114, 2025-12-14

**Commit:** `W-114, v1.3.15: handlebars: add logical and comparison helpers with subexpressions and block helpers`

**FEATURE RELEASE**: Enhanced Handlebars templating with logical and comparison helpers supporting standalone usage, subexpressions in conditions, and block helpers with `{{else}}` support.

**Objective**: Provide more flexible and powerful conditional logic in templates using Polish notation (operator-first syntax), enabling complex conditions like `{{#if (and user.isAdmin (gt user.score 100))}}`.

**Key Features**:

**New Regular Helpers (9 total)**:
- Logical helpers: `{{and}}`, `{{or}}`, `{{not}}` - return `"true"` or `"false"` strings
- Comparison helpers: `{{eq}}`, `{{ne}}`, `{{gt}}`, `{{gte}}`, `{{lt}}`, `{{lte}}` - return `"true"` or `"false"` strings
- Arity: `and`/`or` (1+ arguments), `not` (exactly 1), comparisons (exactly 2)
- Permissive type coercion: `{{gt "10" 5}}` → `"true"` (string "10" coerced to number 10)
- Lexicographical string comparison: `{{gt "2025-12-14" "2025-12-13"}}` → `"true"`

**New Block Helpers (9 total)**:
- `{{#and}}`, `{{#or}}`, `{{#not}}`, `{{#eq}}`, `{{#ne}}`, `{{#gt}}`, `{{#gte}}`, `{{#lt}}`, `{{#lte}}`
- All support `{{else}}` blocks for cleaner conditional rendering
- Example: `{{#and user.isAdmin user.isActive}} admin {{else}} not admin {{/and}}`

**Subexpression Support**:
- Polish notation syntax: `{{#if (and user.isAdmin (gt user.score 100))}}`
- Works in `{{#if}}` and `{{#unless}}` conditions
- Supports nested subexpressions: `{{#if (and (gt score 100) (eq status "active"))}}`
- Quoted strings with parentheses preserved: `{{#if (and (eq user.firstName "James (Jim)") user.isActive)}}`
- Subexpressions in all helper arguments: `{{#component (vars.name) order=(vars.order)}}`

**Enhanced Argument Parsing**:
- Renamed `_parseArguments()` → `_parseAndEvaluateArguments()` (async)
- Multi-phase parsing algorithm:
  - Phase 1: Extract helper name
  - Phase 2: Escape quotes and parentheses inside quoted strings
  - Phase 3: Annotate parentheses with nesting levels
  - Phase 4: Recursively evaluate subexpressions
  - Phase 5: Clean up expression text
  - Phase 6: Parse all arguments (positional and key=value pairs) with type coercion
- Supports both double quotes `"..."` and single quotes `'...'`
- Supports escaped quotes: `"James \"Jim\""`

**Additional Enhancements**:
- Added `{{else}}` support to `{{#unless}}` blocks (matching `{{#if}}` behavior)
- Simplified `_evaluateCondition()` logic (removed undocumented `!` negation)
- Unified comparison helpers into single `_handleComparison()` function using function map
- Unified block helper handler `_handleLogicalBlockHelper()` for all 9 logical/comparison block helpers

**Code Changes**:

**webapp/controller/handlebar.js**:
- `_parseAndEvaluateArguments()`: Complete rewrite with multi-phase parsing, subexpression evaluation, quoted string handling
- `_handleAnd()`, `_handleOr()`, `_handleNot()`: Logical helper functions with string "true"/"false" normalization
- `_handleComparison()`: Unified comparison function for all 6 operators (eq, ne, gt, gte, lt, lte)
- `_handleLogicalBlockHelper()`: Unified block helper handler for all 9 logical/comparison helpers
- `_evaluateRegularHandlebar()`: Added cases for all 9 new regular helpers
- `_evaluateBlockHandlebar()`: Added cases for all 9 new block helpers
- `_evaluateCondition()`: Enhanced to detect and evaluate subexpressions recursively
- `_handleBlockIf()`, `_handleBlockUnless()`: Made async, added `{{else}}` to `{{#unless}}`
- `REGULAR_HANDLEBARS` array: Added `not`, `gt`, `gte`, `lt`, `lte`, `ne`
- `BLOCK_HANDLEBARS` array: Added all 9 new block helpers

**webapp/tests/unit/controller/handlebar-logical-helpers.test.js**:
- 63 comprehensive unit tests covering:
  - Standalone helpers (all 9 helpers)
  - Subexpressions in `{{#if}}` and `{{#unless}}`
  - Block helpers with `{{else}}` support
  - Type coercion (numeric strings, loose equality)
  - Quoted strings with parentheses
  - Nested subexpressions
  - Edge cases (null, undefined, empty strings)

**Files Modified**: 4
- `webapp/controller/handlebar.js`: Core implementation (subexpression parser, 9 helpers, block helpers)
- `webapp/tests/unit/controller/handlebar-logical-helpers.test.js`: Comprehensive test suite
- `docs/handlebars.md`: Complete documentation with examples
- `webapp/view/jpulse-examples/handlebars.shtml`: Interactive examples

**Breaking Changes**: None

**Documentation**:
- Updated `docs/dev/work-items.md` with W-114 deliverables
- Updated `docs/handlebars.md` with comprehensive "Logical and Comparison Helpers" section
- Updated `webapp/view/jpulse-examples/handlebars.shtml` with interactive examples
- Updated `docs/dev/design/W-114-handlebars-logical-subexpressions.md` with complete design decisions

________________________________________________
## v1.3.14, W-113, 2025-12-13

**Commit:** `W-113, v1.3.14: metrics: bug fixes for reporting vital statistics of components`

**BUG FIX RELEASE**: Fixes critical issues discovered after W-112 deployment affecting metrics display, security, and user experience.

**Objective**: Fix bugs in metrics aggregation, sanitization, and display discovered during W-112 production use.

**Bug Fixes**:

**Bug #1: Aggregated Components Showing Unsanitized Data**:
- **Problem**: Aggregated components (e.g., `smtpServer` in EmailController) showed unsanitized data even when `sanitize: true` was set in metadata
- **Symptom**: Sensitive data visible in aggregated section when logged out
- **Fix**: Preserve `meta` structure in `_aggregateComponentStats()` to allow `_sanitizeComponentStats()` to correctly identify fields marked for sanitization. Updated `_sanitizeComponentStats()` to handle both per-instance and aggregated component structures.

**Bug #2: Admin Users Seeing Sanitized Data**:
- **Problem**: InstanceId showing sanitized data (999:0:99999) when logged in as admin
- **Symptom**: Admin users saw obfuscated instance IDs in PM2 instances table
- **Fix**: Use separate `isAdmin` parameter (based on `['admin', 'root']` roles) instead of hardcoded `false`. Check admin status separately from authorization to ensure admins see full data.

**Bug #3: Memory Percentage Showing 255%**:
- **Problem**: Memory percentage calculation using heap size instead of total system memory
- **Symptom**: Memory percentage displayed as 255% or other unrealistic values
- **Fix**: Changed calculation in `_getPM2Status()` to use `os.totalmem()` (total system memory) instead of `heapTotal` for percentage calculation: `Math.round((thisProcess.memory / (os.totalmem() / 1024 / 1024)) * 100)`

**Bug #4: Aggregation Waiting for All Instances**:
- **Problem**: Components only appeared in aggregated section after all instances had them
- **Symptom**: Components missing from aggregation even when one instance had them
- **Fix**: Updated `_aggregateComponentStats()` to collect component names from ALL instances (using a `Set`) and find `componentData` from any instance that has them. Components now appear in aggregation as soon as at least one instance has them.

**Enhancements**:

**Enhancement #1: User Document Metrics**:
- Added `docsCreated24h`, `docsUpdated24h`, `docsDeleted24h` metrics to `UserController.getMetrics()`
- Metrics retrieved via MongoDB aggregation querying log collection for user document changes
- Uses same pattern as `LogController.getMetrics()` for consistency
- Marked as `global: true` and `aggregate: 'first'` (database-backed, same across instances)

**Enhancement #2: Component Sorting by Display Name**:
- Changed component sorting to use display name (`component.component || componentName`) instead of internal key
- Updated in three locations:
  - `_aggregateComponentStats()`: Sort aggregated components by display name from any instance
  - `_buildServersArray()`: Sort instance-level components by display name
  - `_getCurrentInstanceHealthData()`: Sort instance-level components by display name
- Components now appear in user-friendly alphabetical order (e.g., "EmailController", "HandlebarController") instead of internal keys (e.g., "email", "handlebars")

**Code Changes**:

**webapp/controller/health.js**:
- `_aggregateComponentStats()`: Preserve `meta` object in aggregated output, collect component names from all instances
- `_sanitizeComponentStats()`: Handle both per-instance and aggregated structures, accept `isAdmin` parameter
- `metrics()`: Use separate `isAdmin` check based on roles
- `_getPM2Status()`: Fix memory percentage calculation to use total system memory
- Component sorting: Sort by display name in aggregation, `_buildServersArray()`, and `_getCurrentInstanceHealthData()`

**webapp/controller/user.js**:
- `getMetrics()`: Added `docsCreated24h`, `docsUpdated24h`, `docsDeleted24h` fields
- Metadata: Added field definitions for new metrics with `global: true` and `aggregate: 'first'`

**webapp/model/user.js**:
- `getUserStats()`: Added MongoDB aggregation pipeline for user document changes from log collection
- Uses `$facet` for parallel aggregations (docsCreated24h, docsUpdated24h, docsDeleted24h)

**Files Modified**: 3
- `webapp/controller/health.js`: Sanitization fixes, aggregation fixes, memory calculation fix, component sorting
- `webapp/controller/user.js`: Added user document metrics
- `webapp/model/user.js`: Added aggregation for user document changes

**Breaking Changes**: None

**Documentation**:
- Updated `docs/dev/work-items.md` with W-113 bugs, enhancements, and deliverables
- Updated `README.md` and `docs/README.md` with latest release highlights
- Updated `docs/CHANGELOG.md` with v1.3.14 entry

________________________________________________
## v1.3.13, W-112, 2025-12-13

**Commit:** `W-112, v1.3.13: metrics: strategy to report vital statistics of components`

**FEATURE RELEASE**: Standardized metrics collection system for framework components with cluster-wide aggregation, time-based counters, and comprehensive admin dashboard integration.

**Objective**: Provide a standardized way for all framework components (utils, models, controllers) to report vital statistics, enabling centralized metrics collection, cluster-wide aggregation, and enhanced system monitoring.

**Key Features**:

**Standardized getMetrics() Method**:
- Consistent return structure: `{ component, status, initialized, stats, meta, timestamp }`
- Field-level metadata system (`visualize`, `global`, `sanitize`, `aggregate`) with system defaults
- Opt-out model: fields not explicitly listed inherit all defaults
- Support for nested fields and complex objects

**MetricsRegistry for Dynamic Discovery**:
- Centralized component registration and auto-discovery
- Support for sync and async `getMetrics()` methods
- Components register themselves at initialization time
- No hardcoded component lists required

**Cluster-Wide Aggregation**:
- Automatic aggregation of component stats across multiple instances
- Aggregation types: `sum`, `avg`, `max`, `min`, `first`, `count`, `concat`
- Global fields support for database-backed stats (same across instances)
- Field-level aggregation rules via metadata

**Time-Based Counters** (`webapp/utils/time-based-counters.js`):
- New utility for in-memory event tracking with rolling time windows
- Tracks: last hour, last 24h, and total counts
- Automatic cleanup of old timestamps to prevent memory growth
- Centralized `CounterManager` for cross-component counter management
- Used by EmailController, ViewController, LogController for activity tracking

**Component Metrics Implementations**:
- **PluginManager**: Plugin counts, load order, errors
- **HookManager**: Available hooks, registered handlers
- **SiteControllerRegistry**: Controller counts, scan info
- **ContextExtensions**: Provider counts, cache size
- **CacheManager**: Cache counts, file/directory stats
- **RedisManager**: Connection status, mode, activity
- **EmailController**: Configuration, sent/failed counters (last hour, last 24h, total)
- **HandlebarController**: Configuration, handlebar counts, cache stats
- **ViewController**: Configuration, pages served by extension (css/js/tmpl/shtml), cache stats
- **LogController**: Database-backed stats (entries, docs created/updated/deleted by action and docType)
- **UserController**: User counts by status and role, recent logins
- **WebSocketController**: Connections, messages, namespaces, uptime

**Plugin Integration**:
- `onGetInstanceStats` hook for plugin metrics registration
- Auth-MFA plugin example: user counts, TOTP status, recovery codes
- Static `hooks = {}` pattern for plugin hook registration

**Admin Dashboard Enhancements** (`webapp/view/admin/system-status.shtml`):
- Component Health section with aggregated metrics
- Per-instance component details with full metrics
- Respects `visualize: false` flag to hide internal metrics
- Color-coded status indicators (replacing text badges)
- Uptime formatting for component metrics
- Flattened component display structure for better readability
- Component sorting for consistent display

**Security & Sanitization**:
- Field-level sanitization control via `sanitize: true` metadata
- Non-admin users see sanitized stats (sensitive data obfuscated)
- Admin users see full detailed metrics

**Performance Optimizations**:
- Component-level caching based on `meta.ttl`
- Elapsed time tracking for component metrics collection
- 5-second delay for initial health broadcast to allow component initialization
- Efficient MongoDB aggregation for database-backed stats

**Code Quality**:
- Comprehensive unit tests for TimeBasedCounter and CounterManager
- Unit tests for LogModel.getLogStats() and LogController.getMetrics()
- Integration tests for health API with component metrics
- Removed obsolete `getHealthStatus()` methods (replaced by `getMetrics()`)
- Removed `getMetricsLegacy()` from WebSocketController

**Breaking Changes**:
- `getHealthStatus()` methods removed from all components (replaced by `getMetrics()`)
- `health.componentProviders` removed from `app.conf` (replaced by MetricsRegistry)
- `StatsRegistry` renamed to `MetricsRegistry`
- `UserModel.getMetrics()` renamed to `UserModel.getUserStats()` (W-112 format now in `UserController.getMetrics()`)

**Files Modified**: 30+
- New: `webapp/utils/metrics-registry.js`, `webapp/utils/time-based-counters.js`
- Updated: All component files with `getMetrics()` implementations
- Updated: `webapp/controller/health.js` with aggregation and sanitization
- Updated: `webapp/view/admin/system-status.shtml` with enhanced UI
- Tests: New unit and integration tests for metrics system

**Documentation**:
- `docs/dev/design/W-112-metrics-get-stats-strategy.md` - Complete strategy document
- API reference updates for metrics endpoint
- Plugin development guide with metrics registration examples

**Site Navigation Enhancement**:
- `hideInDropdown` flag added to navigation items (already documented in `docs/site-navigation.md`)
- Allows items to appear in breadcrumbs but not in dropdown/hamburger menu
- Useful for detail pages that require URL parameters

________________________________________________
## v1.3.12, W-111, 2025-12-08

**Commit:** `W-111, v1.3.12: deploy: bug fixes for plugin installations`

**BUG FIX RELEASE**: Fixes critical issues preventing plugin installation on site deployments.

**Objective**: Enable sites to successfully install plugins from npm packages.

**Bug #1: Incorrect jPulse Version Detection** (`bin/plugin-manager-cli.js`):
- **Problem**: `getFrameworkVersion()` was reading the dependency requirement (e.g., `^1.1.0`) from site's `package.json` instead of the actual installed version
- **Symptom**: `Error: Plugin requires jPulse >=1.3.8, current version is 1.1.0` even when 1.3.11 was installed
- **Fix**: Now reads actual version from `node_modules/@jpulse-net/jpulse-framework/package.json`

**Bug #2: bump-version.js Fails for Plugin Projects** (`bin/bump-version.js`):
- **Problem**: Script only looked for `site/webapp/bump-version.conf`, failing in plugin directories
- **Symptom**: `Error: Configuration file not found: site/webapp/bump-version.conf`
- **Fix**: Added plugin context detection (checks for `plugin.json`), uses `webapp/bump-version.conf` when in plugin directory
- Updated error messages and instructions for plugin context

**Documentation Updates** (`docs/plugins/creating-plugins.md`):
- Added "Version Management" section
- Documents `webapp/bump-version.conf` location for plugins
- Shows `node ../../bin/bump-version.js 1.0.0` usage (not `npx jpulse`)
- References `auth-mfa` plugin as working example

**Code Changes**:
- `bin/plugin-manager-cli.js`: Fixed `getFrameworkVersion()` to read from node_modules
- `bin/bump-version.js`: Added `detectContext()` plugin detection, updated `findBumpConfig()`
- `docs/plugins/creating-plugins.md`: Added version management documentation

**Files Modified**: 3
- 2 CLI scripts: plugin-manager-cli.js, bump-version.js
- 1 documentation: creating-plugins.md

**Breaking Changes**: None

________________________________________________
## v1.3.11, W-110, 2025-12-08

**Commit:** `W-110, v1.3.11: view: jPulse.url.redirect with toast messages queue`

**FEATURE RELEASE**: Generic mechanism for queuing toast messages to display after page redirect.

**Objective**: Provide a clean, reusable way to show toast messages after page navigation, with plugin-defined styling and no hard-coded plugin checks in core.

**Implementation**:

**jPulse.url.redirect(url, options)** (`webapp/view/jpulse-common.js`):
- `options.delay`: ms to wait before redirect (default: 0)
- `options.toasts`: array of toast objects to show after redirect
- Stores toasts in `jpulse_toast_queue` sessionStorage
- External URLs: clears toast queue (no orphaned messages)

**jPulse.url.isInternal(url)** (`webapp/view/jpulse-common.js`):
- Checks if URL is same origin
- Relative URLs (`/path`, `page.html`, `#anchor`) → internal
- Absolute URLs → compare origin with `window.location.origin`

**Toast API Enhanced** (`webapp/view/jpulse-common.js`):
- `jPulse.UI.toast.show()` accepts options object: `{ duration, link, linkText }`
- Link rendered as underlined, bold text within toast
- Error toasts default to 8 seconds (was 5 seconds)
- All shorthand methods (error, success, info, warning) accept options

**Toast Queue Processing** (`webapp/view/jpulse-common.js`):
- Reads `jpulse_toast_queue` from sessionStorage on page load
- Displays each toast with plugin-defined `toastType`
- No hard-coded plugin checks (plugins define styling via `toastType`)

**Login Page Updated** (`webapp/view/auth/login.shtml`):
- Uses `jPulse.url.redirect()` for login success
- Instant redirect (no 1 second delay)
- Success toast shown on target page (deferred)

**MFA Plugin Updated** (`plugins/auth-mfa/webapp/controller/mfaAuth.js`):
- MFA warnings define `toastType: 'error'`
- Optional nag for "MFA optional" policy

**Toast Object Format**:
```javascript
{
    toastType: 'error',     // error, warning, info, success
    message: 'Message',     // Required
    link: '/path',          // Optional
    linkText: 'Click here', // Optional (default: 'Learn more')
    duration: 10000         // Optional (uses defaults: error=8s, others=5s)
}
```

**Usage Example**:
```javascript
jPulse.url.redirect('/dashboard', {
    delay: 500,
    toasts: [
        { toastType: 'success', message: 'Changes saved!' },
        { toastType: 'error', message: 'Enable 2FA!', link: '/mfa', linkText: 'Set up' }
    ]
});
```

**Code Changes**:
- `webapp/view/jpulse-common.js`: redirect(), isInternal(), toast enhancements
- `webapp/view/auth/login.shtml`: Uses redirect() with deferred toast
- `plugins/auth-mfa/webapp/controller/mfaAuth.js`: toastType in warnings

**Bug Fix**:
- Fixed toast auto-hide not working when options object passed without duration
- Root cause: `undefined !== null` check failure
- Fix: `options.duration ?? null` to convert undefined to null

**Files Modified**: 3
- 1 framework view: jpulse-common.js
- 1 auth view: login.shtml
- 1 plugin: mfaAuth.js

**Breaking Changes**: None
- New opt-in utilities
- Existing toast API unchanged (backward compatible)

________________________________________________
## v1.3.10, W-109, 2025-12-08

**Commit:** `W-109, v1.3.10: auth: multi-step login flow with hook simplification`

**FEATURE RELEASE**: Flexible hook-based multi-step authentication framework supporting MFA, email verification, OAuth2, LDAP, and extensible plugins.

**Objective**: Create a server-controlled, plugin-extensible authentication flow that handles multi-step login (credentials + MFA + verification) with both blocking steps and non-blocking warnings.

**Implementation**:

**Phase 8: Hook Simplification** (24 hooks → 12):
- Consolidated redundant hooks into intuitive `onBucketAction` naming convention
- Auth hooks (7): `onAuthBeforeLogin`, `onAuthBeforeSession`, `onAuthAfterLogin`, `onAuthFailure`, `onAuthGetSteps`, `onAuthValidateStep`, `onAuthGetWarnings`
- User hooks (5): `onUserBeforeSave`, `onUserAfterSave`, `onUserBeforeDelete`, `onUserAfterDelete`, `onUserSyncProfile`
- Cleaner API that follows "don't make me think" philosophy

**Multi-Step Login Flow** (`webapp/controller/auth.js`):
- Single `POST /api/1/auth/login` endpoint handles all steps
- Server maintains `completedSteps` in pending auth session (never exposed to client)
- `onAuthGetSteps`: Plugins return blocking steps required for user
- `onAuthValidateStep`: Plugins validate step-specific data
- `onAuthGetWarnings`: Plugins return non-blocking warnings (nag messages)
- Response includes `nextStep` field when more steps required

**MFA Policy Enforcement** (`webapp/view/auth/login.shtml`):
- Detects `mfa-not-enabled` warning in login response
- Auto-redirects to MFA setup page when policy requires MFA
- Stores warnings in `sessionStorage` for cross-page display

**Login Warnings Display** (`webapp/view/jpulse-common.js`):
- Global handler reads `sessionStorage.jpulse_login_warnings`
- Displays toast notifications on any page after login redirect
- Extended duration (8s) for MFA-related warnings

**Code Changes**:

*Framework Core:*
- `webapp/utils/hook-manager.js`: 12 simplified hooks
- `webapp/controller/auth.js`: Multi-step login with new hooks
- `webapp/controller/user.js`: Consolidated user hooks
- `webapp/model/user.js`: Updated hook calls
- `webapp/view/auth/login.shtml`: MFA redirect, warning storage
- `webapp/view/jpulse-common.js`: Login warning display

*Plugins Updated:*
- `plugins/auth-mfa/webapp/controller/mfaAuth.js`: New hook names
- `plugins/hello-world/webapp/controller/helloPlugin.js`: New hook names

**Documentation**:
- `docs/plugins/plugin-hooks.md`: Complete rewrite with new hook names
- `docs/plugins/creating-plugins.md`: Added Step 5 for hooks
- `docs/plugins/plugin-architecture.md`: Added hook registration in lifecycle
- `docs/api-reference.md`: Added plugin-added endpoints section

**Test Coverage**:
- `webapp/tests/unit/utils/hook-manager.test.js`: Updated for new hooks
- 924 unit tests passing

**Files Modified**: 14
- 6 framework core: hook-manager.js, auth.js, user.js, model/user.js, login.shtml, jpulse-common.js
- 2 plugins: mfaAuth.js, helloPlugin.js
- 5 documentation: plugin-hooks.md, creating-plugins.md, plugin-architecture.md, api-reference.md, work-items.md
- 1 test: hook-manager.test.js

**Breaking Changes**: None for applications
- Plugin developers need to update hook names from old format to new `onBucketAction` naming

________________________________________________
## v1.3.9, W-107, 2025-12-07

**Commit:** `W-107, v1.3.9: users: data-driven user profile extensions for plugins`

**FEATURE RELEASE**: Enable plugins to extend admin and user profile pages with data-driven cards that display plugin-specific user data and actions.

**Objective**: Provide a standardized way for plugins to display their user data in profile pages without creating separate management pages.

**Implementation**:

**UserModel Schema Extensions** (`webapp/model/user.js`, +47 lines):
- Enhanced `extendSchema()` to accept `_meta` block with `adminCard`/`userCard` configuration
- Added `schemaExtensionsMetadata` storage for card rendering metadata
- Added `getSchemaExtensionsMetadata()` method for API access

**User Controller Enhancements** (`webapp/controller/user.js`, +46 lines):
- Added `?includeSchema=1` query parameter to return schema extensions metadata
- Added username fallback for `:id` parameter (falls back if not valid ObjectId)
- Response includes `schema` object when `includeSchema=1`

**Admin Profile View** (`webapp/view/admin/user-profile.shtml`, +404 lines):
- `renderPluginCards()` function for data-driven card rendering from `adminCard` config
- Card fields rendered based on `visible`, `readOnly`, `displayAs` attributes
- `showIf` condition evaluation (hasValue, equals, exists, gt, all)
- Action button handling: `setFields`, `navigate`, `handler` types
- Plugin config loading for `config:` showIf conditions

**User Profile View** (`webapp/view/user/profile.shtml`, +402 lines):
- Same plugin card rendering using `userCard` config
- User-appropriate actions and field visibility

**Schema Extension Format**:
```javascript
UserModel.extendSchema({
    mfa: {
        _meta: {
            plugin: 'auth-mfa',
            adminCard: { visible: true, label: 'MFA Settings', icon: '🔐', order: 100, actions: [...] },
            userCard: { visible: true, label: 'Two-Factor Auth', icon: '🔐', order: 10, actions: [...] }
        },
        enabled: { type: 'boolean', label: 'Status', displayAs: 'badge', adminCard: { visible: true } },
        enrolledAt: { type: 'date', label: 'Enrolled', displayAs: 'date', showIf: 'hasValue' }
    }
});
```

**Action Types**:
- `setFields`: Modify form data locally, user saves to persist
- `navigate`: Redirect to another page (with unsaved changes warning)
- `handler`: Call custom `jPulse.schemaHandlers['plugin.method']` function

**Code Changes**:
- `webapp/model/user.js`: Schema extension metadata storage
- `webapp/controller/user.js`: `?includeSchema=1`, username fallback
- `webapp/view/admin/user-profile.shtml`: Plugin card rendering
- `webapp/view/user/profile.shtml`: Plugin card rendering

**Documentation**:
- `docs/api-reference.md`: `?includeSchema=1` parameter, username fallback
- `docs/plugins/plugin-api-reference.md`: Full schema extension format

**Test Coverage**:
- 72 existing user tests pass

**Files Modified**: 6
- 2 model/controller: user.js (model), user.js (controller)
- 2 views: user-profile.shtml, profile.shtml
- 2 documentation: api-reference.md, plugin-api-reference.md

**Breaking Changes**: None
- New opt-in feature for plugins
- Existing schema extensions continue to work

________________________________________________
## v1.3.8, W-106, 2025-12-07

**Commit:** `W-106, v1.3.8: plugins: CLI management to install, enable, list plugins`

**FEATURE RELEASE**: Complete command-line interface for plugin management enabling developers and site administrators to install, remove, enable, disable, and list plugins from the command line.

**Objective**: Add plugin management commands to the jPulse CLI (`npx jpulse plugin ...`) establishing the foundation for plugin distribution via npm.

**Implementation**:

**Plugin Manager CLI** (`bin/plugin-manager-cli.js`, NEW, ~1500 lines):
- `list [--all] [--json]` - List installed plugins with status and version
- `info <name>` - Show detailed plugin information including config schema
- `install <source>` - Install plugin from npm, git, or local path
- `update [name]` - Update plugin(s) to latest version
- `remove <name>` - Remove an installed plugin
- `enable <name>` - Enable a disabled plugin
- `disable <name>` - Disable an enabled plugin
- `publish <name>` - Publish plugin to npm registry with version sync

**Key Features**:
- Shorthand package names: `auth-mfa` → `@jpulse-net/plugin-auth-mfa`
- Two-step install process: npm fetch to node_modules → sync to plugins/
- Version synchronization between plugin.json and package.json on publish
- Air-gapped/private registry support via npm configuration
- Colored console output with formatted tables
- Complements existing Admin UI at `/admin/plugins`

**Code Changes**:
- `bin/plugin-manager-cli.js`: NEW file with complete CLI implementation
- `bin/jpulse-framework.js`: Added `plugin` command routing
- `docs/plugins/managing-plugins.md`: Updated with CLI documentation
- `docs/plugins/publishing-plugins.md`: Updated with publish workflow

**Documentation**:
- `docs/plugins/managing-plugins.md`: Complete CLI command reference with examples
- `docs/plugins/publishing-plugins.md`: npm publish workflow and configuration
- `docs/dev/design/W-106-plugin-cli-management.md`: Working document with full specification

**Files Modified**: 4
- 2 bin files: jpulse-framework.js, plugin-manager-cli.js (new)
- 2 documentation: managing-plugins.md, publishing-plugins.md

**Breaking Changes**: None
- New opt-in CLI commands
- Admin UI continues to work as before

________________________________________________
## v1.3.7, W-080, 2025-12-04

**Commit:** `W-080, v1.3.7: controller: search API with cursor-based pagination`

**FEATURE RELEASE**: Efficient cursor-based pagination for search APIs with stateless cursors, client-side pagination helper, and optimized user statistics endpoint.

**Objective**: Implement paged queries that do not miss or duplicate documents between calls, with better performance for large datasets.

**Implementation**:

**Cursor-Based Pagination** (`webapp/utils/common.js`, ~200 lines added):
- `paginatedSearch()` - Public entry point supporting both cursor and offset modes
- Cursor mode (default): Stateless Base64-encoded JSON with query, sort, limit, total, lastValues
- Offset mode (opt-in): Traditional skip/limit when `offset` param present
- Sort always includes `_id` tiebreaker for unique, consistent ordering
- Total count cached in cursor (countDocuments only on first request)
- `limit+1` fetch pattern for efficient hasMore detection
- Response includes `nextCursor` and `prevCursor` for bidirectional navigation
- Type conversion for Date and ObjectId values in cursor restoration

**Private Helper Functions**:
- `_paginatedOffsetSearch()` - Offset-based pagination implementation
- `_paginatedCursorSearch()` - Cursor-based pagination implementation
- `_encodePaginationCursor()` - Base64 encode cursor state
- `_decodePaginationCursor()` - Decode and validate cursor
- `_buildPaginationCursorRangeQuery()` - Build $or range query for cursor position
- `_normalizePaginationSort()` - Parse sort string with _id tiebreaker
- `_extractSortValues()` - Extract values from last document for cursor
- `_convertCursorValue()` - Restore Date/ObjectId types from cursor strings

**Client-Side Pagination Helper** (`webapp/view/jpulse-common.js`):
- `jPulse.UI.pagination.createState()` - Create clean pagination state object
- `jPulse.UI.pagination.resetState()` - Reset state to initial values
- `jPulse.UI.pagination.updateState()` - Update state from API response
- `jPulse.UI.pagination.formatRange()` - Format "Showing X-Y of Z" string
- `jPulse.UI.pagination.updateButtons()` - Update prev/next button disabled states
- `jPulse.UI.pagination.setupButtons()` - Wire up button event listeners

**User Statistics Endpoint** (`/api/1/user/stats`):
- Efficient MongoDB aggregation using `$facet` for parallel pipelines
- Returns: total, byStatus, byRole, admins count, recentLogins (24h/7d/30d)
- Replaces expensive client-side calculation that fetched all users

**Code Changes**:
- `webapp/utils/common.js`: Added pagination utilities (~200 lines)
- `webapp/model/user.js`: Updated search() to use CommonUtils.paginatedSearch(), added getStats()
- `webapp/model/log.js`: Updated search() to use CommonUtils.paginatedSearch()
- `webapp/controller/user.js`: Added stats() endpoint handler
- `webapp/routes.js`: Added GET /api/1/user/stats route
- `webapp/view/jpulse-common.js`: Added jPulse.UI.pagination helper
- `webapp/view/admin/users.shtml`: Cursor pagination, results-per-page selector, stats endpoint
- `webapp/view/admin/logs.shtml`: Cursor pagination, results-per-page selector
- `webapp/translations/en.conf`, `de.conf`: Added pagination i18n strings

**Test Coverage**:
- `webapp/tests/unit/utils/common-pagination.test.js` (NEW, 441 lines):
  * 37 tests covering all pagination utilities
  * Tests for normalization, encoding/decoding, range queries, type conversion

**Documentation**:
- `docs/api-reference.md`: Documented cursor and offset pagination modes
- `docs/jpulse-ui-reference.md`: Documented jPulse.UI.pagination helper

**API Changes**:
- Parameters: `limit`, `offset`, `sort`, `cursor` (removed: `skip`, `page`)
- Response includes `pagination` object with `mode`, `total`, `limit`, `hasMore`, `nextCursor`, `prevCursor`

**Breaking Changes**: None
- Cursor mode is default but offset mode works when `offset` param present
- Existing API calls continue to work unchanged

________________________________________________
## v1.3.6, W-105, 2025-12-03

**Commit:** `W-105, v1.3.6: plugins: add plugin hooks for authentication and user management`

**FEATURE RELEASE**: Comprehensive plugin hook system enabling third-party authentication providers (OAuth2, LDAP, MFA) and user lifecycle extensions with auto-registration and priority-based execution.

**Objective**: Create the base infrastructure for authentication plugins by providing hook points throughout the login, logout, signup, and user persistence flows.

**Implementation**:

**HookManager Utility** (`webapp/utils/hook-manager.js`, NEW, 405 lines):
- Central registry for 24 hooks: 13 authentication + 11 user lifecycle
- Methods: `register()`, `execute()`, `executeWithCancel()`, `executeFirst()`
- Methods: `unregister()`, `hasHandlers()`, `getRegisteredHooks()`
- Methods: `getAvailableHooks()`, `getHooksByNamespace()`, `isValidHook()`, `getStats()`, `clear()`
- Priority-based execution order (lower = earlier, default 100)
- Context modification: handlers receive context, modify it, return it
- Cancellation support: return `false` to cancel operation
- Error isolation: handler errors logged but don't break flow

**Auto-Registration System**:
- Plugins declare hooks in static `hooks` object on controllers
- Format: `static hooks = { hookName: { handler?, priority? } }`
- Default: method name = hook name, priority = 100
- PluginManager scans controllers during bootstrap and registers hooks
- No manual registration required - "don't make me think" principle

**Hook Naming Convention**:
- CamelCase with Hook suffix: `authBeforeLoginHook`, `userAfterCreateHook`
- Namespace prefix: `auth*` for authentication, `user*` for user lifecycle
- Self-documenting: method names match hook names

**Authentication Hooks (13)**:
- Login flow: `authBeforeLoginHook` (external auth), `authGetProviderHook`, `authAfterPasswordValidationHook` (MFA check), `authBeforeSessionCreateHook` (session data), `authAfterLoginSuccessHook`, `authOnLoginFailureHook`
- Logout flow: `authBeforeLogoutHook`, `authAfterLogoutHook`
- MFA: `authRequireMfaHook`, `authOnMfaChallengeHook`, `authValidateMfaHook`, `authOnMfaSuccessHook`, `authOnMfaFailureHook`

**User Lifecycle Hooks (11)**:
- Signup flow: `userBeforeSignupHook`, `userAfterSignupValidationHook` (can cancel), `userBeforeCreateHook`, `userAfterCreateHook`, `userOnSignupCompleteHook` (async)
- Persistence: `userBeforeSaveHook`, `userAfterSaveHook`, `userBeforeDeleteHook` (can cancel), `userAfterDeleteHook`
- Profile sync: `userMapExternalProfileHook`, `userSyncExternalProfileHook`

**Dynamic Content Generators**:
- `plugins-hooks-list`: Bullet list of available hooks
- `plugins-hooks-list-table`: Markdown table with description, context, modify/cancel flags
- `plugins-hooks-count`: Count of hooks with optional namespace filter

**Code Changes**:
- `webapp/utils/hook-manager.js` (NEW): HookManager class with full hook registry
- `webapp/utils/bootstrap.js`: Added HookManager initialization (Step 4.5)
- `webapp/utils/plugin-manager.js`: Added `registerPluginHooks()`, `_registerControllerHooks()`, `unregisterPluginHooks()`
- `webapp/controller/auth.js`: Added 8 hook calls in login/logout flow
- `webapp/controller/user.js`: Added 5 hook calls in signup flow
- `webapp/model/user.js`: Added 4 hook calls in create/updateById
- `webapp/controller/markdown.js`: Added 3 dynamic content generators
- `webapp/translations/en.conf`, `de.conf`: Added `mfaRequired` translation
- `plugins/hello-world/webapp/controller/helloPlugin.js`: Added example hooks

**Test Coverage**:
- `webapp/tests/unit/utils/hook-manager.test.js` (NEW, 313 lines):
  * 26 tests covering registration, execution, cancellation, priority ordering
  * Tests for `executeFirst()`, `unregister()`, `getStats()`, namespace filtering
- `webapp/tests/unit/controller/auth-controller.test.js`:
  * Updated logout tests for async hook execution
  * Added `HookManager.clear()` in beforeEach for test isolation

**Documentation**:
- `docs/plugins/plugin-hooks.md` (NEW, 337 lines):
  * Comprehensive developer guide for using hooks
  * Quick start with declaration and handler examples
  * Common use cases: OAuth2, LDAP, MFA, email confirmation, audit logging
  * Debugging tips and best practices
- Updated `docs/plugins/README.md`: Added to Quick Start list and Key Features
- Updated `docs/plugins/creating-plugins.md`: Added to Next Steps
- Updated `docs/plugins/plugin-api-reference.md`: Added to See Also
- Updated `docs/plugins/plugin-architecture.md`: Added to System Overview and See Also

**Usage Examples**:

Plugin Hook Declaration:
```javascript
class MyAuthController {
    static hooks = {
        authBeforeLoginHook: { priority: 50 },
        authAfterLoginSuccessHook: {}
    };

    static async authBeforeLoginHook(context) {
        // External auth (LDAP, OAuth2)
        if (await this.isExternalUser(context.identifier)) {
            context.skipPasswordCheck = true;
            context.user = await this.authenticateExternal(context);
            context.authMethod = 'ldap';
        }
        return context;
    }
}
```

Dynamic Content in Markdown:
```markdown
## Available Hooks
%DYNAMIC{plugins-hooks-list-table namespace=auth}%
```

**Files Modified**: 15
- 1 new utility: hook-manager.js
- 4 controllers: auth.js, user.js, markdown.js + bootstrap.js
- 1 model: user.js
- 1 plugin-manager: plugin-manager.js
- 2 translations: en.conf, de.conf
- 1 plugin: hello-world/helloPlugin.js
- 2 tests: hook-manager.test.js (new), auth-controller.test.js
- 5 documentation: plugin-hooks.md (new), 4 updated

**Breaking Changes**: None
- New opt-in feature for plugin developers
- Existing plugins work unchanged
- Framework behavior unchanged unless plugins register hooks

________________________________________________
## v1.3.5, W-104, 2025-12-03

**Commit:** `W-104, v1.3.5: markdown: handle dynamic content tokens`

**FEATURE RELEASE**: Introduced dynamic content tokens for markdown documentation with secure generator registry, client-side docs viewer API, and comprehensive configuration options.

**Objective**: Enable server-generated content in markdown documentation using `%DYNAMIC{}%` tokens, providing flexible, secure, and cacheable dynamic content injection.

**Implementation**:

**Dynamic Content Token System**:
- **Syntax**: `%DYNAMIC{generator-name key="value" another="value"}%`
  * Generator names in kebab-case (plugins-list-table, plugins-count)
  * Optional key="value" parameters
  * Automatic type coercion: "50" → number, "true" → boolean
- **Security**: Whitelist-based generator registry
  * Only registered generators can be called from markdown
  * Unknown generators produce error message (not exception)
- **Caching**: Post-cache processing
  * Content loaded from file cache
  * Dynamic tokens processed after retrieval (always fresh)
- **Escaping**: Backtick prefix prevents processing
  * `` `%DYNAMIC{example}%` `` displays literally (for documentation)

**Built-in Generators**:
- `plugins-list-table`: Markdown table (icon, name, version, status, description)
- `plugins-list`: Bullet list format with icons
- `plugins-count`: Count with optional status filter
- `dynamic-generator-list`: Self-documenting list of all generators

**jPulse.UI.docs API**:
- `init(options)`: Initialize documentation viewer
  * `navElement`: Selector for navigation container (required)
  * `contentElement`: Selector for content container (required)
  * `namespace`: Auto-detected from URL if omitted
  * `registerWithSiteNav`: Add to site nav dropdown
  * `siteNavKey`: Key for site nav registration
  * `flattenTopLevel`: Remove root folder wrapper
- `getViewer()`: Get active viewer instance
- `convertFilesToPages(files)`: Convert markdown files to nav structure

**SPA Detection Enhancement**:
- Added `jPulse.UI.docs.init` as automatic SPA trigger
- Pages using docs API detected as SPAs for proper routing

**Title Case Fix Configuration**:
- `app.conf` → `controller.markdown.titleCaseFix`
- Default fixes: Api→API, Html→HTML, Css→CSS, Jpulse→jPulse, etc.
- Site override via deep merge (add/override individual entries)

**Code Changes**:
- `webapp/controller/markdown.js`:
  * Added `DYNAMIC_CONTENT_REGISTRY` with generator metadata
  * Added `_parseDynamicToken()` for parsing name and parameters
  * Added `_processDynamicContent()` async token processor
  * Added `_generatePluginsTable()`, `_generatePluginsList()`, `_generateGeneratorList()`
  * Modified `_getMarkdownFile()` to be async with dynamic processing
- `webapp/controller/view.js`:
  * Added `jPulse.UI.docs.init` to SPA detection triggers
- `webapp/view/jpulse-common.js`:
  * Added `jPulse.UI.docs` namespace (~300 lines)
  * Moved `convertMarkdownFilesToPages` from navigation.helpers
- `webapp/view/jpulse-docs/index.shtml`:
  * Refactored to use `jPulse.UI.docs.init()` API

**Test Coverage**:
- `webapp/tests/unit/controller/markdown.test.js`:
  * 20 new tests for dynamic content (all passing)
  * 10 tests for token parsing (name, params, type coercion)
  * 7 tests for content processing (escaping, errors, generators)
  * 3 tests for registry verification
- `webapp/tests/unit/utils/jpulse-ui-navigation.test.js`:
  * Updated 2 tests for new API location

**Documentation**:
- `docs/markdown-docs.md` (NEW - 580 lines):
  * Complete guide for markdown documentation infrastructure
  * Quick start for creating documentation namespaces
  * Dynamic content tokens with syntax and examples
  * jPulse.UI.docs API reference
  * Title case fix configuration and overrides
  * Symlink approach for accessible docs directories
  * Linking best practices (GitHub compatibility)
- Updated links in `docs/README.md`, `docs/site-customization.md`, `docs/plugins/creating-plugins.md`
- `docs/installed-plugins/README.md` now uses `%DYNAMIC{plugins-list-table}%`

**Usage Examples**:
```markdown
# Installed Plugins

`%DYNAMIC{plugins-list-table}%`

We have %DYNAMIC{plugins-count}% plugins installed.

## Available Generators

`%DYNAMIC{dynamic-generator-list}%`
```

**Benefits**:
1. **Flexibility**: Dynamic content without rebuilding docs
2. **Security**: Whitelist prevents arbitrary code execution
3. **Performance**: Cache-friendly with post-cache processing
4. **Maintainability**: Self-documenting generator list
5. **Developer Experience**: Simple API for docs viewers

**Files Modified**: 11 files
- 2 controllers: markdown.js, view.js
- 1 client library: jpulse-common.js
- 1 view: jpulse-docs/index.shtml
- 2 test files: markdown.test.js, jpulse-ui-navigation.test.js
- 5 documentation: markdown-docs.md (new), README.md, site-customization.md, creating-plugins.md, installed-plugins/README.md

**Breaking Changes**: None
- New opt-in features
- Existing markdown unchanged
- API additions only

________________________________________________
## v1.3.4, W-103, 2025-12-02

**Commit:** `W-103, v1.3.4: handlebars: custom variables with {{let}}, {{#let}}, and {{#with}}`

**FEATURE RELEASE**: Introduced custom template variables with safe `vars` namespace, block-scoped variables for scope isolation, and context switching for cleaner nested access.

**Objective**: Enable template authors to define custom variables safely without polluting the main context, providing flexible variable scoping and intuitive context switching.

**Implementation**:

**Custom Variables System**:
- **Inline variables**: `{{let key="value" count=10 active=true}}`
  * Defines template-scoped variables in `vars` namespace
  * Supports strings, numbers, booleans
  * Nested properties: `{{let config.theme="dark" api.v2.endpoint="/api/v2"}}`
  * Access: `{{vars.key}}`, `{{vars.config.theme}}`
- **Block-scoped variables**: `{{#let key="value"}}...{{/let}}`
  * Variables only exist within block (scope isolation)
  * Inherits parent scope vars
  * Prevents variable pollution in loops
  * Nested blocks with proper scope stacking
- **Context switching**: `{{#with object}}...{{/with}}`
  * Standard Handlebars context switching
  * Cleaner nested property access: `{{#with user}} {{firstName}} {{/with}}`
  * Can be combined with custom variables

**Code Changes**:
- `webapp/controller/handlebar.js`:
  * Added `vars: {}` to context initialization in `_buildInternalContext()`
  * Added `_handleLet()` for inline `{{let}}` helper (~20 lines)
  * Added `_handleLetBlock()` for block-scoped `{{#let}}` helper (~25 lines)
  * Added `_handleWithBlock()` for `{{#with}}` context switching (~20 lines)
  * Enhanced `_parseArguments()` to handle `{{let}}` syntax
  * Added `_setNestedProperty()` utility for nested property setting

**Test Coverage**:
- `webapp/tests/unit/controller/handlebar-variables.test.js` (362 lines, new file):
  * 33 comprehensive unit tests (all passing)
  * 10 tests for inline `{{let}}`
  * 5 tests for `{{#with}}` context switching
  * 7 tests for `{{#let}}` block scope
  * 4 tests for combined usage
  * 5 tests for edge cases
  * 2 tests for namespace isolation

**Documentation Updates (4 files)**:
- `docs/handlebars.md`:
  * Added "Custom Variables" section (~170 lines)
  * Documented `{{let}}`, `{{#let}}`, `{{#with}}` with examples
  * Explained `vars` namespace and safety benefits
  * Added best practices section
- `docs/template-reference.md`:
  * Added "Custom Variables" section (~40 lines)
  * Updated file hierarchy to show site/ first
  * Converted HTML comments to Handlebars comments throughout
- `docs/front-end-development.md`:
  * Added `vars` and `components` to available server context
  * Added "Dynamic Dashboard with Custom Variables" example
  * Updated key features list
- `webapp/view/jpulse-examples/handlebars.shtml`:
  * Added "Custom Variables with {{let}}" section with live examples
  * Added "Context Switching with {{#with}}" section
  * Added "Block-Scoped Variables with {{#let}}" section
  * All examples include source code display

**Usage Examples**:
```handlebars
{{!-- Template-scoped variables --}}
{{let pageTitle="Dashboard" maxItems=10 showFooter=true}}
<title>{{vars.pageTitle}}</title>

{{!-- Block-scoped variables (prevent pollution) --}}
{{#each items}}
    {{#let rowClass="active" index=@index}}
        <li class="{{vars.rowClass}}">Item {{vars.index}}: {{this}}</li>
    {{/let}}
{{/each}}

{{!-- Context switching --}}
{{#with user}}
    <p>Welcome, {{firstName}} {{lastName}}!</p>
{{/with}}

{{!-- Combined usage --}}
{{let greeting="Hello"}}
{{#with user}}
    <p>{{vars.greeting}}, {{firstName}}!</p>
{{/with}}
```

**Test Results**: 33/33 tests passing
- All inline variable tests passing
- All block scope tests passing
- All context switching tests passing
- All edge case tests passing
- No linter errors

**Benefits**:
- **Safety**: Cannot override system variables (user, app, config, etc.)
- **Clarity**: `{{vars.myVar}}` self-documents custom variables
- **Flexibility**: Choose template-scoped or block-scoped as needed
- **Clean Code**: Scope isolation prevents variable pollution in loops
- **Intuitive**: Standard Handlebars `{{#with}}` for context switching
- **Maintainability**: Easy to debug with clear namespace separation

**Tech Debt Deferred**:
- TD-002: Expression support (e.g., `{{let total=(price * quantity)}}`)
- TD-003: JSON string auto-parsing

________________________________________________
## v1.3.3, W-102, 2025-12-01

**Commit:** `W-102, v1.3.3: handlebars: unified component system for reusable content blocks`

**FEATURE RELEASE**: Replaced extract:start/end markers with intuitive `{{#component}}` syntax, unified component system with context variables, and comprehensive dashboard migration.

**Objective**: Replace unintuitive extract:start/end markers with clean Handlebars component syntax for better developer experience and framework consistency.

**Implementation**:

**New Component System**:
- **file.includeComponents helper**: `{{file.includeComponents "glob" component="namespace.*" sortBy="method"}}`
  * Silently registers components from multiple files
  * Pattern filtering: `component="adminCards.*"` loads specific namespace
  * Flexible sorting: component-order (default), plugin-order, filename, filesystem
  * Memory-efficient: only loads filtered components
- **Components as context variables**: `{{components.namespace.name}}`
  * Accessed like `{{user.*}}` or `{{siteConfig.*}}`
  * Follows "don't make me think" philosophy
  * Available in `{{#each components.namespace}}` loops
- **Enhanced component calls**: `{{components.jpIcons.configSvg size="64"}}`
  * Parameter expansion with default + provided values
  * Circular reference detection
  * Error messages: `<!-- Error: Component "name" not found -->`
  * `_inline` parameter for JavaScript embedding

**Code Changes**:
- `webapp/controller/handlebar.js`:
  * Added `_handleFileIncludeComponents()` function (90 lines)
  * Added `_handleComponentCall()` with error handling, circular detection, _inline support
  * Added helpers: `_parseComponentBlocks()`, `_matchesComponentPattern()`, `_sortComponents()`, `_extractPluginName()`, `_getPluginLoadOrder()`, `_setNestedProperty()`
  * Fixed component expansion to always use `_handleComponentCall()` for `{{components.*}}`
  * Added immediate context registration in `_handleComponentDefinition()`
  * Removed deprecated extract code (~210 lines): `_handleFileExtract()`, `_extractOrderFromMarkers()`, `_extractFromRegex()`, `_extractFromCSSSelector()`
  * Simplified `_handleBlockEach()` - removed extract-order sorting logic

**View Migrations (24 files)**:
- Framework admin dashboards (8 files): admin/index.shtml + 7 admin cards
- Framework example dashboards (5 files): jpulse-examples/index.shtml + 4 example cards
- Framework plugin dashboard (3 files): jpulse-plugins/index.shtml + 2 plugin files
- Site hello demos (7 files): site/webapp/view/hello/*.shtml
- Plugin views (1 file): plugins/hello-world/webapp/view/hello-plugin/index.shtml

**Migration Pattern**:
```handlebars
<!-- Old syntax -->
<div style="display: none;">
    <!-- extract:start order=10 -->
    <a href="/admin/config.shtml" class="jp-card-dashboard">
        <h3>Configuration</h3>
    </a>
    <!-- extract:end -->
</div>
{{#each file.list "admin/*.shtml" sortBy="extract-order"}}
    {{file.extract this}}
{{/each}}

<!-- New syntax -->
{{#component "adminCards.config" order=10}}
    {{!-- This card is automatically included in the admin dashboard --}}
    <a href="/admin/config.shtml" class="jp-card-dashboard">
        <h3>Configuration</h3>
    </a>
{{/component}}
{{file.includeComponents "admin/*.shtml" component="adminCards.*"}}
{{#each components.adminCards}}
    {{this}}
{{/each}}
```

**Documentation Updates (4 files)**:
- `docs/handlebars.md`:
  * Removed "File Extraction" section (~75 lines)
  * Added "Include Components from Files" section
  * Documented all parameters, sort methods, pattern filtering
- `docs/template-reference.md`:
  * Replaced "File Listing and Extraction" with "File Listing and Component Inclusion"
  * Updated caching section references
- `docs/plugins/creating-plugins.md`:
  * Updated plugin dashboard card example to use `{{#component}}` syntax
- `docs/genai-instructions.md`:
  * Added comprehensive plugin system documentation
  * Updated directory layout, file resolution priority
  * Added plugin development guidelines

**Test Results**: 919 passed, 0 failed, 16 skipped (942 total)
- 813 unit tests (including 7 component system tests)
- 100 integration tests
- CLI validation tests
- MongoDB cross-platform tests

**Benefits**:
- "Don't make me think" syntax matching framework patterns (`{{components.*}}` like `{{user.*}}`)
- Clean Handlebars with proper editor highlighting
- No more `<div style="display: none;">` wrappers
- Explicit sorting control (plugin-order, component-order, filename)
- Memory-efficient pattern filtering
- Better error messages and debugging
- Framework consistency across all component usage

**Files Modified**: 32 files (1 controller, 24 views, 4 documentation, 3 work items)

**Breaking Changes**: None - extract system fully removed after complete migration. New system is the only way forward.

________________________________________________
## v1.3.2, W-101, 2025-11-30

**Commit:** `W-101, v1.3.2: architecture: additional bug fixes for W-045 plugin infrastructure`

**PATCH RELEASE**: Four critical bug fixes discovered during v1.3.1 production deployment on bubblemap.net.

**Objective**: Fix plugin update synchronization, eliminate UX confusion, enable context-aware symlink management, and provide accurate real-time plugin state in admin UI.

**Implementation**:

**Bug #1: Update Script Missing Plugin Sync**:
- **Issue**: `npx jpulse update` synced `webapp/` and `docs/` but not `plugins/hello-world/`
- **Impact**: Production sites showed stale plugin versions after framework updates (v1.2.6 instead of v1.3.1)
- **Discovery**: bubblemap.net production site had outdated plugin after v1.3.1 update
- **Root Cause**: Update script forgot to sync plugin directory from framework package

**Solution**:
- Added plugin sync section to `bin/jpulse-update.js` after documentation sync (line 262)
- Ensures `plugins/` directory exists
- Removes existing `plugins/hello-world/` directory
- Copies fresh plugin from `node_modules/@jpulse-net/jpulse-framework/plugins/hello-world/`
- Logs success/warning messages

**Bug #2: Confusing "enabled" Config Field**:
- **Issue**: "Enable Plugin" checkbox in `/admin/plugin-config.shtml` didn't actually enable/disable plugin
- **Impact**: User confusion - two different "enable" mechanisms (framework-level vs config-level)
- **Root Cause**: hello-world plugin had redundant `enabled` config field that only saved to database

**Solution**:
- Removed confusing `enabled` field from `plugins/hello-world/plugin.json` (lines 22-28)
- Removed from documentation example in `docs/plugins/creating-plugins.md`
- Config now starts with "Welcome Message" (clearer purpose)
- Framework-level enable/disable is the single source of truth

**Bug #3: Wrong Documentation Symlink Location**:
- **Issue**: Symlinks created in `docs/installed-plugins/` instead of `webapp/static/assets/jpulse-docs/installed-plugins/`
- **Impact**: Plugin documentation not accessible on production sites
- **Discovery**: bubblemap.net showed `docs/installed-plugins/` directory (wrong) with symlink to plugin docs
- **Root Cause**: SymlinkManager hardcoded paths without detecting context (framework repo vs site installation)

**Solution**:
- Added `detectContext()` method to SymlinkManager:
  * Checks for `docs/plugins/` → returns 'framework'
  * Checks for `webapp/static/assets/jpulse-docs/plugins/` → returns 'site'
- Updated `createPluginDocsSymlink()` with context-aware paths:
  * Framework: `docs/installed-plugins/{name} → ../../plugins/{name}/docs`
  * Site: `webapp/static/assets/jpulse-docs/installed-plugins/{name} → ../../../../plugins/{name}/docs`
- Updated `removePluginDocsSymlink()` with context-aware paths
- Automatic detection - no manual configuration required

**Bug #4: Stale Plugin State After Enable/Disable**:
- **Issue**: Plugin enable/disable didn't update admin UI until app restart
- **Flow**: Disable plugin → Shows "DISABLED" → Reload page → Shows "ACTIVE" (wrong) → Restart app → Shows "DISABLED"
- **Root Cause**: `PluginManager.getAllPlugins()` returned stale data
  * `enablePlugin()`/`disablePlugin()` updated `this.registry.plugins[].enabled`
  * `getAllPlugins()` returned `this.discovered.values()` (never updated with enable/disable state)
  * Two separate data structures out of sync

**Solution**:
- Fixed `getAllPlugins()` in `webapp/utils/plugin-manager.js` to merge registry state with discovered metadata:
  ```javascript
  static getAllPlugins() {
      return this.registry.plugins.map(registryEntry => {
          const discovered = this.discovered.get(registryEntry.name);
          if (discovered) {
              return {
                  ...discovered,
                  registryEntry: registryEntry  // Includes enabled, status, enabledAt
              };
          }
          return null;
      }).filter(p => p !== null);
  }
  ```
- Admin UI now shows correct plugin state immediately after enable/disable

**Documentation Updates**:
- Updated `docs/plugins/plugin-architecture.md` with context-aware symlink explanation
- Updated `docs/plugins/plugin-api-reference.md` to clarify framework vs site paths
- Updated `docs/plugins/managing-plugins.md` troubleshooting with both context paths

**Files Modified**: 8 files
- 4 code fixes:
  * `bin/jpulse-update.js` (plugin sync)
  * `plugins/hello-world/plugin.json` (removed confusing field)
  * `webapp/utils/symlink-manager.js` (context-aware symlinks)
  * `webapp/utils/plugin-manager.js` (fixed stale state)
- 4 documentation updates:
  * `docs/plugins/creating-plugins.md` (removed confusing field from example)
  * `docs/plugins/plugin-architecture.md` (context-aware behavior)
  * `docs/plugins/plugin-api-reference.md` (framework vs site paths)
  * `docs/plugins/managing-plugins.md` (troubleshooting paths)

**Test Results**: 926 passed, 0 failed (942 total with 16 skipped)

**Impact**:
- Plugin updates now work correctly - sites receive updated plugins with `npx jpulse update`
- Eliminated UX confusion - single enable/disable mechanism
- Documentation accessible in both framework development and site installations
- Admin UI shows accurate real-time plugin state without restart

________________________________________________
## v1.3.1, W-100, 2025-11-30

**Commit:** `W-100, v1.3.1: architecture: critical bug fixes for W-045 plugin infrastructure`

**PATCH RELEASE**: Critical bug fixes discovered after v1.3.0 deployment affecting npm package distribution, CI/CD testing, and production JavaScript execution.

**Objective**: Fix three critical bugs preventing proper framework installation, automated testing, and production use with internationalized content.

**Implementation**:

**1. npm Package Missing plugins/ Directory (Bug Fix)**:
- **Issue**: `plugins/hello-world/` directory not included in published npm package
- **Root Cause**: `.gitignore` pattern `plugins/*` overrides npm defaults; negation pattern `!plugins/hello-world/` not working
- **Solution**: Added explicit `files` field to `package.json`:
  ```json
  "files": [
      "bin/", "docs/", "plugins/hello-world/", "site/", "templates/",
      "webapp/", "babel.config.cjs", "jest.config.cjs", "LICENSE", "README.md"
  ]
  ```
- **Impact**: hello-world reference plugin now ships with framework; npm installs are complete

**2. GitHub Actions Test Failure (Bug Fix)**:
- **Issue**: CI tests crash with "Database connection not available" error
- **Root Cause**: `PluginModel.ensureIndexes()` throws error when database unavailable in CI environment
- **Solution**: Added `isTest` parameter to gracefully skip index creation in test mode:
  * `webapp/model/plugin.js`: `ensureIndexes(isTest = false)` with conditional logic
  * `webapp/utils/bootstrap.js`: Pass `isTest` flag from test environment
- **Impact**: GitHub Actions CI now passes; production still fails fast on missing database (correct behavior)

**3. i18n JavaScript Syntax Errors (Bug Fix)**:
- **Issue**: JavaScript syntax errors when i18n strings contain apostrophes (Don't, can't, won't)
- **Root Cause**: Single-quoted strings in JavaScript break when Handlebars expands i18n with apostrophes
- **Discovery**: Worked locally (German browser) but failed in production (English browser) - language-dependent bug
- **Example**:
  ```javascript
  // Broken - apostrophe terminates string:
  jPulse.UI.toast.info('Don't forget to save!');
  //                         ^ Syntax Error

  // Fixed - template literals handle apostrophes:
  jPulse.UI.toast.info(`Don't forget to save!`);
  ```
- **Solution**:
  * Converted 160+ instances from `'{{i18n.*}}'` to backticks across 15 view files
  * Reverted translations to natural English with apostrophes
  * Established `%TOKEN%` pattern for dynamic error messages with `.replace()`
  * Added comprehensive "Using i18n in JavaScript Context" section to `docs/template-reference.md`
- **Impact**:
  * Translations can use natural language with apostrophes
  * Consistent pattern for dynamic error messages
  * Best practices documented for future development

**Files Modified**: 19 files (2 core utils, 1 model, 15 views, 1 translation, 1 documentation)
**Test Results**: 926 passed, 0 failed (942 total with 16 skipped)

________________________________________________
## v1.3.0, W-045, 2025-11-30

**Commit:** `W-045, v1.3.0: architecture: add plugin infrastructure with auto-discovery`

**MAJOR FEATURE**: Comprehensive plugin infrastructure enabling third-party extensions with zero-configuration auto-discovery, dynamic configuration management, and seamless integration into the framework's MVC architecture.

**Objective**: Enable developers to extend jPulse Framework functionality through plugins without modifying core framework code, maintaining the "don't make me think" philosophy with automatic discovery, registration, and integration.

**Implementation**:

**1. Core Plugin Infrastructure**:
- **PluginManager** (`webapp/utils/plugin-manager.js`):
  * Auto-discovery from `plugins/` directory
  * Plugin metadata validation from `plugin.json`
  * Dependency resolution and load order determination
  * Enable/disable lifecycle management
  * Registry persistence in `.jpulse/plugins.json`
  * Health status integration
- **PathResolver Enhancement** (`webapp/utils/path-resolver.js`):
  * Plugin-aware path resolution with priority: site > plugins > framework
  * Cache integration for performance
  * Support for controllers, models, views, static assets
- **SymlinkManager** (`webapp/utils/symlink-manager.js`):
  * Automatic symlink creation for plugin static assets
  * Documentation symlink management
  * Created at plugin enable time, removed at disable time
- **Bootstrap Integration** (`webapp/utils/bootstrap.js`):
  * Plugin discovery at Step 5 (after database, before views/controllers)
  * Ensures plugins load before components that depend on them

**2. Plugin Configuration Management**:
- **PluginModel** (`webapp/model/plugin.js`):
  * MongoDB storage for plugin configurations
  * JSON schema validation (types, required, min/max, enums, patterns)
  * Dynamic validation against plugin-defined schemas
  * DB operation result validation (TD-19)
  * Unique index on plugin name
- **PluginController** (`webapp/controller/plugin.js`):
  * RESTful API endpoints for plugin management
  * 11 endpoints: list, get, getInfo (public), getStatus, enable, disable, getConfig, updateConfig, getDependencies, getPluginDependencies, scan, installDependencies
  * Authentication/authorization on all admin endpoints
  * Path traversal validation (TD-18 security fix)
  * Request timing and standardized responses
  * Complete i18n (English & German)

**3. Admin User Interface**:
- **Plugin Management** (`webapp/view/admin/plugins.shtml`):
  * List all plugins with status (Active/Disabled)
  * Enable/disable plugins with restart notification
  * Plugin statistics (total, enabled, disabled)
  * Rescan for new plugins
  * Links to development guides and installed plugin docs
  * Complete i18n support
- **Plugin Configuration** (`webapp/view/admin/plugin-config.shtml`):
  * Dynamic form generation from plugin JSON schema
  * Support for text, number, boolean, select, textarea field types
  * Field validation (required, min/max, pattern, enum)
  * Reset to defaults functionality
  * Real-time configuration save with validation
  * Complete i18n support

**4. Plugin Component Auto-Discovery**:
- **Controllers**: Discovered by SiteControllerRegistry with `plugin:name` source
- **Models**: Loadable via PathResolver with plugin priority
- **Views**: Discovered by ViewController from `plugins/*/webapp/view/`
- **Static Assets**: Symlinked to `webapp/static/plugins/{name}/`
- **Documentation**: Symlinked to `docs/installed-plugins/{name}/`
- **Navigation**: Append mode for `jpulse-navigation.js` (W-098 integration)
- **Common Files**: Append mode for `jpulse-common.js` and `jpulse-common.css`

**5. hello-world Demo Plugin** (`plugins/hello-world/`):
- **Purpose**: Reference implementation demonstrating all plugin capabilities
- **Components**:
  * `plugin.json`: Metadata, dependencies, configuration schema
  * Controller (`helloPlugin.js`): REST API endpoints with proper logging/error handling
  * Model (`helloPlugin.js`): Data access with error handling
  * Views: Tutorial page (`/hello-plugin/`), overview page (`/jpulse-plugins/hello-world.shtml`)
  * Navigation: Adds "Hello Plugin" section to main navigation
  * Static assets: CSS and JavaScript examples
  * Documentation: Complete README with usage examples
- **Configuration Schema**: Demonstrates text, number, boolean, select, textarea field types
- **Ships with framework**: Always available as working example

**6. Developer Documentation** (`docs/plugins/`):
- **Plugin Architecture** (`plugin-architecture.md`): System design, auto-discovery, lifecycle
- **Creating Plugins** (`creating-plugins.md`): Step-by-step development guide
- **Managing Plugins** (`managing-plugins.md`): Installation, configuration, troubleshooting
- **Publishing Plugins** (`publishing-plugins.md`): Distribution, versioning, npm publishing
- **Plugin API Reference** (`plugin-api-reference.md`): Complete API documentation
- **Technical Debt** (`W-045-plugins-tech-debt.md`): 19 documented future enhancements

**7. Security Enhancements**:
- **Path Traversal Protection**: Plugin name validation with regex `^[a-z0-9][a-z0-9-]*$`
- **HTML Sanitization**:
  * Added `CommonUtils.sanitizeHtml()` with configurable allowed tags/attributes
  * Applied to plugin descriptions/summaries at discovery time
  * Applied to email HTML content in EmailController
  * Configurable via `app.conf: utils.common.sanitizeHtml`
- **Authentication**: All plugin admin endpoints require admin role
- **Authorization**: Role-based access control on all plugin operations
- **Input Validation**: Comprehensive schema validation for plugin configurations

**8. Quality & Testing**:
- **Unit Tests**: PluginController (11 tests), PluginModel validation (10 tests)
- **Integration Tests**: Plugin API authentication and authorization (12 tests)
- **Test Coverage**: All tests passing (813 unit + 100 integration = 913 total)
- **Code Review**: Aligned with UserController/UserModel patterns
- **Error Handling**: Proper error propagation, no console.error() in production code
- **Logging**: Request timing, comprehensive LogController integration

**Impact**:
- ✅ **Extensibility**: Third-party developers can extend framework without core modifications
- ✅ **Zero Configuration**: Drop plugin in directory, it auto-discovers and integrates
- ✅ **Admin-Friendly**: GUI for managing plugins and configurations
- ✅ **Developer-Friendly**: Complete documentation and working examples
- ✅ **Production-Ready**: Authentication, validation, error handling, HTML sanitization
- ✅ **Maintainable**: 19 technical debt items documented for future enhancements
- ✅ **Secure**: Path traversal protection, HTML sanitization, role-based access control

**Files Created/Modified**:
- **Core Infrastructure** (6 files):
  * `webapp/utils/plugin-manager.js` (new)
  * `webapp/utils/symlink-manager.js` (new)
  * `webapp/utils/path-resolver.js` (enhanced for plugins)
  * `webapp/utils/bootstrap.js` (added Step 5 for plugins)
  * `webapp/utils/site-controller-registry.js` (added plugin controller discovery)
  * `webapp/controller/view.js` (added plugin view discovery)
- **Plugin Management** (4 files):
  * `webapp/model/plugin.js` (new)
  * `webapp/controller/plugin.js` (new)
  * `webapp/view/admin/plugins.shtml` (new)
  * `webapp/view/admin/plugin-config.shtml` (new)
- **hello-world Plugin** (9 files):
  * `plugins/hello-world/plugin.json` (new)
  * `plugins/hello-world/README.md` (new)
  * `plugins/hello-world/docs/README.md` (new)
  * `plugins/hello-world/webapp/controller/helloPlugin.js` (new)
  * `plugins/hello-world/webapp/model/helloPlugin.js` (new)
  * `plugins/hello-world/webapp/view/hello-plugin/index.shtml` (new)
  * `plugins/hello-world/webapp/view/jpulse-plugins/hello-world.shtml` (new)
  * `plugins/hello-world/webapp/view/jpulse-navigation.js` (new)
  * `plugins/hello-world/webapp/static/.gitkeep` (new)
- **Documentation** (6 files):
  * `docs/plugins/plugin-architecture.md` (new)
  * `docs/plugins/creating-plugins.md` (new)
  * `docs/plugins/managing-plugins.md` (new)
  * `docs/plugins/publishing-plugins.md` (new)
  * `docs/plugins/plugin-api-reference.md` (new)
  * `docs/dev/design/W-045-plugins-tech-debt.md` (new)
- **Routes & Config** (4 files):
  * `webapp/routes.js` (added 12 plugin API routes)
  * `webapp/app.conf` (added utils.common.sanitizeHtml config)
  * `webapp/translations/en.conf` (added plugin i18n keys)
  * `webapp/translations/de.conf` (added German plugin i18n keys)
- **Security** (2 files):
  * `webapp/utils/common.js` (added sanitizeHtml function)
  * `webapp/controller/email.js` (added HTML sanitization)
- **Tests** (3 files):
  * `webapp/tests/unit/controller/plugin-controller.test.js` (new)
  * `webapp/tests/unit/model/plugin.test.js` (new)
  * `webapp/tests/integration/plugin-api.test.js` (new)
- **User-Facing Views** (2 files):
  * `webapp/view/jpulse-plugins/index.shtml` (new - plugin dashboard)
  * `docs/installed-plugins/README.md` (new - plugin docs index)
- **Gitignore** (1 file):
  * `.gitignore` (updated for plugin symlinks and registry)

**Technical Details**:
- Plugins discovered at bootstrap, before views/controllers load
- Path resolution priority ensures site can override plugin files
- Symlinks created/removed automatically on enable/disable
- Configuration schema supports complex validation rules
- All plugin operations logged with proper context
- Restart required for plugin enable/disable (hot-reload is TD-17)

**Work Item**: W-045
**Version**: v1.3.0
**Release Date**: 2025-11-30

________________________________________________
## v1.2.6, W-099, 2025-11-25

**Commit:** `W-099, v1.2.6: deploy: critical bug fixes for site installation and W-098 navigation`

**BUG FIX RELEASE**: Critical fixes for site installation and W-098 navigation deletion feature.

**Objective**: Fix critical bugs discovered after v1.2.5 deployment affecting site installation and navigation deletion markers.

**Issues Fixed**:
1. **Incomplete Hello Example Copying** - Only 1 of 5 hello controllers copied during site installation
2. **Missing Hello Model** - helloTodo.js not copied during site installation
3. **Missing Subdirectories** - templates/ subdirectories in hello-vue and hello-websocket not copied
4. **Null Navigation Crash** - Setting navigation section to `null` (documented deletion marker) caused JavaScript errors
5. **Obsolete Function Call** - checkAdminAccess() in user dashboard caused console errors
6. **Test Failure** - Navigation refresh test failed after sanitization refactor

**Implementation**:
- **Complete Hello Example Copying** (`bin/configure.js`):
  - Fixed `copySiteTemplates()` to copy ALL hello examples during initial site installation
  - Changed from single-file hardcoded paths to directory scanning with filtering
  - Controllers: Scans `site/webapp/controller/` and copies all `hello*.js` files (5 files: hello.js, helloTodo.js, helloVue.js, helloWebsocket.js, helloClusterTodo.js)
  - Models: Scans `site/webapp/model/` and copies all `hello*.js` files (1 file: helloTodo.js)
  - Views: Created `copyDirRecursive()` helper function for deep directory copying
  - Recursively copies all `hello*` directories including subdirectories (templates/ folders)
  - Processes all files with `expandAllVariables()` for template variable replacement
  - Total files now copied: 5 controllers + 1 model + all view directories with subdirectories

- **Robust Navigation Null Handling** (`webapp/view/jpulse-common.js`):
  - **Problem**: W-098 documented using `null` as deletion marker (`window.jPulseNavigation.site.auth = null`)
  - **Original Fix**: Added null checks throughout navigation code (6+ locations) - fragile approach
  - **Improved Solution**: Sanitize navigation structure once at init time
  - Created `_sanitizeNavStructure()` helper method:
    * Recursively walks navigation object
    * Removes all `null` and `undefined` properties (deletion markers)
    * Returns clean navigation structure
    * Handles nested objects (pages, submenus) automatically
  - Called during `init()` before any rendering: `_navConfig = _sanitizeNavStructure(navConfig)`
  - Benefits:
    * Single point of responsibility (one place to sanitize)
    * Safe by default (new code can't access null properties)
    * No fragility (nothing to forget)
    * Cleaner codebase (no scattered defensive checks)
    * Deletion markers still work (removed at init)

- **User Dashboard Cleanup** (`webapp/view/user/index.shtml`):
  - Removed obsolete `checkAdminAccess()` function call from page load
  - Function no longer defined, was causing JavaScript console error
  - Only `loadUserStats()` needed on user dashboard

- **Test Fix** (`webapp/tests/unit/utils/jpulse-ui-navigation.test.js`):
  - Fixed "should refresh navigation when requested" test
  - After W-098 sanitization, navigation uses clean copy in `_navConfig`
  - Test was modifying original `appConfig`, but refresh renders from `_navConfig`
  - Changed test to modify `_navConfig` directly for proper validation

**Impact**:
- ✅ **Educational Onboarding Fixed**: All hello examples now copy correctly on site installation
  - hello-todo (MPA example)
  - hello-vue (SPA example)
  - hello-websocket (Real-time example)
  - hello-app-cluster (Multi-server example)
  - hello (Basic example)
- ✅ **Navigation Deletion Works**: `null` deletion markers work reliably without crashes
- ✅ **Cleaner Codebase**: Sanitization approach is more maintainable than scattered checks
- ✅ **No Console Errors**: User dashboard loads cleanly
- ✅ **All Tests Pass**: 893 tests passing (776 unit, 88 integration, 29 CLI/MongoDB)

**Files Modified**:
- `bin/configure.js`: Enhanced hello example copying with recursive directory support
- `webapp/view/jpulse-common.js`: Navigation sanitization at init
- `webapp/view/user/index.shtml`: Removed obsolete function call
- `webapp/tests/unit/utils/jpulse-ui-navigation.test.js`: Test fix for sanitization

**Technical Details**:
- Recursive directory copying preserves full structure including subdirectories
- Sanitization happens once at navigation init, not on every access
- Deletion markers (`null`) cleanly removed before any rendering
- Template variable expansion still works on all copied files

**Work Item**: W-099
**Version**: v1.2.6
**Release Date**: 2025-11-24

________________________________________________
## v1.2.5, W-098, 2025-11-24

**Commit:** `W-098, v1.2.5: view: site navigation override with append mode and direct mutation`

**MAJOR FEATURE**: Introduced flexible site navigation override system using append mode file concatenation and direct JavaScript mutation, eliminating the need for complete file duplication while maintaining framework update compatibility.

**Objective**: Enable sites to selectively customize navigation (add, modify, delete sections) without duplicating entire framework navigation files, ensuring seamless framework updates.

**Implementation**:
- **Append Mode for `.js` and `.css` Files** (`webapp/controller/view.js`):
  - Implemented automatic file concatenation for `.js` and `.css` requests
  - Uses `PathResolver.collectAllFiles()` to gather framework + site + (future) plugin files
  - Concatenates all matching files with newline separator in load order
  - Removed `.js.tmpl` fallback (breaking change for cleaner pattern)
  - Maintained `.css.tmpl` fallback for W-047 backward compatibility
  - Logs append mode operations for debugging
- **PathResolver Enhancement** (`webapp/utils/path-resolver.js`):
  - Added `collectAllFiles(modulePath)` method for append mode support
  - Returns array of all matching files in load order: framework → site → plugins
  - Enables consistent append pattern across framework
- **Unified Navigation Structure** (`webapp/view/jpulse-navigation.js`):
  - Renamed from `.tmpl` to `.js` for active file convention
  - Restructured to unified format: `window.jPulseNavigation = { site: {...}, tabs: {...} }`
  - Framework defines structure first, sites extend via direct mutation second
  - Includes SVG icon components via `{{file.include "components/svg-icons.tmpl"}}`
  - Handlebars-processed for i18n support and component expansion
- **Direct Mutation Pattern**:
  - Sites mutate `window.jPulseNavigation` object directly in their `jpulse-navigation.js`
  - Add: `window.jPulseNavigation.site.newSection = {...}`
  - Modify: `window.jPulseNavigation.site.admin.icon = '⚙️'`
  - Delete: `window.jPulseNavigation.site.jpulseExamples = null`
  - Simple, explicit, idiomatic JavaScript - no special merge logic
  - Zero runtime overhead compared to deep merge approach
- **Handlebars Comment Support** (`webapp/controller/handlebar.js`):
  - Implemented `{{!-- --}}` Handlebars comment stripping
  - Removes comments at start of `_expandHandlebars()` before any processing
  - Supports single-line and multi-line comments
  - Critical for `svg-icons.tmpl` to work in both HTML and `.js` contexts
  - Prevents JavaScript syntax errors from HTML comments in template files
- **SVG Components in Navigation** (`webapp/view/components/svg-icons.tmpl`):
  - Converted file header/footer from HTML comments (`<!-- -->`) to Handlebars comments (`{{!-- --}}`)
  - Enables safe inclusion in JavaScript files without syntax errors
  - HTML comments inside SVG markup preserved (part of SVG string)
  - Auto-included in both page content (`jpulse-header.tmpl`) and navigation (`jpulse-navigation.js`)
- **Simplified Header** (`webapp/view/jpulse-header.tmpl`):
  - Single `<script src="/jpulse-navigation.js">` tag for navigation
  - Removed separate `site-common.js`/`site-common.css` includes (now append mode)
  - Includes `svg-icons.tmpl` for page content component availability
  - Cleaner structure with append mode handling concatenation
- **Simplified Footer** (`webapp/view/jpulse-footer.tmpl`):
  - Removed `deepMerge` logic (no longer needed with direct mutation)
  - Direct references to `window.jPulseNavigation.site` and `.tabs`
  - Simpler initialization code
- **File Naming Standardization**:
  - `site-common.css.tmpl` → `jpulse-common.css.tmpl`
  - `site-common.js.tmpl` → `jpulse-common.js.tmpl`
  - `site-navigation.js` → `jpulse-navigation.js` (with `.js.tmpl` as reference template)
  - Consistent `jpulse-*` naming across all framework files
  - EOF comments updated to reflect new names
- **Route Simplification** (`webapp/routes.js`):
  - Removed redundant `/site-common\.(js|css)$/` route
  - General `/jpulse-.*\.(js|css)$/` pattern covers all append mode files
- **Comprehensive Documentation**:
  - `docs/site-navigation.md`: Complete guide for direct mutation pattern
    - Explains append mode convention (`.js`/`.css` append, `.shtml` replace)
    - Common patterns: remove, add, extend, override, nested pages
    - Real-world examples with dashboard, marketing, admin extensions
    - Role-based visibility, icons (emoji and SVG components)
    - Tabs navigation for multi-page features
    - Best practices and troubleshooting
  - `docs/handlebars.md`: Added Handlebars comments (`{{!-- --}}`) documentation
  - `docs/template-reference.md`: Updated navigation pattern, added cross-links
  - `docs/jpulse-ui-reference.md`: Added navigation guide link in breadcrumbs section
  - `docs/genai-instructions.md`: Updated all site-common references to jpulse-common with append mode notes
  - `docs/genai-development.md`: Updated references
  - `docs/getting-started.md`: Updated references
  - `site/README.md`: Updated all file references and examples
  - `site/webapp/view/hello/site-development.shtml`: Updated examples with new naming
- **Template Updates**:
  - `site/webapp/view/jpulse-navigation.js.tmpl`: Example showing direct mutation pattern
  - `site/webapp/view/jpulse-common.js.tmpl`: Updated header with append mode explanation
  - `site/webapp/view/jpulse-common.css.tmpl`: Updated header with append mode explanation
  - EOF comments reflect new file names
- **Configuration Tool** (`bin/configure.js`):
  - Updated to use new `jpulse-common.css.tmpl` and `jpulse-common.js.tmpl` paths
  - Writes to correct file names during site setup
- **Integration Testing** (`webapp/tests/integration/w047-site-files.test.js`):
  - Updated expectations: `site-common.*` → `jpulse-common.*`
  - Updated route pattern check to general `/\/jpulse-.*\.(js|css)$/`
  - Test descriptions mention "W-098 append mode"
  - All tests passing with new naming convention
- **Cleanup**:
  - Deleted `webapp/tests/integration/cache-api.test.js` (empty stub)
  - Removed obsolete `site-common.*` references from 15+ files across codebase
  - Historical context preserved in CHANGELOG and work-items.md

**Benefits**:
- ✅ **Minimal Customization**: Sites only specify changes (additions, modifications, deletions)
- ✅ **Automatic Updates**: Framework navigation updates flow through automatically
- ✅ **Zero Runtime Overhead**: No deep merge, just direct JavaScript mutation
- ✅ **Clear Intent**: Explicit `window.jPulseNavigation.site.foo = bar` shows exactly what's changing
- ✅ **Idiomatic JavaScript**: Standard mutation pattern familiar to all developers
- ✅ **Consistent Pattern**: Align with `app.conf` deep merge and CSS append patterns
- ✅ **Future-Proof**: Append mode supports plugin architecture (framework → site → plugins)
- ✅ **Simple Debugging**: Easy to trace which file defines/modifies each navigation section
- ✅ **No Duplication**: Unlike file-level override, no need to copy entire navigation structure

**Breaking Changes**:
- **Navigation File Migration Required**:
  - Old: `site/webapp/view/jpulse-navigation.tmpl` (complete replacement)
  - New: `site/webapp/view/jpulse-navigation.js` (append + direct mutation)
  - Sites must convert full navigation object to selective mutations
- **Removed `.js.tmpl` Fallback**:
  - Old: `.js` files had `.js.tmpl` fallback in ViewController
  - New: Only `.js` files are active, `.js.tmpl` is reference template only
  - Cleaner pattern, but sites must copy `.js.tmpl` → `.js` for customization
- **File Naming**:
  - `site-common.*` → `jpulse-common.*` for consistency
  - Sites must rename existing files (or recreate from updated templates)

**Migration Path**:
1. Remove old `site/webapp/view/jpulse-navigation.tmpl` if it exists
2. Copy `site/webapp/view/jpulse-navigation.js.tmpl` to `.js`
3. Convert object definitions to direct mutations:
   - `window.siteNavigation = { site: { foo: {...} } }`
   - → `window.jPulseNavigation.site.foo = {...}`
4. Rename `site-common.*` → `jpulse-common.*` files if they exist
5. Test navigation, breadcrumbs, and tabs
6. Restart application

**Technical Details**:
- **Append Mode**: Concatenate framework + site + (future) plugin files in order
- **Direct Mutation**: `window.jPulseNavigation.site.foo = bar` (simple assignment)
- **Deletion Marker**: `window.jPulseNavigation.site.foo = null` (remove section)
- **Load Order**: Framework defines, site extends (both in single HTTP response)
- **Handlebars Processing**: Both framework and site files processed for i18n/components
- **Component Availability**: `svg-icons.tmpl` included in both page and navigation contexts
- **No Runtime Merge**: Zero overhead, maximum simplicity

**Files Modified/Created** (50+ files):
- Core: `webapp/controller/view.js`, `webapp/utils/path-resolver.js`, `webapp/controller/handlebar.js`
- Views: `webapp/view/jpulse-navigation.js`, `webapp/view/jpulse-header.tmpl`, `webapp/view/jpulse-footer.tmpl`
- Components: `webapp/view/components/svg-icons.tmpl`
- Templates: `site/webapp/view/jpulse-*.tmpl` (3 files)
- Routes: `webapp/routes.js`
- Config: `bin/configure.js`
- Tests: `webapp/tests/integration/w047-site-files.test.js`
- Docs: `docs/site-navigation.md` (new), `docs/handlebars.md`, `docs/template-reference.md`, `docs/jpulse-ui-reference.md`, `docs/genai-instructions.md`, `docs/genai-development.md`, `docs/getting-started.md`, `site/README.md`
- Examples: `site/webapp/view/hello/site-development.shtml`

**Work Item**: W-098
**Version**: v1.2.5
**Release Date**: 2025-11-24

________________________________________________
## v1.2.4, W-097, 2025-11-24

**Commit:** `W-097, v1.2.4: handlebars: define and use reusable components`

**MAJOR FEATURE**: Introduced reusable Handlebars components system to eliminate code duplication, particularly for SVG icons. Components can be defined once and reused throughout templates with parameterization, namespacing, and framework-level features like inline rendering for JavaScript embedding.

**Objective**: Enable developers to create reusable template components that reduce code duplication and improve maintainability, replacing verbose inline SVG markup with clean `{{use.componentName}}` syntax.

**Implementation**:
- **Component Definition & Usage** (`webapp/controller/handlebar.js`):
  - Added `{{#component "name" param="default"}}...{{/component}}` block syntax for defining components
  - Added `{{use.componentName param="value"}}` syntax for using components
  - Automatic kebab-case to camelCase conversion (`logs-svg` → `{{use.logsSvg}}`)
  - Per-request transient component registry for isolation
  - Circular reference detection with call stack tracking (max depth: 16)
  - Enhanced `_parseHelperArgs()` to parse unquoted boolean values (`_inline=true`)
- **Namespaced Components** (`webapp/controller/handlebar.js`):
  - Optional dot-notation namespaces for organization (e.g., `jpIcons.config-svg` → `{{use.jpIcons.configSvg}}`)
  - Prevents naming collisions as component library grows
  - Clear component categorization (icons, buttons, cards, etc.)
  - `_convertComponentName()` handles namespace conversion
- **Framework Parameters** (`webapp/controller/handlebar.js`):
  - `_inline=true` parameter strips newlines and collapses whitespace
  - Enables embedding SVG in JavaScript strings without line breaks
  - Framework parameters (prefixed with `_`) filtered from component context
  - Supports both quoted (`_inline="true"`) and unquoted (`_inline=true`) syntax
- **Component Library** (`webapp/view/components/svg-icons.tmpl`):
  - Created centralized library with 20+ SVG icon components
  - Admin icons: configSvg, logsSvg, usersSvg, userSvg, systemStatusSvg, websocketSvg
  - Example icons: layoutSvg, apiSvg, formsSvg, handlebarsSvg, uiWidgetsSvg, overrideSvg, trafficConeSvg, todoSvg, refreshDotSvg, cableSvg, placeholderSvg
  - All icons use namespaced naming (`jpIcons.configSvg`)
  - Parameterized with `fillColor`, `strokeColor`, and `size`
  - Auto-included in all pages via `jpulse-header.tmpl`
- **Navigation Integration** (`webapp/view/jpulse-navigation.tmpl`):
  - Migrated all navigation icons to component syntax
  - Uses `{{use.jpIcons.configSvg size="24" _inline=true}}` for inline rendering
  - Clean, maintainable icon definitions in JavaScript config
- **Client-Side Rendering** (`webapp/view/jpulse-common.js`):
  - Enhanced `_renderIcon()` to detect and handle inline SVG from components
  - Wraps SVG in `<span class="jp-nav-icon jp-nav-icon-svg">` for consistent styling
  - Removed redundant image file check (now component-based)
- **CSS Styling** (`webapp/view/jpulse-common.css`):
  - Added `.jp-breadcrumb-icon-svg` for inline SVG icons in breadcrumbs
  - Proper sizing (14px), vertical alignment, and opacity for visual consistency
- **Comprehensive Testing** (`webapp/tests/unit/controller/handlebar-components.test.js`):
  - 20 unit tests covering all component functionality
  - Tests: definition, usage, parameters, nesting, circular references
  - Tests: library imports, namespaces, `_inline` parameter, error handling
- **Documentation Updates**:
  - `docs/handlebars.md`: Complete component system documentation
    - Component definition, usage, parameters, namespaces
    - Component libraries, nested components, error handling
    - `_inline` framework parameter with examples
  - `docs/style-reference.md`: Updated with `{{use.jpIcons.*}}` examples
  - `docs/template-reference.md`: Updated with component usage patterns
- **Migration to Components**:
  - Removed `webapp/static/assets/admin/icons/*.svg` files
  - Removed `webapp/static/assets/jpulse-examples/icons/*.svg` files
  - All icon SVGs now live in `svg-icons.tmpl` as reusable components
- **Translation Fixes**:
  - Fixed `loginSuccessful` → `loginSuccess` key mismatch in German translations
  - Updated all references in controller, tests, and translation files

**Benefits**:
- ✅ **Code Reusability**: Define once, use everywhere with `{{use.componentName}}`
- ✅ **Parameterization**: Override defaults with `param="value"` syntax
- ✅ **Clean Templates**: Replace verbose SVG markup with concise component calls
- ✅ **Maintainability**: Update icon in one place, reflects everywhere
- ✅ **Organization**: Namespaces prevent collisions and categorize components
- ✅ **JavaScript Integration**: `_inline=true` for clean embedding in JS strings
- ✅ **Type Safety**: Circular reference detection prevents infinite loops
- ✅ **Developer Experience**: Intuitive syntax with auto-conversion (kebab → camel)

**Technical Details**:
- **Component Registry**: Per-request `Map` stored in `req.componentRegistry`
- **Call Stack**: Per-request array in `req.componentCallStack` for circular detection
- **Naming Convention**: Define in kebab-case, use in camelCase (auto-converted)
- **Error Handling**: Server logs + HTML comments in dev, silent in production
- **Framework Parameters**: Prefixed with `_`, not passed to component context
- **Max Nesting**: 16 levels deep (configurable via `appConfig.controller.handlebar.maxIncludeDepth`)

**Migration**:
- **Backward Compatible**: No breaking changes for existing templates
- **Component System**: New opt-in feature, existing code continues to work
- **Icon Migration**: All framework icons migrated to component system
- **Site Icons**: Sites can create own component libraries in `site/webapp/view/components/`

**Files Modified**:
- `webapp/controller/handlebar.js`: Core component implementation
- `webapp/view/components/svg-icons.tmpl`: Component library with 20+ icons
- `webapp/view/jpulse-header.tmpl`: Auto-includes svg-icons.tmpl
- `webapp/view/jpulse-navigation.tmpl`: Migrated to component syntax
- `webapp/view/jpulse-common.js`: Enhanced icon rendering
- `webapp/view/jpulse-common.css`: Added breadcrumb SVG icon styling
- `webapp/tests/unit/controller/handlebar-components.test.js`: 20 comprehensive tests
- `docs/handlebars.md`: Complete component documentation
- `docs/style-reference.md`: Updated with component examples
- `docs/template-reference.md`: Updated with component examples
- `webapp/translations/de.conf`: Fixed loginSuccess key
- `webapp/controller/auth.js`: Fixed translation key reference
- `webapp/tests/unit/controller/auth-controller.test.js`: Updated mock translations
- `webapp/tests/unit/translations/i18n-user-language.test.js`: Updated mock translations

**Release Date**: 2025-11-23

________________________________________________
## v1.2.3, W-096, 2025-11-23

**Commit:** `W-096, v1.2.3: view: replace Unicode icons with svg images`

**UI ENHANCEMENT**: Replaced Unicode emoji icons with professional SVG icons from lucide.dev across admin dashboard and hello demo pages. Improves visual consistency and provides theme-ready icons using CSS currentColor.

**Objective**: Replace emoji-based icons with professional SVG icons for a more polished, enterprise-ready appearance while maintaining theme flexibility.

**Implementation**:
- **CSS Enhancements** (`webapp/view/jpulse-common.css`):
  - Added vertical alignment for SVG icons in headings: `h1 svg, h2 svg, h3 svg { vertical-align: middle; }`
  - Removed redundant `color: currentColor` from `.jp-icon` (color inherits by default from parent)
  - SVG icons now properly align with text in page headers
- **Admin Dashboard Icons** (`webapp/view/admin/*.shtml`):
  - Replaced `<img src="*.svg">` tags with inline SVG markup
  - Icons: Site Config (⚙️ → settings icon), Users (👥 → users icon), System Status (💻 → monitor icon), WebSocket (🔌 → outlet icon), View Logs (📊 → bar chart icon)
  - Inline SVGs properly inherit `color: #ffffff` from `.jp-icon-container`
  - Theme-ready: Icons respond to CSS color changes
- **Hello Demo Pages** (`site/webapp/view/hello*/*.shtml`):
  - Replaced emoji icons (📋, 🌐, 📡, etc.) with lucide.dev SVG icons
  - Updated page headers and dashboard cards with inline SVG markup
  - Maintained extract markers for dynamic dashboard generation
- **Test Updates** (`webapp/tests/unit/site/hello-todo-structure.test.js`):
  - Updated navigation test to be icon-agnostic (checks for text, not emoji)
  - Test now works with any icon format (emoji, SVG, or future alternatives)

**Benefits**:
- ✅ **Professional Appearance**: SVG icons look crisp at all resolutions
- ✅ **Theme Ready**: Icons use `currentColor` and respond to parent container colors
- ✅ **Consistent Design**: Unified icon style across framework
- ✅ **Open Source Icons**: lucide.dev icons (ISC License, free to use)
- ✅ **Better Accessibility**: SVG icons with proper semantic markup

**Technical Details**:
- **Why Inline SVGs**: External SVG files loaded via `<img>` tags cannot access parent document CSS context, so `currentColor` doesn't work. Inlining SVGs allows proper color inheritance.
- **Vertical Alignment**: SVG elements default to `vertical-align: baseline`, which positions them too high. Using `vertical-align: middle` aligns icons properly with text.
- **Color Inheritance**: Removed redundant `color: currentColor` from `.jp-icon` since color is inherited by default. This allows SVG `currentColor` to properly resolve to parent's `color: #ffffff`.

**Files Modified**:
- `webapp/view/jpulse-common.css`: Added SVG vertical alignment styles
- `webapp/view/admin/*.shtml`: Replaced img tags with inline SVG icons
- `site/webapp/view/hello*/*.shtml`: Replaced emoji with inline SVG icons
- `webapp/tests/unit/site/hello-todo-structure.test.js`: Updated icon test

**Migration**: No breaking changes - visual enhancement only

**SVG Source**: Icons from [lucide.dev](https://lucide.dev/) - ISC License, Copyright (c) Lucide Contributors 2025

**Release Date**: 2025-11-23

________________________________________________
## v1.2.2, W-095, 2025-11-22

**Commit:** `W-095, v1.2.2: handlebars: remove jsdom dependency`

**DEPENDENCY REDUCTION**: Removed jsdom from production dependencies by replacing it with a lightweight regex-based CSS selector extraction implementation. Reduces production package size by ~15-20MB and eliminates 90+ sub-dependencies.

**Objective**: Create a leaner framework with fewer external dependencies while maintaining full CSS selector extraction functionality.

**Implementation**:
- **Smart Regex Extraction** (`webapp/controller/handlebar.js`): ~50 lines
  - Three-step approach for CSS selector extraction
  - Step 1: Find opening tag with class/id attribute and extract order
  - Step 2: Annotate HTML with nesting levels (`:~0~`, `:~1~`, etc.)
  - Step 3: Use backreference regex to match exact nesting level
  - Handles deeply nested tags correctly
  - No external dependencies
- **Package Optimization** (`package.json`):
  - Moved `jsdom` from `dependencies` → `devDependencies`
  - jsdom still used for client-side JavaScript tests (legitimate use case)
  - Production deployments no longer require jsdom

**Benefits**:
- ✅ **Smaller Package**: Reduced production install size by ~15-20MB
- ✅ **Fewer Dependencies**: Eliminated 90+ transitive dependencies from production
- ✅ **Faster Installs**: Significantly faster `npm install` for production deployments
- ✅ **Same Functionality**: CSS selector extraction (`.class`, `#id`) works identically
- ✅ **Better Performance**: Native regex operations faster than full DOM parsing

**Technical Details**:
- Annotation format: `<div:~0~>` for outer tags, `<div:~1~>` for nested tags
- Backreference pattern: `<div(:~\d+~) [^>]*>(.*?)<\/div\1>` ensures matching nesting
- Strips annotations from extracted content before returning
- Supports both class selectors (`.class-name`) and ID selectors (`#id-name`)
- Extracts `data-extract-order` attribute for sorting

**Files Modified**:
- `webapp/controller/handlebar.js`: Replaced jsdom-based `_extractFromCSSSelector()` with regex + annotation approach
- `package.json`: Moved jsdom to devDependencies

**Migration**: No breaking changes - CSS selector extraction API remains identical

**Release Date**: 2025-11-21

________________________________________________
## v1.2.1, W-094, 2025-11-21

**Commit:** `W-094, v1.2.1: handlebars: list files, extract from files`

**FILE LISTING & EXTRACTION HELPERS**: Generalized Handlebars helpers for automated content generation, enabling dynamic file-based content assembly such as auto-populated dashboard cards, navigation menus, galleries, and documentation indexes.

**Objective**: Enable automated content generation from files using flexible, opt-in Handlebars helpers that support glob patterns, content extraction, and sorting.

**Major Features**:
- **File Listing Helper** (`file.list`): Discover files using glob patterns
  - Syntax: `{{#each file.list "admin/*.shtml"}}...{{/each}}`
  - Supports multi-level patterns: `projects/*/*.shtml`
  - Site override support via `PathResolver.listFiles()`
  - Security: Path traversal protection (rejects `..` and absolute paths)
- **Content Extraction Helper** (`file.extract`): Extract content using three methods
  - Comment markers: `<!-- extract:start order=N -->...<!-- extract:end -->`
  - Regex patterns: `/pattern/flags` with capture groups
  - CSS selectors: `.class-name` and `#id-string` with `data-extract-order` attribute
  - Supports HTML, block (`/* */`), and line (`//`, `#`) comment styles
- **Sorting Support**: Order files by extracted metadata or filename
  - `sortBy="extract-order"`: Sort by order attribute (default: 99999)
  - `sortBy="filename"`: Alphabetical sorting
- **Pattern Parameter Passing**: Global pattern in `file.list` passed to `file.extract` in loops
  - Syntax: `{{#each file.list "docs/*.md" pattern="/regex/"}}{{file.extract this}}{{/each}}`
- **Error Handling**: Server-side logging only (graceful template degradation)

**Implementation**:
- **HandlebarController** (`webapp/controller/handlebar.js`): ~500 lines
  - `_handleFileList()`: Glob pattern matching with site override support
  - `_handleFileExtract()`: Multi-method content extraction
  - `_extractOrderFromMarkers()`: Comment marker parsing
  - `_extractFromRegex()`: Regex-based extraction with validation
  - `_extractFromCSSSelector()`: CSS selector-based extraction using jsdom
- **PathResolver Enhancement** (`webapp/utils/path-resolver.js`): ~50 lines
  - `listFiles()`: Centralized directory listing with site override logic
  - Foundation for W-045 (plugin infrastructure)

**Use Cases**:
- Auto-populate admin dashboard cards (`/admin/index.shtml`)
- Generate navigation menus from page metadata
- Create gallery pages from image directories
- Build documentation indexes from markdown files
- Generate sitemaps from view files

**Testing**:
- Unit tests: 4 security tests (path traversal protection)
- Manual testing: Verified on admin dashboard with markers and CSS selectors
- Production ready

**Technical Debt Identified**:
- `ViewController._buildViewRegistry()`: Hand-crafted site override logic (documented for future refactoring)

**Documentation**:
- `docs/handlebars.md`: Comprehensive helper documentation
- `docs/template-reference.md`: Updated file operations section
- `docs/dev/design/W-094-handlebars-file-list-and-extract.md`: Complete implementation details

**Files Modified**:
- `webapp/controller/handlebar.js`: Added file listing and extraction helpers
- `webapp/utils/path-resolver.js`: Added `listFiles()` method
- `webapp/view/admin/*.shtml`: Added extraction markers for testing
- `webapp/view/admin/index.shtml`: Implemented automated dashboard
- `webapp/tests/unit/controller/file-list-extract.test.js`: Security tests
- `docs/handlebars.md`: Helper documentation
- `docs/template-reference.md`: Usage examples
- `docs/dev/design/W-014-W-045-mvc-site-plugins-architecture.md`: Technical debt notes

**Release Date**: 2025-11-21

________________________________________________
## v1.2.0, W-093, 2025-11-21

**Commit:** `W-093, v1.2.0: users: ability for admins to manage users`

**ADMIN USER MANAGEMENT & API CONSOLIDATION**: Complete admin user management system with flexible user identification, comprehensive validation, schema extensibility, and API consolidation. Breaking changes: removed `/api/1/user/profile` endpoints, replaced with unified `/api/1/user` and `/api/1/user/:id` endpoints.

**Objective**: Enable administrators to manage all users with proper validation, flexible user identification, and extensible schema architecture for future plugin support.

**Major Features**:
- **Admin User Profile Management**: Dedicated admin user profile page (`/admin/user-profile.shtml`) with view/edit toggle
  - User ID (_id) and UUID fields (read-only)
  - Horizontal roles grid layout
  - Dynamic status, roles, and theme dropdowns populated from schema enums
  - Full profile field editing (firstName, lastName, nickName, language, theme)
  - Administrative field management (email, roles, status)
- **Flexible User Identification**: Unified API endpoints support multiple identification methods
  - ObjectId parameter: `/api/1/user/:id`
  - Username query: `/api/1/user?username=jsmith`
  - Session fallback: `/api/1/user` (current user)
- **Comprehensive Validation**: Prevents dangerous operations
  - Cannot remove last admin/root role
  - Cannot remove own admin role
  - Cannot suspend last admin
  - Email uniqueness validation
- **Schema Extension Architecture**: Foundation for plugin system (W-045)
  - Runtime schema extension via `UserModel.extendSchema()`
  - Dynamic enum retrieval via `/api/1/user/enums`
  - Deep merge of schema extensions
  - Plugin initialization order support
- **API Consolidation**: Simplified and unified API surface
  - Removed `/api/1/user/profile` endpoints (breaking change)
  - Unified `/api/1/user` and `/api/1/user/:id` endpoints
  - New `/api/1/user/enums` endpoint for dynamic enum retrieval
  - Removed obsolete `/api/1/auth/roles` and `/api/1/auth/themes` endpoints

**Configuration Enhancements**:
- **Admin Roles Configuration**: Centralized admin role definition in `appConfig.user.adminRoles`
  - Default: `['admin', 'root']`
  - Configurable via `webapp/app.conf` or `site/webapp/app.conf`
  - Used throughout codebase (controllers, routes, models)
  - Backward compatible with fallback to default

**Breaking Changes**:
- **Removed Endpoints**:
  - `GET /api/1/user/profile` → Use `GET /api/1/user` or `GET /api/1/user/:id`
  - `PUT /api/1/user/profile` → Use `PUT /api/1/user` or `PUT /api/1/user/:id`
  - `GET /api/1/auth/roles` → Use `GET /api/1/user/enums?fields=roles`
  - `GET /api/1/auth/themes` → Use `GET /api/1/user/enums?fields=preferences.theme`
- **User Model Changes**:
  - Removed 'guest' from roles enum (not a real role, just a fallback label)
- **Translation Key Changes**:
  - Simplified key names (removed "Successfully" suffix)
  - `accountCreatedSuccessfully` → `accountCreated`
  - `changedSuccessfully` → `changed`
  - `retrievedSuccessfully` → `retrieved`
  - `updatedSuccessfully` → `updated`

**Technical Improvements**:
- **User Model**: Added `countAdmins()` helper, schema extension infrastructure
  - `baseSchema`: Original schema definition
  - `schema`: Extended schema (merged at runtime)
  - `extendSchema(extension)`: Add schema extensions
  - `getEnums()`: Retrieve all enum values from current schema
  - `getEnum(fieldPath)`: Get enum for specific field path
- **User Controller**: Renamed methods for clarity
  - `getById()` → `get()` (with flexible identification)
  - `updateById()` → `update()` (with flexible identification)
  - Added `getEnums()` for schema enum retrieval
- **Route Ordering**: Fixed route conflict resolution
  - Specific routes (`/api/1/user/search`, `/api/1/user/enums`) before parameterized routes
  - SiteControllerRegistry route sorting for auto-discovered controllers
- **View Updates**: Dynamic enum population
  - Admin user profile page uses `/api/1/user/enums` for dropdowns
  - Admin users page uses enums API for filters
  - User profile page uses enums API for theme dropdown
- **Bootstrap Integration**: Schema initialization at startup
  - Step 14: `UserModel.initializeSchema()` ensures extended schema is ready

**Files Modified**:
- webapp/model/user.js (countAdmins, schema extension, getEnums, removed 'guest' from roles)
- webapp/controller/user.js (get, update, getEnums, validation, appConfig.user.adminRoles)
- webapp/routes.js (new routes, removed old routes, appConfig.user.adminRoles)
- webapp/view/admin/user-profile.shtml (new admin user profile page)
- webapp/view/admin/users.shtml (updated link, dynamic filters)
- webapp/view/user/profile.shtml (updated endpoint, dynamic theme)
- webapp/view/user/index.shtml (updated endpoint)
- webapp/translations/en.conf, de.conf (new keys, simplified names, removed obsolete)
- webapp/utils/bootstrap.js (schema initialization)
- webapp/controller/cache.js (appConfig.user.adminRoles)
- webapp/controller/handlebar.js (appConfig.user.adminRoles)
- webapp/controller/websocket.js (appConfig.user.adminRoles)
- webapp/app.conf (user.adminRoles, fixed typo)
- webapp/tests/unit/user/user-controller.test.js (new tests for getEnums, get, update validation)
- docs/dev/design/W-014-W-045-mvc-site-plugins-architecture.md (schema extension architecture)
- docs/api-reference.md (updated endpoints)
- docs/dev/work-items.md (completed W-093)

**Migration Guide**:
1. **Update API Calls**: Replace `/api/1/user/profile` with `/api/1/user` or `/api/1/user/:id`
2. **Update Enum Retrieval**: Replace `/api/1/auth/roles` and `/api/1/auth/themes` with `/api/1/user/enums?fields=roles,preferences.theme`
3. **Update Translation Keys**: Rename keys with "Successfully" suffix to simplified names
4. **Configure Admin Roles**: Optionally customize `appConfig.user.adminRoles` in `app.conf`

**Benefits**:
- Unified API surface with flexible user identification
- Comprehensive validation prevents dangerous operations
- Extensible schema architecture for future plugins
- Centralized admin role configuration
- Dynamic enum retrieval reduces hardcoded values
- Better separation of concerns (admin vs regular user endpoints)

**Developer Experience**:
- Before: Separate endpoints for profile management, hardcoded admin roles
- After: Unified endpoints with flexible identification, configurable admin roles
- Before: Hardcoded enum values in views
- After: Dynamic enum retrieval from schema
- Before: No validation for last admin protection
- After: Comprehensive validation with clear error messages
- Before: Schema not extensible
- After: Runtime schema extension ready for plugins

________________________________________________
## v1.1.8, W-092, 2025-11-18

**Commit:** `W-092, v1.1.8: install: add jpulse-install package for simplified installation`

**SIMPLIFIED INSTALLATION & BUG FIXES**: Added `jpulse-install` npm package that eliminates the "chicken and egg" problem of installing jPulse Framework from GitHub Packages. One-command installation with automatic `.npmrc` configuration. Also includes additional bug fixes discovered during testing and command rename for clarity.

**Objective**: Eliminate manual `.npmrc` creation with one-command installer following "don't make me think" philosophy, plus fix additional deployment bugs.

**New Installer Package**:
- **jpulse-install** (separate npm package): Lightweight installer published to public npm registry
  - Creates `.npmrc` file with scoped registry configuration (`@jpulse-net:registry=https://npm.pkg.github.com`)
  - Installs `@jpulse-net/jpulse-framework` from GitHub Packages
  - Provides clear next steps for users
  - No authentication needed for the installer itself (public npm registry)
  - Solves the chicken-and-egg problem: installer exists before framework is installed

**Usage**:
```bash
# Simple one-command installation
mkdir my-jpulse-site && cd my-jpulse-site
npx jpulse-install
npx jpulse configure
npm install
```

**Documentation Updates**:
- **docs/getting-started.md**: Updated to use `npx jpulse-install` (simple, beginner-friendly)
- **docs/deployment.md**: Updated quick start to use `npx jpulse-install`
- **docs/installation.md**: Shows both methods - recommended (`npx jpulse-install`) and alternative (manual `.npmrc` creation)
- **README.md**: Updated quick start section to use `npx jpulse-install`
- **docs/README.md**: Updated release highlights

**Manual Method Still Available**:
- For air-gapped systems or users who prefer manual configuration
- Documented in `docs/installation.md` as alternative method
- Uses: `echo "@jpulse-net:registry=https://npm.pkg.github.com" > .npmrc`

**Additional Bug Fixes**:
- **Bug 2 Enhancement**: Fixed log symlink creation - only creates symlink for file logging, not for STDOUT
  - **bin/configure.js**: Updated `createSiteStructure()` to check if `LOG_DIR` is set before creating symlink
  - Prevents unnecessary symlink when STDOUT logging is selected
- **Bug 6**: Fixed SSL certificate paths not being computed in nginx config
  - **bin/configure.js**: Updated `generateDeploymentFiles()` to use `buildCompleteConfig()` before expanding variables
  - Ensures `SSL_CERT_PATH` and `SSL_KEY_PATH` are computed when Let's Encrypt is selected
- **Bug 9**: Fixed PORT value being overwritten by computed default
  - **bin/config-registry.js**: Updated `buildCompleteConfig()` to preserve user-provided values for computed fields
  - User-entered PORT values (like 8089) are now preserved instead of being overwritten
- **Fix 8**: Log directory default now uses site ID
  - **bin/config-registry.js**: Updated LOG_DIR prompt to use `/var/log/${JPULSE_SITE_ID}` as default
  - More intuitive defaults for multi-site installations
- **Test Fix**: Updated test to conditionally check for logs symlink
  - **bin/test-cli.js**: Only expects logs symlink if `LOG_DIR` is set in `.env`
  - Test now passes for both STDOUT and file logging scenarios
- **Command Rename**: Renamed `npx jpulse install` → `npx jpulse setup` (breaking change)
  - **bin/jpulse-framework.js**: Changed command from `install` to `setup`
  - **bin/jpulse-install.sh** → **bin/jpulse-setup.sh**: File renamed
  - Updated all documentation and code references
  - Eliminates confusion with `npx jpulse-install` (framework installer)
  - Follows common patterns (Rails, Laravel, Symfony use `setup`)

**Technical Details**:
- Installer package is separate repository: `jpulse-install`
- Published to public npm registry (no authentication needed)
- Minimal dependencies - just Node.js built-ins
- Creates `.npmrc` with scoped registry configuration
- Runs `npm install @jpulse-net/jpulse-framework` after setup
- Provides helpful next steps output

**Files Modified**:
- bin/configure.js (log symlink fix, SSL paths fix, next steps update)
- bin/config-registry.js (PORT preservation, log directory default, buildCompleteConfig improvements)
- bin/jpulse-framework.js (command rename: install → setup)
- bin/jpulse-install.sh → bin/jpulse-setup.sh (file renamed)
- bin/test-cli.js (conditional logs symlink check)
- docs/getting-started.md (updated to use npx jpulse-install)
- docs/installation.md (added both recommended and alternative methods)
- docs/deployment.md (updated quick start, command rename)
- README.md (updated quick start and release highlights)
- docs/README.md (updated release highlights)
- templates/deploy/README.md (command rename)
- templates/README.md (command rename)
- docs/dev/publishing.md (updated legacy content, command rename)
- docs/dev/work-items.md (completed W-092)
- docs/CHANGELOG.md (v1.1.8 entry)

**Breaking Changes**:
- `npx jpulse install` → `npx jpulse setup` (command renamed for clarity)

**Benefits**:
- One-command installation - no manual steps
- Eliminates confusion about when to create `.npmrc`
- Works from clean directory - no prerequisites
- Follows common patterns (like `create-react-app`, `vue create`)
- Manual method still available for special cases
- True "don't make me think" experience
- Clear command separation: `jpulse-install` (framework) vs `jpulse setup` (system)
- All deployment bugs fixed and tested

**Developer Experience**:
- Before: Manual `.npmrc` creation required before first install
- After: Just run `npx jpulse-install` - everything handled automatically
- Before: Users had to understand scoped registries and GitHub Packages
- After: Installer handles all complexity transparently
- Before: Installation failed if `.npmrc` not created first
- After: Installation "just works" with one command
- Before: Confusing: `npx jpulse-install` vs `npx jpulse install`
- After: Clear: `npx jpulse-install` (framework) vs `npx jpulse setup` (system)
- Before: PORT values overwritten, SSL paths empty, log symlinks created incorrectly
- After: All values preserved correctly, SSL paths computed, symlinks only when needed

________________________________________________
## v1.1.7, W-091, 2025-11-18

**Commit:** `W-091, v1.1.7: deploy: bug fixes for site deployments`

**DEPLOYMENT BUG FIXES**: Fixed seven bugs affecting site deployment and configuration, improving the "don't make me think" installation experience for multi-site installations.

**Objective**: Better getting started experience with smoother installation and configuration process.

**Bug Fixes**:
- **Bug 1**: Updated documentation to use `npm install --registry` flag (KISS solution)
  - No manual `.npmrc` creation required
  - Simple one-liner: `npm install --registry=https://npm.pkg.github.com @jpulse-net/jpulse-framework`
  - Updated in: README.md, docs/README.md, docs/installation.md, docs/getting-started.md, docs/deployment.md
- **Bug 2**: Fixed log directory symlink to use `config.LOG_DIR` during configure
  - **bin/configure.js**: Modified `createSiteStructure()` to accept config object
  - Now correctly uses `config.LOG_DIR` instead of `process.env.LOG_DIR`
  - Symlink now points to correct site-specific log directory
- **Bug 3**: MongoDB setup now auto-loads `.env` file
  - **bin/mongodb-setup.sh**: Added automatic `.env` sourcing at script start
  - No need to manually run `source .env` before mongodb-setup
  - Follows "don't make me think" philosophy
- **Bug 4**: MongoDB setup handles authentication when already enabled
  - **bin/mongodb-setup.sh**: Detects if MongoDB auth is already enabled
  - Authenticates with provided admin credentials before checking/creating users
  - Provides clear error messages if authentication fails
  - Supports multi-site installations where MongoDB is already secured
- **Bug 5**: Added `npx jpulse mongodb-setup` step to getting started docs
  - **docs/getting-started.md**: Added mongodb-setup step in installation flow
  - Clarifies when and how to run database setup
- **Bug 6**: Auto-set Let's Encrypt SSL certificate paths when selected
  - **bin/config-registry.js**: Auto-configures `SSL_CERT_PATH` and `SSL_KEY_PATH`
  - Sets standard Let's Encrypt paths: `/etc/letsencrypt/live/{domain}/fullchain.pem`
  - Provides helpful message about running certbot after configuration
- **Bug 7**: nginx config uses site-specific upstream name from `JPULSE_SITE_ID`
  - **bin/configure.js**: Calculates `UPSTREAM_NAME` from `JPULSE_SITE_ID`
  - Replaces non-word characters with underscores for safe upstream names
  - **templates/deploy/nginx.prod.conf**: Uses `%UPSTREAM_NAME%` variable
  - Enables multi-site installations on same server without upstream conflicts
  - Updated test patterns in deployment-validation.test.js files

**Multi-Site Installation Support**:
- All fixes enable smooth multi-site installations on the same server
- Each site gets unique nginx upstream name based on site ID
- MongoDB setup works correctly when authentication already exists
- Log directories properly configured per site

**Files Modified**:
- bin/configure.js (log symlink fix, upstream name calculation)
- bin/config-registry.js (Let's Encrypt auto-configuration)
- bin/mongodb-setup.sh (auto-load .env, handle existing auth)
- templates/deploy/nginx.prod.conf (use %UPSTREAM_NAME% variable)
- docs/installation.md (updated npm install command)
- docs/getting-started.md (added mongodb-setup step, updated npm install)
- docs/deployment.md (updated npm install command)
- README.md (updated npm install command)
- docs/README.md (updated npm install command)
- webapp/tests/unit/config/deployment-validation.test.js (updated test patterns)
- webapp/tests/integration/deployment-validation.test.js (updated test patterns)
- docs/dev/work-items.md (completed W-091)

**Benefits**:
- Simpler installation process - no manual .npmrc creation
- Correct log directory symlinks for each site
- MongoDB setup "just works" without manual environment loading
- Multi-site installations work seamlessly on same server
- Let's Encrypt SSL configuration is automatic
- Better error messages guide users when issues occur
- All fixes follow "don't make me think" philosophy

**Developer Experience**:
- Before: Manual .npmrc creation required for GitHub Packages
- After: Simple `npm install --registry` flag
- Before: Log symlink pointed to wrong directory
- After: Correct site-specific log directory
- Before: Must manually source .env before mongodb-setup
- After: Script auto-loads .env file
- Before: MongoDB setup fails when auth already enabled
- After: Detects and handles existing authentication
- Before: Nginx upstream conflicts in multi-site installs
- After: Site-specific upstream names prevent conflicts
- Before: Let's Encrypt paths must be manually configured
- After: Auto-configured when Let's Encrypt selected

________________________________________________
## v1.1.6, W-090, 2025-11-13

**Commit:** `W-090, v1.1.6: view: make site nav menu open/close delay configurable; restructure view.pageDecoration`

**CONFIGURABLE NAVIGATION DELAYS & RESTRUCTURED PAGE DECORATION**: Restructured `view.pageDecoration` configuration with nested structure for better site overrides, and made site navigation menu open/close delays fully configurable via `app.conf`.

**Objective**: Better site overrides for site nav menu with configurable delays for improved UX customization.

**Configuration Restructure**:
- **webapp/app.conf**: Restructured `view.pageDecoration` (breaking change)
  - Removed `OLD_pageDecoration` structure
  - New nested structure: `siteNavigation`, `breadcrumbs`, `sidebar`
  - `siteNavigation` includes delay configuration: `openDelay`, `closeDelay`, `submenuCloseDelay`
  - All delays configurable in milliseconds with sensible defaults

**Site Navigation Delay Configuration**:
- **webapp/view/jpulse-footer.tmpl**: Updated to use new structure
  - Changed `showSiteNavigation` → `siteNavigation.enabled`
  - Changed `showBreadcrumbs` → `breadcrumbs.enabled`
  - Passes delay configs to `navigation.init()` with proper string-to-number conversion
- **webapp/view/jpulse-common.js**: Complete delay system implementation
  - `navigation.init()` accepts `openDelay`, `closeDelay`, `submenuCloseDelay` options
  - Handles Handlebars string-to-number conversion automatically
  - Implements `openDelay` with cancel-on-mouse-leave logic
  - Combined open delay for both logo and dropdown hover (single `openDelay` setting)
  - Replaced all hardcoded delays (500ms, 600ms) with config values
  - Proper timeout cleanup in `_destroy()` method

**Default Delay Values**:
- `openDelay`: 300ms (delay before opening menu on hover)
- `closeDelay`: 500ms (delay before closing menu)
- `submenuCloseDelay`: 600ms (delay before closing submenus)

**User Experience Improvements**:
- Open delay cancels if mouse leaves before menu opens (prevents accidental triggers)
- Smooth hover interactions with configurable timing
- Site administrators can fine-tune delays for their specific UX needs
- Follows "don't make me think" philosophy - simple configuration in `app.conf`

**Testing**:
- **webapp/tests/unit/utils/jpulse-ui-navigation.test.js**: Updated test mocks to use new `pageDecoration` structure

**Breaking Changes**:
- `appConfig.view.pageDecoration.showSiteNavigation` → `appConfig.view.pageDecoration.siteNavigation.enabled`
- `appConfig.view.pageDecoration.showBreadcrumbs` → `appConfig.view.pageDecoration.breadcrumbs.enabled`
- `OLD_pageDecoration` removed (no backward compatibility)

**Files Modified**:
- webapp/app.conf (removed OLD_pageDecoration, kept new structure)
- webapp/view/jpulse-footer.tmpl (updated conditionals and delay config passing)
- webapp/view/jpulse-common.js (delay system implementation)
- webapp/tests/unit/utils/jpulse-ui-navigation.test.js (updated test mocks)
- docs/dev/work-items.md (completed W-090)

**Benefits**:
- Site administrators can customize menu timing for their specific UX needs
- Better structure for future page decoration features (sidebar, etc.)
- Cleaner configuration with nested structure
- No hardcoded delays - all configurable
- Proper timeout cleanup prevents memory leaks

________________________________________________
## v1.1.5, W-089, 2025-11-12

**Commit:** `W-089, v1.1.5: log: log proper external IP address when jPulse is behind a reverse proxy`

Fix bug where local IP address 127.0.0.1 was shown in the logs when jPulse is behind a reverse proxy.

________________________________________________
## v1.1.4, W-087, 2025-11-11

**Commit:** `W-087, v1.1.4: email: strategy for sending email from jPulse Framework`

**EMAIL SENDING STRATEGY**: Implemented standardized email sending capability for jPulse Framework and site applications, providing both server-side utility methods and client-side API endpoints with MongoDB-based configuration.

**Objective**: Provide standardized email sending capability for jPulse Framework and site applications with graceful fallback when email not configured.

**EmailController Implementation**:
- **webapp/controller/email.js**: NEW email controller with utility methods and API endpoint
  - Server-side utility methods: `sendEmail()`, `sendEmailFromTemplate()`, `sendAdminNotification()`
  - Client-side API endpoint: `POST /api/1/email/send` (authenticated users only)
  - MongoDB-based configuration (not app.conf)
  - Support for ports 587 (STARTTLS) and 465 (Direct SSL)
  - Test email functionality with config override
  - Error handling with structured error codes
  - Audit logging for all email sends
  - Health status reporting (`getHealthStatus()`)

**Configuration**:
- **webapp/model/config.js**: Updated to preserve empty strings for `smtpUser` and `smtpPass`
  - Explicit MongoDB `$set` with dot notation for nested fields
  - Ensures empty strings are correctly saved and retrieved
- **MongoDB Config Document**: Email settings stored in config document (ID from `ConfigController.getDefaultDocName()`)
  - Schema: `adminEmail`, `adminName`, `smtpServer`, `smtpPort`, `smtpUser`, `smtpPass`, `useTls`
  - Supports all major SMTP providers (Gmail, SendGrid, AWS SES, Office 365, Mailgun)

**Routes**:
- **webapp/routes.js**: Added `POST /api/1/email/send` route with authentication middleware

**Bootstrap Integration**:
- **webapp/utils/bootstrap.js**: Added EmailController initialization
  - Step 15: Initialize EmailController (loads config from MongoDB)
  - Proper dependency order ensures ConfigController available before EmailController

**Health Endpoint Integration**:
- **webapp/controller/health.js**: Email health status integration
  - Instance-specific email status in `/api/1/health/metrics`
  - Component health status system (config-driven)
  - Sanitization for non-admin users (obfuscates `adminEmail`)
  - Normalized JSON structure (empty strings/objects instead of null)

**Admin UI**:
- **webapp/view/admin/config.shtml**: Test email button
  - "Send Test Email" button in email settings section
  - Uses current form values for testing
  - Validates SMTP connection before sending
  - Improved dirty detection for password fields (Firefox compatibility)
  - Form population handles empty strings correctly

**Internationalization**:
- **webapp/translations/en.conf**: Added email controller i18n keys
  - `controller.email.notConfigured`, `sendSuccess`, `sendFailed`, `missingFields`, `invalidRecipient`, `internalError`
  - `view.admin.config.testEmail`, `testEmailDesc`, `testEmailNoRecipient`, `testEmailSuccess`, `testEmailFailed`, `testEmailError`
- **webapp/translations/de.conf**: German translations for all email-related messages

**Testing**:
- **webapp/tests/unit/controller/email-controller.test.js**: Unit tests for EmailController
  - Tests for `isConfigured()`, `getHealthStatus()`, `_getI18nKey()`
  - Verifies boolean return values (not strings)
- **webapp/tests/integration/email-api.test.js**: Integration tests for email API
  - Structure validation, health status integration, error code mapping

**Documentation**:
- **docs/sending-email.md**: NEW comprehensive email sending guide
  - Configuration, server-side usage, client-side API, template processing
  - SMTP provider examples, troubleshooting, security considerations
- **docs/api-reference.md**: Added Email API section
  - Complete endpoint documentation with examples
- **docs/getting-started.md**: Added link to email documentation in Next Steps
- **docs/dev/work-items.md**: Updated deliverables list

**Dependencies**:
- `nodemailer` ^6.9.8 (npm package)

**Deferred to Future (v2)**:
- Rate limiting for API endpoint
- Content filtering for spam detection

________________________________________________
## v1.1.3, W-088, 2025-11-10

**Commit:** `W-088, v1.1.2: controller: extract Handlebars processing to dedicated controller`

**HANDLEBARS PROCESSING EXTRACTION**: Extracted Handlebars template processing from ViewController to dedicated HandlebarController, providing better separation of concerns, reusable template processing API, and enabling future email template processing and client-side Handlebars expansion.

**Objective**: Create dedicated HandlebarController for all Handlebars processing logic, enabling reusable template processing API and clean separation from ViewController.

**HandlebarController Implementation**:
- **webapp/controller/handlebar.js**: NEW dedicated controller for all Handlebars processing
  - Extracted all template processing logic from ViewController
  - Clean API: `HandlebarController.expandHandlebars(req, template, context, depth)`
  - Manages its own include cache separate from ViewController template cache
  - Builds internal context with app, user, config, appConfig, url, and i18n data
  - Context filtering based on authentication status (protects sensitive config paths)
  - Wildcard path filtering support (`appConfig.**.port`, `appConfig.**.password`)
  - Event-driven config refresh via Redis broadcast (`controller:config:data:changed`)
  - Graceful fallback when Redis unavailable (local callback processing)

**API Endpoints**:
- **POST /api/1/handlebar/expand**: Client-side Handlebars expansion endpoint
  - Expands Handlebars expressions with server-side context
  - Optional custom context augmentation
  - Context filtering based on authentication status
  - Supports long templates and complex nested objects (POST for JSON body)
- **GET /api/1/config/_default**: Default configuration endpoint (reserved `_default` ID)
- **PUT /api/1/config/_default**: Default configuration upsert endpoint

**ConfigController Enhancements**:
- **webapp/controller/config.js**: Enhanced with default document name management
  - Static `getDefaultDocName()` method for consistent access
  - Configurable default document ID via `appConfig.controller.config.defaultDocName`
  - `_default` reserved identifier resolution in get/upsert methods
  - Generic broadcast event publishing (`controller:config:data:changed`)
  - Clean separation of concerns (no direct HandlebarController dependency)

**ViewController Refactoring**:
- **webapp/controller/view.js**: Removed Handlebars processing logic
  - Deleted `processHandlebars()` method (now calls `HandlebarController.expandHandlebars()`)
  - Removed `includeCache` and `globalConfig` properties (moved to HandlebarController)
  - Removed `ContextExtensions` import (only needed in HandlebarController)
  - Clean cache separation: ViewController manages `templateCache`, HandlebarController manages `includeCache`
  - Updated `getCacheStats()` to return only template cache stats
  - Updated `isSPA()` to use `this.templateCache` instead of HandlebarController cache

**Redis Manager Enhancement**:
- **webapp/utils/redis-manager.js**: Graceful fallback for single-instance deployments
  - `publishBroadcast()` now processes local callbacks when Redis unavailable
  - Transparent broadcast mechanism (works in both single and multi-instance environments)
  - Ensures messages are always processed locally if Redis is not active

**Bootstrap Integration**:
- **webapp/utils/bootstrap.js**: Added HandlebarController and ConfigController initialization
  - Step 13: Initialize ConfigController (reads default document name from app.conf)
  - Step 14: Initialize HandlebarController (loads default config, registers broadcast callback)
  - Proper dependency order ensures ConfigController available before HandlebarController

**Internationalization**:
- **webapp/utils/i18n.js**: Renamed `processI18nHandlebars()` to `expandI18nHandlebars()`
  - Consistent naming with HandlebarController API
  - Updated all references in ViewController and tests

**Configuration**:
- **webapp/app.conf**: Added HandlebarController configuration
  - `controller.config.defaultDocName`: Configurable default config document ID
  - `controller.handlebar.contextFilter`: Authentication-based context filtering rules
  - `controller.handlebar.maxIncludeDepth`: Maximum template include depth
  - `controller.handlebar.cacheIncludes`: Include cache configuration

**Testing**:
- **webapp/tests/unit/controller/view.test.js**: Updated for HandlebarController
  - All `ViewController.processHandlebars()` calls replaced with `HandlebarController.expandHandlebars()`
  - Added ConfigController and HandlebarController initialization in `beforeAll`
  - Mocked RedisManager and config model for proper test isolation
- **webapp/tests/unit/controller/template-includes.test.js**: Updated with same initialization pattern
- **webapp/tests/unit/utils/redis-config.test.js**: Updated expectation for graceful fallback behavior
- **webapp/tests/unit/utils/broadcast-channels.test.js**: Updated channel name to `controller:config:data:changed`
- **webapp/tests/unit/translations/i18n-variable-content.test.js**: Updated method name to `expandI18nHandlebars`
- **webapp/tests/helpers/test-utils.js**: Added controller config sections to fallback appConfig

**Documentation**:
- **docs/api-reference.md**: Complete API documentation
  - Added "Handlebars Template Processing API" section with `POST /api/1/handlebar/expand`
  - Documented `/api/1/config/_default` endpoints
  - Explained why POST is used (URL length limits, complex data, common pattern)
  - Included request/response examples, use cases, and security notes
- **docs/handlebars.md**: Added client-side expansion section
  - Mentioned `/api/1/handlebar/expand` endpoint
  - Linked to `front-end-development.md` for complete documentation
- **docs/template-reference.md**: Added client-side expansion section
  - Explained when to use the API endpoint
  - Included example with custom context
  - Linked to `front-end-development.md`
- **docs/front-end-development.md**: Comprehensive Handlebars section
  - Explained server-side vs client-side expansion
  - Detailed "When to Use Client-Side Expansion" guidelines
  - Three real-world examples (Dynamic User Card, Email Template Preview, Notification Messages)
  - Documented available server context and security filtering
  - Error handling examples and performance considerations

**Files Modified**:
- webapp/controller/handlebar.js (NEW - dedicated Handlebars controller)
- webapp/controller/view.js (removed Handlebars processing, delegates to HandlebarController)
- webapp/controller/config.js (default document name management, generic broadcast events)
- webapp/routes.js (added `/api/1/handlebar/expand`, added `/api/1/config/_default` routes)
- webapp/utils/bootstrap.js (added ConfigController and HandlebarController initialization)
- webapp/utils/i18n.js (renamed `processI18nHandlebars` to `expandI18nHandlebars`)
- webapp/utils/redis-manager.js (graceful fallback for local callbacks)
- webapp/app.conf (added controller.config and controller.handlebar sections)
- webapp/view/admin/config.shtml (updated to use `/api/1/config/_default`)
- webapp/tests/unit/controller/view.test.js (updated for HandlebarController)
- webapp/tests/unit/controller/template-includes.test.js (updated initialization)
- webapp/tests/unit/utils/redis-config.test.js (updated graceful fallback expectation)
- webapp/tests/unit/utils/broadcast-channels.test.js (updated channel name)
- webapp/tests/unit/translations/i18n-variable-content.test.js (updated method name)
- webapp/tests/helpers/test-utils.js (added controller config to fallback)
- webapp/translations/en.conf (added controller.handlebar translations)
- webapp/translations/de.conf (added controller.handlebar translations)
- docs/api-reference.md (complete API documentation)
- docs/handlebars.md (client-side expansion section)
- docs/template-reference.md (client-side expansion section)
- docs/front-end-development.md (comprehensive Handlebars section)
- docs/CHANGELOG.md (v1.1.2 entry)
- docs/dev/work-items.md (W-088 deliverables)

**Benefits**:
- ✅ Better separation of concerns (ViewController vs HandlebarController)
- ✅ Reusable template processing API for controllers and views
- ✅ Client-side Handlebars expansion with server context
- ✅ Context filtering protects sensitive configuration data
- ✅ Event-driven config refresh ensures multi-instance consistency
- ✅ Graceful fallback for single-instance deployments
- ✅ Enables future email template processing (W-087)
- ✅ Clean API design following "don't make me think" philosophy

**Developer Experience**:
- Before: Handlebars processing mixed with view loading logic
- After: Dedicated HandlebarController with clean, reusable API
- Before: No client-side Handlebars expansion capability
- After: `POST /api/1/handlebar/expand` endpoint with full server context
- Before: Hard-coded default config document ID
- After: Configurable via `appConfig.controller.config.defaultDocName`
- Before: Direct coupling between ConfigController and HandlebarController
- After: Event-driven architecture with generic broadcast events
- Before: Cache pollution between ViewController and Handlebars processing
- After: Clean separation with dedicated caches per controller

________________________________________________
## v1.1.2, W-088, 2025-11-10

**⚠️ NOTE: v1.1.2 was published with test failures. Please use v1.1.3 instead.**

________________________________________________
## v1.1.1, W-086, 2025-11-06

**Commit:** `W-086, v1.1.1: gen-ai: review developer facing doc and AI agent facing doc`

**GEN-AI DOCUMENTATION IMPROVEMENTS**: Streamlined AI-facing documentation for better AI consumption and added educational content for new users, making Gen-AI development (vibe coding) more effective.

**Objective**: Create concise, complete, and AI-tailored genai-instructions.md while maintaining educational value for new users in genai-development.md.

**Streamlined AI-Facing Documentation**:
- **docs/genai-instructions.md**: Reduced from 714 to 563 lines (~21% reduction)
  - Removed redundant "Common Mistakes to Avoid" section (80 lines)
  - Streamlined Chain of Thought, No Guessing, and Gen-AI History Log directives
  - Clarified "Client-Side Heavy" applies to application pages, not content pages
  - Added "Creating Reusable Templates" section with `.shtml` vs `.tmpl` guidance
  - Added "When You DON'T Need Controllers/Models" decision framework
  - Enhanced "Creating a View Template" with template include patterns
  - Streamlined "Response Guidelines" (removed verbose examples)
  - Condensed "Framework Philosophy" section

**Enhanced User-Facing Documentation**:
- **docs/genai-development.md**: Added educational content for new users
  - Added "Best Practices for Effective AI Assistance" section
  - Explains Chain of Thought reasoning, avoiding hallucination, maintaining development logs
  - Provides context for new users while keeping AI-facing doc concise

**Documentation Fixes**:
- Fixed markdown rendering issues by escaping HTML tags (`<style>`, `<script>`) in documentation
- Ensures proper rendering in markdown viewers

**Files Modified**:
- docs/genai-instructions.md (streamlined, AI-focused)
- docs/genai-development.md (added educational section)
- docs/CHANGELOG.md (v1.1.1 entry)
- docs/dev/work-items.md (W-086 deliverables)

**Benefits**:
- ✅ More concise AI-facing documentation (easier for AI to process)
- ✅ Clearer guidance on when to use controllers/models vs template-only pages
- ✅ Better template development patterns documented
- ✅ Educational content for new Gen-AI users
- ✅ Fixed markdown rendering issues

**Developer Experience**:
- Before: 714-line AI instructions doc with redundant sections
- After: 563-line streamlined doc focused on AI consumption
- Before: Missing guidance on template development and when NOT to use MVC
- After: Complete patterns for templates and decision framework for MVC usage
- Before: No educational content for new Gen-AI users
- After: Best practices section explaining effective AI assistance

________________________________________________
## v1.1.0, W-085, 2025-11-05

**Commit:** `W-085, v1.1.0: unified CLI tools with intuitive npx jpulse commands`

**UNIFIED CLI TOOLS & DEVELOPER EXPERIENCE**: Complete unified command-line interface with single `npx jpulse` entry point, configuration-driven version bumping, and intuitive update workflow following "don't make me think" philosophy.

**Objective**: Create intuitive, unified tools environment for site developers with single entry point, zero configuration, and consistent command patterns.

**Unified CLI Entry Point**:
- **package.json**: Single `"jpulse": "./bin/jpulse-framework.js"` bin entry replaces multiple `jpulse-*` commands
  - Removed `jpulse-configure` and `jpulse-update` separate entries
  - All commands now accessible via `npx jpulse <command>`
- **bin/jpulse-framework.js**: Central command dispatcher with context-aware help
  - Auto-detects execution context (framework repo vs site)
  - Shows relevant commands based on context
  - Passes through all arguments to dispatched scripts
  - Framework context: shows only `bump-version` command
  - Site context: shows all site development commands

**Configuration-Driven Version Bumping**:
- **bin/bump-version.js**: Generalized for both framework and site use cases
  - Removed hard-coded configuration
  - Context-aware config discovery: `bin/bump-version.conf` (framework) or `site/webapp/bump-version.conf` (site)
  - Shows helpful instructions if config file missing
  - Supports both `npx jpulse bump-version` and direct `node bin/bump-version.js` usage
- **bin/bump-version.conf**: NEW framework configuration file (151 lines)
  - Defines file patterns, update rules, and header patterns for framework versioning
  - JavaScript object format (consistent with app.conf style)
- **templates/webapp/bump-version.conf.tmpl**: NEW site template (78 lines)
  - Automatically copied during `npx jpulse configure` initial setup
  - Site-specific versioning configuration with placeholders
  - Includes comprehensive file patterns for typical jPulse sites

**Intuitive Update Workflow**:
- **bin/jpulse-update.js**: Enhanced with automatic package update
  - Single command for common case: `npx jpulse update` (updates to latest + syncs)
  - Version argument support: `npx jpulse update @jpulse-net/jpulse-framework@version` (beta/RC)
  - Automatically runs `npm update` or `npm install` before syncing files
  - Follows familiar npm pattern for edge cases
  - Eliminates two-step process for better developer experience

**Site Setup Integration**:
- **bin/configure.js**: Enhanced to copy version bumping template
  - Automatically creates `site/webapp/bump-version.conf` during initial site setup
  - Updated all command references to `npx jpulse <command>` format
  - Simplified site package.json (removed all `jpulse-*` npm scripts)

**Comprehensive Documentation Updates**:
- **docs/installation.md**: Updated with single-command update workflow
- **docs/getting-started.md**: Updated framework updates section with new command syntax
- **docs/deployment.md**: Simplified troubleshooting with new update command
- **docs/dev/design/W-085-npx-tools-strategy.md**: Complete strategy documentation (621 lines)
  - Design decisions, command structure, configuration file strategy
  - Implementation details, usage examples, migration guide
- **README.md**: Updated all command references to unified `npx jpulse` format
- **docs/README.md**: Updated Quick Start and all command references
- **templates/README.md**: Updated command references for site developers
- **templates/deploy/README.md**: Updated deployment command references
- **docs/genai-development.md**: Updated command references
- **docs/dev/publishing.md**: Updated command references
- **docs/dev/README.md**: Updated CLI tools description

**Files Modified**:
- bin/jpulse-framework.js (unified dispatcher, context-aware help)
- bin/jpulse-update.js (automatic package update, version argument support)
- bin/bump-version.js (configuration-driven, context-aware)
- bin/bump-version.conf (NEW - framework versioning config)
- bin/configure.js (template copying, command reference updates)
- package.json (single bin entry)
- templates/webapp/bump-version.conf.tmpl (NEW - site versioning template)
- docs/installation.md (single-command update workflow)
- docs/getting-started.md (updated command syntax)
- docs/deployment.md (simplified troubleshooting)
- docs/dev/work-items.md (W-085 deliverables)
- docs/dev/design/W-085-npx-tools-strategy.md (complete strategy doc)
- README.md (unified command references)
- docs/README.md (updated command references)
- templates/README.md (updated command references)
- templates/deploy/README.md (updated command references)
- docs/genai-development.md (updated command references)
- docs/dev/publishing.md (updated command references)
- docs/dev/README.md (updated CLI description)
- docs/CHANGELOG.md (v1.1.0 entry)

**Benefits**:
- ✅ Single entry point (`npx jpulse`) for all framework tools
- ✅ Intuitive command structure following "don't make me think" principle
- ✅ Configuration-driven version bumping (no hard-coded configs)
- ✅ Automatic package update in single command (no two-step process)
- ✅ Context-aware help and command availability
- ✅ Consistent command patterns across all tools
- ✅ Zero configuration for common use cases
- ✅ Better developer experience with shorter, memorable commands

**Developer Experience**:
- **Before**: `npm run jpulse-update` or `npx jpulse-framework jpulse-update` (inconsistent, verbose)
- **After**: `npx jpulse update` (intuitive, consistent)
- **Before**: Two-step update process (npm update + npx jpulse update)
- **After**: Single command (`npx jpulse update`) handles everything
- **Before**: Hard-coded version bumping config (not reusable)
- **After**: Configuration files for both framework and sites (reusable, customizable)

**Migration Notes**:
- Existing sites: Update `package.json` to remove `jpulse-*` npm scripts (optional, commands still work)
- Framework developers: Can use either `npx jpulse bump-version` or `node bin/bump-version.js`
- Site developers: `site/webapp/bump-version.conf` created automatically on initial setup via `npx jpulse configure`

________________________________________________
## v1.0.4, W-083, 2025-11-04

**Commit:** `W-083, v1.0.4: minor v1.0 enhancements & bug fixes`

**MINOR RELEASE ENHANCEMENTS & BUG FIXES**: Documentation publishing improvements, enhanced UI dialog widgets, comprehensive UI reference documentation, and security documentation.

**Objective**: Stabilize v1.0 release with minor enhancements and bug fixes for improved developer experience and documentation completeness.

**Documentation Publishing Fix**:
- **bin/jpulse-update.js**: Fixed `.jpulse-ignore` support - docs publishing now respects ignore patterns
  - Added `loadIgnorePatterns()` and `shouldIgnore()` functions (duplicated from markdown controller)
  - Modified `syncDirectory()` to accept `baseDir` and `ignorePatterns` parameters
  - Files/directories matching `.jpulse-ignore` patterns are now skipped during docs publishing
  - Ensures consistent behavior between markdown documentation serving and framework update process

**UI Dialog Widget Enhancements**:
- **jPulse.UI.successDialog()**: Added new success dialog with green header styling (#28a745)
  - Consistent API with `alertDialog()` and `infoDialog()`
  - Supports both `(message, title)` and `(message, options)` signatures
  - Integrated with i18n system (en/de translations)
- **jPulse.UI.alertDialog() & infoDialog()**: Enhanced to detect 2nd parameter type
  - String → treated as title: `dialog(message, 'Title')`
  - Object → treated as options: `dialog(message, {title: 'Title', width: 400})`
  - Backward compatible with existing code
- **Dialog Refactoring**: Unified `alertDialog/infoDialog/successDialog` to use `confirmDialog()` internally
  - Reduced code duplication by centralizing dialog logic
  - All simple dialogs now use `confirmDialog()` with appropriate defaults and styling
  - Improved z-index management for different dialog types
  - Enhanced `confirmDialog()` to accept `type` option for styling (alert/info/success/confirm)

**Comprehensive UI Reference Documentation**:
- **docs/jpulse-ui-reference.md**: Complete `jPulse.UI.*` widget reference documentation (NEW, 531 lines)
  - Toast Notifications: Complete API with examples
  - Dialog Widgets: `alertDialog`, `infoDialog`, `successDialog`, `confirmDialog` with full API details
  - Collapsible Components: Usage patterns and configuration
  - Accordion Component: Grouped sections with mutual exclusion
  - Tab Interface: Navigation and panel tabs
  - Source Code Display: Syntax-highlighted code blocks
  - All sections include parameters, return values, and code examples
- **docs/front-end-development.md**: Updated with abbreviated widget list and links to UI reference
  - Replaced detailed widget sections with overview and links to comprehensive reference
  - Fixed bug: `jPulse.collapsible.register()` → `jPulse.UI.collapsible.register()`
  - Improved discoverability with clear navigation to detailed documentation

**Security Documentation**:
- **docs/security-and-auth.md**: Comprehensive security and authentication documentation (NEW, 505 lines)
  - Authentication: Session management, password hashing, roles, login/logout flows
  - Authorization: Role-based access control, middleware patterns
  - Security Features: Session security, password policy, nginx headers, rate limiting, SSL/TLS, input validation
  - Deployment Security: Production deployment considerations
  - Security Gaps: Documented known gaps (CSRF, MFA, OAuth2/LDAP, CSP tightening) for future work
- **Security Documentation Links**: Added to multiple documentation files
  - `docs/README.md`: Added Security section with link
  - `docs/getting-started.md`: Added to Next Steps section
  - `docs/api-reference.md`: Added note in Authentication & Authorization section
  - `docs/deployment.md`: Added note in Security Considerations section

**Work Item Management**:
- **W-084 work item**: Created with security hardening to-dos for future enhancements
  - CSRF Protection, Password Policy Enforcement, Account Lockout
  - Security Audit Logging, Session Management UI, Security Headers Audit
  - Dependency Scanning, Security Monitoring, MFA/OAuth2/LDAP (planned as plugins)

**Other Enhancements**:
- **webapp/static/apple-touch-icon.png**: Updated from webapp/static/images/jpulse-logo/apple-touch-icon.png
- **webapp/view/jpulse-examples/ui-widgets.shtml**: Updated with new dialog signatures and `successDialog` examples
- **webapp/translations/en.conf & de.conf**: Added `successDialog` i18n translations (title, message, oKButton)

**Files Modified**:
- bin/jpulse-update.js (added .jpulse-ignore support)
- webapp/view/jpulse-common.js (dialog enhancements, successDialog addition)
- webapp/view/jpulse-common.css (successDialog styling)
- webapp/translations/en.conf (successDialog i18n)
- webapp/translations/de.conf (successDialog i18n)
- webapp/view/jpulse-examples/ui-widgets.shtml (updated examples)
- webapp/static/apple-touch-icon.png (updated icon)
- docs/jpulse-ui-reference.md (NEW - complete UI widget reference)
- docs/front-end-development.md (updated widget list, fixed collapsible reference)
- docs/security-and-auth.md (NEW - comprehensive security documentation)
- docs/README.md (added security doc link)
- docs/getting-started.md (added security doc link)
- docs/api-reference.md (added security doc link)
- docs/deployment.md (added security doc link)
- docs/dev/work-items.md (W-083 deliverables, W-084 creation)
- docs/CHANGELOG.md (v1.0.4 entry)

**Benefits**:
- ✅ Documentation publishing now respects `.jpulse-ignore` patterns consistently
- ✅ Enhanced UI dialog API with flexible signatures and new success dialog
- ✅ Comprehensive UI widget reference documentation for developers
- ✅ Complete security documentation covering authentication, authorization, and best practices
- ✅ Improved developer experience with better documentation organization
- ✅ Clear identification of security gaps for future hardening (W-084)

**Developer Experience**:
- More intuitive dialog API: `infoDialog('Message', 'Title')` or `infoDialog('Message', {title: 'Title', width: 400})`
- Complete UI widget reference in one place for easy lookup
- Comprehensive security guide for implementing secure applications
- Better documentation organization with clear navigation paths

________________________________________________
## v1.0.3, W-076, 2025-11-02

**Commit:** `W-076, v1.0.3: Fix Framework Update Process - Replace Broken Lifecycle Hooks with Working Wrapper Script`

**BUGFIX**: Fixed broken automatic framework update feature from v1.0.2. Replaced non-functional npm lifecycle hooks with reliable wrapper script approach for seamless framework updates.

**Objective**: Restore working framework update process by replacing the broken lifecycle hook approach from v1.0.2 with a reliable wrapper script that combines package update and file synchronization.

**Framework Update Process Fix**:
- **bin/configure.js**: Replaced non-functional `postupdate` hook with working `"update"` script
  - `"update"` script: `"npm update @jpulse-net/jpulse-framework && npm run jpulse-update"`
  - Combines package update and file sync in single command
  - Works reliably unlike lifecycle hooks
  - Follows "don't make me think" philosophy - single command does everything
- **bin/check-and-sync.js**: REMOVED (non-functional lifecycle hook approach)
- **bin/update.js**: REMOVED (superseded by npm script)
- Documentation updated to use `npm run update` instead of `npm update @jpulse-net/jpulse-framework`

**Root Cause Resolution**:
- v1.0.2 attempted automatic sync via npm lifecycle hooks (`postupdate`/`postinstall`)
- npm hooks only run for workspace-level operations (`npm install`), not package-specific operations (`npm install/update <package>`)
- This caused automatic sync to never execute for the intended use case
- v1.0.3 resolves this by using explicit npm script wrapper approach

**Documentation Updates**:
- **docs/installation.md**: Updated to use `npm run update`, removed references to automatic hooks
- **docs/getting-started.md**: Updated framework update instructions
- **docs/deployment.md**: Updated troubleshooting section

**Files Modified**:
- bin/configure.js (removed postupdate, added update script)
- docs/installation.md (updated update instructions)
- docs/getting-started.md (updated update instructions)
- docs/deployment.md (updated troubleshooting)
- docs/CHANGELOG.md (v1.0.3 entry)

**Files Removed**:
- bin/check-and-sync.js (non-functional lifecycle hook approach)
- bin/update.js (superseded by npm script)

**Benefits**:
- ✅ Framework update process now works reliably
- ✅ Single command `npm run update` updates package and syncs files
- ✅ Clear separation: `npm run update` (recommended) vs `npm run jpulse-update` (manual sync only)
- ✅ "Don't make me think" developer experience restored

**Developer Experience**:
- Simple workflow: Run `npm run update` to update framework and sync files
- No confusion: Explicit wrapper script makes update process transparent
- Reliable: Wrapper approach works consistently across all npm versions

________________________________________________
## v1.0.2, W-076, 2025-11-02

**Commit:** `W-076, v1.0.2: Framework Comparison Documentation, Automated GitHub Packages Registry Configuration, and Simplified Update Process`

**NOTE**: This release attempted to simplify the framework update process using npm lifecycle hooks, but the automatic sync feature did not work as intended. Please see v1.0.3 for the fix.

**DOCUMENTATION & DEVELOPER EXPERIENCE ENHANCEMENTS**: Framework comparison documentation, automated GitHub Packages registry configuration, and attempt to simplify update process with automatic file synchronization.

**Objective**: Provide framework comparison documentation, automate GitHub Packages registry configuration, and simplify the framework update process to a single command with automatic file synchronization.

**Framework Comparison Documentation**:
- **docs/framework-comparison.md**: Comprehensive comparison guide (562 lines)
  - Quick comparison matrix comparing jPulse with 8 major frameworks
  - Detailed comparisons with NestJS, LoopBack, Sails.js, Next.js/Nuxt, Django, Rails, Laravel, Express
  - Low-code platform comparisons (OutSystems, Mendix)
  - Key jPulse differentiators highlighted
  - Decision framework for choosing jPulse vs alternatives
  - Migration considerations and cost comparisons
  - Comprehensive analysis for enterprise decision-makers

**Automated GitHub Packages Registry Configuration**:
- **bin/configure.js**: Automated `.npmrc` creation for GitHub Packages
  - `createNpmrc()` function automatically creates `.npmrc` with `@jpulse-net:registry=https://npm.pkg.github.com`
  - Handles existing `.npmrc` files gracefully (checks for existing config, appends if needed)
  - Creates `.npmrc` for both new sites and existing sites (even when exiting configuration)
  - Eliminates manual `npm config set @jpulse-net:registry` steps
  - Follows "don't make me think" philosophy - zero manual configuration needed

**Simplified Update Process (Attempted)**:
- **bin/configure.js**: Added `postupdate` hook integration (later found to be non-functional)
  - Attempted to automatically sync framework files after `npm update @jpulse-net/jpulse-framework`
  - **Issue**: npm lifecycle hooks (`postinstall`/`postupdate`) only run for workspace-level `npm install`, not for specific package updates
  - This caused automatic sync to never execute for the intended use case
  - Fixed in v1.0.3 with wrapper script approach
- **bin/check-and-sync.js**: Created to detect framework version changes and trigger `jpulse-update`
  - Removed in v1.0.3 as lifecycle hook approach proved unreliable

**Documentation Updates**:
- **README.md**: Updated to v1.0.2 with framework comparison reference
- **docs/README.md**: Updated to v1.0.2, added framework-comparison.md to documentation guide
- **docs/CHANGELOG.md**: Complete v1.0.2 entry

**Known Issues**:
- Automatic framework file synchronization did not work as intended
- Lifecycle hooks did not trigger for package-specific update operations
- Users needed to manually run `npm run jpulse-update` after package updates

**Resolution in v1.0.3**:
- Replaced lifecycle hook approach with explicit `npm run update` wrapper script
- Wrapper script reliably combines package update and file sync
- Clear separation between `npm run update` (recommended) and `npm run jpulse-update` (manual sync only)

**Files Modified**:
- bin/configure.js (added createNpmrc() function, attempted postupdate hook integration)
- bin/check-and-sync.js (NEW - automatic framework sync detection, removed in v1.0.3)
- docs/framework-comparison.md (NEW - 562 lines)
- docs/deployment.md (updated troubleshooting)
- README.md (version and highlights updated)
- docs/README.md (version, highlights, and documentation guide updated)
- docs/CHANGELOG.md (v1.0.2 entry added)

**Benefits**:
- ✅ Comprehensive framework evaluation guide for decision-makers
- ✅ Zero manual registry configuration required
- ⚠️ Simplified update process (intended) - required fix in v1.0.3

________________________________________________
## v1.0.1, W-076, 2025-11-01

**Commit:** `W-076, v1.0.1: Framework Comparison Documentation and Automated GitHub Packages Registry Configuration`

**DOCUMENTATION & DEVELOPER EXPERIENCE ENHANCEMENTS**: Comprehensive framework comparison guide and automated GitHub Packages registry configuration eliminating manual setup steps for seamless package installation.

**Objective**: Provide framework comparison documentation to help organizations evaluate jPulse against alternatives, and automate GitHub Packages registry configuration to eliminate manual setup friction.

**Framework Comparison Documentation**:
- **docs/framework-comparison.md**: NEW comprehensive comparison guide (562 lines)
  - Quick comparison matrix comparing jPulse with 8 major frameworks
  - Detailed comparisons with NestJS, LoopBack, Sails.js, Next.js/Nuxt, Django, Rails, Laravel, Express
  - Low-code platform comparisons (OutSystems, Mendix)
  - Key jPulse differentiators highlighted
  - Decision framework for choosing jPulse vs alternatives
  - Migration considerations and cost comparisons
  - Comprehensive analysis for enterprise decision-makers

**Automated GitHub Packages Registry Configuration**:
- **bin/configure.js**: Automated `.npmrc` creation for GitHub Packages
  - `createNpmrc()` function automatically creates `.npmrc` with `@jpulse-net:registry=https://npm.pkg.github.com`
  - Handles existing `.npmrc` files gracefully (checks for existing config, appends if needed)
  - Creates `.npmrc` for both new sites and existing sites (even when exiting configuration)
  - Eliminates manual `npm config set @jpulse-net:registry` steps
  - Follows "don't make me think" philosophy - zero manual configuration needed
- Automatic `.npmrc` creation integrated into site setup flow
- Works for new site creation and site reconfiguration

**Documentation Updates**:
- **README.md**: Updated to v1.0.1 with framework comparison reference
- **docs/README.md**: Updated to v1.0.1, added framework-comparison.md to documentation guide
- **docs/CHANGELOG.md**: Complete v1.0.1 entry

**Benefits**:
- ✅ Comprehensive framework evaluation guide for decision-makers
- ✅ Zero manual registry configuration required
- ✅ Seamless package installation experience
- ✅ Enhanced developer onboarding
- ✅ Clear framework comparison for organizational decision-making

**Files Modified**:
- bin/configure.js (added createNpmrc() function and integration)
- docs/framework-comparison.md (NEW - 562 lines)
- README.md (version and highlights updated)
- docs/README.md (version, highlights, and documentation guide updated)
- docs/CHANGELOG.md (v1.0.1 entry added)

**Next Steps**:
- Framework comparison guide available for jpulse.net and other sites
- Automated registry configuration working for all new sites
- Enhanced developer experience eliminates manual setup steps

________________________________________________
## v1.0.0, W-076, 2025-11-01

**Commit:** `W-076, v1.0.0: Redis Infrastructure for a Scalable jPulse Framework`

**PRODUCTION MILESTONE - REDIS INFRASTRUCTURE FOR SCALABLE MULTI-INSTANCE DEPLOYMENTS**: Complete implementation of production-ready Redis infrastructure enabling scalable multi-instance and multi-server deployments with zero-configuration auto-discovery, Application Cluster Broadcasting, WebSocket real-time communication, aggregated health metrics, Redis-based session sharing, and enterprise-grade clustering capabilities.

**Objective**: Enable jPulse Framework to work with full functionality across multiple Node.js instances (PM2 cluster) on a single app server and across multiple app servers in a load-balanced configuration, providing seamless scaling without sacrificing features or developer experience.

**Key Achievements**:
- ✅ **Zero-Configuration Architecture**: Complete auto-discovery eliminates all manual route registration and controller initialization
- ✅ **Production-Ready Redis Infrastructure**: Comprehensive Redis support for sessions, broadcasting, WebSocket coordination, and health metrics
- ✅ **Enterprise Clustering**: Multi-instance and multi-server deployments with seamless coordination
- ✅ **Real-Time Communication**: Application Cluster Broadcasting and WebSocket support for collaborative applications
- ✅ **Enterprise Licensing**: BSL 1.1 with commercial licensing options
- ✅ **AI-Assisted Development**: Comprehensive Gen-AI guides for modern development workflows

**Core Redis Infrastructure**:
- **webapp/app.conf**: Comprehensive Redis configuration (single/cluster modes, connection prefixes/TTLs)
- **site/webapp/app.conf.tmpl**: Redis configuration overrides for site owners
- **webapp/utils/redis-manager.js**: Centralized Redis connection management with graceful fallback
  - Redis/Memory/MongoDB session store hierarchy
  - Centralized broadcast message handling with pattern-based channel matching
  - Channel schema validation (model:/view:/controller: prefixes required)
  - omitSelf flag support for preventing echo messages
  - MongoDB connection status caching
- **webapp/utils/bootstrap.js**: Integrated Redis initialization and session store configuration
- **webapp/app.js**: Simplified session middleware using bootstrap-provided session store
- **System Metadata**: Created appConfig.system as single source of truth (hostname, serverName, serverId, pm2Id, pid, instanceName, instanceId, docTypes)

**Zero-Configuration Auto-Discovery Architecture**:
- **webapp/utils/site-controller-registry.js**: Auto-discovers site controllers and API methods using regex pattern matching
  - Scans `site/webapp/controller/` on startup
  - Detects all `static async api*()` methods automatically
  - Infers HTTP method (GET/POST/PUT/DELETE) from method name
  - Registers Express routes at `/api/1/{controllerName}`
  - Calls `static async initialize()` if present
  - All internal methods prefixed with `_` to separate public/private API
- **webapp/controller/view.js**: Converted to static class pattern with automatic SPA detection
  - `static isSPA(namespace)` with caching for automatic SPA detection
  - Scans for Vue Router, history.pushState + popstate patterns
  - Dynamic route creation matching all SPA sub-paths
- **webapp/utils/bootstrap.js**: Centralized initialization in proper dependency order
  - Step 11: SiteControllerRegistry initialization
  - Step 12: ContextExtensions initialization
  - Step 13: viewRegistry creation for routes.js compatibility
  - Step 14: WebSocketController class availability
- **webapp/routes.js**: Eliminated all hardcoded controller imports and route registrations
  - Fixed static method context binding with arrow functions
  - Dynamic API route registration via SiteControllerRegistry
  - Automatic SPA route pattern generation

**Session Management**:
- **webapp/utils/redis-manager.js**: `configureSessionStore()` with Redis/Memory/MongoDB fallback hierarchy
- Global RedisManager availability for all controllers
- Changed `user.authenticated` to `user.isAuthenticated` in session and Handlebars context

**Broadcasting System**:
- **webapp/controller/broadcast.js**: REST API for cross-instance broadcasting with callback system
- **webapp/controller/view.js**: Config refresh broadcasting and self-registered callbacks
- **webapp/controller/config.js**: Integrated with view controller broadcast system
- **webapp/utils/redis-manager.js**: Centralized broadcast message handling with specificity-based channel matching
- **Channel Schema**: Strict validation requiring `model:`, `view:`, `controller:` prefixes
- **omitSelf Support**: Default `true` for controller/model channels, `false` for view channels
- **webapp/translations/en.conf + de.conf**: Broadcast-specific i18n keys

**WebSocket Infrastructure**:
- **webapp/controller/appCluster.js**: NEW WebSocket-to-Redis bridge for real-time client sync
- **webapp/controller/websocket.js**: Migrated endpoints from `/ws/` to `/api/1/ws/` for API consistency
- **webapp/controller/websocket.js**: Redis-based cross-instance WebSocket broadcasting (HTTP fallbacks removed)
- **webapp/view/admin/websocket-test.shtml**: Updated for new endpoint structure
- **webapp/view/admin/websocket-status.shtml**: Updated for new endpoint structure
- **site/webapp/controller/helloWebsocket.js**: Updated namespace registration for new endpoints

**Health Metrics Clustering**:
- **webapp/controller/health.js**: Redis-based health metrics aggregation across instances
  - Automatic instance discovery with 30s broadcast + 90s TTL
  - Graceful shutdown broadcasting (removes instances immediately from cluster metrics)
  - omitSelf: true prevents duplicate local instance entries in metrics
  - Cache system data, shared among pm2 instances and redis
  - Request/error tracking with 1-minute rolling window (trackRequest(), trackError())
  - Enhanced instance data: version, release, environment, database status, CPU, memory%, requests/min, errors/min, error rate
- Enhanced `/api/1/health/metrics` endpoint with cluster-wide statistics
- **webapp/controller/log.js**: Integrated automatic request/error tracking for health metrics
- **webapp/utils/bootstrap.js**: Registered HealthController globally for LogController access
- **webapp/view/admin/system-status.shtml**: Enhanced Instance Details display with all new metrics
- **webapp/app.js**: Graceful shutdown calls HealthController.shutdown() to broadcast removal

**Client-Side Enhancements**:
- **webapp/view/jpulse-common.js**: Configurable WebSocket UUID storage (session/local/memory)
- **webapp/view/jpulse-common.js**: jPulse.appCluster API for instance info and broadcasting
- **webapp/view/jpulse-common.js**: jPulse.appCluster.fetch() wrapper for automatic UUID injection in API calls
- **site/webapp/view/hello-websocket/templates/code-examples.tmpl**: Comprehensive WebSocket documentation with UUID storage

**Example Applications**:
- `/hello-app-cluster/index.shtml` - Overview
- `/hello-app-cluster/notifications.shtml` - App showcasing client-side broadcasting pattern
- `/hello-app-cluster/collaborative-todo.shtml` - To-do app showcasing server-side (full MVC) broadcasting pattern
- **site/webapp/controller/helloClusterTodo.js**: Refactored to use HelloTodoModel, adhering to MVC
- `/hello-app-cluster/code-examples.shtml` - Updated with accurate, final code examples for both patterns
- `/hello-app-cluster/architecture.shtml` - Updated with accurate architecture diagrams and component roles

**UI/UX Improvements**:
- **webapp/view/admin/logs.shtml**: Better i18n without concatenating i18n strings (Japanese language support)
- **site/webapp/view/hello-websocket/templates/code-examples.tmpl**: Escaped HTML in pre blocks for proper rendering
- **site/webapp/view/hello-todo/todo-app.shtml**: Replaced "loading..." message with spinner icon (eliminates page reload flicker)
- **site/webapp/view/hello-todo/code-examples.shtml**: Escaped HTML in pre blocks for proper rendering
- **webapp/view/user/profile.shtml**: Fixed async loading race condition for language/theme dropdowns

**Public Demo Access Configuration**:
- **webapp/controller/auth.js**: Added `_public` virtual role support in `isAuthorized()`
  - `_public` role allows unauthenticated access when configured
  - Empty `requiredRoles` array means open to all
  - Supports mixed access (e.g., `['_public', 'admin']` for public OR admin)
- **webapp/controller/health.js**: Role-based access control for health endpoints
  - `appConfig.controller.health.requiredRoles.status`: Controls `/api/1/health/status` access
  - `appConfig.controller.health.requiredRoles.metrics`: Controls `/api/1/health/metrics` access
  - Default: admin/root required, empty array = public, `_public` = unauthenticated only
- **webapp/controller/health.js**: Data sanitization for non-admin users
  - Removes sensitive infrastructure data (hostnames, IPs, PIDs, database names)
  - Sanitizes processInfo, database connection details, server identifiers
  - Preserves demo functionality while protecting infrastructure details
- **site/webapp/view/jpulse-admin-demo/**: Public demo pages cloned from admin
  - `system-status.shtml` - Cluster-wide system monitoring (public access)
  - `websocket-status.shtml` - WebSocket namespace monitoring (public access)
  - `websocket-test.shtml` - WebSocket testing tool (public access)

**Bug Fixes**:
- **webapp/controller/health.js**: Fixed duplicate instance counting in PM2 cluster mode
  - `_getCurrentInstanceHealthData()` now returns only current instance data (totalInstances: 1)
  - Removed aggregate PM2 process counting from individual broadcasts
  - Aggregation now happens correctly at receiver (`_buildClusterStatistics`)
- **webapp/controller/health.js**: Corrected broadcast channel naming to use `instanceId` (serverId:pm2Id:pid)
- **webapp/controller/health.js**: Added MongoDB admin auth fallback for non-privileged deployments
- **webapp/app.js**: Simplified system metadata initialization (removed unnecessary function wrapper)
- **webapp/app.js**: Fixed early return bug preventing system metadata initialization
  - Removed early return after config generation (line 70)
  - Ensures instanceId is always populated for PM2 instance 0
- **webapp/controller/health.js**: Fixed PM2 uptime calculation bug
  - Corrected `_getPM2Status()` to use `pm2_env.pm_uptime` correctly (milliseconds timestamp)
  - Fixed `_buildServersArray()` to reuse calculated uptime instead of recalculating
  - Uptime now correctly shows seconds since last restart, not 55 years
- **webapp/view/admin/logs.shtml**: Fixed filter preset buttons
  - Changed event listener selector from `.jp-btn-secondary` to `[data-preset]`
  - Preset buttons (Today, Yesterday, etc.) now work correctly
  - `setPresetActive()` also updated to use `[data-preset]` selector

**Architecture Improvements**:
- Established `global.appConfig.system.*` as single source of truth for system metadata
- Created permanent memory: "jPulse Framework: System Metadata Single Source of Truth"
- All code now references `appConfig.system` directly without reconstruction or duplication
- All health metrics now accurate in PM2 cluster deployments
- Added generic `setHeader` in `app.conf` and `app.js` to set Content-Security-Policy and other HTTP headers
- **bin/configure.js**: Clarified logging configuration options for PM2
- Documented PM2 logging modes (internal `/dev/null` vs file-based)
- **bin/mongodb-setup.sh**: Added `clusterMonitor` role for jpapp user (new installations)

**Template Configuration Structure Alignment**:
- **site/webapp/view/jpulse-common.js.tmpl** (formerly site-common.js.tmpl): Fixed `init()` to use Handlebars `{{app.site.name}}` and `{{app.site.version}}` for server-side expansion
  - Corrected misconception that `window.appConfig` is available in view templates (appConfig is server-side only)
  - Templates (`.tmpl` files) are processed by `ViewController.load()` which expands Handlebars before JavaScript reaches browser
- **templates/webapp/app.conf.dev.tmpl**: Structure aligned with `webapp/app.conf` (app.site.name/shortName nested structure)
- **templates/webapp/app.conf.prod.tmpl**: Structure aligned with `webapp/app.conf` (app.site.name/shortName nested structure)
  - Note: Template variables (%SITE_NAME%, etc.) remain unchanged - only structure was modified to match framework defaults

**Page Title Fix**:
- Fixed broken `{{app.shortName}}` to `{{app.site.shortName}}` in `<title>` tag of all pages

**Common Styles**:
- Tweaked `jp-*` styles for more consistent look, and a bit more condensed look
- **webapp/view/jpulse-common.css**: Unified and simplified `jp-card` with headings and sub-headings
  - Created new `.jp-card-dialog-heading` class for explicit opt-in dialog-style headers
  - Created `.jp-card-subheading` class for subheadings positioned to the right of dialog headings
- Fixed all `.html` pages and `.tmpl` files

**Package Dependencies**:
- **package.json**: Added `connect-redis` and `ioredis` for Redis session management

**Architecture Simplification**:
- Removed complex HTTP fallback code from WebSocket controller
- Simplified to Redis-only approach for multi-instance deployments
- Updated documentation to clarify Redis requirements

**Documentation**:
- **docs/application-cluster.md**: NEW comprehensive guide for App Cluster Broadcasting
  - Quick decision tree (WebSocket vs App Cluster)
  - Comparison table with examples
  - Client-side and server-side API reference
  - Common patterns (collaborative editing, notifications, real-time dashboards)
  - Migration guide and troubleshooting
- **docs/websockets.md**: Added App Cluster reference blurb at top
- **docs/mpa-vs-spa.md**: NEW "Real-Time Multi-User Communication" section with decision table
- **docs/handlebars.md**: Enhanced with special context variables table, nested blocks, error handling
- **docs/template-reference.md**: Streamlined Handlebars section, added reference to `handlebars.md`
- **docs/README.md**: Added high-level descriptions of App Cluster and WebSocket features
- **README.md**: Added "Real-Time Multi-User Communication" to Key Features
- **README.md**: Added Redis and Health Metrics to Deployment Requirements
- **docs/genai-development.md**: NEW comprehensive guide for site developers using Gen-AI assistants
  - Complete guide for "vibe coding" with jPulse Framework
  - Covers all major AI tools (Cursor, Cline, Copilot, Windsurf)
  - Initial setup and configuration guidance
  - Effective prompting strategies and architecture-aware development
  - Building common features with AI assistance
  - Testing, debugging, and code quality practices
  - Common pitfalls and solutions
  - Example AI development sessions with conversation flows
  - Checklists for AI-assisted development
- **docs/genai-instructions.md**: NEW machine-readable instructions for AI coding agents
  - Critical framework patterns and conventions (Site Override System, API-First, Client-Side Heavy, Auto-Discovery)
  - CSS and JavaScript conventions (`jp-*` vs `site-*` vs `local-*` prefixes)
  - Framework vs Site file distinctions
  - Reference implementations pointing to living code examples
  - Implementation guidance for controllers, views, models
  - Code quality checklist and security considerations
  - Response guidelines for AI assistants
  - Philosophy: document stays fresh, AI generates current code
- **docs/README.md**: Added "AI-Assisted Development" section highlighting Gen-AI benefits
- **docs/getting-started.md**: Added Gen-AI guide references in Prerequisites and Next Steps
- **docs/site-customization.md**: Added Gen-AI guide reference in introduction
- **docs/front-end-development.md**: Added Gen-AI guide reference after live examples
- **docs/api-reference.md**: Added Gen-AI guide reference after live examples

**License Migration to BSL 1.1**:
- Migrate from AGPL 3 to Business Source License 1.1
  - Change Date: 2030-01-01 (automatic conversion to AGPL v3.0)
  - Commercial licensing contact: team@jpulse.net
- **docs/license.md**: Comprehensive licensing documentation
  - BSL 1.1 explanation and use cases
  - Free vs. commercial license guidance
  - FAQ section covering common scenarios
  - License conversion details and future dual licensing path
- **Source File Headers**: Standardized license format across all source files
  - Format: "BSL 1.1 -- see LICENSE file; for commercial use: team@jpulse.net"
  - Updated 182 files with new header format
- **package.json**: Updated package metadata
  - Package name: `@jpulse-net/jpulse-framework`
  - Repository: github.com/jpulse-net/jpulse-framework
  - License: BSL-1.1
- **README.md**: Streamlined licensing section
  - Quick reference for development vs. production use
  - Link to detailed `docs/license.md` documentation

**Repository Migration**:
- Migrated from github.com/peterthoeny/jpulse-framework to github.com/jpulse-net/jpulse-framework
- All branches pushed (main, vuejs-trial)
- All 52 version tags migrated
- Old repository archived
- Updated all repository references in codebase (bin scripts, templates, tests)
- **Documentation**:
  - **docs/dev/design/W-052-business-dual-licensing-agpl-and-commercial.md**: Added BSL 1.1 strategy section with rationale
  - Updated all documentation with new repository URLs

**Files Modified**: Extensive changes across 100+ files including controllers, utilities, views, documentation, configuration templates, and package metadata.

**Test Coverage**: All existing tests updated and passing. Comprehensive test coverage maintained for all new features.

**Benefits**:
- ✅ Production-ready multi-instance and multi-server deployments
- ✅ Zero configuration for controllers and API routes
- ✅ Seamless Redis-based coordination across instances
- ✅ Real-time communication for collaborative applications
- ✅ Enterprise-grade licensing with commercial options
- ✅ Comprehensive AI-assisted development guidance
- ✅ Complete developer transparency via startup logs
- ✅ "Don't make me think" developer experience

**Next Steps**:
- Community feedback integration
- Performance optimization under high load
- Additional deployment automation enhancements

________________________________________________
## v1.0.0-rc.2, W-076, 2025-10-27

**Commit:** `W-076, v1.0.0-rc.2: Zero-Configuration Auto-Discovery Architecture`

**ZERO-CONFIGURATION AUTO-DISCOVERY ARCHITECTURE**: Complete implementation of automatic controller registration, API endpoint discovery, and SPA routing detection, eliminating all manual route configuration and controller initialization while maintaining full flexibility and control.

**Objective**: Achieve true "zero configuration" architecture where developers simply create files following naming conventions, and the framework automatically discovers, registers, and initializes all components with comprehensive logging for transparency.

**Architecture Improvements**:
- **SiteControllerRegistry**: Auto-discovers site controllers and API methods using regex pattern matching
  - Scans `site/webapp/controller/` on startup
  - Detects all `static async api*()` methods automatically
  - Infers HTTP method (GET/POST/PUT/DELETE) from method name
  - Registers Express routes at `/api/1/{controllerName}`
  - Calls `static async initialize()` if present
  - Prefixed internal methods with `_` to separate public/private API
- **ViewController Static Class**: Converted to static class pattern for consistency
  - Moved `_buildViewRegistry()` from app.js to ViewController
  - Added `static isSPA(namespace)` with caching for automatic SPA detection
  - Implemented SPA sub-route detection in `load()` method
  - Scans for Vue Router, history.pushState + popstate patterns
  - Dynamic route creation matching all SPA sub-paths
- **Bootstrap Integration**: Centralized initialization in proper dependency order
  - Step 11: SiteControllerRegistry initialization
  - Step 12: ContextExtensions initialization
  - Step 13: viewRegistry creation for routes.js compatibility
  - Step 14: WebSocketController class availability
- **Routes Simplification**: Eliminated all hardcoded controller imports and route registrations
  - Fixed static method context binding with arrow functions
  - Dynamic API route registration via SiteControllerRegistry
  - Automatic SPA route pattern generation

**Auto-Discovery Features**:
- **API Method Detection**: Regex `/\bstatic\s+(?:async\s+)?(api(?:[A-Z]\w*)?)\s*\(/g` finds all API methods
- **HTTP Method Inference**:
  - `api` → GET
  - `apiCreate` → POST
  - `apiUpdate` → PUT
  - `apiDelete` → DELETE
  - `apiToggle` → PUT with `:id/toggle`
  - `apiGet*` → GET with optional `:id`
  - Others → GET with path suffix
- **SPA Detection Patterns**:
  - `vue-router.min.js` or `vue-router.js` imports
  - `VueRouter.createRouter()` calls
  - `history.pushState()` + `popstate` event handlers
- **View Registry**:  Scans both `site/webapp/view/` and `webapp/view/`
  - Site views take precedence (checked first)
  - Regex pattern `/^/(namespace1|namespace2|...)(\/.*)?$/` matches all sub-routes
  - Cached detection results for performance

**Documentation Enhancements**:
- **docs/api-reference.md**: NEW "Automatic API Registration (W-014)" section
  - Complete auto-discovery explanation
  - Naming conventions with examples
  - HTTP method inference rules table
  - Full ProductController example with 6 endpoints
  - Verification logs and best practices
- **docs/getting-started.md**: Updated Step 4 with auto-discovery patterns
  - Static class controller examples
  - Auto-registered API endpoints
  - Server log verification examples
- **docs/mpa-vs-spa.md**: NEW "SPA Page Reload Support (W-014)" section
  - Auto-detection mechanism explained
  - Complete Vue Router SPA example
  - Manual detection patterns
  - Verification guide
- **README.md**: Enhanced "Zero Configuration" feature description

**Files Modified**:
- webapp/utils/bootstrap.js (integrated SiteControllerRegistry, ContextExtensions, viewRegistry, WebSocketController)
- webapp/utils/site-controller-registry.js (renamed from site-registry.js, major refactor)
  - Dynamic API method detection
  - Automatic HTTP method inference
  - Controller initialize() discovery and execution
  - All internal methods prefixed with `_`
- webapp/controller/view.js (converted to static class)
  - Moved _buildViewRegistry() from app.js
  - Added static isSPA(namespace) with caching
  - Fixed siteViewPath construction to include site views
  - Updated viewRouteRE regex from `(/|$)` to `(/.*)?$` for SPA sub-routes
  - Removed redundant W-049 documentation fallback code
- webapp/routes.js (fixed static method context binding)
  - Wrapped ViewController.load in arrow functions
  - All 5 route patterns updated for context preservation
- webapp/app.js (removed all hardcoded initialization)
  - Removed HelloWebsocketController.initialize() call
  - Removed duplicate ViewController initialization
  - Simplified to call bootstrap() only
- docs/api-reference.md (233 new lines documenting auto-registration)
- docs/getting-started.md (updated controller examples)
- docs/mpa-vs-spa.md (82 new lines on SPA auto-detection)
- README.md (enhanced zero-configuration description)

**Test Files**:
- webapp/tests/unit/utils/site-controller-registry.test.js (updated for new API structure)

**Benefits**:
- ✅ Zero route registration required
- ✅ Zero controller imports in routes.js
- ✅ Zero SPA configuration needed
- ✅ Automatic WebSocket initialization via controller.initialize()
- ✅ Complete transparency via startup logs
- ✅ Maintains full flexibility and control
- ✅ "Don't make me think" developer experience

**Developer Experience**:
```javascript
// Create site/webapp/controller/product.js
export default class ProductController {
    static async initialize() { /* setup */ }
    static async api(req, res) { /* GET /api/1/product */ }
    static async apiCreate(req, res) { /* POST /api/1/product */ }
    static async apiUpdate(req, res) { /* PUT /api/1/product/:id */ }
}
// That's it! Framework auto-discovers and registers everything.
```

**Startup Logs**:
```
- info  site-controller-registry  Initialized controller: product
- info  site-controller-registry  Discovered 1 controller(s), 1 initialized, 3 API method(s)
- info  site-controller-registry  Registered: GET /api/1/product → product.api
- info  site-controller-registry  Registered: POST /api/1/product → product.apiCreate
- info  site-controller-registry  Registered: PUT /api/1/product/:id → product.apiUpdate
- info  routes  Auto-registered 3 site API endpoints
```

**Next Steps for v1.0.0 Final**:
- Production testing with auto-discovered controllers
- Performance validation under load
- Final documentation polish

________________________________________________
## v1.0.0-rc.1, W-076, 2025-10-22

**Commit:** `W-076, v1.0.0-rc.1: Production-Ready WebSocket and Redis Integration`

**PRODUCTION-READY WEBSOCKET AND REDIS INTEGRATION**: Complete implementation of WebSocket real-time communication and Redis-backed application cluster broadcasting system with centralized message routing, health metrics monitoring, and comprehensive documentation.

**Objective**: Provide production-ready real-time communication capabilities for multi-user, multi-instance, and multi-server deployments with Redis pub/sub for cross-instance messaging, WebSocket for bi-directional communication, and Application Cluster Broadcasting for simplified state synchronization.

**Key Features**:
- **Application Cluster Broadcasting**: Simplified pub/sub system for state synchronization across users and servers
- **WebSocket Real-Time Communication**: Bi-directional communication with custom namespace support
- **Redis Pub/Sub Integration**: Cross-instance and cross-server message routing via Redis
- **Centralized Message Routing**: Single Redis listener with pattern-based message dispatching
- **Channel Schema Validation**: Strict `model:`, `view:`, `controller:` prefix enforcement
- **omitSelf Support**: Prevent clients from receiving their own broadcast messages
- **Health Metrics Monitoring**: Real-time instance health tracking with graceful shutdown
- **Request/Error Tracking**: 1-minute rolling window metrics per instance
- **Auto-UUID Injection**: Client-side UUID management via `jPulse.appCluster.fetch()`

**Application Cluster Broadcasting**:
- **Client API**: `jPulse.appCluster.publish()`, `subscribe()`, `unsubscribe()`, `fetch()`
- **Server API**: `RedisManager.broadcastMessage()`, `registerBroadcastCallback()`
- **Channel Naming**: `(model|view|controller):{component}:{domain}:{action}`
- **Pattern Matching**: Specificity-based routing (longest match wins)
- **omitSelf Defaults**: `true` for controller/model channels, `false` for view channels

**WebSocket Communication**:
- **Client API**: `jPulse.ws.connect()`, `send()`, `disconnect()`, `onMessage()`
- **Server API**: `WebSocketController.registerNamespace()`, `broadcast()`, `getConnections()`
- **Namespace Support**: Custom WebSocket namespaces per feature
- **Redis Distribution**: Cross-instance message routing for multi-server deployments

**Health Metrics System**:
- **Endpoint**: `/api/1/health/metrics` - Real-time instance health data
- **Instance Data**: CPU, memory, uptime, version, environment, database status
- **Request Metrics**: Requests/min, errors/min, error rate (1-minute window)
- **Graceful Shutdown**: Redis broadcast for immediate cluster cleanup
- **UI Dashboard**: `/admin/system-status` - Visual monitoring interface

**Redis Configuration**:
- **Single Mode**: One Redis server for development and single-server production
- **Cluster Mode**: Redis Cluster for high-availability production deployments
- **Template Configuration**: Redis settings in `app.conf.dev.tmpl` and `app.conf.prod.tmpl`
- **Interactive Setup**: Redis prompts in `bin/configure.js`
- **Auto-Installation**: Redis service installation in `bin/jpulse-install.sh`

**Broadcasting System Enhancements**:
- **Centralized Listener**: Single `bc:*` pattern subscriber in RedisManager
- **Callback Registry**: Map of channel patterns to callback functions
- **Specificity Matching**: Prioritizes longer, more specific channel patterns
- **omitSelf Filtering**: Server-side filtering based on `sourceInstanceId`
- **Direct DOM Updates**: Client-side race condition prevention

**LogController Integration**:
- **Automatic Tracking**: `HealthController.trackRequest()` and `trackError()` integrated into `LogController`
- **Scope Filtering**: Excludes `health.*` scopes from tracking to prevent recursion
- **Global Registration**: `HealthController` registered to `global` in bootstrap

**Documentation**:
- **docs/application-cluster.md**: Comprehensive App Cluster Broadcasting guide
- **docs/websockets.md**: WebSocket Real-Time Communication reference (enhanced)
- **docs/mpa-vs-spa.md**: Real-Time Multi-User Communication section (NEW)
- **docs/handlebars.md**: Enhanced with tables, nested blocks, error handling
- **docs/template-reference.md**: Streamlined with reference to handlebars.md
- **docs/README.md**: High-level overview of App Cluster & WebSocket features
- **README.md**: Real-Time Communication overview and Redis requirements

**Configuration Templates**:
- **templates/webapp/app.conf.dev.tmpl**: Redis single mode configuration
- **templates/webapp/app.conf.prod.tmpl**: Redis single/cluster mode configuration
- **bin/config-registry.js**: Interactive Redis configuration prompts
- **bin/jpulse-install.sh**: Redis service installation and startup

**Files Modified**:
- package.json (version bump to 1.0.0-rc.1)
- webapp/app.conf (version bump to 1.0.0-rc.1)
- webapp/utils/redis-manager.js (centralized routing, omitSelf support)
- webapp/controller/health.js (graceful shutdown, metrics tracking, omitSelf)
- webapp/controller/log.js (HealthController integration)
- webapp/utils/bootstrap.js (global HealthController registration)
- webapp/app.js (graceful shutdown integration)
- webapp/view/jpulse-common.js (jPulse.appCluster.fetch() wrapper)
- webapp/view/admin/system-status.shtml (enhanced instance details)
- templates/webapp/app.conf.dev.tmpl (Redis configuration)
- templates/webapp/app.conf.prod.tmpl (Redis configuration)
- bin/config-registry.js (Redis prompts)
- bin/jpulse-install.sh (Redis installation)
- docs/application-cluster.md (NEW comprehensive guide)
- docs/websockets.md (App Cluster reference)
- docs/mpa-vs-spa.md (Real-Time Communication section)
- docs/handlebars.md (enhanced)
- docs/template-reference.md (streamlined)
- docs/README.md (Real-Time features)
- README.md (Real-Time overview, Redis requirements)

**Test Files**:
- webapp/tests/unit/utils/redis-config.test.js (fixed instanceId tests)

**Bug Fixes**:
- Fixed duplicate message issues (5x messages per broadcast)
- Fixed inter-app communication (8080 ↔ 8086 messaging)
- Fixed client-side race conditions in collaborative apps
- Fixed localStorage UUID sharing across tabs (now per-WebSocket)
- Fixed health metrics showing duplicate local instance
- Fixed system-status.shtml showing "undefined" values
- Fixed CPU reporting (PM2 only, null for non-PM2)
- Fixed Requests/min tracking (global HealthController registration)

**Breaking Changes**:
- Redis is now required for multi-instance/multi-server deployments
- Channel naming must follow strict `model:`, `view:`, or `controller:` prefix schema
- `RedisManager.subscribeBroadcast()` removed (use `registerBroadcastCallback()`)
- `configureSelfMessageBehavior()` removed (use `omitSelf` option in callbacks)

**Migration Guide**:
- Update `site/webapp/app.conf` with Redis configuration
- Update broadcast channels to follow new naming schema
- Replace `subscribeBroadcast()` calls with `registerBroadcastCallback()`
- Use `omitSelf` option instead of `configureSelfMessageBehavior()`

**Deployment Requirements**:
- Redis 6.0+ (single or cluster mode)
- MongoDB 6.0+
- Node.js 18 LTS
- PM2 (for production)

**Next Steps for v1.0.0 Final**:
- RC testing in production-like environments
- Performance benchmarking under load
- Final documentation review and polish

________________________________________________
## v0.9.7, W-079, 2025-10-12

**Commit:** `W-079, v0.9.7: Centralized Cache Management with Smart Invalidation`

**CENTRALIZED CACHE MANAGEMENT WITH SMART INVALIDATION**: Complete cache invalidation strategy implementation with centralized CacheManager utility for file-based caching across view controller, i18n utility, and markdown controller, eliminating the need for app restarts when template, translation, or documentation files change.

**Objective**: Provide automated cache invalidation for .shtml, .tmpl, .css, .js, and i18n .conf files that works across multi-node and multi-app server instances, with configurable performance vs freshness priority and development-friendly API endpoints.

**Key Features**:
- **Centralized CacheManager**: Single utility managing all file-based caches with consistent API
- **Smart Periodic Refresh**: Configurable intervals (minutes) with timestamp-based change detection
- **Synchronous File Access**: Zero filesystem access on cache hits for optimal performance
- **"Does Not Exist" Caching**: Prevents repeated filesystem checks for missing files
- **Cache API Endpoints**: Manual refresh and statistics endpoints for development
- **Graceful Shutdown**: Proper timer cleanup for production and test environments
- **Test Environment Compatibility**: Automatic cache disabling in test mode to prevent hanging

**Cache Integration**:
- **View Controller**: Template and include file caching with site override support
- **i18n Utility**: Translation file caching with multi-language support
- **Markdown Controller**: Documentation file caching with timestamp tracking
- **Configuration**: Per-cache-type refresh intervals via app.conf

**API Endpoints**:
- **`/api/1/cache/refresh/all`**: Refresh all registered caches
- **`/api/1/cache/refresh/view`**: Refresh view controller caches
- **`/api/1/cache/refresh/i18n`**: Refresh translation caches
- **`/api/1/cache/refresh/markdown`**: Refresh markdown caches
- **`/api/1/cache/stats`**: Cache statistics and configuration

**Performance Benefits**:
- **Zero Filesystem Access**: Cache hits require no disk I/O operations
- **Smart Refresh**: Only re-reads files when timestamps change
- **Background Processing**: Periodic refresh runs independently of user requests
- **Configurable Intervals**: Balance between performance and freshness per cache type

**Implementation Details**:
- **webapp/utils/cache-manager.js**: Centralized cache management utility
- **webapp/controller/cache.js**: Cache API endpoints with role-based access
- **webapp/app.conf**: Cache configuration with 10-minute default refresh intervals
- **Graceful Shutdown**: Proper timer cleanup in webapp/app.js
- **Test Environment**: Automatic cache disabling and cleanup in test setup

**Files Modified**:
- webapp/utils/cache-manager.js (NEW)
- webapp/controller/cache.js (NEW)
- webapp/controller/view.js (cache integration)
- webapp/controller/markdown.js (cache integration)
- webapp/utils/i18n.js (cache integration)
- webapp/app.js (graceful shutdown)
- webapp/app.conf (cache configuration)
- webapp/tests/setup/global-teardown.js (cache cleanup)
- webapp/tests/setup/env-setup.js (test environment)
- webapp/tests/integration/cache-api.test.js (API tests)

________________________________________________
## v0.9.6, W-078, 2025-10-11

**Commit:** `W-078, v0.9.6: Health & Metrics API with System Status Dashboard`

**HEALTH & METRICS API WITH SYSTEM STATUS DASHBOARD**: Complete health monitoring infrastructure with REST API endpoints for load balancer integration, comprehensive admin dashboard with auto-refresh capabilities, and multi-instance metrics design for future Redis integration.

**Objective**: Provide production-ready health and metrics endpoints for load balancer health checks and system monitoring, with a human-readable admin dashboard for site administrators to monitor system status, PM2 processes, WebSocket activity, and system resources.

**Key Features**:
- **Health & Metrics API**: `/api/1/health/status` for load balancer health checks and `/api/1/health/metrics` for detailed system monitoring
- **Admin Status Dashboard**: Comprehensive `/admin/system-status.shtml` with auto-refresh and window focus detection
- **Role-Based Access**: Basic metrics for guests/regular users, detailed metrics for admin users
- **PM2 Integration**: Process monitoring with status, memory, CPU, and restart tracking
- **Multi-Instance Design**: API structure prepared for Redis-based metrics aggregation across multiple servers
- **Smart Refresh**: Configurable auto-refresh with background pause when window loses focus

**API Endpoints**:
- **`/api/1/health/status`**: Basic health status for load balancer health checks with configurable logging
- **`/api/1/health/metrics`**: Comprehensive system metrics with role-based access control
  - **Guest/Regular**: Basic status (version, uptime, memory, database connectivity)
  - **Admin**: Full metrics (CPU, load average, PM2 processes, WebSocket stats, system info)

**Admin Dashboard Features**:
- **Auto-Refresh**: Configurable refresh interval with smart pause when window loses focus
- **System Status**: jPulse version, release, environment, uptime tracking
- **System Resources**: Platform, CPU count, memory usage, load average, hostname
- **Database Status**: Connection status and database name
- **WebSocket Metrics**: Total connections, messages, namespaces with activity status
- **PM2 Process Monitoring**: Process status, memory, CPU, restarts with detailed table view
- **Smart UX**: Loading spinners, error handling, responsive design with colored status indicators

**Framework Enhancements**:
- **`jPulse.UI.windowFocus`**: New utility for detecting browser tab focus/blur events with callback registration
- **Enhanced CSS Framework**: Moved status-related styles from `local-*` to `jp-*` classes for reusability
- **Fixed Navigation**: Site navigation pulldown now uses `position: fixed` to remain visible on scroll
- **AppConfig Restructure**: Split `appConfig.app` into `appConfig.app.jPulse` (framework) and `appConfig.app.site` (site-specific)

**Multi-Instance Metrics Design**:
- **API Structure**: Prepared for Redis-based aggregation with `statistics`, `servers[]`, and `instances[]` hierarchy
- **Server-Level Data**: System info (CPU, memory, load) and MongoDB server status at server level
- **Instance-Level Data**: Application data (version, environment, database config, PM2 status) at instance level
- **WebSocket Data**: Split between cluster-wide statistics and instance-specific details
- **MongoDB Integration**: Placeholder for MongoDB server status monitoring

**Configuration & Logging**:
- **Health Logging Control**: `appConfig.controller.health.omitStatusLogs` to reduce log noise
- **Auto-Refresh Settings**: `appConfig.view.admin.systemStatus.refreshInterval` and `refreshInBackground`
- **Consistent Logging**: Always log `/api/1/health/metrics` requests, configurable for `/api/1/health/status`

**Testing & Quality**:
- **Unit Tests**: Comprehensive testing of utility functions (`_formatUptime`, `_extractServerIdFromHostname`, etc.)
- **Integration Tests**: API structure validation and configuration testing
- **All Tests Passing**: Maintained 100% test pass rate with enhanced coverage

**UI & UX Improvements**:
- **Professional Styling**: Consistent `jp-*` framework classes with colored status indicators
- **Responsive Design**: Mobile-friendly layout with proper spacing and typography
- **Error Handling**: Graceful degradation when PM2 or other services are unavailable
- **Loading States**: Clear feedback during data fetching with spinner animations

________________________________________________
## v0.9.5, W-040, 2025-10-10

**Commit:** `W-040, v0.9.5: Admin Logs Search & Analysis Interface`

**ADMIN LOGS SEARCH & ANALYSIS INTERFACE**: Complete admin logs page implementation for comprehensive system usage analysis with advanced filtering, sortable results, smart UX features, and educational code structure perfect for learning admin interface patterns.

**Objective**: Enable site administrators to efficiently analyze system usage through an intuitive logs search interface with advanced filtering capabilities, expandable change details, and responsive design that serves as an educational template for future admin interface development.

**Key Features**:
- **Advanced Search Interface**: Comprehensive filtering by date, username, action, and document type with quick preset buttons
- **Smart Results Display**: Sortable table with expandable change details using body-attached dropdown with intelligent positioning
- **Performance Optimizations**: DocTypes caching with 5-minute TTL, efficient MongoDB queries, and single reusable dropdown
- **Educational Code Structure**: Clean, well-documented implementation perfect for learning admin interface patterns
- **Comprehensive i18n**: Full internationalization support with dynamic language switching

**Advanced Search & Filtering**:
- **Date Filter**: Supports partial dates (YYYY-MM-DD, YYYY-MM, YYYY) with ISO format input
- **Quick Presets**: Today, Yesterday, This Month, Last Month, Whole Year buttons with i18n support
- **Username Filter**: Search by specific user with autocomplete-ready input
- **Action Filter**: Create, Update, Delete operations with dropdown selection
- **DocType Filter**: Dynamically populated from database with caching for performance
- **Clear Filters**: One-click filter reset with proper form state management

**Smart Results Display**:
- **Sortable Columns**: Three-click sorting (ascending, descending, default) with jp-sortable styling
- **Expandable Changes**: Body-attached dropdown with smart positioning to prevent screen clipping
- **Change Details**: Visual distinction using ❌/✅ symbols, filtered identical changes, proper indentation
- **Scroll Tracking**: Dropdown follows scroll position with resize event handling
- **Color-Coded Actions**: Visual distinction for create/update/delete operations
- **Responsive Design**: Horizontal scroll on mobile with proper table container styling

**Backend Integration & Enhancements**:
- **DocTypes Caching**: Global `app.docTypes` with 5-minute TTL cache and automatic refresh during log creation
- **Consistent Logging**: Standardized log message format across all controllers (user, config, helloTodo)
- **Enhanced Log Model**: Improved `createDocumentCreatedChanges()` and `createDocumentDeletedChanges()` methods
- **Missing Method Fix**: Added `HelloTodoModel.findById()` method for proper logging workflow
- **Bootstrap Integration**: Proper initialization order with `LogController.postInitialize()` after database connection

**UX & Performance Optimizations**:
- **Body-Attached Dropdown**: Single reusable dropdown vs per-row instances for better performance
- **Smart Positioning**: Dynamic horizontal/vertical positioning to prevent clipping at screen edges
- **Efficient Queries**: Optimized MongoDB queries with proper indexing and pagination
- **Loading States**: Clear feedback during search operations with proper error handling
- **Professional Styling**: Consistent jp-* framework classes throughout implementation

**Internationalization (i18n)**:
- **Complete Translation**: All UI text supports English/German with proper Handlebars integration
- **Dynamic Language**: Respects user language preferences for both server and client-side rendering
- **Server-Side i18n**: Proper integration with `global.i18n.translate()` for consistent messaging
- **Client-Side i18n**: JavaScript strings properly localized using Handlebars server-side rendering

**Code Quality & Educational Value**:
- **Educational Template**: Well-organized, commented code structure perfect for learning admin interface patterns
- **Reusable Patterns**: Easy to adapt for other admin search pages with consistent MVC architecture
- **Comprehensive Error Handling**: All API calls properly handle errors with user-friendly toast notifications
- **Data Integrity**: Input validation, MongoDB query building, HTML escaping, and CSRF protection

**Bug Fixes & Improvements**:
- **HelloTodo Integration**: Added missing `findById()` method and comprehensive logging for create/update/delete
- **User Profile Logging**: Added missing user profile update logging in `UserController.update()`
- **Toast Message Fixes**: Fixed duplicate error message display in hello-todo and hello-vue demos
- **Vue Demo Enhancement**: Added proper error handling with `response.success` checks and toast messages
- **Consistent Styling**: Standardized todo status box styling across all demo applications

**Framework Enhancements**:
- **Table Sorting CSS**: Added `jp-sortable`, `jp-sort-asc`, `jp-sort-desc` classes to `jpulse-common.css`
- **Date Formatting**: Consistent use of `jPulse.date.formatLocalDate()` for ISO date display
- **Global Configuration**: Added `app.docTypes` array to `app.conf` for application-wide access
- **Bootstrap Process**: Enhanced initialization with proper database-dependent operations

**Files Created**:
- `webapp/view/admin/logs.shtml` (970 lines) - Complete admin logs search interface
- `docs/dev/design/W-040-admin-logs-view.md` - Comprehensive implementation documentation

**Files Enhanced**:
- `webapp/model/log.js` - Enhanced logging format and consistency
- `webapp/controller/log.js` - Added docTypes caching and search improvements
- `webapp/controller/user.js` - Added user update logging
- `site/webapp/controller/helloTodo.js` - Added comprehensive logging
- `site/webapp/model/helloTodo.js` - Added missing findById method
- `webapp/translations/en.conf` + `de.conf` - Added log-related translations
- `webapp/view/jpulse-common.css` - Added table sorting styles

**Testing & Quality Assurance**:
- **Comprehensive Test Coverage**: All functionality thoroughly tested with proper error scenarios
- **Cross-Browser Compatibility**: Tested on desktop and mobile devices with responsive design
- **Performance Validation**: Efficient handling of large result sets with pagination
- **Accessibility**: Proper semantic HTML and keyboard navigation support
- **Code Review**: Educational code structure with comprehensive inline documentation

________________________________________________
## v0.9.4, W-077, 2025-10-09

**Commit:** `W-077, v0.9.4: Authentication Control & User Menu Enhancement`

**AUTHENTICATION CONTROL & USER MENU ENHANCEMENT**: Complete implementation of configurable authentication controls with granular app.conf flags, enhanced user menu with site navigation-consistent behavior, Handlebars template improvements, and comprehensive unit testing overhaul.

**Objective**: Provide site administrators with granular control over authentication features for public sites, enhance user menu consistency with site navigation behavior, improve Handlebars templating capabilities, and establish robust testing patterns for view controller functionality.

**Key Features**:
- **Authentication Configuration**: Four new app.conf flags for granular control over signup/login visibility and functionality
- **User Menu Enhancement**: Site navigation-consistent hover/tap behavior with device detection
- **Handlebars Improvements**: New `{{#unless}}` helper and nested `{{#if}}` bug fixes
- **Login Error Handling**: Proper toast messages for server errors (e.g., disabled login)
- **Testing Architecture**: Comprehensive unit tests for actual view controller implementation

**Authentication Control Flags**:
- **`controller.user.disableSignup`**: Server-side signup endpoint control (returns 403 when disabled)
- **`controller.auth.disableLogin`**: Server-side login endpoint control (returns 403 when disabled)
- **`view.auth.hideSignup`**: Client-side signup form/link visibility control
- **`view.auth.hideLogin`**: Client-side login form/link visibility control

**User Menu Enhancement**:
- **Desktop Behavior**: Hover to open with delay, hover leave to close with delay (consistent with site navigation)
- **Mobile Behavior**: Tap to toggle, tap outside to close, tap menu item to close
- **Device Detection**: Uses `jPulse.device.isMobile()` and `jPulse.device.isTouchDevice()` for proper behavior
- **Event Management**: Proper event handling with `stopPropagation` and cleanup

**Handlebars Template Improvements**:
- **`{{#unless}}` Helper**: Inverse conditional rendering (opposite of `{{#if}}`)
- **No `{{else}}` Support**: Documented limitation with equivalent `{{#if}}/{{else}}` examples
- **Nested `{{#if}}` Bug Fix**: Fixed complex nested conditionals with `{{else}}` blocks
- **Comprehensive Documentation**: Added to `docs/handlebars.md` with examples and usage patterns

**Login Error Handling**:
- **Toast Message Fix**: Added explicit `jPulse.UI.toast.error(error)` call in `handleLoginError`
- **Server Error Display**: Proper error message display for 403 responses (disabled login)
- **User Feedback**: Clear indication when authentication features are disabled

**Testing Architecture Overhaul**:
- **Public Method**: Made `processHandlebars()` public for proper unit testing
- **28 Comprehensive Tests**: Complete coverage of all handlebars functionality
- **Release-Agnostic**: Tests use template literals to avoid version-specific failures
- **Actual Implementation Testing**: Tests the real controller code, not reimplemented logic
- **W-077 Feature Coverage**: Specific tests for `{{#unless}}` and nested `{{#if}}` fixes

**Template Integration**:
- **Navigation Template**: Uses `{{#unless appConfig.view.auth.hideLogin}}` and `{{#unless appConfig.view.auth.hideSignup}}`
- **Conditional Rendering**: Clean template logic for showing/hiding authentication elements
- **Configuration-Driven**: All visibility controlled by centralized app.conf settings
- **Backward Compatibility**: Existing templates work unchanged

**User Experience Improvements**:
- **Consistent Navigation**: User menu behavior matches site navigation patterns
- **Clear Feedback**: Toast messages inform users of authentication status
- **Mobile Optimization**: Touch-friendly menu behavior with proper event handling
- **Accessibility**: Keyboard navigation and screen reader compatibility maintained

**Bug Fixes**:
- **Login Toast Messages**: Fixed missing error display on server authentication failures
- **Nested Handlebars**: Resolved complex `{{#if}}` with `{{else}}` nesting issues
- **User Menu JavaScript**: Moved from header to footer for proper `jPulse` availability
- **Event Handling**: Fixed mobile menu closing and desktop hover behavior
- **Test Architecture**: Replaced reimplemented handlebars logic with actual controller testing

**Files Modified (Major Changes)**:
- `webapp/app.conf`: Added four authentication control flags
- `webapp/controller/auth.js`: Added `disableLogin` configuration check with 403 response
- `webapp/controller/user.js`: Added `disableSignup` configuration check with 403 response
- `webapp/controller/view.js`: Made `processHandlebars()` public, enhanced handlebars processing
- `webapp/view/auth/login.shtml`: Fixed login error toast message handling
- `webapp/view/jpulse-navigation.tmpl`: Added `{{#unless}}` conditionals for auth links
- `webapp/view/jpulse-footer.tmpl`: Enhanced user menu with device-aware behavior
- `webapp/translations/en.conf` & `de.conf`: Added `controller.auth.loginDisabled` translation
- `docs/handlebars.md`: Added comprehensive `{{#unless}}` documentation
- `webapp/tests/unit/controller/view.test.js`: Complete rewrite with 28 comprehensive tests

**Quality Assurance**:
- **All 740 tests passing** (653 unit + 58 integration + 29 other)
- **Zero regressions** in existing authentication functionality
- **Manual testing** across desktop and mobile devices
- **Configuration validation** for all four authentication flags
- **Release-agnostic tests** prevent future CI/CD failures

**Developer Experience**:
- **Comprehensive Documentation**: Clear examples and usage patterns for all new features
- **Robust Testing**: Proper unit tests prevent future regressions
- **Clean Architecture**: Public method exposure enables testability without breaking encapsulation
- **Configuration Control**: Simple app.conf flags for complex authentication scenarios
- **Maintenance-Free**: Release-agnostic tests eliminate version-specific failures

**Technical Architecture**:
- **Server-Side Control**: Authentication endpoints respect configuration flags
- **Client-Side Visibility**: Template conditionals control UI element display
- **Device Detection**: Proper mobile/desktop behavior differentiation
- **Event Management**: Clean event handling with proper cleanup and propagation control
- **Test Coverage**: Comprehensive unit tests for all handlebars functionality

**Lines of Code Impact**:
- **Created**: ~500 lines (tests, documentation, user menu enhancements)
- **Modified**: ~150 lines (controllers, templates, translations)
- **Net Impact**: ~650 lines

**Use Cases Demonstrated**:
- **Public Site Control**: Disable signup/login for read-only public sites
- **Staged Rollout**: Hide UI elements while keeping backend functionality
- **Error Handling**: Proper user feedback for disabled authentication features
- **Template Logic**: Complex conditional rendering with `{{#unless}}` and nested `{{#if}}`
- **Mobile UX**: Touch-friendly menu behavior with proper event handling

**Migration Path**:
- **Zero Breaking Changes**: All existing functionality preserved
- **Backward Compatible**: Default configuration maintains current behavior
- **Optional Features**: New flags are opt-in, existing sites unaffected
- **Test Enhancement**: Improved test coverage without changing public APIs

________________________________________________
## v0.9.3, W-070, 2025-10-08

**Commit:** `W-070, v0.9.3: Hierarchical Breadcrumb Navigation System`

**HIERARCHICAL BREADCRUMB NAVIGATION**: Complete breadcrumb navigation implementation with bottom-up directory-level search algorithm for accurate URL matching, server-side template integration, and SPA compatibility.

**Objective**: Hierarchical breadcrumb navigation system that shows the path from home to current page, works with both MPA and SPA patterns, and provides intuitive navigation for users.

**Key Features**:
- **Bottom-Up Directory Search**: Advanced algorithm that searches from deepest to shallowest URL paths for most specific matches
- **Clean Architecture**: Consistent initialization pattern with site navigation using options object
- **Server-Side Integration**: Template-based initialization with Handlebars i18n support
- **SPA Compatibility**: Real-time updates via History API monitoring (pushState, replaceState, popstate)
- **Smart Page Extraction**: Automatic page name extraction for 404/unknown pages from URL
- **Responsive Design**: Overflow ellipsis handling and mobile-friendly styling
- **Independent Operation**: Works correctly when site navigation is disabled

**Breadcrumb Algorithm**:
- **Two-Pass Exact Match Priority**: First finds exact URL matches globally, then falls back to prefix matching
- **Bottom-Up Directory-Level Search**: Generates directory levels from deepest to shallowest for precise matching
- **Dynamic Page Integration**: Incorporates SPA-registered pages for comprehensive navigation coverage
- **Unknown Page Handling**: Extracts readable page names from URLs for pages not in navigation structure

**Template Integration**:
- **Handlebars i18n**: Uses `{{i18n.view.home.title}}` for localized "Home" label
- **Configuration-Driven**: Controlled by `appConfig.view.pageDecoration.showBreadcrumbs`
- **Clean Separation**: Server-side data passed via options object, no Handlebars in JavaScript
- **Consistent Pattern**: Follows same initialization approach as `jPulse.UI.navigation.init()`

**SPA Navigation Support**:
- **History API Monitoring**: Listens for `popstate`, `pushState`, and `replaceState` events
- **Dynamic Page Registration**: Integrates with `jPulse.UI.navigation.registerPages()` for SPA content
- **Real-Time Updates**: Breadcrumb refreshes automatically on URL changes without page reload
- **Timeout Handling**: Small delay ensures DOM updates complete before breadcrumb regeneration

**Responsive Design**:
- **Overflow Handling**: Ellipsis class when content exceeds container width
- **Mobile Optimization**: Appropriate padding and margins for different screen sizes
- **Visual Integration**: Matches site navigation styling with consistent icon rendering
- **Body Class Management**: Adds `jp-breadcrumbs-enabled` for conditional CSS styling

**Bug Fixes**:
- **Site Navigation Independence**: Fixed critical bug where breadcrumbs wouldn't show when site navigation was disabled
- **Test Wrapper Accuracy**: Fixed `bin/test-all.js` to correctly report failed test counts
- **Location Mocking Issues**: Resolved JSDOM window.location mocking problems in unit tests
- **Template Syntax Compatibility**: Proper handling of Handlebars syntax in test environments

**Test Coverage**:
- **22 Breadcrumb Tests**: Comprehensive coverage of initialization, trail generation, edge cases
- **56 Total Navigation Tests**: All navigation and breadcrumb tests passing
- **Architecture Testing**: Consistent initialization patterns and error handling
- **Edge Case Coverage**: Empty navigation, null structures, element removal scenarios

**Technical Implementation**:
- **Internal Variables**: Clean encapsulation with `_homeLabel`, `_navConfig`, `_breadcrumbElement`
- **Method Consistency**: No parameter passing between internal methods, uses stored state
- **Error Handling**: Graceful degradation when navigation structure missing or invalid
- **Performance**: Efficient URL matching with early termination on exact matches

________________________________________________
## v0.9.2, W-069, 2025-10-08

**Commit:** `W-069, v0.9.2: Responsive Navigation System with Template-Based Architecture`

**RESPONSIVE NAVIGATION SYSTEM**: Complete implementation of responsive site navigation with desktop pulldown menus and mobile hamburger support, migrated from app.conf to template-based architecture for full Handlebars power.

**Objective**: Configurable site navigation for quick access that works on desktop and mobile, easy to override by site owners, with authentication-aware menu rendering and enhanced tab navigation.

**Key Features**:
- **Template-Based Navigation**: Migrated from `app.conf` to `webapp/view/jpulse-navigation.tmpl` with full Handlebars support
- **Desktop Pulldown Menus**: Hover over logo for nested navigation with unlimited levels
- **Per-Submenu Timeouts**: Independent hover delays using Map for smooth interactions
- **Role-Based Visibility**: Auto-re-initialization when user authentication state changes
- **Enhanced Tab Navigation**: Auto-detect active tab from URL with partial matching for SPAs
- **Responsive CSS Fixes**: Mobile search forms, flexbox layouts, content jump prevention

**Template-Based Navigation Architecture**:
- **Full Handlebars Power**: Use `{{#if}}`, `{{#each}}`, `{{i18n.*}}` in navigation definitions
- **Unified Definition**: Site navigation and tab structures in single `jpulse-navigation.tmpl`
- **Auto-Initialization**: Loaded via `jpulse-footer.tmpl` on all pages
- **Role-Based Filtering**: Conditionals like `{{#if user.roles.admin}}` for menu visibility
- **Easy Override**: Site can override entire template or extend framework navigation

**Desktop Navigation**:
- **Pulldown on Hover**: Show nested navigation when hovering over logo and site name
- **Unlimited Nesting**: CSS `overflow:visible` allows L1, L2, L3+ submenus
- **Smart Positioning**: Submenus positioned to prevent viewport overflow
- **Hover Delays**: 800ms delays for smooth interaction without accidental triggers
- **Icon Support**: Blue circular backgrounds for SVG icons in navigation items

**Mobile Navigation**:
- **Hamburger Menu**: Responsive design for mobile viewports
- **Touch-Friendly**: Optimized spacing and sizing for mobile interactions
- **Vertical Stacking**: Mobile-first layout with proper field sizing

**Per-Submenu Timeout System**:
- **Independent Timeouts**: Map-based system for tracking each submenu's hide timeout
- **No Competing Delays**: Each submenu manages its own show/hide timing
- **Smooth Interactions**: Mouse enter clears pending hide timeout for that specific submenu
- **Bug Fix**: Resolved complex delay issues where submenus closed prematurely

**Authentication-Aware Navigation**:
- **Auto-Re-initialization**: Navigation updates when user logs in/out or roles change
- **Role-Based Menus**: Admin menu appears immediately after admin login
- **Seamless UX**: No page reload needed for navigation updates
- **Bug Fix**: Fixed issue where admin menu didn't appear after login until page reload

**Enhanced Tab Navigation** (`jPulse.UI.tabs.register()`):
- **Optional 3rd Parameter**: Active tab ID is now optional
- **Auto-Detection**: Automatically determines active tab from current URL
- **Partial URL Matching**: Matches `/jpulse-docs/api-reference` to `api-reference` tab
- **SPA Support**: Works seamlessly for both MPA and SPA architectures
- **Backward Compatible**: Existing code with explicit 3rd parameter still works

**Responsive CSS Improvements**:
- **Consolidated Media Queries**: Merged 7 separate `@media (max-width: 600px)` blocks into one
- **Mobile Search Forms**: Fixed unusable search form layout on mobile (fields now stack vertically)
- **Flexbox Desktop Forms**: Proper wrapping and field sizing with `flex: 1 1 180px`
- **Reduced Mobile Padding**: Better space utilization on small screens
- **Tab Content Jump Fix**: Added `.jp-tabs:empty { min-height: 55px; }` for MPA pages

**Bug Fixes**:
- **Auth Bug**: Navigation now updates immediately after login (no page reload needed)
- **Pulldown Delays**: Fixed competing timeouts with per-submenu Map system
- **Logo Hover**: Fixed L1 menu disappearing unexpectedly when leaving logo
- **Mobile Search**: Fixed unusable search form layout on mobile devices
- **Profile Page**: Fixed API calls and toast messages showing for logged-out users
- **Tab Jump**: Fixed content jumping down ~55px on MPA page loads

**Site Override Support**:
- **Static File Overrides**: Added custom middleware in `routes.js` for development mode
- **Mimics nginx**: Matches production `try_files` behavior for consistent dev/prod
- **Icon Overrides**: Site can override framework icons in `/assets/admin/icons/`

**CSS Components**:
- **`.jp-btn-nav-group`**: Navigation button rows with arrow separators
- **Responsive Flexbox**: Wraps buttons with proper spacing and alignment
- **Active Button Styling**: `.jp-btn-active` highlights current page
- **Arrow Separators**: Uses `<span class="jp-btn-nav-arrow">→</span>`

**Files Created**:
- webapp/view/jpulse-navigation.tmpl: Unified navigation and tabs definition (177 lines)

**Files Modified** (Major Changes):
- webapp/view/jpulse-common.js: Navigation module with per-submenu timeouts, tab auto-detect (~300 lines modified)
- webapp/view/jpulse-common.css: Responsive navigation styles, search form fixes, tab jump fix (~200 lines modified)
- webapp/view/jpulse-footer.tmpl: Navigation initialization
- webapp/controller/view.js: Removed obsolete navigation context processing
- webapp/utils/i18n.js: Removed obsolete processI18nHandlebarsObj() method
- webapp/routes.js: Added site override middleware for static files
- webapp/view/user/profile.shtml: Added `{{#if user.isAuthenticated}}` wrapper
- webapp/view/admin/users.shtml: Removed conflicting page-specific CSS
- webapp/view/jpulse-examples/*.shtml: Added `.jp-tabs` class to prevent jump (6 files)
- webapp/translations/en.conf & de.conf: Added navigation translations
- webapp/tests/unit/utils/jpulse-ui-navigation.test.js: Updated for template-based architecture
- webapp/tests/unit/utils/jpulse-ui-widgets.test.js: Added 6 tab parameter tests, removed 6 JSDOM-limited tests
- docs/handlebars.md: Updated template include examples
- docs/style-reference.md: Added `.jp-btn-nav-group` documentation
- docs/dev/design/W-068-W-069-W-070-view-create-responsive-nav: Updated spec

**Quality Assurance**:
- ✅ All 716 tests passing
- ✅ Zero regressions
- ✅ Manual testing across desktop and mobile viewports
- ✅ Authentication state changes tested
- ✅ Navigation hover interactions verified
- ✅ Search form layout tested on multiple screen sizes

**Developer Experience**:
- Clean separation of structure (template) from behavior (JavaScript)
- Full Handlebars templating power for navigation definition
- Easy to override at site level
- Comprehensive documentation and examples
- "Don't make me think" initialization (automatic)

**Technical Implementation**:
- Per-Submenu Map: `_hideTimeouts: new Map()` for independent timeout management
- Role Change Detection: Compares stringified user roles to detect authentication changes
- URL Matching: Iterates through tabs to find URL matches (exact or partial)
- Bootstrap Sequence: Proper module initialization order maintained
- Site Override Pattern: `try_files`-like behavior in Express middleware

**Lines of Code Impact**:
- Created: ~400 lines (jpulse-navigation.tmpl, new middleware, CSS)
- Modified: ~800 lines (navigation JS, CSS fixes, tests, docs)
- Removed: ~200 lines (obsolete methods, page-specific CSS, duplicate media queries)
- Net Impact: ~1,000 lines

**Use Cases Demonstrated**:
- Desktop hover navigation with nested menus
- Mobile-friendly hamburger menu
- Role-based navigation visibility
- Authentication-aware menu updates
- Auto-detecting active tabs from URLs
- Site-specific navigation overrides

**Migration Path**:
- Zero Breaking Changes: Existing navigation still works
- Backward Compatible: Tab navigation with explicit active tab still works
- Documentation: Complete guides for template-based navigation
- Examples: Framework navigation demonstrates all features

________________________________________________
## v0.9.1, W-075, 2025-10-05

**Commit:** `W-075, v0.9.1: WebSocket Real-Time Demo, Enhanced Navigation & UI Bug Fixes`

**WEBSOCKET EDUCATIONAL DEMO**: Complete `/hello-websocket/` demo application teaching real-time communication with emoji cursor tracking and collaborative to-do list. Includes enhanced navigation structure for all hello examples, comprehensive test suite additions, and critical modal dialog focus bug fix.

**Objective**: Provide comprehensive WebSocket learning experience with interactive demos, clear separation of concerns, enhanced navigation across all hello examples, and improved UI widget reliability.

**Key Features**:
- **WebSocket Demo App** (`/hello-websocket/`): Complete SPA with emoji cursor tracking and collaborative todos
- **Hello Examples Navigation**: Unified 4-section structure (Overview, Demo/App, Code Examples, Architecture) across all hello examples
- **Modal Dialog Fix**: Critical focus trap bug preventing keyboard events from reaching background buttons
- **Enhanced Testing**: +14 new tests for hello-todo structure validation

**WebSocket Demo Application** (`/hello-websocket/`):
- **Two Interactive Demos**: Emoji cursor tracking (ephemeral) and collaborative todo list (hybrid REST+WebSocket)
- **Educational Structure**: 5-page SPA (Overview, Emoji Demo, Todo Demo, Code Examples, Architecture)
- **Server-Side Controller** (`site/webapp/controller/helloWebsocket.js`): Manages two WebSocket namespaces
- **Self-Contained Components**: Clean separation of concerns with emoji and todo logic in their own components
- **Consistent Patterns**: Follows hello-vue educational approach with server-side template includes
- **Hash-Based Routing**: Simple client-side routing for educational purposes (vs. Vue Router in hello-vue)

**Emoji Cursor Demo**:
- **Real-Time Tracking**: Mouse movements broadcast to all connected users with emoji indicators
- **Throttled Updates**: 20 updates/second (50ms throttle) for smooth performance
- **User Presence**: Shows all connected users' cursors with usernames and emoji
- **No Persistence**: Purely ephemeral real-time communication (no database)
- **Clean Disconnection**: Graceful cleanup when users disconnect

**Collaborative Todo Demo**:
- **Hybrid Architecture**: REST API for actions + WebSocket for notifications
- **Live Updates**: Real-time synchronization across all connected clients
- **Existing MVC Integration**: Enhances hello-todo controller with WebSocket broadcasts
- **User Activity**: Shows which user created/toggled/deleted todos
- **Educational Pattern**: Teaches how to add real-time features to existing MVC apps

**Enhanced Navigation Structure**:
- **Unified 4-Section Pattern**: Overview, Interactive Demo/App, Code Examples, Architecture
- **Hello Dashboard** (`/hello/index.shtml`): New central hub for all hello examples
- **Renamed Files**: hello/index.shtml → hello/site-override.shtml, hello/site-demo.shtml → hello/site-development.shtml
- **Hello-Todo MPA**: Restructured into 4 pages (index, todo-app, code-examples, architecture)
- **Hello-Vue SPA**: Standardized to 4-route structure matching hello-todo pattern
- **Breadcrumb Navigation**: Consistent "Home ❯ Hello World Site Demos ❯ Example" across all pages
- **Bottom Navigation**: Unified "← To-Do MVC Demo" and "← Hello World Site Demos" buttons

**Modal Dialog Bug Fix**:
- **Issue**: Enter key reopening dialogs by triggering background buttons
- **Root Cause**: Focus trap not preventing keyboard events from reaching background elements
- **Solution**: Enhanced `_trapFocus()` with event capture phase interception
- **Focus Management**: Store and restore previous focus on dialog close
- **Tab Cycling**: Proper Tab/Shift+Tab cycling within dialog elements
- **Event Cleanup**: Keydown listeners properly removed on dialog close
- **Backward Compatible**: No breaking changes to existing dialog code

**Educational Content Improvements**:
- **MPA vs SPA Distinction**: Clear explanation of Traditional MPA vs jPulse Hybrid MPA approach
- **Documentation Links**: All hello-todo pages link to `/docs/mpa-vs-spa.html`
- **Syntax Highlighting**: Prism.js integration for code examples in hello-todo
- **Consistent Icons**: 📋 for todo MVC, 😊 for emoji demo, ✅ for todo app, 🌐 for WebSocket
- **Info Boxes**: Educational call-outs explaining architectural differences

**Enhanced Testing**:
- **New Test Suite** (`webapp/tests/unit/hello-todo-structure.test.js`): 14 comprehensive tests
  - File structure validation (4 tests)
  - Navigation consistency (4 tests)
  - Educational content verification (3 tests)
  - Consistent styling checks (2 tests)
  - Code structure validation (1 test)
- **Test Fixes**: Updated 2 tests for refactored hello-todo structure
- **Total Tests**: 716 passing (up from 702)

**Documentation Enhancements**:
- **WebSocket Patterns** (`docs/websockets.md`): Added Ephemeral Real-Time Tracking and Hybrid REST+WebSocket patterns
- **Hello-WebSocket Examples**: Detailed breakdown of emoji and todo demos in websockets.md
- **Code Examples**: Copy-paste ready implementation code for both patterns

**UI/UX Improvements**:
- **Dashboard Card Alignment**: Fixed `.jp-card-dashboard` to align content at top (not center)
- **Navigation Arrows**: Added → arrows between navigation buttons for visual flow
- **Active Button Styling**: `.jp-btn-active` highlights current page in navigation
- **Scroll to Top**: Hello-vue routes now scroll to top on navigation
- **Consistent Styling**: Unified button styles (primary, outline, active) across all hello examples

**Files Created**:
- site/webapp/view/hello-websocket/index.shtml: Main WebSocket demo page
- site/webapp/view/hello-websocket/templates/routing.tmpl: Navigation controller
- site/webapp/view/hello-websocket/templates/overview.tmpl: Overview component
- site/webapp/view/hello-websocket/templates/emoji-demo.tmpl: Emoji cursor demo component
- site/webapp/view/hello-websocket/templates/todo-demo.tmpl: Collaborative todo demo component
- site/webapp/view/hello-websocket/templates/code-examples.tmpl: Code examples component
- site/webapp/view/hello-websocket/templates/architecture.tmpl: Architecture explanation component
- site/webapp/controller/helloWebsocket.js: WebSocket namespace controller (266 lines)
- site/webapp/view/hello/index.shtml: New hello examples dashboard
- site/webapp/view/hello-todo/index.shtml: Todo MVC overview page
- site/webapp/view/hello-todo/code-examples.shtml: Todo code examples page
- site/webapp/view/hello-todo/architecture.shtml: Todo architecture page
- site/webapp/view/hello-vue/templates/architecture.tmpl: Vue architecture page
- webapp/tests/unit/site/hello-todo-structure.test.js: Comprehensive structure tests (155 lines)

**Files Renamed**:
- site/webapp/view/hello-todo/index.shtml → site/webapp/view/hello-todo/todo-app.shtml (actual app moved)
- site/webapp/view/hello/index.shtml → site/webapp/view/hello/site-override.shtml
- site/webapp/view/hello/site-demo.shtml → site/webapp/view/hello/site-development.shtml
- site/webapp/view/hello-vue/templates/code.tmpl → site/webapp/view/hello-vue/templates/code-examples.tmpl

**Files Modified**:
- site/webapp/controller/helloTodo.js: Added WebSocket broadcast calls (3 locations)
- webapp/app.js: Initialize HelloWebsocketController on startup
- webapp/view/jpulse-common.js: Enhanced modal dialog focus trap (+70 lines)
- webapp/view/jpulse-common.css: Fixed dashboard card vertical alignment
- webapp/view/home/index.shtml: Updated hello-websocket link description
- site/webapp/view/hello-vue/templates/routing.tmpl: Standardized to 4-route structure, scroll to top
- site/webapp/view/hello-vue/templates/overview.tmpl: Merged content from about.tmpl
- site/webapp/view/hello-vue/templates/code-examples.tmpl: Merged content from features.tmpl
- docs/websockets.md: Added Ephemeral and Hybrid patterns with hello-websocket examples
- webapp/tests/unit/utils/jpulse-common-enhanced.test.js: Fixed path for refactored hello-todo
- webapp/tests/integration/w047-site-files.test.js: Updated for renamed hello files

**Quality Assurance**:
- All 716 tests passing (14 new hello-todo structure tests + 2 fixed tests)
- Zero regressions introduced
- Manual testing: Modal dialog focus trap verified across browsers
- WebSocket demos tested: Multi-user emoji tracking and collaborative todos
- Navigation tested: All hello examples breadcrumbs and sub-navigation
- Educational value: Comprehensive learning path from MPA → SPA → WebSocket

**Developer Experience**:
- **Progressive Learning**: hello-todo (MPA) → hello-vue (SPA) → hello-websocket (Real-time SPA)
- **Consistent Navigation**: Same 4-section structure across all examples
- **Clear Architecture**: Separation of concerns demonstrated in all demos
- **Copy-Paste Code**: Ready-to-use examples for emoji tracking and collaborative features
- **Comprehensive Docs**: WebSocket patterns documented with real-world examples

**Use Cases Demonstrated**:
- **Ephemeral Tracking**: Mouse cursors, presence indicators, typing indicators
- **Collaborative Features**: Multi-user editing, shared state, activity feeds
- **Hybrid Architecture**: REST for actions + WebSocket for notifications
- **Educational Patterns**: How to structure SPAs with WebSocket integration

**Migration Path**:
- Zero Breaking Changes: New features, no existing code affected
- Backward Compatible: Modal dialog fix maintains existing API
- Documentation: Complete guides for WebSocket integration patterns
- Examples: Three progressive examples (MPA, SPA, Real-time SPA)

________________________________________________
## v0.9.0, W-073, 2025-10-04

**Commit:** `W-073, v0.9.0: Enterprise WebSocket Infrastructure with Real-Time Communication, Monitoring & Testing`

**REAL-TIME COMMUNICATION INFRASTRUCTURE**: Production-ready WebSocket infrastructure for bidirectional real-time communication between server and browser, with comprehensive monitoring, authentication, auto-reconnection, and horizontal scaling preparation.

**Objective**: Provide enterprise-grade WebSocket support for collaborative applications, live updates, and SPA real-time features with namespace isolation, authentication/authorization, persistent client identity, and "don't make me think" onboarding experience.

**Key Features**:
- **Enterprise WebSocket Server** (`webapp/controller/websocket.js`): Complete namespace management, session integration, authentication/authorization
- **Client Utilities** (`jPulse.ws.*`): Connect, send, receive, status tracking, auto-reconnection
- **Admin Monitoring** (`/admin/websocket-status`): Real-time dashboard with per-namespace stats and color-coded activity log
- **Developer Tools** (`/admin/websocket-test`): Interactive test interface for WebSocket development
- **Comprehensive Documentation** (`docs/websockets.md`): Complete guide with patterns and best practices

**WebSocket Server Infrastructure**:
- **Namespace Isolation**: `/ws/*` prefix with independent client pools per namespace
- **Authentication & Authorization**: Consolidated using `AuthController` with session middleware integration
- **Session Context**: Manual session middleware invocation during WebSocket upgrade
- **Client Identity**: Server tracks client UUID, username, and user context
- **Statistics Tracking**: Messages per minute, total messages, active users, last activity
- **Activity Logging**: Real-time activity log (last 5 minutes) with message truncation

**Client-Side Utilities** (`jPulse.ws.*`):
- **Connection Management**: `connect(path, options)` returns handle with methods
- **Persistent UUID**: Client-generated UUID v4 stored in localStorage
- **Username Tracking**: Automatic username inclusion in all messages
- **Auto-Reconnection**: Progressive backoff (5s → 30s max) with configurable retry limits
- **Health Checks**: Bidirectional ping/pong (30s interval)
- **Status Callbacks**: Real-time connection status updates (connecting/connected/reconnecting/disconnected/error)
- **Message API**: Standardized format with success/data/error wrapper

**Admin Monitoring Dashboard** (`/admin/websocket-status`):
- **Per-Namespace Stats**: Status indicator, clients, active users, messages/min, total messages, last activity
- **Overall Stats**: Server uptime, total messages across all namespaces
- **Real-Time Activity Log**: Color-coded messages (success=green, error=red, info=blue, warning=orange)
- **Message Truncation**: Smart truncation (75 chars ... 75 chars) for long messages
- **Live Updates**: WebSocket-powered real-time statistics updates
- **Breadcrumb Navigation**: Hierarchical navigation to admin dashboard

**Developer Test Tool** (`/admin/websocket-test`):
- **Interactive Testing**: Send custom messages and pre-configured test messages
- **Connection Controls**: Connect/disconnect with status display
- **Message Log**: Real-time message history with timestamps
- **Client Info**: Display client UUID, username, namespace
- **Toast Feedback**: Success/error notifications for user actions
- **Test Message Types**: Info, success, warning, error with color-coded display

**High Availability & Scaling**:
- **Redis Pub/Sub Preparation**: Configuration and architecture for multi-instance coordination
- **Horizontal Scaling**: Conditional Redis pub/sub for PM2 cluster mode (W-076 required for testing)
- **Progressive Reconnection**: Exponential backoff prevents server overload
- **Ping/Pong Health Checks**: Automatic connection health monitoring
- **Graceful Degradation**: "Fire and forget" messaging with application-level retry responsibility

**UI Enhancements**:
- **Dialog-Style Card Headers** (`.jp-card > h2:first-child`): Gray background heading for dashboard cards
- **Subheading Component** (`.jp-subheading`): Baseline-aligned helper text in card headers
- **WebSocket Icon**: Electric outlet style SVG for admin dashboard
- **Color-Coded Activity**: Visual distinction for message types in activity log

**Internationalization**:
- **English** (`webapp/translations/en.conf`): Complete i18n keys for WebSocket UI
- **German** (`webapp/translations/de.conf`): Complete i18n keys for WebSocket UI
- **Admin Dashboard**: Fully internationalized WebSocket status and test pages

**Documentation**:
- **Complete Guide** (`docs/websockets.md`): Server setup, client usage, patterns, examples
- **Front-End Guide** (`docs/front-end-development.md`): Quick start and integration examples
- **API Reference**: Complete `jPulse.ws.*` API documentation
- **Best Practices**: Security, scalability, error handling patterns

**Testing Infrastructure**:
- **Server Tests** (`webapp/tests/unit/controller/websocket.test.js`): 26 comprehensive tests
  - Authentication & authorization (7 tests)
  - Broadcasting (6 tests)
  - Namespace registration (5 tests)
  - Client connections (5 tests)
  - Session integration (3 tests)
- **Client Tests** (`webapp/tests/unit/utils/jpulse-websocket-simple.test.js`): 39 comprehensive tests
  - UUID generation & persistence (9 tests)
  - Configuration & API contract (8 tests)
  - Protocol selection & URL construction (8 tests)
  - WebSocket state constants (3 tests)
  - Configuration ranges (4 tests)
  - Edge cases (4 tests)
  - Performance tests (3 tests)
- **Test Utilities** (`webapp/tests/helpers/websocket-test-utils.js`): Mock classes and helpers
- **Total Coverage**: 65 tests with fast execution (<3 seconds combined)

**Technical Implementation**:
- **Dependencies**: Added `ws` npm package for WebSocket server
- **Configuration**: Redis pub/sub settings in `webapp/app.conf`
- **Server Initialization**: `webapp/app.js` initializes WebSocket with session middleware
- **Route Protection**: Admin routes require authentication and admin/root roles
- **Message Format**: Consistent with HTTP API format (success/data/error/code)
- **UUID v4 Generation**: Client-side UUID generation following RFC 4122
- **localStorage Persistence**: Client UUID persists across sessions/reconnections

**Files Created**:
- webapp/controller/websocket.js: WebSocket server controller (807 lines)
- webapp/view/admin/websocket-status.shtml: Admin monitoring dashboard (495 lines)
- webapp/view/admin/websocket-test.shtml: Interactive test tool (393 lines)
- webapp/static/assets/admin/icons/websocket.svg: WebSocket icon
- docs/websockets.md: Complete WebSocket documentation
- webapp/tests/unit/controller/websocket.test.js: Server tests (886 lines)
- webapp/tests/unit/utils/jpulse-websocket-simple.test.js: Client tests (400 lines)
- webapp/tests/helpers/websocket-test-utils.js: Test utilities (255 lines)

**Files Modified**:
- webapp/app.js: WebSocket server initialization
- webapp/app.conf: Redis configuration section
- webapp/view/jpulse-common.js: Added jPulse.ws.* client utilities
- webapp/view/jpulse-common.css: Dialog-style card headers and subheading
- webapp/view/admin/index.shtml: WebSocket status dashboard link
- webapp/translations/en.conf: WebSocket i18n keys
- webapp/translations/de.conf: WebSocket i18n keys
- docs/front-end-development.md: WebSocket quick start section
- docs/README.md: v0.9.0 highlights and WebSocket features
- package.json: ws dependency

**Quality Assurance**:
- All 702 tests passing (65 WebSocket + 637 existing)
- Fast test execution (no hanging async tests)
- Zero regressions introduced
- Comprehensive server and client coverage
- Manual testing with multiple browsers
- Production-ready deployment

**Developer Experience**:
- **Simple API**: `jPulse.ws.connect(path)` returns handle with intuitive methods
- **Auto-Reconnection**: Handles network issues automatically
- **Status Tracking**: Real-time connection status updates
- **Namespace Isolation**: Clean separation of concerns
- **Admin Monitoring**: Visual insight into WebSocket health
- **Interactive Testing**: Test tool for rapid development
- **Complete Documentation**: Step-by-step guides and examples

**Enterprise Features**:
- **Authentication**: Namespace-level auth and role-based access control
- **Session Integration**: Full Express session context in WebSocket handlers
- **Horizontal Scaling**: Redis pub/sub architecture for multi-instance deployments
- **Monitoring**: Real-time dashboards with activity logs
- **Security**: Authentication, authorization, and session validation
- **Reliability**: Auto-reconnection, health checks, graceful degradation

**Use Cases**:
- Collaborative editing and real-time document updates
- Live notifications and activity feeds
- Chat and messaging applications
- Dashboard real-time metrics and monitoring
- Multi-user interactive features
- SPA state synchronization across clients

**Migration Path**:
- **Zero Breaking Changes**: New feature, no existing code affected
- **Opt-In**: Applications choose to enable WebSocket namespaces
- **Documentation**: Complete guides for integration
- **Examples**: Test tool demonstrates usage patterns

________________________________________________
## v0.8.6, W-074, 2025-10-04

**Commit:** `W-074, v0.8.6: Consistent jPulse Utility Organization - All Utilities in Logical Namespaces`

**FRAMEWORK CONSISTENCY & DEVELOPER EXPERIENCE**: Complete refactoring of jPulse client-side utilities into consistent, logical namespaces for improved maintainability, discoverability, and developer experience.

**Objective**: Organize all jPulse utilities into clear, consistent namespaces (buckets) to eliminate confusion and improve API predictability. No more root-level functions mixed with namespaced utilities.

**Key Changes**:
- **API Consistency**: `jPulse.apiCall()` → `jPulse.api.call()` (now alongside get/post/put/delete)
- **Toast Notifications**: Slide-down messages → `jPulse.UI.toast.*` (industry-standard naming)
- **Complete Organization**: All utilities now in logical buckets (api, form, dom, date, string, url, device, cookies, UI, clipboard)

**API Call Standardization**:
- **Before**: `jPulse.apiCall(endpoint, options)` (inconsistent with api.get/post/put/delete)
- **After**: `jPulse.api.call(endpoint, options)` (consistent namespace)
- **Impact**: 36 call sites updated across entire codebase
- **Benefit**: Clear grouping with related HTTP methods

**Toast Notification Refactoring**:
- **Before**: `jPulse.showSlideDownMessage/Error/Success/Info/Warning/clearSlideDownMessages()`
- **After**: `jPulse.UI.toast.show/error/success/info/warning/clearAll()`
- **Impact**: 135 call sites updated across entire codebase
- **Benefit**: "Toast" conveys transient, non-blocking nature; grouped with other UI widgets

**Complete Namespace Organization**:
- **jPulse.api.***: call, get, post, put, delete, handleError
- **jPulse.form.***: bindSubmission, handleSubmission, serialize, setLoadingState, clearErrors, showFieldErrors, validate
- **jPulse.dom.***: ready, createElement, hide, show, toggle
- **jPulse.date.***: formatLocalDate, formatLocalDateAndTime
- **jPulse.string.***: escapeHtml, capitalize, slugify
- **jPulse.url.***: getParams, getParam
- **jPulse.device.***: isMobile, isTablet, isDesktop, isTouchDevice, getViewportSize, detectBrowser, detectOs
- **jPulse.cookies.***: get, set, delete
- **jPulse.UI.***: toast, collapsible, accordion, tabs, alertDialog, infoDialog, confirmDialog, sourceCode
- **jPulse.clipboard.***: copy, copyFromElement

**Technical Implementation**:
- **Core** (`webapp/view/jpulse-common.js`): Restructured to move functions into proper namespaces
- **Views**: Updated 11 view files (auth, admin, user, jpulse-examples)
- **Site Files**: Updated 12 site template files (hello, hello-todo, hello-vue + README)
- **Documentation**: Updated front-end-development.md, api-reference.md
- **Tests**: Updated 36 test files for new API
- **Total**: 87 files updated across entire codebase

**Developer Experience**:
- **Predictable API**: All related functions grouped together
- **Easy Discovery**: Clear namespaces make functions easy to find
- **Industry Standard**: Toast terminology is universally recognized
- **Clean Separation**: No more root-level utility functions
- **Maintainability**: Clear organization for future enhancements

**Migration Path**:
- **No Backward Compatibility**: Clean cutover (pre-1.0.0 allows breaking changes)
- **Simple Find/Replace**: Automated refactoring across entire codebase
- **Zero Ambiguity**: New names clearly indicate purpose and location

**Files Modified**:
- webapp/view/jpulse-common.js: Restructured utility organization
- webapp/view/auth/*.shtml: Updated API calls and toast notifications
- webapp/view/admin/*.shtml: Updated API calls and toast notifications
- webapp/view/user/*.shtml: Updated API calls and toast notifications
- webapp/view/jpulse-examples/*.shtml: Updated API calls and toast notifications
- site/webapp/view/**/*.shtml: Updated site template examples
- site/webapp/controller/helloVue.js: Updated comments and examples
- site/README.md: Updated documentation
- docs/front-end-development.md: Updated API documentation
- webapp/tests/unit/**/*.test.js: Updated 36 test files
- Total: 87 files updated

**Test Coverage**:
- All tests updated and passing
- Zero regressions introduced
- Comprehensive coverage maintained

**Quality Assurance**:
- All 637+ tests passing
- Manual browser testing verified
- No breaking changes to functionality
- Clean, consistent API throughout

**Documentation**:
- Complete API reference updates
- Front-end development guide revised
- All examples updated with new syntax
- Clear migration path documented

________________________________________________
## v0.8.5, W-072, 2025-10-03

**Commit:** `W-072, v0.8.5: Vue.js SPA Demo & Enhanced jPulse Utilities for Modern Web Development`

**EDUCATIONAL ENHANCEMENT & FRAMEWORK UTILITIES**: Complete Single Page Application demonstration with Vue.js 3, Vue Router, client-side routing, and enhanced jPulse common utilities for date formatting and error handling across the entire framework.

**Objective**: Provide comprehensive SPA learning example and standardize date formatting and error handling throughout the jPulse Framework ecosystem.

**Key Features**:
- **Complete Vue.js SPA**: Full single-page application with client-side routing and dynamic content
- **Enhanced jPulse Utilities**: New `jPulse.date` and enhanced `jPulse.api` namespaces
- **Educational Value**: Progressive learning path from overview to interactive demos
- **Real API Integration**: Demonstrates jPulse.api.call() with hello-todo backend
- **Browser History Support**: Back/forward buttons work seamlessly with Vue Router
- **Code Examples**: Comprehensive implementation patterns and best practices

**Vue.js SPA Implementation**:
- **5 Interactive Pages**: Overview, Todo Demo, Features, Code Examples, About
- **Vue Router Integration**: History mode with clean URLs (no hash)
- **Component Architecture**: Separate `.tmpl` files for each page component
- **Global Error Handler**: Catches all Vue errors with user feedback
- **Active State Management**: Reactive navigation with proper highlighting
- **Loading States**: Professional loading overlay with spinner
- **Responsive Design**: Mobile-first with 4-column grid layout

**Enhanced jPulse Utilities**:
- **jPulse.date.formatLocalDate(date)**: Returns YYYY-MM-DD format using local browser timezone
- **jPulse.date.formatLocalDateAndTime(date)**: Returns YYYY-MM-DD HH:MM format
- **jPulse.api.handleError(error, action, options)**: Unified error handling with console logging and slide-down messages

**Technical Implementation**:
- **View** (`site/webapp/view/hello-vue/index.shtml`): Main SPA shell with Vue.js and Vue Router
- **Routing** (`site/webapp/view/hello-vue/templates/routing.tmpl`): Router configuration and main app
- **Components** (`site/webapp/view/hello-vue/templates/*.tmpl`): Five page components registered to window.jpSpaRoutes
- **Controller** (`site/webapp/controller/helloVue.js`): Demo API endpoint for SPA data
- **Enhanced Utilities** (`webapp/view/jpulse-common.js`): New date namespace and enhanced API namespace
- **Documentation** (`docs/mpa-vs-spa.md`): Comprehensive MPA vs SPA comparison with ASCII diagrams

**User Experience**:
- **Progressive Learning**: Overview → Interactive Demo → Features → Code → About
- **Navigation Cards**: Visual dashboard with emoji icons and descriptions
- **Active Button Highlighting**: Clear indication of current page
- **Error Resilience**: Vue error handler prevents silent failures
- **Consistent Styling**: Uses jp-* framework classes throughout
- **Mobile Responsive**: Works perfectly on all device sizes

**Developer Experience**:
- **Template Separation**: Each page is a separate file for maintainability
- **Reusable Utilities**: Date formatting and error handling standardized
- **Simple Integration**: Just call `jPulse.date.formatLocalDate(date)`
- **Consistent Error Handling**: One-line `jPulse.api.handleError(error, 'action')`
- **Zero Duplication**: Eliminated duplicate error handling code
- **Clean Console**: Removed verbose logging, kept essential error messages

**Files Added/Modified**:
- `site/webapp/view/hello-vue/index.shtml`: Main SPA HTML shell with styles
- `site/webapp/view/hello-vue/templates/routing.tmpl`: Vue Router setup and main app
- `site/webapp/view/hello-vue/templates/overview.tmpl`: Overview page component
- `site/webapp/view/hello-vue/templates/todo-demo.tmpl`: Interactive todo demo component
- `site/webapp/view/hello-vue/templates/features.tmpl`: SPA features showcase component
- `site/webapp/view/hello-vue/templates/code.tmpl`: Code examples component
- `site/webapp/view/hello-vue/templates/about.tmpl`: About SPA component
- `site/webapp/controller/helloVue.js`: Vue SPA demo API controller
- `webapp/view/jpulse-common.js`: Enhanced with jPulse.date namespace and jPulse.api.handleError()
- `site/webapp/view/hello-todo/index.shtml`: Updated to use jPulse.date.formatLocalDate()
- `docs/mpa-vs-spa.md`: Complete rewrite with diagrams, use cases, and examples
- `docs/README.md`: Updated with v0.8.5 release information
- `docs/CHANGELOG.md`: This entry

**Test Coverage**:
- `webapp/tests/unit/site/hello-vue-controller.test.js`: Controller structure and integration tests (3 passing)
- `webapp/tests/unit/utils/jpulse-common-enhanced.test.js`: Utility verification tests (11 passing)
- **Total**: 637 tests passing, 0 failures, 10 skipped

**Educational Impact**:
- Perfect onboarding for developers learning SPA development
- Clear demonstration of Vue Router integration patterns
- Real API integration examples with jPulse backend
- Template separation patterns for large SPAs
- Framework utility enhancement examples

**Quality Assurance**:
- All 637 tests passing with comprehensive coverage
- Zero test failures or regressions
- Production-ready code with proper error handling
- Performance optimized with efficient rendering
- Follows all jPulse Framework best practices

**Documentation**:
- Enhanced MPA vs. SPA comparison with ASCII architecture diagrams
- Detailed feature comparison table with visual indicators
- Use case guidance for choosing the right architecture
- Code examples for all three patterns (MPA, jPulse MPA, SPA)
- Migration path and best practices

________________________________________________
## v0.8.4, W-071, 2025-09-30

**Commit:** `W-071, v0.8.4: Hello To-Do MVC Demo for Site Development Learning`

**EDUCATIONAL ENHANCEMENT**: Complete Model-View-Controller demonstration with MongoDB integration, REST API patterns, user authentication context, and interactive UI for site developer onboarding and learning.

**Objective**: Make it easy for site developers to create their own MVC trio with MongoDB collection by providing a comprehensive, working example that follows jPulse Framework best practices.

**Key Features**:
- **Complete MVC Pattern**: Full Model-View-Controller demonstration with clear separation of concerns
- **MongoDB Integration**: HelloTodoModel with schema validation, CRUD operations, and statistics
- **REST API Excellence**: HelloTodoController with comprehensive API endpoints (GET, POST, PUT, DELETE)
- **Interactive UI**: Single-page application with real-time updates and user context
- **Educational Value**: Extensive documentation and code comments for learning
- **Auto-Registration**: Enhanced SiteRegistry for automatic API endpoint discovery
- **User Context**: Authentication integration with user information display
- **Framework Integration**: Uses jPulse.UI.confirmDialog, jPulse.dom.ready, ISO date formatting

**Technical Implementation**:
- **Model** (`site/webapp/model/helloTodo.js`): MongoDB schema with validation, CRUD methods, statistics
- **Controller** (`site/webapp/controller/helloTodo.js`): REST API with proper logging, error handling, timing
- **View** (`site/webapp/view/hello-todo/index.shtml`): Interactive UI with educational info box
- **Enhanced SiteRegistry**: Auto-discovery of apiCreate, apiToggle, apiDelete, apiStats methods
- **Dashboard Integration**: Conditional display using `{{#if (file.exists "hello-todo/index.shtml")}}`

**User Experience**:
- **Educational Info Box**: Clear explanation of MVC pattern and how to clone for custom apps
- **User Context Display**: Shows authenticated user information and guest mode
- **Real-time Statistics**: Live counts of total, completed, and pending to-dos
- **Professional UI**: Uses jp-container-1000, jp-card, jp-btn framework styles
- **Mobile Responsive**: Works properly on all device sizes
- **Confirmation Dialogs**: Uses framework's jPulse.UI.confirmDialog for delete operations

**Developer Experience**:
- **"Don't Make Me Think"**: Clear file structure and naming conventions
- **Copy-Paste Ready**: Easy to clone for custom MVC implementations
- **Comprehensive Logging**: Request parameters, timing, and completion status
- **Error Handling**: Proper validation, 404 handling, and user-friendly messages
- **Test Coverage**: Complete model tests with proper mocking
- **Framework Patterns**: Demonstrates all jPulse Framework best practices

**Files Added/Modified**:
- `site/webapp/model/helloTodo.js`: Complete MongoDB model with validation and CRUD
- `site/webapp/controller/helloTodo.js`: REST API controller with comprehensive endpoints
- `site/webapp/view/hello-todo/index.shtml`: Interactive UI with educational content
- `webapp/utils/site-registry.js`: Enhanced auto-registration for CRUD API methods
- `webapp/tests/unit/site/hello-todo-model.test.js`: Comprehensive model test coverage
- `webapp/tests/unit/utils/site-registry.test.js`: Updated tests for enhanced registry
- `webapp/view/home/index.shtml`: Already contained conditional hello-todo dashboard link

**Educational Impact**:
- Perfect onboarding experience for site developers learning MVC patterns
- Clear demonstration of MongoDB integration and schema design
- REST API best practices with proper error handling and logging
- Framework integration patterns (UI components, authentication, styling)
- Ready-to-clone example for custom site development

**Quality Assurance**:
- All 536 tests passing with comprehensive coverage
- Production-ready code with proper error handling
- Security best practices with user authentication context
- Performance optimized with efficient database queries

________________________________________________
## v0.8.3, W-067, 2025-09-29

**Commit:** `W-067, v0.8.3: Critical regression fix - site templates missing from npm package`

**CRITICAL BUG FIX**: Fixed regression where site/ directory templates were completely missing from published npm packages, breaking the W-014 site override system for all fresh installations.

**SECURITY FIX**: Fixed security vulnerability where site/webapp/app.conf (containing session secrets) was being included in npm packages.

**Root Cause**: package.json "files" array was missing "site/" entry, so site templates weren't published to npm.

**Impact**:
- Broke W-014 site override system for all fresh installations
- Fresh sites had empty site/ directories with no hello examples or templates
- Exposed sensitive configuration data in published packages

**Fix Applied**:
- Removed brittle package.json files array approach
- Implemented maintainable .npmignore exclusion-based approach
- Site templates now properly included while sensitive files excluded
- Future-proof: new site files automatically included without manual package.json maintenance
- Added .gitkeep to empty site sub-directories for better onboarding
- jPulse documentation not working: Fixed by correcting jpulse-update.js destination path from webapp/static/assets/jpulse/ to webapp/static/assets/jpulse-docs/

**Files Changed/Added**:
- package.json: Removed files array, now uses .npmignore for exclusions
- .npmignore: Added comprehensive exclusions for sensitive files
- docs/deployment.md: Updated GitHub repository setup documentation
- bin/jpulse-update.js: Fixed documentation path in webapp/static/assets/
- site/webapp/model/.gitkeep: Added to empty sub-directory
- site/webapp/static/assets/.gitkeep: Added to empty sub-directory

**Verification**:
- npm pack confirms site templates included (site/README.md, site/webapp/app.conf.tmpl, controllers, views, etc.)
- Sensitive site/webapp/app.conf properly excluded
- Package size optimized (800.3 kB, 203 files)

________________________________________________
## v0.8.2, W-066, 2025-09-29

**Commit:** `W-066, v0.8.2: Improved site specific docs for better onboarding`

Objectives: Better onboarding experience for site admins and site developers

New "Version Control and Site Management" section in installation document:
- Explain benefits of using version control for jPulse sites
- Step-by-step repository setup instructions
- Complete .gitignore file tailored for jPulse sites
- Security considerations (never commit .env, secrets, etc.)
- Deployment workflow from git repository
- What to include/exclude with clear rationale

Files Modified:
- docs/deployment.md: add new "Version Control and Site Management" section
- docs/template-reference.md: fix URL bug in .css and .js examples
- docs/installation.md: document how to wipe MongoDB data for a clean re-install
- api-reference.md and docs/deployment.md: fix incorrect links to jPulse docs from /jpulse/ to /jpulse-docs/
- site/README.md: reference and link to "Version Control and Site Management" in docs/deployment.md
- reverse sequence in HTML title in all .shtml pages to:
  `<title>Page title - {{app.shortName}}</title>`
- webapp/static/: add updated favicons to static root to new blue jPulse logo:
  - favicon-16x16.png
  - favicon-32x32.png
  - favicon.ico
- bin/test-all.js: add elapsed time to each test, and total time in grand total

________________________________________________
## v0.8.1, W-065, 2025-09-28

**Commit:** `W-065, v0.8.1: Branding: New jPulse Framework logo in the shape of a single pulse wave`

Change the jPulse Framework logo from a "jP" text logo to a round logo with a horizontal white pulse wave on a blue background, which is better brandable and more memorable

Deliverables:
- New jPulse Framework logo in the shape of a single pulse wave
- Improved SVG icons in /jpulse-examples/

________________________________________________
## v0.8.0, W-063, 2025-09-27

**Commit:** `W-063, v0.8.0: Interactive examples system with comprehensive UI demonstrations, syntax-highlighted source code widgets, clipboard functionality, and enhanced onboarding experience`

Implementation of W-063 interactive examples and documentation hub providing comprehensive code demonstrations, syntax-highlighted source code widgets with copy functionality, enhanced UI component showcase, and streamlined onboarding experience with Apache-style home page design for improved developer experience and framework adoption.

Major Features:
- **Interactive Examples System (W-063)**: Complete `/jpulse-examples/` documentation hub with live demonstrations
  - Six comprehensive example pages: index, handlebars, ui-widgets, forms, layout, api integration
  - Interactive code demonstrations with working examples and source code display
  - Cross-linking between documentation and examples for seamless learning experience
  - Professional card-based navigation with clear categorization and descriptions
  - Responsive design with consistent styling and user experience patterns

- **Source Code Widget System**: Syntax-highlighted code blocks with copy functionality
  - `jPulse.UI.sourceCode.register()` and `jPulse.UI.sourceCode.initAll()` API
  - Prism.js integration for syntax highlighting (JavaScript, HTML, CSS, Python, etc.)
  - Copy-to-clipboard functionality with `jPulse.clipboard.copy()` utility
  - Language labels with customizable display (`data-show-lang="true"`)
  - Configurable copy button visibility (`data-show-copy="false"`)
  - Automatic initialization on DOM ready for seamless integration

- **Enhanced UI Widget Showcase**: Comprehensive demonstrations of all jPulse UI components
  - Content Navigation & Show/Hide: tabs, accordion, collapsible widgets
  - Buttons & Dialogs: button variants, modal dialogs, complex nested dialogs
  - Content: form validation, content boxes, source code display
  - Live examples with working JavaScript and proper source code accuracy
  - Enhanced panelHeight API with three options: undefined (natural), 'auto' (equalized), fixed values

- **Streamlined Home Page**: Apache-inspired onboarding experience
  - Clean, professional welcome page with installation confirmation
  - File location guidance and customization instructions
  - Direct navigation links to documentation and examples
  - Reduced from 710 to 168 lines (76% smaller) for faster loading
  - Teaching example using `.local-*` CSS prefix for page-specific styles

User Experience Enhancements:
- **Content Organization**: Logical grouping of widgets and examples by functionality
- **Cross-Linking**: Seamless navigation between documentation and live examples
- **Copy Functionality**: One-click code copying for rapid development workflow
- **Visual Consistency**: Unified styling and interaction patterns across all examples
- **Mobile Responsive**: All examples work properly on mobile devices and tablets

Developer Experience:
- **Complete Source Code**: All examples include accurate, copy-paste ready code
- **Teaching Tools**: Clear separation between framework (`.jp-*`) and local (`.local-*`) styles
- **Comprehensive Testing**: New test suite for source code widget and clipboard functionality
- **Documentation Hub**: Centralized access to all framework capabilities and examples
- **Onboarding Flow**: Clear path from installation confirmation to productive development

Technical Implementation:
- **Prism.js Integration**: Fixed dependency issues with clike.js for JavaScript highlighting
- **Clipboard API**: Modern clipboard integration with fallback support
- **CSS Organization**: Consolidated button and accordion styles for better maintainability
- **Performance**: Default natural panel heights for better performance, explicit opt-in for auto-adjustment
- **Accessibility**: Proper semantic HTML and keyboard navigation support

________________________________________________
## v0.7.21, W-064, 2025-09-25

**Commit:** `W-064, v0.7.21: Complete tab interface widget system with navigation tabs, panel tabs, nested hierarchies, programmatic control API, and professional styling with divider interruption effects`

Implementation of W-064 tab interface widget providing a comprehensive tabbed interface system for both page navigation and content switching within pages, featuring nested tab hierarchies, programmatic control API, professional styling with divider interruption effects, and comprehensive test coverage for enterprise-grade user interface development.

Major Features:
- **Tab Interface Widget System (W-064)**: Complete `jPulse.UI.tabs` implementation for modern tabbed interfaces
  - Unified API: `jPulse.UI.tabs.register(elementId, options, activeTabId)` with handle-based control
  - Automatic tab type detection (navigation vs panel) based on `url` or `panelId` properties
  - Handle object with methods: `activateTab()`, `getActiveTab()`, `refresh()`, `destroy()`
  - Professional CSS styling with `jp-tabs`, `jp-tab`, `jp-panel` class system
  - Responsive design with horizontal scrolling support for tab overflow

- **Navigation Tabs**: Page routing and navigation with URL-based tab definitions
  - Cross-page navigation with consistent tab state management
  - URL routing with `{ id: 'home', label: 'Home', url: '/home/' }` syntax
  - Tooltip support and conditional display with `tabClass` property
  - Spacer elements for flexible tab layout and visual grouping
  - Professional button-like styling with hover states and active indicators

- **Panel Tabs**: Content switching within pages with slide animation support
  - Panel content switching with `{ id: 'tab1', label: 'Tab 1', panelId: 'panel1' }` syntax
  - Slide animation system with CSS transitions and timing control
  - Automatic panel container management and DOM element organization
  - Active panel state management with `jp-panel-active` class system
  - Configurable animation timing and smooth content transitions

- **Nested Tab Hierarchies**: Multi-level tab systems for complex interfaces
  - Independent nested tab instances with proper visual containment
  - Department → Engineering → Dashboard/R&D/SCM/SVT/DevOps hierarchy example
  - Proper visual nesting with tabs contained within parent panels
  - Separate initialization and control for each nesting level
  - Clean visual hierarchy with appropriate heading levels (h4 → h5 → h6)

- **Professional Visual Design**: Enterprise-grade styling with divider interruption effects
  - Active tab connection to content panels with seamless visual flow
  - Divider interruption using pseudo-elements with white background coverage
  - Inactive tabs styled as non-intrusive buttons with rounded corners
  - Gradient backgrounds and proper z-index layering for visual depth
  - Responsive design with mobile-friendly touch targets and spacing

User Experience Enhancements:
- **Programmatic Control API**: Handle-based methods for external tab control
  - `handle.activateTab(tabId)` for programmatic tab switching
  - `handle.getActiveTab()` for current state inspection
  - Custom event dispatching with `jp-tab-changed` events
  - Callback system with `onTabChange(tabId, previousTabId, tabData)` support
  - Integration with external controls and automation systems

- **Configuration Flexibility**: Comprehensive options for diverse use cases
  - Active tab parameter precedence: `activeTabId` parameter overrides `options.activeTab`
  - Disabled tab support with `disabled: true` property
  - Icon support with `icon` property for visual enhancement
  - Conditional display with `tabClass` for role-based tab visibility
  - Responsive scrolling with `responsive: 'scroll'` option

- **Comprehensive Demo Implementation**: Production-ready examples in home page
  - Navigation tabs demo with page routing examples
  - Panel tabs demo with content switching and slide animations
  - Nested tabs demo with department → engineering → sub-department hierarchy
  - Programmatic control demo with step-by-step tab automation
  - Visual styling examples with clean, professional appearance

Technical Implementation:
- **Robust Architecture**: Clean separation of concerns with internal function organization
  - Internal functions prefixed with underscore (`_setup`, `_createTabStructure`, `_switchPanels`)
  - Proper DOM manipulation with element creation and class management
  - Event handling with click listeners and custom event dispatching
  - Configuration validation and error handling with console warnings
  - Memory management with proper cleanup in `destroy()` method

- **CSS Framework Integration**: Professional styling integrated with existing `jp-*` class system
  - `.jp-tabs`, `.jp-tabs-list`, `.jp-tab`, `.jp-tab-active` class hierarchy
  - `.jp-tabs-navigation`, `.jp-tabs-panel` type-specific styling
  - `.jp-panel`, `.jp-panel-active` content management classes
  - Responsive design with media queries for mobile optimization
  - Animation classes with `.jp-panel-sliding` for smooth transitions

- **Comprehensive Test Coverage**: Production-ready validation with 25+ new test cases
  - Tab registration and API testing with handle object validation
  - Tab type detection testing (navigation vs panel based on properties)
  - Tab structure creation testing with proper DOM element generation
  - Tab activation and switching testing with programmatic control
  - Configuration options testing (disabled tabs, icons, responsive scrolling)
  - Active tab parameter precedence testing with override behavior
  - Handle methods testing (refresh, destroy, getActiveTab)
  - Panel animation testing with slide transition validation

Developer Experience:
- **Intuitive API Design**: Clean, object-oriented interface following established patterns
  - Consistent with existing `jPulse.UI.accordion` and `jPulse.UI.collapsible` widgets
  - Handle-based methods avoiding string ID dependencies in application code
  - Clear separation between navigation and panel tab functionality
  - Comprehensive documentation with inline code examples
  - Error handling with descriptive console warnings for debugging

- **Update-Safe Implementation**: Framework enhancement without breaking changes
  - Added to existing `jPulse.UI` namespace without modifying existing widgets
  - CSS classes follow established `jp-*` naming convention
  - No conflicts with existing accordion or collapsible functionality
  - Backward compatible with existing UI widget implementations
  - Clean integration with site customization system

________________________________________________
## v0.7.20, W-062, 2025-09-24

**Commit:** `W-062, v0.7.20: Complete nested handlebars support with multi-line blocks, left-to-right processing, and comprehensive test coverage for complex template scenarios`

Implementation of W-062 nested handlebars support enabling complex template scenarios with nested {{#if}} and {{#each}} blocks, multi-line block support, efficient left-to-right processing algorithm, and comprehensive test coverage for production-ready template development capabilities.

Major Features:
- **Nested Handlebars Support (W-062)**: Complete implementation of nested block handlebars for complex template scenarios
  - Nested {{#if}} blocks within {{#each}} loops with proper context management
  - Nested {{#each}} loops for multi-dimensional data structures (books → chapters)
  - Multi-level nesting with 16-level recursion depth protection
  - Left-to-right processing algorithm ensuring correct evaluation order
  - Efficient regex-based 3-phase approach: annotation, resolution, cleanup

- **Multi-line Block Support**: Production-ready multi-line template processing
  - Multi-line {{#if}} blocks spanning multiple lines with proper whitespace handling
  - Multi-line {{#each}} blocks for complex HTML structure generation
  - Regex dotall modifier (s flag) for cross-line pattern matching
  - Preserved formatting and indentation in template output
  - Enhanced readability for complex template structures

- **Advanced Template Processing Engine**: Robust left-to-right evaluation system
  - Single regex pattern handling both block and regular handlebars simultaneously
  - Proper context management for nested {{#each}} iterations (@index, @key, this)
  - Encapsulated helper functions with underscore prefix for clean architecture
  - Efficient recursive processing without redundant annotation phases
  - Standardized error handling with descriptive HTML comments

- **Comprehensive Test Coverage**: Production-ready validation with 576+ tests
  - 14 new nested handlebars test cases covering all nesting scenarios
  - Array iteration with nested conditionals and proper context isolation
  - Object iteration with nested loops and multi-dimensional data structures
  - Multi-line block processing with complex HTML generation
  - Edge case handling for empty arrays, null values, and error conditions
  - Test consolidation into main view.test.js for improved maintainability

Template Development:
- **Enhanced Template Capabilities**: Powerful nested structures for complex applications
  - User management interfaces with nested user lists and conditional active badges
  - Product catalogs with nested categories and conditional availability displays
  - Navigation systems with nested menu items and dynamic styling
  - Data tables with nested row details and conditional formatting
  - Dashboard widgets with nested data visualization and interactive elements

- **Developer Experience Improvements**: Intuitive nested syntax with comprehensive error handling
  - Natural nesting syntax following Handlebars.js conventions
  - Clear error messages for debugging nested template issues
  - Multi-line support for readable template organization
  - Comprehensive documentation with practical nested examples
  - Enhanced test framework supporting complex template scenarios

Framework Architecture:
- **Clean Code Architecture**: Encapsulated helper functions with consistent naming
  - All handlebars helper functions moved inside processHandlebars with _ prefix
  - Consistent import usage eliminating global/local variable mixing
  - ES module export compatibility for modern JavaScript standards
  - Improved code organization with clear separation of concerns
  - Enhanced maintainability through function encapsulation

- **Performance Optimized Processing**: Efficient nested evaluation without redundant operations
  - Single-pass annotation phase for entire template content
  - Efficient recursive resolution with proper context passing
  - Minimal memory overhead for nested iteration contexts
  - Optimized regex patterns for fast pattern matching
  - Left-to-right processing ensuring correct evaluation order

Testing and Quality Assurance:
- **Comprehensive Test Suite**: 576+ tests with 100% pass rate including nested scenarios
  - All existing functionality preserved during nested implementation
  - New nested handlebars test cases covering complex template scenarios
  - Multi-line block processing validation with proper formatting
  - Error handling verification for edge cases and invalid inputs
  - Performance testing for nested loops with large datasets
  - Test file consolidation improving maintainability and organization

________________________________________________
## v0.7.19, W-061, 2025-09-23

**Commit:** `W-061, v0.7.19: Complete {{#each}} handlebars helper implementation with array and object iteration, special context variables, and comprehensive error handling`

Implementation of W-061 {{#each}} handlebars helper with comprehensive iteration support for arrays and objects, special context variables (@index, @first, @last, @key), nested property access, and robust error handling for enhanced template development capabilities.

Major Features:
- **{{#each}} Handlebars Helper (W-061)**: Complete iteration support for dynamic template content
  - Array iteration with {{#each array}}{{@index}}: {{this}}{{/each}} syntax
  - Object iteration with {{#each object}}{{@key}}: {{this}}{{/each}} syntax
  - Special context variables: @index (zero-based), @first/@last (boolean flags), @key (property names)
  - Nested property access with {{this.property.subproperty}} dot notation
  - Full recursive handlebars processing within iteration blocks

- **Enhanced Template Context System**: Rich iteration context with special variables
  - @index: Zero-based index for arrays, iteration count for objects
  - @first: Boolean flag indicating first iteration (useful for styling)
  - @last: Boolean flag indicating last iteration (useful for separators)
  - @key: Property name when iterating over object properties
  - this: Current array element or object property value with full dot notation support

- **Robust Error Handling**: Production-ready error management for iteration edge cases
  - Graceful handling of null/undefined values (returns empty string)
  - Clear error messages for non-iterable values (strings, numbers, functions)
  - HTML comment error output: <!-- Error: Cannot iterate over non-iterable value: string -->
  - Maintains template stability even with invalid data types

- **Performance Optimized Implementation**: Efficient iteration for production use
  - Optimized for large arrays and complex objects
  - Minimal memory overhead with efficient context creation
  - Recursive depth protection consistent with existing handlebars system
  - Type-flexible handling of mixed data types in objects

Template Development:
- **Enhanced Template Capabilities**: Powerful iteration for dynamic content generation
  - Navigation menu generation with {{#each navigationItems}}
  - Data table creation with {{#each tableData}}
  - Configuration display with {{#each settings}}
  - User interface lists with {{#each users}}
  - Complex nested object iteration for employee directories, product catalogs

- **Developer Experience Improvements**: Intuitive syntax following Handlebars.js conventions
  - Standard {{#each}} syntax familiar to developers
  - Rich context variables for flexible template logic
  - Comprehensive documentation with practical examples
  - Integration with existing {{#if}} conditionals for complex templates

Framework Quality:
- All 469 unit tests passing including 11 new comprehensive {{#each}} test cases
- Production-ready iteration system with complete error handling
- Enhanced template reference documentation with practical examples
- Seamless integration with existing handlebars infrastructure

________________________________________________
## v0.7.18, W-060, 2025-09-23

**Commit:** `W-060, v0.7.18: Complete TSV logging system conversion with scope-based organization, standardized API request tracking, and enhanced analytics capabilities`

Implementation of W-060 TSV logging system with comprehensive conversion from comma-space to tab-separated format, complete scope-based log organization, standardized API request tracking across all endpoints, and enhanced analytics capabilities for monitoring tools.

Major Features:
- **TSV Logging System Conversion (W-060)**: Complete migration to tab-separated values format
  - Converted all log output from comma-space separator to tab separator for easy parsing
  - Enhanced CommonUtils.formatLogMessage with intuitive parameter order (scope, message, level, req)
  - Implemented scope-based log organization with consistent API tracking patterns
  - Added enhanced message truncation (250 chars: 200 start + 50 end) for large payloads
  - Maintained backward compatibility while improving analytics capabilities

- **Standardized API Request Tracking**: Complete lifecycle logging for all API endpoints
  - Added logRequest entries to all API methods for comprehensive request tracking
  - Implemented consistent success/error logging pattern across all controllers
  - Enhanced timing information with "success: ... completed in Xms" format
  - Added logging for unknown API endpoints (404 cases) with proper error tracking
  - Standardized message prefixes: "success: ..." for successful operations, "error: ..." for failures

- **Scope-Based Log Organization**: Clean separation of concerns with structured logging
  - LogController methods now accept (req, scope, message) parameters for clear categorization
  - Implemented scope patterns: auth.login, config.get, user.search, markdown.api, etc.
  - Enhanced logRequest format with ==scope== for better human scanning of request events
  - Consistent scope usage across framework and site controllers for unified logging

- **Enhanced Analytics Capabilities**: Production-ready log format for monitoring tools
  - TSV format enables easy parsing by analytics tools and log processors
  - Structured scope-based organization for efficient filtering and analysis
  - Complete request lifecycle tracking from start (logRequest) to end (logInfo/logError)
  - Enhanced message truncation prevents log bloat while preserving essential information
  - Consistent timing information for performance monitoring and optimization

Framework Quality:
- All 545 tests passing including comprehensive logging functionality verification
- Production-ready TSV logging system with scope-based organization
- Enhanced API request tracking with complete lifecycle logging
- Improved analytics capabilities with structured log format for monitoring tools

________________________________________________
## v0.7.17, W-059, 2025-09-23

**Commit:** `W-059, v0.7.17: Complete markdown documentation filtering system with .jpulse-ignore functionality and enhanced test runner with color support`

Implementation of W-059 markdown documentation filtering system with comprehensive .jpulse-ignore functionality, complete API documentation, enhanced test runner with color support, and thorough testing coverage.

Major Features:
- **Markdown Documentation Filtering (W-059)**: Complete .jpulse-ignore implementation for content control
  - Added .jpulse-ignore file support in namespace roots (e.g., docs/.jpulse-ignore)
  - Implemented gitignore-like pattern matching with wildcard support (*, ?) and exact matches
  - Directory pattern support with trailing slash syntax (dev/design/) for excluding entire directories
  - File pattern support for excluding specific markdown files (*.backup.md, draft-*.md)
  - Comment support with # prefix and empty line handling for maintainable ignore files

- **Enhanced Markdown Controller**: Robust filtering integration with existing functionality
  - Added _loadIgnorePatterns() method for parsing .jpulse-ignore files with error handling
  - Implemented _shouldIgnore() method with comprehensive pattern matching logic
  - Modified _scanMarkdownFiles() to filter ignored files and directories at all hierarchy levels
  - Maintained backward compatibility with existing caching and directory listing functionality
  - Preserved hierarchical structure and README merging while respecting ignore patterns

- **Comprehensive Test Coverage**: 12 new tests ensuring reliable ignore functionality
  - Pattern parsing tests (4 tests): ignore file loading, comment handling, pattern compilation
  - Ignore logic tests (5 tests): exact matches, wildcards, directory patterns, nested paths
  - Integration tests (2 tests): full directory scanning with filtering, ignore file absence handling
  - Manual API testing confirmed dev/design/ directory exclusion and *.save* file filtering

- **Complete API Documentation**: Enhanced markdown API reference with ignore functionality
  - Added comprehensive Markdown Documentation API section to api-reference.md
  - Documented GET /api/1/markdown/:namespace/ and GET /api/1/markdown/:namespace/:path endpoints
  - Included namespace resolution, file filtering, caching behavior, and example requests
  - Added ignore pattern syntax documentation with practical examples and use cases

- **Enhanced Test Runner**: Improved visual feedback with color support
  - Added ANSI color codes for green PASSED and red FAILED status indicators
  - Enhanced readability across all test output with consistent color scheme
  - Maintained cross-platform compatibility with terminal color support
  - Improved user experience for quick visual scanning of test results

Framework Quality:
- All tests passing including 12 new markdown ignore functionality tests
- Production-ready .jpulse-ignore functionality with comprehensive pattern support
- Enhanced documentation system with content filtering capabilities for development workflows
- Improved developer experience with colored test output and clear visual feedback

________________________________________________
## v0.7.16, W-058, 2025-09-23

**Commit:** `W-058, v0.7.16: Standardized error handling across all controllers with enhanced sendError functionality and dynamic test statistics framework`

Complete implementation of W-058 standardized error handling with comprehensive sendError functionality, enhanced test framework with dynamic statistics parsing, and consistent output formatting across all test buckets.

Major Features:
- **Standardized Error Handling (W-058)**: Complete migration to global.CommonUtils.sendError across all controllers
  - Updated config.js, log.js, user.js, view.js controllers to use consistent sendError function
  - Enhanced site/webapp/controller/hello.js with standardized error handling (no i18n)
  - Maintained existing error codes while adding new ones following UPPER_CASE format
  - Added comprehensive i18n support for error messages in English and German translations

- **Enhanced sendError Functionality**: Robust error handling with debugging support
  - Added optional details parameter to preserve error.message for API debugging
  - Intelligent request type detection (API vs web) for appropriate response formatting
  - JSON responses for /api/ requests with structured error information
  - Redirect responses for web requests to user-friendly error pages
  - Consistent HTTP status codes and error code propagation

- **Comprehensive Test Coverage**: 13 new sendError tests ensuring reliability
  - API request testing with and without code/details parameters
  - Web request testing with URL encoding and redirect validation
  - Request type detection verification for various path patterns
  - Error response structure consistency and HTTP status code validation
  - Mocking framework integration for Express res object methods

- **Dynamic Test Statistics Framework**: Complete elimination of hardcoded test statistics
  - Enhanced all 5 test buckets (CLI Tools, Enhanced CLI, MongoDB, Unit Tests, Integration Tests) with dynamic parsing
  - Standardized output format "Total Tests: X, Passed: Y, Failed: Z" across non-Jest test buckets
  - Enhanced CLI Tools with 8 individual tracked tests (vs previous 1 assumed test)
  - Verified failure statistics parsing works correctly for all test bucket types
  - Improved test runner with comprehensive output parsing and error handling

- **CLI Tools Enhancement**: Detailed test tracking and standardized reporting
  - Converted monolithic CLI test into 8 individual tracked tests with async support
  - Added runTest() function for consistent test execution and result tracking
  - Enhanced validation coverage: package.json structure, template expansion, framework files, configuration syntax, PM2 ecosystem, environment variables, shell scripts, setup detection
  - Standardized output format matching Enhanced CLI and MongoDB test buckets

Framework Quality:
- All 544 tests passing (534 passed, 10 skipped) with accurate dynamic statistics
- Complete error handling consistency across all controllers and site overrides
- Enhanced debugging capabilities with preserved error details in API responses
- Verified test framework reliability with both success and failure scenarios
- Maintained backward compatibility while improving error handling standardization

________________________________________________
## v0.7.15, W-054, 2025-09-18

**Commit:** `W-054, v0.7.15: Deployment documentation simplification, troubleshooting enhancements, and comprehensive test framework`

Complete implementation of W-054 deployment documentation simplification and troubleshooting with enhanced testing framework, critical bug fixes, and "don't make me think" deployment experience.

Major Features:
- **Enhanced CLI Testing Framework (W-054)**: 17 new deployment validation tests
  - Template variable expansion validation preventing configuration failures
  - MongoDB setup validation with password hashing compatibility verification
  - Cross-platform compatibility testing for shell scripts and npm environments
  - Environment variable consistency testing ensuring .env matches template structure
  - Integrated into main test suite with individual test commands for targeted debugging

- **Critical Bug Fixes (13 total)**: Complete resolution of deployment-blocking issues
  - Fixed SESSION_SECRET auto-generation using proper crypto.randomBytes with ES modules
  - Resolved MongoDB authentication setup order preventing "Command createUser requires authentication" errors
  - Fixed MongoDB YAML configuration syntax ensuring proper security section formatting
  - Corrected MongoDB password hashing to match jPulse application bcrypt implementation
  - Fixed template variable expansion preventing %GENERATION_DATE%, %JPULSE_FRAMEWORK_VERSION% failures
  - Resolved PM2 startup configuration documentation with clear manual step instructions
  - Fixed shell script compatibility removing CommonJS require() statements in ES module context
  - Corrected environment variable sourcing in npm scripts for proper configuration loading

- **Symbolic Logs Directory**: Convenient developer access to system logs
  - Creates symbolic link from site root `logs/` to system log directory (e.g., `/var/log/jpulse.net/`)
  - Maintains proper system logging while providing convenient site-level access
  - Graceful fallback if symlink creation fails due to permissions

- **Unified Configuration Architecture**: Eliminated duplication and inconsistencies
  - Consolidated CONFIG_DEFINITIONS and VARIABLE_REGISTRY into unified CONFIG_REGISTRY
  - Implemented single expandAllVariables() function for consistent template processing
  - Enhanced MongoDB setup with robust user detection and authentication testing

Production Validation:
- Fresh install testing on jpulse.net production server with complete success
- MongoDB authentication setup working correctly with proper user creation
- PM2 clustering operational with 2 instances and proper logging
- All 519+ tests passing including new enhanced validation tests
- Zero deployment failures during fresh install process

________________________________________________
## v0.7.3, W-053, 2025-09-15

**Commit:** `W-053, v0.7.3: Enhanced deployment validation, fixed critical deployment bugs, and improved update mechanism`

Complete implementation of W-053 deployment configuration templates and validation with production-ready features.

Major Features:
- **Enhanced Deployment Validation (W-053)**: Comprehensive deployment testing suite
  - Production-grade deployment validation with `install-test.sh`
  - Enhanced update safety with dry-run support preventing data loss
  - Context-aware testing respecting dev vs prod deployment settings
  - Comprehensive unit and integration tests for deployment validation

- **Critical Deployment Bug Fixes**: Resolution of deployment-blocking issues
  - Enhanced MongoDB error handling with password validation
  - PM2 configuration consistency improvements (dev/prod)
  - Log directory ownership fixes for proper user permissions
  - Enhanced environment variable management with deployment context

Technical Improvements:
- Production nginx configuration templates with security hardening
- PM2 ecosystem templates with clustering and monitoring
- SSL certificate automation with Let's Encrypt integration
- jpulse-update CLI tool with dry-run support
- Comprehensive deployment troubleshooting documentation

________________________________________________
## v0.7.0, W-015, 2025-09-13

**Commit:** `W-015, v0.7.0: Deployment: Clean Onboarding Strategy with Complete Automation`

Complete implementation of W-015 clean deployment strategy with "don't make me think" automation.

Major Features:
- **Clean Deployment Strategy (W-015)**: Complete "don't make me think" deployment automation
  - Interactive setup with `npx jpulse-configure` for site creation
  - Automated system installation with `jpulse-install.sh`
  - MongoDB setup automation with `mongodb-setup.sh`
  - Production templates with nginx, PM2, and SSL configuration
  - Comprehensive validation with `install-test.sh`

- **Enhanced Package Distribution**: npm-based site creation workflow
  - Sites created independently using @jpulse/framework npm package
  - Clean separation between framework and site repositories
  - Automated dependency management and version control

Technical Improvements:
- Production-grade deployment scripts with enhanced error handling
- MongoDB security configuration with authentication setup
- PM2 clustering configuration for production scalability
- nginx integration with SSL certificate support
- Comprehensive system validation covering all deployment components

________________________________________________
## v0.6.7, W-050, 2025-09-13

**Commit:** `Checkpoint commit 5 for: W-015: deployment: strategy for clean onboarding`

Objective: clean separation of code and data, so that a site owner can maintain their own reporsitory for site/*

________________________________________________
## v0.6.6, W-051, 2025-09-12

**Commit:** `W-051, v0.6.6: Infrastructure: Framework Package Distribution`

Enhanced framework package distribution with improved site creation workflow and deployment automation foundation.

________________________________________________
## v0.6.0, W-051, 2025-09-11

**Commit:** `W-051, v0.6.0: Infrastructure: Framework Package Distribution`

Complete implementation of W-051 framework package distribution system.

Major Features:
- **Framework Package Distribution (W-051)**: npm-based distribution system
  - Sites created using `npx jpulse-configure` command
  - Clean separation between framework and site repositories
  - Automated framework file synchronization with `jpulse-update`
  - Version-controlled site customizations in `site/` directory

________________________________________________
## v0.5.5, W-052, 2025-09-11

**Commit:** `W-052, v0.5.5: Dual licensing implementation with AGPL v3 migration and commercial licensing foundation`

Complete implementation of W-052 dual licensing system with AGPL v3 migration.

Major Features:
- **Dual Licensing System (W-052)**: AGPL v3 open source with commercial licensing options
  - AGPL v3 license for open source projects, educational use, and government applications
  - Commercial licensing available for proprietary applications and SaaS products
  - Clear licensing guidelines and decision framework for users
  - Enterprise support and commercial features available with commercial license

________________________________________________
## v0.5.4, W-049, 2025-09-11

**Commit:** `W-049, v0.5.4: Complete markdown documentation system with API standardization, i18n support, comprehensive testing, and dependency cleanup`

Complete implementation of the W-049 markdown documentation system with production-ready features and comprehensive enhancements.

Major Features:
- **Markdown Documentation System (W-049)**: Full-featured documentation system
  - Created markdown.api controller with standardized success/error responses
  - Comprehensive i18n support for all user-facing messages
  - Consistent LogController.logError for all error cases
  - Standardized CommonUtils.sendError() usage across all API endpoints
  - Automatic title formatting with appConfig.controller.markdown.titleCaseFix

- **View System Improvements**: Clean hierarchical navigation
  - Created jpulse view with clean hierarchical navigation structure
  - Consistent jp-* and local-* CSS class prefixes
  - Enhanced jpulse-common.css with improved presentation styling
  - Proper nested HTML structure for documentation sidebar

- **Testing & Quality**: Comprehensive test coverage and dependency optimization
  - Complete unit test coverage for markdown controller (11/11 tests)
  - Updated w047-site-files integration tests
  - Removed problematic integration tests causing import.meta issues
  - Removed obsolete supertest dependency (17 packages eliminated)

- **Internationalization**: Full i18n support
  - Added controller.markdown translations for English and German
  - Added view.jpulse translations for English and German
  - Consistent i18n message patterns across system

- **Architecture Compliance**: Full W-014 site override support
  - Proper file resolution priority (site files first, framework fallback)
  - Clean separation between framework and site-specific code
  - Namespace-agnostic template system for any documentation namespace

________________________________________________
## v0.5.3, W-046, 2025-09-11

**Commit:** `W-046, v0.5.3: Complete documentation restructure with user/developer separation, focused reference guides, and enterprise-ready navigation system`

Complete implementation of W-046 documentation restructuring with comprehensive user/developer separation.

Major Features:
- **Documentation Restructuring (W-046)**: Complete separation of user-facing and developer-facing documentation
  - Focused API reference exclusively for /api/1/* REST endpoints with routing information
  - Complete front-end development guide covering jPulse JavaScript framework and utilities
  - Comprehensive style reference documenting complete jp-* CSS framework with components
  - Template reference covering server-side Handlebars system with security features

________________________________________________
## v0.5.2, W-048, 2025-09-11

**Commit:** `W-048, v0.5.2: Complete enterprise UI widget system with draggable dialogs, complex form interactions, accordion components, and comprehensive test coverage`

Complete implementation of W-048 enterprise UI widget system with native JavaScript widgets.

Major Features:
- **Enterprise UI Widget System (W-048)**: Complete native JavaScript widget library
  - jPulse.UI.alertDialog() and jPulse.UI.infoDialog() with draggable headers
  - jPulse.UI.confirmDialog() with enterprise-grade custom callbacks and nested workflows
  - jPulse.UI.accordion.register() with flexible decoration detection
  - Dialog stacking with automatic z-index management and viewport bounds
  - Promise-based APIs with comprehensive callback support and mobile-responsive design

________________________________________________
## v0.5.1, W-047, 2025-09-11

**Commit:** `W-047, v0.5.1: Complete site-specific coding and styling guidelines with comprehensive documentation, template system, and interactive demo implementation`

Complete implementation of W-047 site-specific development guidelines with comprehensive documentation.

Major Features:
- **Site Development Guidelines (W-047)**: Complete guidelines for site-specific coding and styling
  - jpulse-common.css.tmpl and jpulse-common.js.tmpl template files with site-* CSS prefix convention (renamed from site-common.* in W-098)
  - JavaScript extension pattern extending jPulse.site namespace for clear source identification
  - Automatic file detection and loading following "don't make me think" principle
  - Comprehensive site/README.md with development guidelines, best practices, and examples

________________________________________________
## v0.5.0, W-014, 2025-09-06

**Commit:** `W-014, v0.5.0: Complete site override architecture enabling seamless framework updates with comprehensive customization system`

Implemented comprehensive site customization system enabling seamless framework updates while preserving site-specific modifications.

Major Features:
- **Site Override Architecture (W-014)**: Complete framework/site separation system
  - Automatic file resolution priority: `site/webapp/` → `webapp/` (framework defaults)
  - Auto-discovery of site controllers and APIs with zero manual route registration
  - Configuration merging: framework defaults + site-specific overrides
  - Context extension system allowing sites to extend template data
  - Protected paths safe from framework updates (`site/`, `plugins/`, `.jpulse/site-*`)
  - "Don't make me think" principle - no manual configuration required

- **PathResolver System**: Intelligent module resolution with override priority
  - Resolves views, controllers, and static assets with site override support
  - Performance optimized - checks site path first, framework fallback
  - Comprehensive error handling and debugging support
  - Full test coverage with 14 passing tests

- **SiteRegistry System**: Automatic controller and API discovery
  - Scans `site/webapp/controller/` for controllers with `api()` methods
  - Dynamically registers API routes under `/api/1/[controller-name]`
  - Eliminates manual route registration - true auto-discovery
  - Consistent API endpoint patterns across framework and sites

- **Configuration Consolidation**: Enhanced multi-source config merging
  - Deep merging of `webapp/app.conf` (framework) + `site/webapp/app.conf` (site)
  - Timestamp-based cache invalidation for optimal performance
  - Source tracking in `.jpulse/config-sources.json` for debugging
  - Maintains backward compatibility with existing configurations

- **ContextExtensions System**: Template data extension framework
  - Provider-based system for extending Handlebars context
  - Site controllers can add custom variables and functions to templates
  - Priority-based provider system for conflict resolution
  - Performance optimized with module-level imports

- **Demo Implementation**: Working hello-world example
  - Site controller at `site/webapp/controller/hello.js` with API method
  - Site view at `site/webapp/view/hello/index.shtml` with interactive demo
  - API endpoint `/api/1/hello` demonstrating site override functionality
  - Interactive client-side demo using `jPulse.api.call()`

- **Comprehensive Testing**: Production-ready test coverage
  - 28 new tests covering all W-014 functionality
  - PathResolver: 14/14 tests passing (module resolution, performance, edge cases)
  - SiteRegistry: Comprehensive test suite (temporarily compatibility issues resolved)
  - Integration tests demonstrating "don't make me think" principle
  - All existing 416 tests continue passing - zero regressions

- **Developer Experience**: Clean, intuitive API design
  - Zero configuration required - works out of the box
  - Clear separation between framework and site code
  - Excellent error messages and debugging information
  - Follows established project patterns and conventions

________________________________________________
## v0.4.10, W-041, 2025-09-06

**Commit:** `W-041, v0.4.10: Complete site configuration management system with intuitive admin interface and comprehensive validation`

Implemented comprehensive site configuration management system for administrators.

Major Features:
- **Site Configuration Management (W-041)**: Complete admin configuration system
  - Intuitive admin interface at `/admin/config.shtml` for site configuration
  - Email settings management (SMTP server, port, user, password, TLS)
  - Site message management (broadcast messages)
  - Smart default "site" config creation with localhost-friendly defaults
  - Password visibility toggle with eye icon for better UX
  - Form dirty detection with save/cancel functionality
  - Comprehensive validation with admin email requirement
  - Full i18n support (English/German) following project patterns

- **Enhanced ConfigModel**: Added smtpPort field with proper validation (1-65535 range)
  - Updated schema, validation, and default values
  - Maintains backward compatibility with existing configs
  - Comprehensive email format validation

- **ConfigController Enhancements**: Smart default config handling
  - Auto-creates default "site" config when accessed
  - Clean API design using `/api/1/config/site` endpoint
  - Proper error handling and logging throughout

- **Comprehensive Testing**: Production-ready test coverage
  - 10 comprehensive config model tests covering validation logic
  - Schema validation, default values, and email validation tests
  - Clean test architecture without database dependencies
  - All 408 tests passing with seamless integration

- **Code Quality**: Clean, maintainable implementation
  - Removed unused configuration complexity
  - YAGNI principle applied for simpler codebase
  - Production-ready with excellent developer experience

________________________________________________
## v0.4.9, W-044, 2025-09-05

**Commit:** `W-044, v0.4.9: CSS prefix convention for clean "don't make me think" style organization with zero cognitive load`

Implemented clear CSS prefix convention eliminating cognitive load when working with styles.

Major Features:
- **CSS Prefix Convention (W-044)**: Perfect "don't make me think" CSS organization
  - `jp-*` prefix for common framework styles (always in `jpulse-common.css`)
  - `local-*` prefix for page-specific styles (always in current page's `<style>` section)
  - Zero cognitive load - prefix tells you exactly where to find any style
  - No naming conflicts - impossible to accidentally override common styles
  - Better searchability - `grep "jp-"` finds common, `grep "local-"` finds page-specific

- **Complete Style Refactoring**: All page-specific styles converted to `local-*` prefix
  - Auth pages (login, signup, logout) - All `jp-auth-*`, `jp-signup-*` styles converted
  - Admin pages - All `jp-users-*`, `jp-edit-btn` styles converted
  - User profile - All `jp-profile-*` styles converted
  - Proper scoping of page-specific overrides within `local-*` containers

- **Comprehensive Documentation**: Added detailed CSS prefix convention guide
  - Clear examples and migration patterns in `developers.md`
  - Benefits and usage documentation
  - Searchability improvements and maintenance guidelines

Technical Details:
- Maintained all common CSS classes with `jp-*` prefixes for framework consistency
- Preserved all existing functionality and styling - zero breaking changes
- All 398 tests continue to pass - no functionality impacted
- Perfect adherence to "don't make me think" design principles

________________________________________________
## v0.4.8, W-043, 2025-09-05

**Commit:** `W-043, v0.4.8: Global rename jPulseCommon to jPulse for improved developer productivity and framework extensibility`

Global rename from jPulseCommon to jPulse for improved developer productivity.

Major Features:
- **Global Object Rename (W-043)**: Renamed `jPulseCommon` to `jPulse` across entire framework
  - 33% reduction in typing (jPulse vs jPulseCommon)
  - Improved developer ergonomics and productivity
  - Cleaner, more concise API calls throughout codebase
  - Enhanced framework extensibility for future jPulseAdmin, jPulseAuth objects

- **Comprehensive Refactoring**: Updated all references across 15+ files
  - All view templates updated with new object name
  - JavaScript utilities and API calls converted
  - Documentation and examples updated
  - Maintained full backward compatibility during transition

- **Enhanced Developer Experience**: Streamlined API with shorter, cleaner syntax
  - `jPulse.form.handleSubmission()` instead of `jPulseCommon.form.handleSubmission()`
  - `jPulse.UI.toast.error()` instead of `jPulseCommon.showSlideDownError()`
  - Consistent naming across all framework utilities

Technical Details:
- All functionality preserved - zero breaking changes
- Comprehensive test coverage validates framework integrity
- Version updated to v0.4.8 across all affected files
- Ready for continued development with improved productivity

________________________________________________
## v0.4.7, W-042, 2025-09-05

**Commit:** `W-042, v0.4.7: Enhanced form submission system with critical bug fixes, improved developer experience, and comprehensive test coverage`

Enhanced form submission system with critical bug fixes and improved developer experience.

Major Features:
- **Critical Bug Fix (W-042)**: Fixed slide-down message accumulation bug
  - Resolved multiple event handler binding issue in signup form causing duplicate API calls
  - Changed `autoBind` default from `true` to `false` for safer API design
  - Eliminated error message stacking with proper event handler management
  - Single form submission now results in single API call and single error message

- **Enhanced Form Submission API**: New dual-function approach for different use cases
  - `jPulse.form.bindSubmission()` for simple forms with automatic event binding
  - `jPulse.form.handleSubmission()` for custom logic with manual event handling
  - Comprehensive configuration options supporting all form submission scenarios
  - "Don't make me think" API design with safe defaults and explicit opt-ins

- **Comprehensive Test Coverage**: Complete test suite for form submission logic
  - 7 comprehensive test cases covering both `bindSubmission` and `handleSubmission` functions
  - Proper mocking of `jPulse.apiCall` instead of direct `fetch` mocking
  - Test isolation improvements with `jest.clearAllMocks()` and proper cleanup
  - Fixed mock state leakage between tests ensuring reliable test execution

Technical Improvements:
- Enhanced API design following "safe by default" principle preventing common developer mistakes
- Improved test infrastructure with proper mocking at correct abstraction level
- Better error handling with automatic message clearing and smart error display logic
- Developer experience improvements with clear function separation and comprehensive documentation

Bug Fixes:
- Fixed slide-down message accumulation causing multiple identical error messages
- Resolved double event binding issue in form submission handlers
- Fixed test mock state leakage causing false test failures
- Corrected form validation logic to work properly in test environments

Development Impact:
- Safer form submission API prevents common bugs like double event binding
- Comprehensive test coverage ensures reliability of form handling logic
- Improved developer experience with clear API design and better documentation
- Enhanced framework stability with proper error message management

________________________________________________
## v0.4.6, W-039, 2025-09-05

**Commit:** `W-039, v0.4.6: Complete user management system with admin users page, user dashboard, enhanced profile page, and production-ready collapsible component with comprehensive test coverage`

Complete user management system implementation with admin users page, user dashboard, enhanced profile page, and production-ready collapsible component.

Major Features:
- **User Management System (W-039)**: Complete administrative user management interface
  - Admin users page moved from `user/index.shtml` to `admin/users.shtml` with proper role-based access
  - Advanced search functionality with name, email, and role filtering
  - User management actions with proper authentication and authorization
  - Clean separation between admin functionality and user-facing features

- **User Dashboard**: New user-centric dashboard with icon-based navigation
  - Activity statistics display with user engagement metrics
  - Icon-based navigation cards for Profile and conditional Site Administration access
  - Minimal, clean design focusing on user needs rather than administrative functions
  - Responsive layout with proper mobile support

- **Enhanced Profile Page**: Unified edit mode with improved UX
  - Single edit mode for all sections (profile, preferences, security)
  - Collapsible security section with password change functionality
  - Unified save operation for profile and password changes in single API call
  - Improved form validation and error handling with internationalized messages

- **Production-Ready Collapsible Component**: Clean, reusable client-side component
  - Handle-based API design: `const handle = jPulse.collapsible.register(id, config)`
  - Clean method calls: `handle.expand()`, `handle.collapse()`, `handle.toggle()`, `handle.isExpanded()`
  - Automatic arrow creation and positioning (▶ collapsed, ▼ expanded)
  - Callback support for `onOpen` and `onClose` events
  - CSS integration with `.jp-collapsible` component classes
  - Multiple independent instances support

- **Comprehensive Test Coverage**: 18 new tests for client-side utilities
  - Full JSDOM testing environment for DOM manipulation testing
  - Complete API coverage for collapsible component functionality
  - Test coverage for DOM utilities, API utilities, and component behavior
  - Fixed function naming conflicts and parameter type mismatches during testing

Technical Improvements:
- Enhanced CSS with `.jp-collapsible`, `.jp-view-mode-only`, `.jp-edit-mode-only` utility classes
- Mobile header improvements with proper user icon aspect ratio and text overflow handling
- Fixed responsive grid issues on admin users page with proper column alignment
- Added `user.svg` icon for single user representation vs `users.svg` for multiple users
- Improved internationalization with additional German and English translations
- Updated dropdown menu structure with proper conditional admin access

Work Items Completed:
- W-039: Complete user management system with admin pages, user dashboard, and enhanced profile UX

________________________________________________
## v0.4.5, W-013, 2025-09-04

**Commit:** `W-013, v0.4.5: Complete admin dashboard implementation with role-based authentication, user language-aware internationalization system, and comprehensive test coverage`

Complete admin dashboard implementation with role-based authentication, user language-aware internationalization system, and comprehensive test coverage.

Major Features:
- **Admin Dashboard (W-013)**: Complete administrative interface with role-based authentication
  - Dashboard grid layout with responsive design (280px minimum card width)
  - SVG icon system with 128x128px icons and dark blue containers (#007acc)
  - Asset organization standard: `webapp/static/assets/<page-name>/`
  - Three main admin sections: View Logs, Site Config, Users (placeholder links)
  - Route protection: All `/admin/*` routes require admin or root roles
  - User language-aware error messages and interface text

- **User-Aware Internationalization**: Enhanced i18n system supporting user session language preferences
  - New translate() method signature: `translate(req, keyPath, context = {}, fallbackLang = this.default)`
  - Automatic user language detection from `req.session.user.preferences.language`
  - Fallback to framework default when no user preference available
  - Fixed authentication error messages to respect user's preferred language
  - German users now see translated error messages instead of English

- **Comprehensive Test Coverage**: Complete test suite for admin dashboard functionality
  - 42 new tests across 3 test files with 100% pass rate
  - User-aware i18n testing patterns and mock implementations
  - Admin route authentication and authorization testing
  - Admin dashboard view rendering and template processing tests
  - Integration and unit test separation with proper mocking

Technical Improvements:
- Added CSS dashboard components: `.jp-dashboard-grid`, `.jp-card-dashboard`, `.jp-icon-btn`
- Enhanced CSS with gradient backgrounds and hover effects for better UX
- Implemented asset organization standard for page-specific resources
- Fixed error page layout (wider container, moved CSS inline for better separation)
- Updated all existing tests to support new i18n translate() method signature
- Added comprehensive admin dashboard translations in English and German

Work Items Completed:
- W-013: Admin dashboard implementation with role-based authentication and user-aware i18n

________________________________________________
## v0.4.4, W-038, 2025-09-04

**Commit:** `W-038, v0.4.4: Complete view consolidation with cleaner separation of common/page-specific code and style`

Complete separation of common and page-specific code/style with massive CSS consolidation and mature component library establishment.

Major Features:
- **View Consolidation (W-038)**: Cleaner separation of common/page-specific code and style
- **CSS Consolidation**: Eliminated 300+ lines of duplicate CSS across all pages
- **Component Library**: Added 15+ reusable components (.jp-user-*, .jp-btn-group, .jp-action-section)
- **User Components**: Complete user display system with avatars, names, and status indicators
- **Enhanced UX**: Fixed profile page layout, user ID consistency, and logout button behavior
- **Mature Foundation**: Established scalable component library for future development

Technical Improvements:
- Consolidated duplicate styles from user/profile.shtml, auth/logout.shtml, error/index.shtml
- Added .jp-user-info, .jp-user-avatar-large, .jp-user-name, .jp-user-login components
- Enhanced .jp-btn-group with responsive behavior and mobile stacking
- Fixed MongoDB _id → user.id mapping consistency across all pages
- Simplified logout UX with single slideDown message and clean redirect
- Eliminated button jitter by removing unnecessary state resets

Work Items Completed:
- W-038: View consolidation with cleaner separation of common/page-specific code/style

________________________________________________
## v0.4.3, W-019, 2025-09-03

**Commit:** `W-019, v0.4.3: Complete slide-down message system implementation with comprehensive API renaming and enhanced UX`

Implemented professional non-blocking slide-down message system with comprehensive API renaming for clarity and enhanced user experience.

Major Features:
- **Slide-Down Message System (W-019)**: Complete implementation of non-blocking user feedback
  - Non-blocking design: Messages overlay content without shifting page layout
  - Smooth 0.6s CSS animations sliding from behind header (z-index 999)
  - Dynamic height-based stacking with 5px gaps between multiple messages
  - Independent message lifecycles using configured durations (info: 3s, success: 3s, warning: 5s, error: 6s)
  - Responsive design using appConfig.view.slideDownMessage settings (minWidth: 200px, maxWidth: 800px, minMarginLeftRight: 20px)
  - Enhanced form integration with proper error clearing and queue management
  - Fixed container parameter issue by removing unused functionality for better UX consistency

Breaking Changes & API Renaming:
- **Comprehensive Function Renaming**: All message functions renamed for clarity and self-documentation
  - `showAlert()` → `showSlideDownMessage()`
  - `showError()` → `showSlideDownError()`
  - `showSuccess()` → `showSlideDownSuccess()`
  - `showInfo()` → `showSlideDownInfo()`
  - `showWarning()` → `showSlideDownWarning()`
  - `clearAlerts()` → `clearSlideDownMessages()`
- **CSS Class Renaming**: Updated all styling classes for consistency
  - `.jp-alert` → `.jp-slide-down` with corresponding state classes
  - `.jp-alert-info/error/success/warning` → `.jp-slide-down-info/error/success/warning`
- **Internal Method Updates**: Renamed private methods for clarity
  - `_processNewAlert` → `_processSlideDownMessage`
  - `_hideAlert` → `_hideSlideDownMessage`
  - `_alertQueue` → `_slideDownQueue`

Technical Improvements:
- **Dynamic Stacking Algorithm**: Calculates actual message heights for perfect spacing
- **Queue Management**: Prevents message interference with proper lifecycle management
- **Animation Performance**: CSS-based transitions for smooth 60fps animations
- **Configuration Integration**: Full integration with appConfig.view.slideDownMessage settings
- **Form Integration**: Enhanced clearErrors() function with proper message clearing

Files Updated:
- `webapp/view/jpulse-common.js`: Core implementation with new naming (615 lines)
- `webapp/view/jpulse-common.css`: Renamed CSS classes and improved animations (895 lines)
- `webapp/view/user/profile.shtml`: 12 function calls updated
- `webapp/view/user/index.shtml`: 6 function calls updated
- `webapp/view/auth/signup.shtml`: 3 function calls updated
- `webapp/view/auth/login.shtml`: 2 function calls updated

Testing & Quality:
- All existing tests pass with new API
- Comprehensive browser testing confirmed across all message types
- Responsive design verified on multiple screen sizes
- Animation performance validated for smooth user experience

UX Improvements:
- Professional slide-down animations provide polished user feedback
- Non-blocking design maintains user workflow without layout disruption
- Intelligent stacking handles multiple messages gracefully
- Consistent positioning creates predictable user experience
- Self-documenting API names improve developer experience

________________________________________________
## v0.4.2, W-036, 2025-09-02

**Commit:** `W-036, v0.4.2: Complete view migration to jpulse-common utilities with API response simplification and dynamic schema-aware frontend`

Completed comprehensive view migration with major architectural improvements and API simplification.

Major Features:
- **View Migration & API Simplification (W-036)**: Complete migration to jpulse-common utilities
  - Migrated all 5 view files to jpulse-common.js and jpulse-common.css
  - Fixed confusing double-wrapped API responses by making apiCall() return controller responses directly
  - Implemented dynamic dropdown population from backend APIs instead of hardcoded options
  - Added comprehensive search functionality across name, email, roles, status with proper pagination
  - Enhanced internationalization with proper i18n for all API messages
  - Added 3 new API endpoints: `/api/1/auth/roles`, `/api/1/auth/languages`, `/api/1/auth/themes`
  - Created schema-aware frontend that uses actual enum values from backend
  - Eliminated confusing `response.data.data` access patterns throughout application
  - Updated test suite to work with new i18n system and fixed all failing tests

Technical Improvements:
- **API Response Architecture**: Simplified response format eliminates frontend confusion
- **Dynamic Schema Synchronization**: Frontend automatically stays synchronized with backend schema
- **Enhanced Search & Pagination**: Comprehensive search with proper context maintenance
- **Internationalization Cleanup**: Removed hardcoded data translations, kept UI text translations
- **Error Handling**: Proper jPulse.showError integration with graceful API failure handling

Files Modified (11 total):
- `webapp/controller/auth.js` (new API endpoints, i18n messages)
- `webapp/model/user.js` (search parameter handling)
- `webapp/routes.js` (new API routes)
- `webapp/utils/common.js` (debug cleanup)
- `webapp/view/jpulse-common.js` (API response unwrapping)
- `webapp/view/auth/login.shtml`, `signup.shtml` (Phase 1 & 3 migration)
- `webapp/view/user/profile.shtml`, `index.shtml` (Phase 2 & 4 migration)
- `webapp/view/home/index.shtml` (i18n cleanup)
- `webapp/translations/en.conf`, `de.conf` (comprehensive i18n additions)

________________________________________________
## v0.4.1, W-025, 2025-09-02

**Commit:** `W-025, v0.4.1: Component-based styling with framework/site separation`

Implemented comprehensive CSS architecture with component library and framework/site separation preparation.

Major Features:
- **Component-Based Styling (W-025)**: Complete CSS architecture overhaul
  - Moved 290+ lines from `jpulse-header.tmpl` to external `jpulse-common.css`
  - Created comprehensive `jp-` component library (799 lines)
  - Standardized on `jp-` prefix for all framework components
  - Organized CSS into Framework Core vs Site Customizable sections

Technical Achievements:
- **Performance Optimization**: External CSS with cache-busting `{{file.timestamp}}`
- **Framework/Site Separation**: Prepared CSS structure for W-014 implementation
- **Theme System Foundation**: `.jp-theme-*-light/dark` classes ready for W-037
- **Responsive Design**: Maintained all breakpoints with `{{appConfig.view.*}}` integration
- **Component Library**: Buttons, cards, forms, alerts, stats, typography, utilities

Development Impact:
- **Clean Architecture**: Clear separation of framework vs customizable styles
- **Reduced Duplication**: Component-based approach eliminates style repetition
- **Maintainable Code**: External CSS with organized component structure
- **Future-Proof**: Ready for theme system and site-specific overrides

Proof-of-Concept Migrations:
- `home/index.shtml` - Removed 45 lines of custom CSS, replaced with `jp-` components
- `error/index.shtml` - Removed 143 lines of custom CSS, enhanced error layout
- Migration guide created for W-036 remaining view updates

Breaking Changes: Clean break from `jpulse-*` to `jp-*` naming convention

________________________________________________
## v0.4.0, W-035, 2025-09-02

**Commit:** `W-035, v0.4.0: Enhanced jpulse-common.js utilities - Complete script separation framework`

Implemented comprehensive client-side utility framework eliminating code duplication across all view files.

Major Features:
- **Enhanced JavaScript Utilities (W-035)**: Complete 5-phase utility system in `jpulse-common.js` (551 lines)
  - Phase 1: Core Alert & Messaging System with animations and auto-hide
  - Phase 2: API Call Standardization with consistent error handling
  - Phase 3: Form Handling & Validation with loading states
  - Phase 4: DOM Utilities & String manipulation helpers
  - Phase 5: Browser & Device Detection with cookie management

Technical Improvements:
- **Dynamic Content-Type Detection**: Enhanced `webapp/controller/view.js` to serve CSS files as `text/css` and JS files as `application/javascript`
- **Cache-Busting**: Implemented `{{file.timestamp}}` handlebars helper for jpulse-* dynamic assets
- **Component Styling**: Added `webapp/view/jpulse-common.css` (113 lines) with jp-prefixed classes
- **Namespace Protection**: jPulse object prevents global variable conflicts
- **Future-Proof Architecture**: Designed for themes and Vue.js integration compatibility

Development Impact:
- **300+ Lines Eliminated**: Removed duplicate code across login.shtml, profile.shtml, user/index.shtml
- **40-50% Faster Development**: Pre-built components accelerate new view creation
- **Consistent UX Patterns**: Standardized alerts, loading states, and error handling
- **Enhanced Maintainability**: Single source of truth for common functionality

Testing Coverage:
- All 5 phases verified across Chrome, Firefox, Safari
- Alert system with proper CSS styling and animations
- API calls with success/error handling integration
- Form utilities with validation and loading animations
- DOM manipulation and string processing functions
- Device detection and secure cookie management

Breaking Changes: None - Additive enhancement maintaining full backward compatibility

________________________________________________
## v0.3.9, W-034, 2025-09-01

**Commit:** `W-034, v0.3.9: Error Reporting Without Redirect for UI Pages`

Implemented direct rendering of 404 error pages via `viewController.load` for UI requests (e.g., `.shtml` files), eliminating the need for HTTP redirects.

Major Features:
- Direct Error Page Rendering (W-034): `viewController.load` now directly renders `webapp/view/error/index.shtml` for 404 errors on UI pages.

Technical Improvements:
- URL Preservation: The original requested URL is preserved when a 404 error occurs on a UI page.
- Contextual Error Messages: Error details (status code and message) are injected into the Handlebars context (e.g., `{{url.param.code}}`, `{{url.param.msg}}`) for direct display in the error template.
- Code Refinement: Changed `const fullPath` to `let fullPath` in `webapp/controller/view.js` to allow reassignment to the error template path.
- `CommonUtils.sendError` Scope: `CommonUtils.sendError` now exclusively handles API-related errors (returning JSON).

Documentation Updates:
- `README.md`: Updated release highlights and template system features.
- `API.md`: Updated API overview and authentication sections.
- `developers.md`: Added a detailed section explaining the architecture and implementation.
- `changes.md`: Added a detailed v0.3.9 release entry.
- `requirements.md`: Updated `W-034` status to `✅ DONE`.

Developer Experience Improvements:
- Enhanced Debugging: Errors for non-existent UI pages are immediately visible on the current URL.
- Consistent UI: Seamless user experience without abrupt redirects.
- Clearer Separation of Concerns: Explicitly defines how API and UI errors are handled.

________________________________________________
## v0.3.8, W-033, 2025-09-01

**Commit:** `W-033, v0.3.8: ESM Testing Infrastructure and Configuration Consolidation`

### Major Features
- **ESM Testing Infrastructure (W-033)**: Resolved ECMAScript Modules loading issues in Jest environment, enabling proper ES module support across the test suite.
- **Runtime Configuration Consolidation**: Implemented automatic .conf to .json conversion with timestamp-based caching for optimal performance.
- **Shared Bootstrap Architecture**: Created centralized dependency initialization system for consistent module loading order.

### Technical Improvements
- **Test Suite Optimization**:
  - Fixed `import.meta.url` compatibility issues in Jest environment
  - Implemented test isolation with `--runInBand` flag to prevent global state pollution
  - Achieved 100% test pass rate (331 passed tests across 18 test suites)
  - Updated test expectations to use pattern matching instead of hardcoded version numbers
- **Configuration Management**:
  - `.jpulse/app.json` generated automatically from `webapp/app.conf` with timestamp comparison
  - `appConfig.app.dirName` properly set during configuration consolidation
  - Configuration sources tracked in `.jpulse/config-sources.json`
- **Bootstrap System (`webapp/utils/bootstrap.js`)**:
  - Centralized initialization of `appConfig`, `LogController`, `i18n`, `Database`, and `CommonUtils`
  - Global dependency injection pattern for consistent module access
  - Proper dependency order management preventing initialization race conditions
- **Logging Architecture**:
  - Standardized log format across all modules with `CommonUtils.formatLogMessage`
  - Consistent timestamp and context formatting (timestamp, level, username, IP, VM, ID)
  - Moved logging utilities to `CommonUtils` for centralized access
- **Database Integration**:
  - Refactored database exports to single default export pattern
  - Explicit `initialize()` method for controlled database connection timing
  - Proper cleanup in test environment with connection management
- **I18n Module Refactoring**:
  - Converted from async to sync initialization removing top-level await issues
  - Explicit `initialize()` and `getInstance()` methods for controlled loading
  - Global dependency pattern for consistent access across controllers

### Developer Experience Improvements
- **Test Reliability**: Eliminated flaky tests caused by module loading order and global state issues
- **Configuration Simplicity**: Automatic config consolidation removes manual build steps
- **Consistent Dependencies**: Global pattern eliminates import/initialization complexity
- **Production Logging**: Enterprise-grade logging format suitable for production monitoring

________________________________________________
## v0.3.7, W-032, 2025-09-01

**Commit:** `W-032, v0.3.7: User: Consolidated user identifiers to 'username' and added 'uuid' field`

### Major Features
- **User ID Consolidation (W-032)**: Standardized user identification across the application to `username`, deprecating previous `loginId` and `userId` inconsistencies.
- **Unique User Identifier (UUID)**: Introduced a new `uuid` field, generated automatically upon user creation, providing an immutable and universally unique identifier for user documents.

### Technical Improvements
- **`UserModel` Refactoring**:
  - `loginId` field in schema renamed to `username`.
  - New `uuid` field added to the `UserModel` schema.
  - `UserModel.validate` method updated to validate `username`.
  - `UserModel.prepareSaveData` updated to generate `uuid` for new users.
  - `UserModel.findByLoginId` renamed to `UserModel.findByUsername`.
  - `UserModel.create` and `UserModel.authenticate` methods updated to use `findByUsername`.
- **`UserController` Updates**:
  - `signup` method updated to use `username` in `userData` object, log messages, and response data.
  - `get`, `update`, and `changePassword` methods updated to use `req.session.user.username` and `updatedBy` fields.
- **`AuthController` Adjustments**:
  - `login` method updated to construct `req.session.user` with `username` and update log messages.
  - `logout` method updated to use `username` in log messages.
  - Error messages in `login` method updated to refer to "username or email".
- **`LogController` Consistency**:
  - `getContext` method updated to extract `username` from session for log entries.

### Documentation Updates
- `README.md`: Updated to v0.3.7 and highlighted the user ID consolidation and UUID feature.
- `developers.md`: Updated to v0.3.7 and included a detailed entry for the user ID and UUID changes.
- `API.md`: Updated API documentation to reflect the change from `loginId` to `username` in relevant sections.
- `changes.md`: Added this detailed v0.3.7 release entry.
- `requirements.md`: Updated `W-032` status to `✅ DONE`.

### Developer Experience Improvements
- **Unified User ID**: A single, consistent identifier (`username`) simplifies user management and reduces potential for confusion.
- **Immutable User Reference**: The `uuid` provides a stable identifier for users, decoupled from potentially changing usernames or other fields.
- **Streamlined Codebase**: Removal of redundant `loginId` and `userId` references cleans up the codebase.

________________________________________________
## v0.3.6, W-031, 2025-08-31

**Commit:** `W-031, v0.3.6: i18n: i18n.js moved to webapp/utils/ and translation files renamed (e.g., lang-en.conf to en.conf)`

### Major Features
- **I18n Module Restructuring**: The `i18n.js` module has been moved from `webapp/translations/` to `webapp/utils/`, aligning it with other shared utility components and improving project organization.
- **Simplified Translation File Naming**: Translation files have been renamed to remove the `lang-` prefix (e.g., `lang-en.conf` is now `en.conf`), resulting in cleaner and more concise filenames.

### Technical Improvements
- **Import Path Updates**: All references to `i18n.js` in `webapp/app.js`, `webapp/controller/auth.js`, `webapp/controller/config.js`, `webapp/controller/user.js`, `webapp/controller/view.js`, and `webapp/tests/helpers/test-utils.js` have been updated to reflect its new location.
- **Dynamic Translation Loading Adaptation**: The `loadTranslations` function within `webapp/utils/i18n.js` has been updated to dynamically discover and load translation files based on the new naming convention (e.g., `*.conf` files).
- **Documentation Header Updates**: The JSDoc headers in `webapp/utils/i18n.js` and `webapp/tests/helpers/test-utils.js` have been updated to reflect the new version and file paths.

### Documentation Updates
- `README.md`: Updated to v0.3.6 and highlighted the i18n restructuring and file renaming.
- `developers.md`: Added a detailed section on "i18n Module Restructuring and File Renaming", outlining the architectural changes and benefits, and updated to v0.3.6.
- `changes.md`: Added this detailed v0.3.6 release entry.
- Project structure diagrams in `README.md` and `developers.md` updated to reflect the new location of `i18n.js` and the simplified translation file names.

### Developer Experience Improvements
- **Clearer Project Structure**: Grouping `i18n.js` with other utilities in `webapp/utils/` makes the `translations/` directory more focused on just the translation data.
- **Simplified File Management**: The shorter, more direct names for translation files reduce verbosity and improve readability.
- **Consistent Naming Conventions**: The updated file naming aligns with a more modern and streamlined approach to asset management.

________________________________________________
## v0.3.5, W-030, 2025-08-31

**Commit:** `W-030, v0.3.5: log: rename LogController log methods for consistency`

- LogController.consoleApi() ==> LogController.logRequest()
- LogController.console()    ==> LogController.logInfo()
- LogController.error()      ==> LogController.logError()

________________________________________________
## v0.3.4, W-029, 2025-08-31
**Commit:** `W-029, v0.3.4: I18n: Internationalized user-facing controller messages and added consistent controller logs`

 #### Major Features
- **Comprehensive I18n for User Messages**: All user-facing messages across `config.js`, `view.js`, `log.js`, `auth.js`, and `user.js` controllers are now internationalized using `i18n.translate()`, ensuring multi-language support.
- **Standardized Controller Logging**: Implemented a consistent logging format (`<controller>.<method>: <type>: <message>`) for all `LogController.console()` and `LogController.error()` calls, enhancing log readability and debuggability.

 #### Technical Improvements
- **Log-Message Pairing**: Every user-facing response (success or error) is now immediately preceded by a corresponding `LogController` entry, providing a clear audit trail.
- **Optimized Error Logging**: `catch` blocks now feature a single initial `LogController.error` entry to prevent redundant logging, with subsequent error responses in conditional blocks being message-only.
- **Refined `throw` Handling**: Eliminated `LogController.error` calls directly before `throw new Error` statements in internal functions to avoid double-logging, relying on outer `try...catch` blocks for single, comprehensive error capture.

 #### Documentation Updates
- `README.md`: Updated to v0.3.4 and highlighted the new i18n and logging consistency features.
- `developers.md`: Added a detailed section on "Consistency in Messaging and Logging", outlining the new architectural principles, benefits, and migration impact, and updated to v0.3.4.
- `changes.md`: Added this detailed v0.3.4 release entry.
- Translation files (`lang-en.conf`, `lang-de.conf`): Extended with new keys following the `controller.<controllerName>.<method>.<key>` or `controller.<controllerName>.<key>` pattern.

 #### Developer Experience Improvements
- Simplified Message Management: Centralized translation keys make it easier to add, modify, and audit user-facing text.
- Accelerated Debugging: Clearer and more consistent logs reduce the time spent understanding application flow and diagnosing issues.
- Enforced Code Quality: Standardized practices for messaging and logging promote uniformity and reduce potential for inconsistencies across the codebase.

________________________________________________
## v0.3.3, W-028, 2025-08-30

**Commit:** `W-028, v0.3.3: View controller enhanced with configurable template and include file caching for performance`

### Major Features
- **Configurable Template Caching (W-028)**: Main `.shtml` template files are now cached based on `appConfig.controller.view.cacheTemplateFiles` for improved rendering speed.
- **Configurable Include File Caching (W-028)**: Common include files and their timestamps are cached based on `appConfig.controller.view.cacheIncludeFiles` to reduce blocking I/O.
- **Synchronous Handlebars Processing**: The `processHandlebars` function and its recursive helpers (e.g., `evaluateHandlebar`, `handleFileInclude`) now operate synchronously for more straightforward control flow.
- **Asynchronous Pre-loading**: Essential include files (`jpulse-header.tmpl`, `jpulse-footer.tmpl`) and their timestamps are pre-loaded asynchronously at module initialization.

### Technical Improvements
- `processHandlebars` and related functions (`evaluateHandlebar`, `evaluateBlockHandlebar`, `handleFileInclude`, `handleFileTimestamp`, `handleBlockIf`) were refactored to remove `async/await` where possible.
- A module-level `cache` object was introduced with `cache.include`, `cache.fileTimestamp`, and `cache.templateFiles` properties to store file contents and timestamps.
- An Immediately Invoked Async Function (IIAF) handles the asynchronous pre-loading of known include files and their timestamps into `cache.include` and `cache.fileTimestamp` respectively.
- The `load` function now checks `cache.templateFiles` before reading a template. If not found and `appConfig.controller.view.cacheTemplateFiles` is true, it reads the file and populates the cache.
- The `handleFileInclude` function now checks `cache.include` before reading an include file. If not found and `appConfig.controller.view.cacheIncludeFiles` is true, it reads the file and populates the cache.
- All template file system reads within `load` were converted from `fs.readFileSync` to `await fsPromises.readFile`.
- File paths consistently use `path.join(global.appConfig.app.dirName, 'view', ...)` for improved consistency.

### Testing Results
- Existing view controller tests will need to be updated to reflect the synchronous nature of `processHandlebars` and the caching mechanisms.
- New unit and integration tests should be added to verify the caching logic and flag-based conditional behavior for both template and include files.

### Architectural Improvements
- Reduced Server Load: Caching frequently accessed templates and includes minimizes redundant file system reads during request processing.
- Improved Responsiveness: Synchronous `processHandlebars` reduces the overhead of `async/await` state management for template expansion, contributing to faster response times.
- Configurable Performance: The introduction of caching flags allows administrators to tailor caching behavior to specific deployment environments (e.g., development vs. production).
- Consistent I/O Pattern: Main template loading now leverages non-blocking `fsPromises` uniformly within the `load` function.

### Documentation Updates
- `README.md`: Updated to v0.3.3 and highlight the new caching features.
- `developers.md`: Added comprehensive details about the caching implementation, including configuration flags and how the `processHandlebars` function now operates.
- `changes.md`: Added a detailed v0.3.3 release entry with technical improvements and architectural benefits.
- `app.conf` and relevant configuration documentation: Updated to include the new `controller.view.cacheTemplateFiles` and `controller.view.cacheIncludeFiles` settings.

### Developer Experience Improvements
- Faster Development Cycle: When caching is enabled, local development with frequently reloaded pages will benefit from cached content, reducing wait times.
- Clearer Code Logic: The conversion of `processHandlebars` to synchronous simplifies the mental model for template expansion, as it no longer involves `await` chaining within its core logic.
- Flexible Configuration: Developers can easily enable or disable caching based on their specific needs and environment without code changes.

### Migration Impact
- Minimal impact on external code. The primary changes are confined to `webapp/controller/view.js`.
- Requires adding `controller.view.cacheTemplateFiles` and `controller.view.cacheIncludeFiles` flags to the application configuration (e.g., `app.conf`). Default values should be set to `true` to enable caching by default.

________________________________________________
## v0.3.2, W-027, 2025-08-30

**Commit:** `W-027, v0.3.2: I18n language files structure aligned with controller and view architecture`

### Major Features
- **I18n Structure Alignment (W-027)**: Language files restructured to match controller and view architecture for better maintainability
- **Improved Translation Organization**: Translation keys now organized hierarchically by controller/view structure
- **Enhanced Template Integration**: Streamlined handlebars variable processing with restructured language files
- **MVC-Consistent Translation Access**: Translation keys follow the same organizational pattern as the application structure

### Technical Improvements
- **Language File Restructuring**: Moved from flat structure to nested controller/view organization
- **Template Variable Updates**: Updated all view templates to use new translation key structure
- **Test Suite Fixes**: Updated i18n tests to match new language file structure and variable content
- **Handlebars Processing**: Enhanced template processing to work with restructured translation keys

### Translation Structure Changes
- **Controller Section**: `controller: {}` - Reserved for controller-specific translations
- **View Section**: `view: { pageDecoration: {}, auth: {}, error: {}, user: {} }` - Organized by view components
- **Hierarchical Keys**: Translation keys now follow dot notation matching view file structure
- **Backward Compatibility**: UNUSED section maintained temporarily for migration support

### Testing Results
- **337 Tests**: All tests passing with comprehensive coverage
- **I18n Integration Testing**: Verified translation key access and variable substitution
- **Template Processing**: Confirmed handlebars processing works with new structure
- **Regression Testing**: No existing functionality broken

________________________________________________
## v0.3.1, W-026, 2025-08-29

**Commit:** `W-026, v0.3.1: MVC-aligned configuration structure with enhanced maintainability and developer experience`

This release restructures the application configuration to match the framework's MVC architecture, improving organization, maintainability, and developer understanding of where settings belong.

### Major Features
- MVC-Aligned Configuration: Restructured webapp/app.conf to match model/controller/view directory structure
- Enhanced Organization: Settings grouped by component type rather than functional areas
- Better Maintainability: Developers can predict where configuration belongs based on MVC structure
- Consistent Mental Model: Configuration structure mirrors file system organization
- Zero Breaking Changes: Internal restructure with no API or user-facing changes

### Technical Implementation
- Configuration Restructure: Moved settings from functional groups to MVC-aligned structure
- Model Settings: User password policies moved to model.user.passwordPolicy
- Controller Settings: Authentication mode in controller.auth.mode, logging in controller.log
- View Settings: Layout configuration in view.maxWidth and view.minMarginLeftRight
- Template Settings: Include depth and defaults in controller.view section

### Architectual Improvements
- MVC Consistency: Configuration structure now matches webapp/ directory organization
- Logical Grouping: Related settings grouped by the component that uses them
- Predictable Location: Developers know where to find settings based on MVC principles
- Enhanced Clarity: Clear separation between model policies, controller behavior, and view presentation
- Future-Proof Design: Structure scales naturally as new components are added

________________________________________________
## v0.3.0, W-021/W-022, 2025-08-27

**Commit:** `W-021, W-022, v0.3.0: API-driven profile management with enhanced user language preferences and data consistency`

### Major Features
- **API-Driven Profile Management**: User profiles now load fresh data from REST API endpoints instead of session data
- **Enhanced Data Consistency**: Profile updates properly increment saveCount for version tracking
- **Centralized Language Preferences**: User language preference handling moved to AuthController for better separation
- **Real-time Profile Updates**: Dynamic form updates without page reloads
- **Comprehensive API Testing**: Full validation of profile API endpoints with automated testing

### Technical Improvements
- **UserModel.updateById() Enhancement**: Fixed saveCount increment logic to match ConfigModel pattern
- **AuthController Helper Functions**: Added getUserLanguage() and updateUserSession() for centralized user data management
- **Profile View Refactoring**: JavaScript loadProfileData() function for dynamic API-based data loading
- **Session Synchronization**: Proper session data updates when user preferences change
- **View Controller Integration**: Updated to use AuthController.getUserLanguage() for better architecture

### API Endpoints Enhanced
- `GET /api/1/user/profile` - Retrieve fresh user profile data from database
- `PUT /api/1/user/profile` - Update user profile with proper saveCount incrementing
- Enhanced error handling and data validation for profile operations

### Testing Results
- **337 Tests**: All tests passing with comprehensive coverage
- **API Integration Testing**: Verified profile load, update, and saveCount increment functionality
- **Regression Testing**: No existing functionality broken
- **Performance**: Test suite execution time optimized to ~3.5 seconds

________________________________________________
## v0.2.8, W-020, 2025-08-27

**Commit:** `W-020, v0.2.8: Enhanced i18n with dynamic discovery, translation auditing, and auto-fixing`

### Major Features
- **Dynamic Language Discovery**: Automatically detects all lang-*.conf files without manual configuration
- **Translation Auditing**: Comprehensive analysis comparing all languages against default language structure
- **Auto-fixing Missing Translations**: Automatically copies missing fields from default language
- **Enhanced i18n API**: New getLang(langCode) with fallback and getList() methods

### Technical Improvements
- **Smart Loading Order**: Default language loads first, followed by alphabetical ordering
- **Intelligent Grouping**: Reports missing/extra objects instead of individual fields
- **Deep Object Analysis**: getObjectPaths() extracts dot-notation paths for comprehensive comparison
- **ES Module Compatibility**: Fixed Node.js built-in module imports with 'node:' prefix

________________________________________________
## v0.2.7, W-018, 2025-08-26

**Commit:** `W-018, v0.2.7: {{#if}} block handlebars with single-pass processing`

### Major Features
- **{{#if}} Block Handlebars**: New block-level conditional syntax replacing old {{if}} helper
- **Single-Pass Processing**: Combined regex for both block and inline handlebars processing
- **Recursive Content Processing**: Handlebars within {{#if}} blocks are processed recursively
- **Legacy {{if}} Removal**: Complete migration from old syntax to new block syntax

### Technical Improvements
- **Enhanced Template System**: More powerful conditional rendering with nested content support
- **Migration Tools**: Regex converter for existing templates with automated conversion
- **Comprehensive Testing**: All tests updated for new {{#if}} syntax with full coverage
- **Performance Optimization**: Single-pass processing improves template rendering speed

________________________________________________
## v0.2.6, W-017, 2025-08-27

**Commit:** `W-017, v0.2.6: i18n variable content system with handlebars-style substitution, two-pass template processing`

This release implements handlebars-style variable substitution in i18n translations, enabling dynamic personalized content like 'Welcome back, {{user.firstName}}!' with seamless integration into the existing template system.

### Major Features
- i18n Variable Content: Handlebars-style {{variable}} substitution in translation strings
- Two-Pass Template Processing: First pass resolves i18n references, second pass resolves variables
- Full Context Access: All template context (user, config, url, app) available in translations
- Simplified Implementation: Clean two-pass processHandlebars() approach without additional functions
- Backward Compatibility: Static translations continue working unchanged

### Technical Implementation
- Enhanced ViewController.load() with dual handlebars processing passes
- Removed unused i18n.t() function and {0},{1} parameter substitution
- Added processI18nHandlebars logic (later simplified to dual processHandlebars calls)
- Updated translation files with variable content examples
- Performance optimized: Second pass only runs if handlebars expressions remain

________________________________________________
## v0.2.5, W-016, 2025-08-26

**Commit:** `W-016, v0.2.5: Centralized Auth Controller with middleware, utilities, comprehensive testing, and updated documentation`

### Centralized Auth Controller System
- Created webapp/controller/auth.js with middleware and utility functions
- Moved login/logout endpoints from UserController to AuthController
- requireAuthentication middleware for basic authentication protection
- requireRole middleware factory for role-based authorization
- isAuthenticated and isAuthorized utility functions for controller logic
- Smart error handling using CommonUtils.sendError for API vs web requests

### Route Protection Implementation:
- Updated webapp/routes.js with new /api/1/auth/* endpoints
- Applied requireAuthentication middleware to protected user endpoints
- Applied requireRole(['admin', 'root']) middleware to admin-only endpoints
- Refactored existing controllers to remove duplicate authentication checks
- Clean separation of concerns between authentication and business logic

### Frontend Integration Fixes
- Fixed broken signin form API endpoint (/api/1/user/login → /api/1/auth/login)
- Fixed broken logout form API endpoint (/api/1/user/logout → /api/1/auth/logout)
- Verified all other API endpoints remain correct and functional
- Authentication flows fully operational across all user interfaces

### Comprehensive Test Coverage
- Added 42 new tests for Auth Controller functionality
- Unit tests (30): middleware, utilities, login/logout endpoints with edge cases
- Integration tests (12): middleware chaining, real-world scenarios, error handling
- All Auth Controller tests passing (42/42)
- No regressions in existing functionality (331/332 tests passing)
- Comprehensive coverage of authentication, authorization, and error scenarios

### Documentation Updates
- README.md: Added Auth Controller to release highlights and features section
- developers.md: Replaced old auth examples with comprehensive Auth Controller patterns
- API.md: Updated login/logout endpoints and added Auth Controller system documentation
- Added middleware usage examples and smart error handling documentation
- Complete integration examples for route protection and utility functions

### Architecture Improvements
- DRY principle: eliminated duplicate authentication checks across controllers
- Centralized security: all authentication logic in single Auth Controller
- Middleware pattern: standard Express.js middleware for cross-cutting concerns
- Flexible authorization: support for single roles, role arrays, and custom logic
- Smart error responses: automatic API vs web request distinction

________________________________________________
## v0.2.4, W-012, 2025-08-26

**Commit:** `W-012, v0.2.4: Complete user views system with registration, authentication interface, and enhanced user experience`

### Complete User Registration System
- Full signup workflow with comprehensive validation (required fields, password confirmation, terms acceptance)
- Duplicate username/email detection with specific error responses and HTTP status codes
- Structured user creation with profile, roles, preferences, and status management
- Success redirect to login page with personalized welcome message
- API endpoint /api/1/user/signup with detailed error handling and logging
- Form validation with client-side and server-side password matching

### Enhanced Authentication Interface
- Complete login view with success message display for new signups
- Logout view with countdown redirect and proper session termination
- Signup view with comprehensive form validation and error display
- User profile and directory views with authentication state management
- Consistent UI patterns across all authentication flows
- Mobile-responsive design with clean, modern interface

### User Avatar & Identity System
- Fixed "meus" logo issue by implementing clean initials system (e.g., "JD" for John Doe)
- Server-side initials calculation with fallback handling for missing names
- Enhanced session user object with firstName, lastName, and initials
- Template context integration making user.initials available in all views
- Consistent avatar display across login, logout, signup, and profile pages

### Comprehensive Internationalization
- Extended i18n translations for all authentication flows (English and German)
- Signup form labels, error messages, and success notifications
- Login success messages with dynamic username replacement
- Logout confirmation and redirect messaging
- Error page translations for consistent user experience
- Support for variable content in i18n strings (e.g., "Your {username} account...")

### Robust Error Handling Strategy
- Centralized error handling distinguishing API vs view requests
- API requests receive JSON error responses with structured error codes
- View requests redirect to formatted error pages with user-friendly messages
- Specific error codes for validation, conflicts, and server errors
- Enhanced 404 handling with proper URL parameter display
- Consistent error logging format across all authentication endpoints

### User Experience Improvements
- Fixed broken navigation links and URL encoding issues
- Proper redirect flows after signup (to login) and logout (with countdown)
- Success message display with smooth user flow transitions
- Widened dropdown menu to prevent text wrapping in user navigation
- Enhanced form validation feedback with clear error messaging
- Conditional template rendering using CSS display properties instead of nested handlebars

### Template System Enhancements
- Refactored conditional rendering from nested handlebars to CSS display blocks
- Improved template maintainability and reduced complexity
- Enhanced template context with user authentication state and initials
- Consistent header/footer integration across all authentication pages
- Better separation of authenticated vs unauthenticated UI states

### Comprehensive Test Coverage
- Added 10 new signup validation tests covering all scenarios
- Request validation logic testing (required fields, password confirmation, terms acceptance)
- User data structure validation and initials generation testing
- Form validation testing for username, email, and password formats
- Session data testing with proper initials handling
- All 290 tests passing with no regressions in existing functionality

### Documentation Updates
- README.md: Updated latest release highlights and User Authentication section
- developers.md: Added comprehensive W-012 implementation section (200+ lines)
- API.md: Added user registration endpoint documentation with examples
- Complete code examples for signup implementation, avatar system, and error handling
- Architecture documentation for user views structure and i18n integration

### Security & Validation Features
- Enhanced form validation with client-side and server-side checks
- Secure password handling with confirmation validation
- Terms acceptance enforcement for legal compliance
- Input sanitization and validation for all user registration fields
- Proper session management with authentication state tracking
- CSRF protection and secure redirect handling

________________________________________________
## v0.2.3, W-011, 2025-08-25

**Commit:** `W-011, v0.2.3: User authentication and management system with MVC refactoring and comprehensive test coverage`

### Complete User Authentication System:
- Secure user authentication with bcrypt password hashing (12 salt rounds)
- Internal authentication supporting loginId or email identification
- Persistent MongoDB session management with connect-mongo and TTL expiration
- Role-based access control with simple role system (guest, user, admin, root)
- Login tracking with automatic lastLogin and loginCount updates
- Password policy enforcement with configurable minimum length requirements

### User Management Features:
- Complete user profile management (get/update profile, change password)
- Admin-only user search API with schema-based queries and pagination
- User search supports wildcards, sorting, filtering by status/roles/dates
- Comprehensive user schema with profile, preferences, roles, and metadata
- Security-first design with password hashes never returned in API responses
- Session user object creation with proper data sanitization

### MVC Architecture Refactoring:
- Clean separation of concerns between models and controllers
- Removed all LogController dependencies from models (UserModel, ConfigModel)
- Models now throw pure errors, controllers handle all logging and HTTP concerns
- Better request context logging with proper user/IP tracking
- Easier unit testing with models as pure functions
- Flexible error handling allowing controllers to transform model errors

### Comprehensive Test Coverage:
- Added 42 new W-011 tests across 3 new test files
- user-authentication.test.js: Password security, authentication logic, RBAC (15 tests)
- user-search.test.js: Search queries, pagination, authorization, wildcards (17 tests)
- user-controller.test.js: HTTP endpoints, error handling, logging (10 tests)
- All 280 tests passing with robust edge case and error scenario coverage
- Security testing with password hash exclusion and role-based access validation

### Performance and Monitoring:
- Elapsed time tracking for all search operations (user.search, log.search)
- Performance metrics included in JSON responses and console logs
- Consistent error logging format: `<type>.<function>` failed: across all controllers
- Enhanced LogController.error() calls for early authentication/authorization failures
- Request timing and completion logging for all API endpoints

### Documentation Updates:
- README.md: Added User Authentication & Management and enhanced Security Features
- developers.md: Complete W-011 implementation section with code examples (150+ lines)
- API.md: Comprehensive User Management API documentation (200+ lines)
- All authentication endpoints, profile management, and user search documented
- Security features, session management, and role-based access control detailed

### Static File Routing Fixes:
- Implemented proper W-008 hybrid content routing strategy
- Fixed static file serving (site.webmanifest, robots.txt) with correct middleware order
- Refined routes.js with specific regex patterns for dynamic vs static content
- Express middleware properly prioritizes API, protected static, dynamic, then static fallback
- All static files now serve correctly while maintaining template processing for dynamic content

________________________________________________
## v0.2.2, W-010, 2025-08-25

**Commit:** `W-010, v0.2.2: Documentation improvements with API externalization, legacy i18n removal, and comprehensive feature documentation`

### API Documentation Externalization:
- Created comprehensive API.md with 574+ lines of complete API reference
- Moved all API endpoints from README.md to dedicated documentation
- Configuration Management, Logging, Template Rendering, and Health Check APIs
- Request/response examples, authentication details, and error handling
- Updated README.md with concise API overview and link to API.md

### Legacy i18n Function Notation Removal:
- Completely removed {{i18n "key"}} legacy function syntax from all files
- Removed handleI18n() function and i18n case from view controller
- Updated all documentation to use only modern {{i18n.app.name}} dot notation
- Fixed test mock context structure for proper nested i18n objects
- Zero legacy notation remains anywhere in codebase

### Comprehensive Documentation Enhancements:
- README.md: Added detailed sections for all completed work items W-001 to W-009
- Enhanced with production-ready Express app, i18n system, testing framework details
- Added configuration management, logging infrastructure, template system sections
- developers.md: Added technical implementation details and architecture examples
- Updated changes.md with complete version history and work item tracking

### Documentation Structure Improvements:
- Professional organization with specialized docs for different audiences
- Cross-referenced documentation with consistent linking
- Enhanced support section with all documentation resources
- Better searchability and GitHub navigation with dedicated API file
- Clean separation of user-facing vs developer-focused content

### Code Quality and Testing:
- Fixed all space-only line violations (20+ lines cleaned)
- 227 tests passing with comprehensive coverage
- Updated view controller tests for dot notation syntax
- Verified no regressions from legacy i18n removal
- All documentation follows strict formatting rules

________________________________________________
## v0.2.1, W-009, 2025-08-25

**Commit:** `W-009, v0.2.1: CommonUtils framework with schema-based queries and automated test cleanup`

### Major Features
- **CommonUtils Framework**: Centralized utility functions with 8 core utilities
- **Schema-Based Query System**: Dynamic MongoDB query generation from URI parameters
- **Automated Test Cleanup**: Jest global setup/teardown system prevents test conflicts
- **Enhanced Testing**: 229+ tests with 100% pass rate and comprehensive coverage

### Technical Improvements
- Data processing, validation, email checking, and string sanitization utilities
- Circular reference protection in object merging
- Real-world integration testing with actual model schemas
- Performance optimizations for test execution

________________________________________________
## v0.2.0, W-008, 2025-08-24

**Commit:** `W-008, v0.2.0: Hybrid content strategy with comprehensive template system`

### Major Features
- **Hybrid Content Strategy**: Sophisticated routing separating static and dynamic content
- **Custom Handlebars System**: Server-side template processing with security features
- **Responsive Design System**: Configuration-driven layout with mobile-first approach
- **Enhanced i18n**: Dot notation syntax for natural translation access

### Technical Improvements
- nginx-friendly routing configuration for production deployment
- Path traversal protection and secure file inclusion
- Sticky header with authentication menu
- Template include caching and depth limiting

________________________________________________
## v0.1.5, W-007, 2025-08-24

**Commit:** `W-007: Rename project from Bubble Framework to jPulse Framework`

### Major Changes
- **Project Rebranding**: Complete rename from "Bubble Framework" to "jPulse Framework"
- **Repository Migration**: Updated GitHub repository to `/peterthoeny/jpulse-framework`
- **Documentation Updates**: All references updated across codebase and documentation

________________________________________________
## v0.1.4, W-006, 2025-08-24

**Commit:** `W-006: Server-side includes implementation`

### Major Features
- **Server-Side Includes**: Template system with handlebars processing
- **Context Integration**: Access to app configuration, user data, and i18n
- **Security Implementation**: Path traversal protection and include depth limits

### Technical Improvements
- Custom handlebars helper functions
- Secure file resolution within view directory
- Template processing optimization

________________________________________________
## v0.1.3, W-005, 2025-08-23

**Commit:** `Implement W-005: Complete log infrastructure with array-based changes and consistent logging`

### Major Features
- **Logging Infrastructure**: Comprehensive log model and controller
- **Unified Log Format**: Consistent logging across all controllers
- **Log Search API**: Schema-based query system for log retrieval
- **Change Tracking**: Array-based change logging for document modifications

### Technical Improvements
- MongoDB log schema with versioning
- Error logging with stack trace capture
- Performance optimizations for log queries

________________________________________________
## v0.1.2, W-004, 2025-08-23

**Commit:** `Implement W-004: Site admin config model & controller`

### Major Features
- **Configuration Management**: Site admin config model and controller
- **MongoDB Integration**: Config storage with schema validation
- **API Endpoints**: RESTful config management under `/api/1/config/`
- **Hierarchical Config**: Preparation for nested configuration documents

### Technical Improvements
- Document versioning and change tracking
- Email configuration schema
- Message broadcasting configuration

________________________________________________
## v0.1.1, W-003, 2025-08-23

**Commit:** `Implement W-003: Comprehensive Test Framework with Jest and Enhanced Build Tools`

### Major Features
- **Jest Testing Framework**: Comprehensive unit and integration testing
- **Test Organization**: Hierarchical test structure with fixtures and helpers
- **Build Tools**: Enhanced npm scripts and build processes
- **CI/CD Preparation**: Foundation for continuous integration

### Technical Improvements
- Test utilities and mock objects
- Configuration file testing
- Integration test patterns

________________________________________________
## v0.1.0, W-001/W-002, 2025-08-23

**Commit:** `Initial commit: Bubble Framework v0.1.0`

### Foundation Features
- **Express.js Application**: Basic web server with routing
- **MongoDB Integration**: Database connection and basic models
- **MVC Architecture**: Model-View-Controller pattern implementation
- **Internationalization**: Basic i18n framework with English and German
- **Configuration System**: App configuration with deployment modes

### Core Infrastructure
- Package management with npm
- Basic routing and middleware
- Static file serving
- Initial project structure

---

**jPulse Framework** - Complete version history and changelog. 🚀
