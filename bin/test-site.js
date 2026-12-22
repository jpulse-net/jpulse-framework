#!/usr/bin/env node
/**
 * @name            jPulse Framework / Bin / Test Site
 * @tagline         Previews site-owned tests from the framework checkout
 * @description     Runs the site scaffold with installed-site Jest isolation
 * @file            bin/test-site.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework/tree/main/bin
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.32, GPT-Sol 5.6
 */

import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import path from 'path';
import process from 'process';
import { buildSiteJestConfig } from './site-test-init.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frameworkRoot = path.resolve(__dirname, '..');
const jestBin = path.join(
    frameworkRoot,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'jest.cmd' : 'jest'
);
const runner = path.join(frameworkRoot, 'site/webapp/tests/run.js');

const result = spawnSync(process.execPath, [runner], {
    cwd: frameworkRoot,
    stdio: 'inherit',
    env: {
        ...process.env,
        JPULSE_SITE_JEST_BIN: jestBin,
        JPULSE_SITE_JEST_CONFIG: JSON.stringify(buildSiteJestConfig())
    }
});

if (result.error) {
    console.error(`❌ Unable to run site tests: ${result.error.message}`);
    process.exitCode = 1;
} else {
    process.exitCode = result.status ?? 1;
}

// EOF bin/test-site.js
