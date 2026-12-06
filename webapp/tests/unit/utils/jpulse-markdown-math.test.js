/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Utils / jPulse Markdown Math
 * @tagline         Unit Tests for jPulse.markdown.math and jPulse.markdown.createRenderer
 * @description     LaTeX math spans, masking, marked extension parity, renderer, and KaTeX loader
 * @file            webapp/tests/unit/utils/jpulse-markdown-math.test.js
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BSL 1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Devin
 */

import { describe, test, expect, beforeEach } from '@jest/globals';
import { JSDOM } from 'jsdom';
import fs from 'fs';
import path from 'path';
import { mathCases } from './markdown-math-cases.js';

const katex = require('katex');

const dom = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>', {
    url: 'http://localhost:8080',
    pretendToBeVisual: true,
    runScripts: 'outside-only'
});
global.window = dom.window;
global.document = dom.window.document;
global.navigator = dom.window.navigator;
global.HTMLElement = dom.window.HTMLElement;

const root = process.cwd();
let common = fs.readFileSync(path.join(root, 'webapp/view/jpulse-common.js'), 'utf8');
common = common.replace(/\{\{i18n\.controller\.handlebar\.date\.fromNow\}\}/g, '{}');
common = common.replace(/\{\{[^}]*\}\}/g, '""');
window.eval(common);
window.eval(fs.readFileSync(path.join(root, 'webapp/static/common/marked/marked.min.js'), 'utf8'));
const jp = window.jPulse.markdown;
const plainHtml = (md) => new window.marked.Marked({ gfm: true, breaks: false }).parse(md);

const markedSpans = (md) => {
    const spans = [];
    const m = new window.marked.Marked(jp.math._markedExtension());
    m.use({
        walkTokens: (t) => {
            if (t.type === 'jpMathInline' || t.type === 'jpMathBlock') {
                spans.push({ tex: t.tex, display: t.display, block: t.block });
            }
        }
    });
    m.parse(md);
    return spans;
};

describe('jPulse.markdown.math.findSpans', () => {
    test.each(mathCases.map((c) => [c.name, c]))('%s', (name, c) => {
        const found = jp.math.findSpans(c.input);
        expect(found.map(({ tex, display, block }) => ({ tex, display, block }))).toEqual(c.spans);
    });

    test('offsets slice back to the source text', () => {
        const input = 'a $x$ b\n\n$$\ny\n$$\n\nc $$z$$.';
        const found = jp.math.findSpans(input);
        expect(found.map((s) => input.slice(s.start, s.end))).toEqual(['$x$', '$$\ny\n$$', '$$z$$']);
    });
});

describe('marked extension parity', () => {
    test.each(mathCases.map((c) => [c.name, c]))('%s', (name, c) => {
        expect(markedSpans(c.input)).toEqual(c.spans);
    });
});

describe('mask and restore', () => {
    test('round trip is identical', () => {
        const input = 'a $x_1$ b\n\n$$\ny\n$$\n\nc $5 d';
        const masked = jp.math.mask(input);
        expect(masked.text).not.toContain('$x_1$');
        expect(masked.restore(masked.text)).toBe(input);
    });

    test('math content survives a link-rewrite pass', () => {
        const input = 'see $[[a]] _b_ ![c](d) * e$ and [[Wiki]]';
        const masked = jp.math.mask(input);
        const rewritten = masked.text.replace(/\[\[(\w+)\]\]/g, '<$1>').replace(/!\[/g, '?[').replace(/_/g, '-');
        expect(masked.restore(rewritten)).toBe('see $[[a]] _b_ ![c](d) * e$ and <Wiki>');
    });

    test('unknown placeholders are kept', () => {
        const masked = jp.math.mask('$a$');
        expect(masked.restore('\uE000' + '7' + '\uE001')).toBe('\uE0007\uE001');
    });
});

describe('createRenderer', () => {
    beforeEach(() => {
        delete window.katex;
    });

    test('missing marked throws', () => {
        const saved = window.marked;
        delete window.marked;
        expect(() => jp.createRenderer()).toThrow('jPulse.markdown.createRenderer: marked.js not loaded');
        window.marked = saved;
    });

    test('global marked is unchanged', () => {
        const before = window.marked.defaults.extensions;
        window.katex = katex;
        jp.createRenderer({ math: true }).parse('$x$');
        expect(window.marked.defaults.extensions).toBe(before);
        expect(window.marked.parse('$x$')).not.toContain('katex');
    });

    test('math false equals plain marked', () => {
        window.katex = katex;
        expect(jp.createRenderer().parse('a $x$ b')).toBe(plainHtml('a $x$ b'));
    });

    test('math true without katex equals plain marked', () => {
        expect(jp.createRenderer({ math: true }).parse('a $x$ b')).toBe(plainHtml('a $x$ b'));
    });

    test('renders inline math with katex', () => {
        window.katex = katex;
        const html = jp.createRenderer({ math: true }).parse('a $x^2$ b, costs $5 and $10');
        expect(html).toContain('class="katex"');
        expect(html).toContain('costs $5 and $10');
    });

    test('block math is inside jp-markdown-math-block', () => {
        window.katex = katex;
        const html = jp.createRenderer({ math: true }).parse('t\n\n$$\na+b\n$$\n\nz');
        expect(html).toContain('<div class="jp-markdown-math-block">');
        expect(html).toContain('katex-display');
    });

    test('bad LaTeX shows the error and the rest renders', () => {
        window.katex = katex;
        const html = jp.createRenderer({ math: true }).parse('$\\badmacro$ and **bold**');
        expect(html).toContain('var(--jp-theme-color-danger)');
        expect(html).toContain('\\badmacro');
        expect(html).toContain('<strong>bold</strong>');
    });

    test('trust is off: href makes no link', () => {
        window.katex = katex;
        const html = jp.createRenderer({ math: true }).parse('$\\href{javascript:alert(1)}{x}$');
        expect(html).not.toContain('<a ');
        expect(html).not.toContain('href="javascript');
    });
});

describe('load', () => {
    test('existing window.katex resolves true without adding tags', async () => {
        window.katex = katex;
        const links = document.querySelectorAll('link').length;
        await expect(jp.math.load()).resolves.toBe(true);
        expect(document.querySelectorAll('link').length).toBe(links);
        delete window.katex;
    });

    test('two calls add one link and one script; script error resolves false', async () => {
        delete window.katex;
        jp.math._loadPromise = null;
        const first = jp.math.load();
        const second = jp.math.load();
        expect(second).toBe(first);
        expect(document.querySelectorAll('link[href="/common/katex/katex.min.css"]').length).toBe(1);
        const scripts = document.querySelectorAll('script[src="/common/katex/katex.min.js"]');
        expect(scripts.length).toBe(1);
        scripts[0].onerror();
        await expect(first).resolves.toBe(false);
        jp.math._loadPromise = null;
    });
});

describe('copied KaTeX files', () => {
    test('contain no remote url( or @import', () => {
        const dir = path.join(root, 'webapp/static/common/katex');
        const css = fs.readFileSync(path.join(dir, 'katex.min.css'), 'utf8');
        const js = fs.readFileSync(path.join(dir, 'katex.min.js'), 'utf8');
        expect(css).not.toMatch(/url\(\s*["']?https?:/);
        expect(css).not.toMatch(/@import/);
        expect(js).not.toMatch(/url\(\s*["']?https?:/);
        expect(js).not.toMatch(/@import/);
    });
});
