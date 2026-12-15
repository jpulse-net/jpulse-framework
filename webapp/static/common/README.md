# Common 3rd Party Packages

This directory contains 3rd party packages used by jPulse, vendored by hand so the framework can serve them as static files in an air-gapped environment without depending on node_modules at runtime.

## katex

- summary: LaTeX math rendering
- notes: files copied by hand from node_modules/katex/dist/ into katex/ (katex.min.js, katex.min.css, fonts/, LICENSE); lazy-loaded on demand by jPulse.UI docs rendering in webapp/view/jpulse-common.js when markdown contains math
- version: 0.19.1
- license: MIT

## marked

- summary: Markdown rendering
- notes: single file marked.min.js copied by hand from the marked npm package; used by jPulse.UI.docs (docs pages) to render markdown client-side; LICENSE.md vendored from the matching npm release
- version: 15.0.12
- license: MIT

## prism

- summary: Syntax highlighting for code blocks
- notes: core prism.js plus language components (clike, markup, css, javascript, json) are loaded on every page by webapp/view/jpulse-header.tmpl; the theme stylesheet is selected per color scheme as /common/prism/prism-{{appConfig.system.colorScheme}}.css (prism-light.css / prism-dark.css); prism.js is the upstream core-only build components/prism-core.min.js (no bundled languages - do not confuse with the full prism.min.js bundle, which is a different, larger file); autoloader, markup/css/javascript/json components and prism-light.css are unmodified upstream files; prism-clike.js is the unminified upstream source with `new` and `null` removed from the keyword list, added by hand because the javascript component depends on clike; prism-dark.css is a local theme derived from upstream Okaidia, not a stock theme; prism-autoloader.js is present but not currently referenced; LICENSE vendored from the matching npm release (prismjs package)
- version: 1.29.0
- license: MIT

## vue

- summary: Vue.js progressive JavaScript framework (runtime + compiler build)
- notes: vue.js / vue.min.js copied by hand from the vue npm package; used by interactive pages such as the home dashboard and the hello-vue / hello-websocket demo pages; LICENSE.vue vendored from the matching npm release (named LICENSE.vue because two packages share the vue/ directory)
- version: 3.5.20
- license: MIT

## vue-router

- summary: Official client-side router for Vue.js
- notes: vue-router.js / vue-router.min.js copied by hand from the vue-router npm package, lives in the vue/ directory alongside vue itself; LICENSE.vue-router vendored from the matching npm release
- version: 4.2.5
- license: MIT
