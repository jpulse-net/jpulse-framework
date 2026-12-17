#!/usr/bin/env node
/**
 * @name            jPulse Framework / Bin / Site Save
 * @tagline         Numbered .saveN paths for site-owned snapshots
 * @description     Picks the lowest free save number without overwriting
 * @file            bin/site-save.js
 * @version         2.0.31
 * @release         2026-12-16
 * @repository      https://github.com/jpulse-net/jpulse-framework/tree/main/bin
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.32, GPT-Sol 5.6
 */

import fs from 'fs';
import path from 'path';

const MAX_SAVE_NUMBER = 99;

export function nextNumberedSavePath(directory, baseName) {
    for (let number = 1; number <= MAX_SAVE_NUMBER; number += 1) {
        const candidate = path.join(directory, `${baseName}.save${number}`);
        if (!fs.existsSync(candidate)) {
            return candidate;
        }
    }
    throw new Error(
        `No free ${baseName}.saveN backup name (1-${MAX_SAVE_NUMBER}). ` +
        'Remove an old snapshot and try again.'
    );
}

// EOF bin/site-save.js
