/**
 * @name            jPulse Framework / Site / WebApp / Tests / Unit / Utils / Example Availability
 * @tagline         Unit tests for the optional starter-example guard
 * @description     Keeps site tests informative after bundled examples are removed
 * @file            site/webapp/tests/unit/utils/example-availability.test.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework/tree/main/site/webapp/tests
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.32, GPT-Sol 5.6
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, test } from '@jest/globals';
import {
    exampleSuiteName,
    resolveExampleFiles
} from '../../helpers/example-availability.js';

describe('example availability helper', () => {
    let projectRoot;

    beforeEach(() => {
        projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'jpulse-example-test-'));
        fs.mkdirSync(path.join(projectRoot, 'site/example'), {
            recursive: true
        });
        fs.writeFileSync(path.join(projectRoot, 'site/example/present.js'), '');
    });

    afterEach(() => {
        fs.rmSync(projectRoot, {
            recursive: true,
            force: true
        });
    });

    test('resolves an installed example', () => {
        const result = resolveExampleFiles([
            'site/example/present.js'
        ], projectRoot);

        expect(result.available).toBe(true);
        expect(result.missing).toEqual([]);
        expect(result.paths).toEqual([
            path.join(projectRoot, 'site/example/present.js')
        ]);
    });

    test('reports every missing path for a descriptive skip', () => {
        const result = resolveExampleFiles([
            'site/example/present.js',
            'site/example/removed.js'
        ], projectRoot);

        expect(result.available).toBe(false);
        expect(result.missing).toEqual([
            'site/example/removed.js'
        ]);
        expect(exampleSuiteName('starter', result.missing)).toBe(
            'starter (starter example removed; missing site/example/removed.js)'
        );
    });
});

// EOF site/webapp/tests/unit/utils/example-availability.test.js
