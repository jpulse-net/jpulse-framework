#!/usr/bin/env node
/**
 * @name            jPulse Framework / Bin / Unified Test Runner
 * @tagline         Runs all tests (webapp + CLI) with unified output
 * @description     "Don't make me think" test runner for complete validation
 * @file            bin/test-all.js
 * @version         2.0.29
 * @release         2026-12-14
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           60%, Devin, SWE-2.1
 */

import { execSync } from 'child_process';
import process from 'process';

// ANSI color codes
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m'
};

/**
 * Extract warnings from test output (all test suites)
 * Looks for lines containing "WARNING:" (standardized format)
 */
function extractWarnings(output) {
    const warnings = [];
    const lines = output.split('\n');

    for (const line of lines) {
        // Look for lines containing "WARNING:"
        if (line.includes('WARNING:')) {
            // Extract the warning message (everything from WARNING: onwards)
            const warningIndex = line.indexOf('WARNING:');
            if (warningIndex !== -1) {
                const warningMessage = line.substring(warningIndex).trim();
                warnings.push(warningMessage);
            }
        }
    }

    return warnings;
}

/**
 * Run command with proper error handling and output parsing
 */
function runCommand(command, description, parseStats = false) {
    console.log(`\n🚀 ${description}`);
    console.log('='.repeat(60));

    try {
        if (parseStats) {
            // For Jest tests, capture both stdout and stderr since Jest outputs summary to stderr
            // Set environment variable so global-teardown knows to skip warning summary
            const env = { ...process.env, JEST_RUN_FROM_TEST_ALL: 'true' };
            const output = execSync(command + ' 2>&1', {
                stdio: 'pipe',
                cwd: process.cwd(),
                encoding: 'utf8',
                shell: true,
                env: env
            });

            // Show the output to user
            console.log(output);
            // Parse output for test statistics
            const stats = parseTestOutput(output, description);
            // Extract warnings from output
            const warnings = extractWarnings(output);
            console.log(`✅ ${colors.green}${description} - PASSED${colors.reset}`);
            return { success: true, stats, warnings };
        } else {
            execSync(command, {
                stdio: 'inherit',
                cwd: process.cwd()
            });
            console.log(`✅ ${colors.green}${description} - PASSED${colors.reset}`);
            return { success: true, warnings: [] };
        }

    } catch (error) {
        console.error(`❌ ${colors.red}${description} - FAILED${colors.reset}`);
        console.error(`   Exit code: ${error.status}`);

        if (parseStats) {
            // For Jest tests, combine stdout and stderr for parsing
            let combinedOutput = '';
            if (error.stdout) {
                console.log(error.stdout);
                combinedOutput += error.stdout;
            }
            if (error.stderr) {
                console.error(error.stderr);
                combinedOutput += '\n' + error.stderr;
            }

            // Even on failure, try to parse stats
            const stats = parseTestOutput(combinedOutput, description);
            // Extract warnings from output
            const warnings = extractWarnings(combinedOutput);
            return { success: false, stats, warnings };
        }

        return { success: false, warnings: [] };
    }
}

/**
 * Parse test output to extract statistics based on test type
 */
function parseTestOutput(output, description) {
    const lines = output.split('\n');
    let stats = { passed: 0, failed: 0, skipped: 0, total: 0 };

    console.log(`🔍 Parsing ${description} output...`);

    // Parse Jest output (Unit Tests and Integration Tests)
    if (description.includes('Unit Tests') || description.includes('Integration Tests')) {
        let testSuitesFailed = 0;
        for (const line of lines) {
            if (line.includes('Test Suites:') && line.includes('failed')) {
                const suitesFailedMatch = line.match(/(\d+)\s+failed/);
                if (suitesFailedMatch) {
                    testSuitesFailed = parseInt(suitesFailedMatch[1]);
                }
            }
            if (line.includes('Tests:') && line.includes('total')) {
                console.log(`🎯 Found Jest summary: "${line}"`);
                const skippedMatch = line.match(/(\d+)\s+skipped/);
                const passedMatch = line.match(/(\d+)\s+passed/);
                const failedMatch = line.match(/(\d+)\s+failed/);
                const totalMatch = line.match(/(\d+)\s+total/);

                if (totalMatch) {
                    stats.skipped = skippedMatch ? parseInt(skippedMatch[1]) : 0;
                    stats.passed = passedMatch ? parseInt(passedMatch[1]) : 0;
                    // Add failed suites to the count of failed tests
                    stats.failed = (failedMatch ? parseInt(failedMatch[1]) : 0);
                    stats.total = parseInt(totalMatch[1]);
                    break;
                }
            }
        }
    }

    // Parse Enhanced CLI and MongoDB test output
    else if (description.includes('Enhanced CLI') || description.includes('MongoDB')) {
        for (const line of lines) {
            // Look for "Total Tests: 11" pattern
            const totalMatch = line.match(/Total Tests:\s*(\d+)/);
            const passedMatch = line.match(/Passed:\s*(\d+)/);
            const failedMatch = line.match(/Failed:\s*(\d+)/);

            if (totalMatch) {
                stats.total = parseInt(totalMatch[1]);
            }
            if (passedMatch) {
                stats.passed = parseInt(passedMatch[1]);
            }
            if (failedMatch) {
                stats.failed = parseInt(failedMatch[1]);
            }
        }

        // If we found total but not passed/failed, assume all passed if no failures
        if (stats.total > 0 && stats.passed === 0 && stats.failed === 0) {
            stats.passed = stats.total;
        }
    }

    // CLI Tools - now uses same format as Enhanced CLI and MongoDB
    else if (description.includes('CLI Tools')) {
        for (const line of lines) {
            // Look for "Total Tests: 11" pattern (same as Enhanced CLI/MongoDB)
            const totalMatch = line.match(/Total Tests:\s*(\d+)/);
            const passedMatch = line.match(/Passed:\s*(\d+)/);
            const failedMatch = line.match(/Failed:\s*(\d+)/);

            if (totalMatch) {
                stats.total = parseInt(totalMatch[1]);
            }
            if (passedMatch) {
                stats.passed = parseInt(passedMatch[1]);
            }
            if (failedMatch) {
                stats.failed = parseInt(failedMatch[1]);
            }
        }

        // If we found total but not passed/failed, assume all passed if no failures
        if (stats.total > 0 && stats.passed === 0 && stats.failed === 0) {
            stats.passed = stats.total;
        }
    }

    console.log(`📊 Parsed stats: ${stats.passed} passed, ${stats.failed} failed, ${stats.skipped} skipped, ${stats.total} total`);
    return stats;
}


/**
 * Main test runner
 */
async function runAllTests() {
    console.log('🧪 jPulse Framework - Unified Test Suite');
    console.log('========================================');

    const testStart = new Date().valueOf();
    const results = [];
    let totalPassed = 0;
    let totalFailed = 0;

    // Test 1: CLI Tools
    console.log('\n📋 Test Suite 1: CLI Tools');
    const cliResult = runCommand('node bin/test-cli.js', 'CLI Tools (setup, sync)', true);
    results.push({ name: 'CLI Tools', result: cliResult, baseStats: null, time: new Date().valueOf() });
    if (cliResult.success) totalPassed++; else totalFailed++;

    // Test 2: Enhanced CLI Validation
    console.log('\n📋 Test Suite 2: Enhanced CLI Validation');
    const cliEnhancedResult = runCommand('node bin/test-cli-enhanced.js', 'Enhanced CLI (template expansion, env consistency)', true);
    results.push({ name: 'Enhanced CLI Validation', result: cliEnhancedResult, baseStats: null, time: new Date().valueOf() });
    if (cliEnhancedResult.success) totalPassed++; else totalFailed++;

    // Test 3: MongoDB & Cross-Platform Validation
    console.log('\n📋 Test Suite 3: MongoDB & Cross-Platform Validation');
    const mongoValidationResult = runCommand('node bin/test-mongodb-validation.js', 'MongoDB Setup & Cross-Platform (password hashing, YAML, compatibility)', true);
    results.push({ name: 'MongoDB & Cross-Platform Validation', result: mongoValidationResult, baseStats: null, time: new Date().valueOf() });
    if (mongoValidationResult.success) totalPassed++; else totalFailed++;

    // Test 4: Unit Tests
    console.log('\n📋 Test Suite 4: Unit Tests');
    const unitResult = runCommand('jest webapp/tests/unit --runInBand', 'Unit Tests (models, controllers, utils)', true);
    results.push({ name: 'Unit Tests', result: unitResult, baseStats: null, time: new Date().valueOf() });
    if (unitResult.success) totalPassed++; else totalFailed++;

    // Test 5: Integration Tests
    console.log('\n📋 Test Suite 5: Integration Tests');
    const integrationResult = runCommand('jest webapp/tests/integration --runInBand', 'Integration Tests (routes, middleware, auth)', true);
    results.push({ name: 'Integration Tests', result: integrationResult, baseStats: null, time: new Date().valueOf() });
    if (integrationResult.success) totalPassed++; else totalFailed++;

    // Aggregate warnings from all test runs (CLI Tools, Enhanced CLI, MongoDB, Unit Tests, Integration Tests)
    const allWarnings = [];
    results.forEach(result => {
        if (result.result.warnings && result.result.warnings.length > 0) {
            allWarnings.push(...result.result.warnings);
        }
    });

    // Print warning summary just before TEST SUMMARY
    console.log('\n' + '='.repeat(60));
    console.log('⚠️  WARNING SUMMARY');
    console.log('='.repeat(60));

    if (allWarnings.length > 0) {
        // Print unique warnings (deduplicate)
        const uniqueWarnings = [...new Set(allWarnings)];
        uniqueWarnings.forEach(warning => {
            console.log(warning);
        });

        console.log(`\nTotal warnings: ${allWarnings.length} (${uniqueWarnings.length} unique)`);
    } else {
        console.log('\nNo warnings encountered in this test run');
    }

    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(60));

    // Calculate statistics using actual parsed results
    const finalStats = results.map((result, idx) => {
        const elapsed = idx ? result.time - results[idx-1].time : result.time - testStart;
        if (result.result.stats) {
            const stats = result.result.stats;

            // If the command failed but the parser found 0 failed tests
            // (e.g., a suite failed to run), we must report a failure.
            if (!result.result.success && stats.failed === 0) {
                stats.failed = 1; // Report at least one failure to reflect reality
            }

            // Use actual parsed statistics (regardless of success/failure)
            return {
                name: result.name,
                passed: result.result.stats.passed,
                failed: result.result.stats.failed,
                skipped: result.result.stats.skipped,
                total: result.result.stats.total,
                elapsed: Math.round(elapsed/100)/10
            };
        } else {
            // Fallback for tests without stats parsing
            return {
                name: result.name,
                passed: result.result.success ? 1 : 0,
                failed: result.result.success ? 0 : 1,
                skipped: 0,
                total: 1,
                elapsed: Math.round(elapsed/100)/10
            };
        }
    });

    finalStats.forEach(stats => {
        let msg = '';
        if(stats.passed > 0 && stats.failed === 0) {
            msg = `✅ ${stats.name} -- ${colors.green}PASSED${colors.reset}`;
        } else {
            msg = `❌ ${colors.red}${stats.name} -- FAILED${colors.reset}`;
        }
        console.log(msg);
        console.log(`  - ${stats.passed} passed, ${stats.failed} failed, ${stats.skipped} skipped, ${stats.total} total, ${stats.elapsed} sec`);
    });

    // Grand total calculation using actual stats
    const grandTotal = {
        skipped: finalStats.reduce((sum, stat) => sum + stat.skipped, 0),
        passed: finalStats.reduce((sum, stat) => sum + stat.passed, 0),
        failed: finalStats.reduce((sum, stat) => sum + stat.failed, 0),
        total: finalStats.reduce((sum, stat) => sum + stat.total, 0),
        elapsed: finalStats.reduce((sum, stat) => sum + stat.elapsed, 0)
    };

    console.log('');
    const now = new Date();
    const pad2 = (n) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    console.log(`⏩ Grand Total on ${stamp}`);
    console.log(`  - ${grandTotal.passed} passed, ${grandTotal.failed} failed, ${grandTotal.skipped} skipped, ${grandTotal.total} total, ${Math.round(grandTotal.elapsed * 10)/10} sec total time`);
    console.log('');

    if (grandTotal.failed === 0) {
        console.log(`🎉 ${colors.green}All tests passed! Framework is ready for use.${colors.reset}`);
        process.exit(0);
    } else {
        console.log(`💥 ${colors.red}Some tests failed. Please review the output above.${colors.reset}`);
        console.log('');
        console.log('💡 Quick fixes:');
        console.log('   - For CLI issues: Check bin/configure.js and bin/jpulse-update.js');
        console.log('   - For template expansion issues: Check bin/config-registry.js');
        console.log('   - For MongoDB issues: Check bin/mongodb-setup.sh');
        console.log('   - For unit test issues: Check webapp/tests/unit/');
        console.log('   - For integration issues: Check webapp/tests/integration/');
        console.log('');
        console.log('🔍 Run individual test suites:');
        console.log('   npm run test:cli                # Basic CLI tools');
        console.log('   npm run test:cli-enhanced       # Enhanced CLI validation');
        console.log('   npm run test:mongodb-validation # MongoDB & cross-platform');
        console.log('   npm run test:unit               # Unit tests only');
        console.log('   npm run test:integration        # Integration tests only');
        process.exit(1);
    }
}

// Handle process interruption gracefully
process.on('SIGINT', () => {
    console.log('\n\n⚠️  Test run interrupted by user');
    process.exit(130);
});

process.on('SIGTERM', () => {
    console.log('\n\n⚠️  Test run terminated');
    process.exit(143);
});

runAllTests().catch(error => {
    console.error('\n❌ Test runner failed:', error.message);
    process.exit(1);
});

// EOF bin/test-all.js
