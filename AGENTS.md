# jPulse Framework - Agent Notes

Project-specific operational knowledge. Cross-project conventions (ai-log.txt format, git approval, source formatting) live in the global rules at `~/.config/devin/AGENTS.md`.

## Verification

- Framework full suite: `npm test` in repo root (or `node bin/test-all.js` for CLI+unit+integration)
- edit-markdown plugin suite: `npm test` in `plugins/edit-markdown` (jest, ~60 sec, 260 tests)
- Plugin bundle: rebuild with `bash bin/build-assets` in `plugins/edit-markdown` (never edit `webapp/static/assets/edit-markdown/edit-markdown.js` directly, never run `bin/build-assets.js` without the wrapper)

## Docs structure

- `docs/*.md` is the canonical documentation source. NEVER edit `webapp/static/assets/jpulse-docs/*.md` directly — edit only `docs/*.md` (the two trees are hardlinks to the same inodes, so editing `docs/` is sufficient; the assets path is framework-managed install target layout).
- Doc-link correctness: links must be correct relative filesystem paths (GitHub context); the docs viewer (`/jpulse-docs/`) resolves leniently, but a leading slash (e.g. `(/themes.md)`) breaks viewer resolution — use plain relative paths.
