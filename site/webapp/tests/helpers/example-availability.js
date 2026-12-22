/**
 * @name            jPulse Framework / Site / WebApp / Tests / Helpers / Example Availability
 * @tagline         Detects whether optional starter example files are installed
 * @description     Lets starter tests skip cleanly after a site removes an example
 * @file            site/webapp/tests/helpers/example-availability.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework/tree/main/site/webapp/tests
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.32, GPT-Sol 5.6
 */

import fs from 'fs';
import path from 'path';

/**
 * Resolve optional example paths against a site root.
 * @param {string[]} relativePaths - Paths relative to the project root
 * @param {string} projectRoot - Site project root
 * @returns {{ available: boolean, paths: string[], missing: string[] }}
 */
export function resolveExampleFiles(relativePaths, projectRoot = process.cwd()) {
    const paths = relativePaths.map(relativePath => path.resolve(projectRoot, relativePath));
    const missing = relativePaths.filter((relativePath, index) => !fs.existsSync(paths[index]));
    return {
        available: missing.length === 0,
        paths,
        missing
    };
}

/**
 * Build a descriptive suite name that explains an automatic starter-test skip.
 * @param {string} name - Normal suite name
 * @param {string[]} missing - Missing example paths
 * @returns {string} Suite name
 */
export function exampleSuiteName(name, missing) {
    if (missing.length === 0) {
        return name;
    }
    return `${name} (starter example removed; missing ${missing.join(', ')})`;
}

// EOF site/webapp/tests/helpers/example-availability.js
