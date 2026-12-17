#!/usr/bin/env node
/**
 * @name            jPulse Framework / Site / WebApp / Tests / Test Runner
 * @tagline         Runs this site's automated tests
 * @description     Runs site unit and integration tests without framework tests
 * @file            site/webapp/tests/run.js
 * @version         2.0.31
 * @release         2026-12-16
 * @repository      https://github.com/jpulse-net/jpulse-framework/tree/main/site/webapp/tests
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.32, GPT-Sol 5.6
 */

import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import path from 'path';
import process from 'process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../../..');

const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m'
};

export function extractWarnings(output) {
    const warnings = [];
    for (const line of output.split('\n')) {
        const index = line.indexOf('WARNING:');
        if (index !== -1) {
            warnings.push(line.substring(index).trim());
        }
    }
    return warnings;
}

export function parseJestOutput(output) {
    const stats = { passed: 0, failed: 0, skipped: 0, total: 0 };
    for (const line of output.split('\n')) {
        if (!line.includes('Tests:') || !line.includes('total')) {
            continue;
        }
        const skipped = line.match(/(\d+)\s+skipped/);
        const passed = line.match(/(\d+)\s+passed/);
        const failed = line.match(/(\d+)\s+failed/);
        const total = line.match(/(\d+)\s+total/);
        if (total) {
            stats.skipped = skipped ? parseInt(skipped[1], 10) : 0;
            stats.passed = passed ? parseInt(passed[1], 10) : 0;
            stats.failed = failed ? parseInt(failed[1], 10) : 0;
            stats.total = parseInt(total[1], 10);
            break;
        }
    }
    return stats;
}

function getJestCommand() {
    if (process.env.JPULSE_SITE_JEST_BIN) {
        return process.env.JPULSE_SITE_JEST_BIN;
    }
    return process.platform === 'win32' ? 'jest.cmd' : 'jest';
}

export function runJestSuite(testPath, description) {
    console.log(`\n🚀 ${description}`);
    console.log('='.repeat(60));

    const startedAt = Date.now();
    const jestArgs = [
        testPath,
        '--runInBand',
        '--passWithNoTests'
    ];
    if (process.env.JPULSE_SITE_JEST_CONFIG) {
        jestArgs.push('--config', process.env.JPULSE_SITE_JEST_CONFIG);
    }
    const result = spawnSync(
        getJestCommand(),
        jestArgs,
        {
            cwd: projectRoot,
            encoding: 'utf8',
            env: { ...process.env, JEST_RUN_FROM_TEST_ALL: 'true' }
        }
    );
    const output = `${result.stdout || ''}${result.stderr || ''}`;
    if (output) {
        process.stdout.write(output.endsWith('\n') ? output : `${output}\n`);
    }

    const stats = parseJestOutput(output);
    const success = !result.error && result.status === 0;
    if (!success && stats.failed === 0) {
        stats.failed = 1;
    }

    if (success && stats.total === 0) {
        console.log(`⚪ ${colors.yellow}${description} - NO TESTS YET${colors.reset}`);
    } else if (success) {
        console.log(`✅ ${colors.green}${description} - PASSED${colors.reset}`);
    } else {
        const detail = result.error ? `: ${result.error.message}` : '';
        console.error(`❌ ${colors.red}${description} - FAILED${detail}${colors.reset}`);
    }

    return {
        success,
        stats,
        warnings: extractWarnings(output),
        elapsed: Math.round((Date.now() - startedAt) / 100) / 10
    };
}

export function runSiteTests() {
    console.log('🧪 jPulse Site Tests');
    console.log('========================================');

    const startedAt = Date.now();
    const suites = [
        {
            name: 'Unit Tests',
            path: 'site/webapp/tests/unit'
        },
        {
            name: 'Integration Tests',
            path: 'site/webapp/tests/integration'
        }
    ];
    const results = suites.map(suite => ({
        name: suite.name,
        ...runJestSuite(suite.path, suite.name)
    }));

    const warnings = results.flatMap(result => result.warnings);
    console.log('\n' + '='.repeat(60));
    console.log('⚠️  WARNING SUMMARY');
    console.log('='.repeat(60));
    if (warnings.length === 0) {
        console.log('\nNo warnings encountered in this test run');
    } else {
        const uniqueWarnings = [...new Set(warnings)];
        uniqueWarnings.forEach(warning => console.log(warning));
        console.log(`\nTotal warnings: ${warnings.length} (${uniqueWarnings.length} unique)`);
    }

    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(60));
    results.forEach(result => {
        let status;
        if (!result.success) {
            status = `❌ ${colors.red}FAILED${colors.reset}`;
        } else if (result.stats.total === 0) {
            status = `⚪ ${colors.yellow}NO TESTS YET${colors.reset}`;
        } else {
            status = `✅ ${colors.green}PASSED${colors.reset}`;
        }
        console.log(`${status} ${result.name}`);
        console.log(
            `  - ${result.stats.passed} passed, ${result.stats.failed} failed, ` +
            `${result.stats.skipped} skipped, ${result.stats.total} total, ` +
            `${result.elapsed} sec`
        );
    });

    const grandTotal = {
        passed: results.reduce((sum, result) => sum + result.stats.passed, 0),
        failed: results.reduce((sum, result) => sum + result.stats.failed, 0),
        skipped: results.reduce((sum, result) => sum + result.stats.skipped, 0),
        total: results.reduce((sum, result) => sum + result.stats.total, 0)
    };
    const elapsed = Math.round((Date.now() - startedAt) / 100) / 10;

    console.log('');
    console.log('⏩ Grand Total:');
    console.log(
        `  - ${grandTotal.passed} passed, ${grandTotal.failed} failed, ` +
        `${grandTotal.skipped} skipped, ${grandTotal.total} total, ${elapsed} sec total time`
    );
    console.log('');

    if (results.some(result => !result.success)) {
        console.log(`${colors.red}💥 Some site tests failed. See output above.${colors.reset}`);
        return 1;
    }
    if (grandTotal.total === 0) {
        console.log(
            `${colors.yellow}No automated site tests yet. ` +
            `Add a *.test.js file under site/webapp/tests/unit or integration.${colors.reset}`
        );
    } else {
        console.log(`${colors.green}🎉 All site tests passed.${colors.reset}`);
    }
    return 0;
}

const isDirectRun = process.argv[1] &&
    path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
    process.exitCode = runSiteTests();
}

// EOF site/webapp/tests/run.js
