/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Utils / Markdown Math Published Docs
 * @tagline         No stray math spans in the published framework docs
 * @description     docs/.markdown turns math on, so prose dollar signs in docs must not form spans
 * @file            webapp/tests/unit/utils/markdown-math-published-docs.test.js
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Devin, SWE-2.1
 */

import { describe, test, expect } from '@jest/globals';
import { JSDOM } from 'jsdom';
import fs from 'fs';
import path from 'path';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost:8080', runScripts: 'outside-only' });
global.window = dom.window;
global.document = dom.window.document;
global.navigator = dom.window.navigator;
global.HTMLElement = dom.window.HTMLElement;

const root = process.cwd();
const common = fs.readFileSync(path.join(root, 'webapp/view/jpulse-common.js'), 'utf8').replace(/\{\{[^}]*\}\}/g, '""');
window.eval(common);

const docsDir = path.join(root, 'docs');
const ignored = ['dev/roadmap.md', 'dev/work-items.md'];
const ignoredDirs = ['dev/design/'];

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full) : (e.name.endsWith('.md') ? [full] : []);
});

describe('published framework docs and math', () => {
    test('docs/.markdown turns math on', () => {
        const config = fs.readFileSync(path.join(docsDir, '.markdown'), 'utf8');
        expect(config).toMatch(/^\[options\]/m);
        expect(config).toMatch(/^math\s*=\s*true\s*$/m);
    });

    test('no math span outside the markdown-docs.md examples', () => {
        const stray = [];
        for (const file of walk(docsDir)) {
            const rel = path.relative(docsDir, file).split(path.sep).join('/');
            if (ignored.includes(rel) || ignoredDirs.some((d) => rel.startsWith(d))) {
                continue;
            }
            if (rel === 'markdown-docs.md') {
                continue;
            }
            const text = fs.readFileSync(file, 'utf8');
            for (const span of window.jPulse.markdown.math.findSpans(text)) {
                stray.push(`${rel}: ${text.slice(span.start, span.end).slice(0, 60)}`);
            }
        }
        expect(stray).toEqual([]);
    });
});
