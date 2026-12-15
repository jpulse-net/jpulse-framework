# jPulse Framework - Agent Notes

Project-specific operational knowledge. Cross-project conventions (ai-log.txt format, git approval, source formatting) live in the global rules at `~/.config/devin/AGENTS.md`.

## Verification

- Framework full suite: `npm test` in repo root (or `node bin/test-all.js` for CLI+unit+integration)
- edit-markdown plugin suite: `npm test` in `plugins/edit-markdown` (jest, ~60 sec, 260 tests)
- Plugin bundle: rebuild with `bash bin/build-assets` in `plugins/edit-markdown` (never edit `webapp/static/assets/edit-markdown/edit-markdown.js` directly, never run `bin/build-assets.js` without the wrapper)
