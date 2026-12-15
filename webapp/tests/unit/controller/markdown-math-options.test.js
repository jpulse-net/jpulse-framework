/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Controller / Markdown Math Options
 * @tagline         Unit tests for the markdown controller [options] section
 * @description     .markdown [options] math = true reaches the file response as options.math
 * @file            webapp/tests/unit/controller/markdown-math-options.test.js
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Devin
 */

import { describe, it, expect, beforeEach, afterEach, afterAll, jest } from '@jest/globals';
import fs from 'fs/promises';
import path from 'path';
import MarkdownController from '../../../controller/markdown.js';

const systemConfig = global.appConfig.system;
const previousAppDir = systemConfig.appDir;
const previousSiteDir = systemConfig.siteDir;
systemConfig.appDir = path.resolve(__dirname, '../../..');
systemConfig.siteDir = path.resolve(__dirname, '../../../site/webapp');

jest.mock('../../../controller/log.js', () => ({
    logInfo: jest.fn(),
    logError: jest.fn(),
    logRequest: jest.fn()
}));

jest.mock('../../../utils/common.js', () => ({
    sendError: jest.fn()
}));

const assetsDir = path.join(systemConfig.siteDir, 'static', 'assets');
const MATH_TEXT = '# Math\n\nInline $a_b + [x](y)$ and $\\frac{a}{b}$, costs $5 and $10.\n\n```\n$$\nx+y\n$$\n```\n\n$$\n\\int_0^1 x^2\n$$\n';

const fetchFile = async (namespace) => {
    const res = { json: jest.fn(), status: jest.fn().mockReturnThis() };
    await MarkdownController.api({
        path: `/api/1/markdown/${namespace}/page.md`,
        originalUrl: `/api/1/markdown/${namespace}/page.md`
    }, res);
    return res.json.mock.calls[0][0];
};

describe('MarkdownController [options] section', () => {
    const dirs = [];
    const setup = async (name, markdown) => {
        const unique = `test-math-${name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const dir = path.join(assetsDir, unique);
        dirs.push(dir);
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(path.join(dir, 'page.md'), MATH_TEXT);
        if (markdown !== null) {
            await fs.writeFile(path.join(dir, '.markdown'), markdown);
        }
        return unique;
    };

    afterEach(async () => {
        for (const dir of dirs.splice(0)) {
            await fs.rm(dir, { recursive: true, force: true });
        }
        jest.clearAllMocks();
    });

    afterAll(() => {
        systemConfig.appDir = previousAppDir;
        systemConfig.siteDir = previousSiteDir;
    });

    it.each(['true', 'yes', 'on', '1', 'TRUE'])('math = %s returns options.math', async (value) => {
        const ns = await setup('on', `[options]\nmath = ${value}\nunknown = x\n`);
        const data = await fetchFile(ns);
        expect(data.success).toBe(true);
        expect(data.options).toEqual({ math: true });
    });

    it('math = no returns no options', async () => {
        const ns = await setup('off', '[options]\nmath = no\n');
        const data = await fetchFile(ns);
        expect(data.options).toBeUndefined();
    });

    it('a collection without [options] returns no options', async () => {
        const ns = await setup('none', '[title-case-fix]\nApi API\n');
        const data = await fetchFile(ns);
        expect(data.options).toBeUndefined();
    });

    it('a collection without .markdown returns no options', async () => {
        const ns = await setup('nofile', null);
        const data = await fetchFile(ns);
        expect(data.options).toBeUndefined();
    });

    it('math text is unchanged by the link transform and dynamic content', async () => {
        const ns = await setup('text', '[options]\nmath = true\n');
        const data = await fetchFile(ns);
        expect(data.content).toBe(MATH_TEXT);
    });

    it('dynamic content may output $$ literally', async () => {
        MarkdownController.DYNAMIC_CONTENT_REGISTRY['test-math'] = { generator: async () => 'costs $$5 and $10$$' };
        try {
            const ns = await setup('dyn', '[options]\nmath = true\n');
            const dir = path.join(assetsDir, ns);
            await fs.writeFile(path.join(dir, 'page.md'), 'x %DYNAMIC{test-math}% y');
            const data = await fetchFile(ns);
            expect(data.content).toBe('x costs $$5 and $10$$ y');
        } finally {
            delete MarkdownController.DYNAMIC_CONTENT_REGISTRY['test-math'];
        }
    });
});
