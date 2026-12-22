#!/usr/bin/env node
/**
 * @name            jPulse Framework / Bin / Test CLI Tools
 * @tagline         Test script for CLI tools validation
 * @description     Tests setup and sync CLI tools in isolated environment
 * @file            bin/test-cli.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           60%, Cursor 3.32, GPT-Sol 5.6
 */

import fs from 'fs';
import path from 'path';
import { execFileSync, execSync } from 'child_process';

const frameworkRoot = process.cwd();
const testDir = path.join(frameworkRoot, 'test-site-temp');
const jestBin = path.join(
    frameworkRoot,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'jest.cmd' : 'jest'
);

// Test tracking
let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

/**
 * Run a test and track results
 */
async function runTest(testName, testFunction) {
    totalTests++;
    try {
        console.log(`  🧪 ${testName}...`);
        await testFunction();
        console.log(`  ✅ ${testName} - PASSED`);
        passedTests++;
    } catch (error) {
        console.log(`  ❌ ${testName} - FAILED: ${error.message}`);
        failedTests++;
        throw error; // Re-throw to maintain existing error handling
    }
}

/**
 * Clean up test directory
 */
function cleanup() {
    if (fs.existsSync(testDir)) {
        fs.rmSync(testDir, { recursive: true, force: true });
    }
}

/**
 * Test CLI tools
 */
async function testCLI() {
    console.log('🧪 Testing jPulse CLI tools...');

    try {
        // Cleanup any existing test directory
        cleanup();

        // Create test directory
        fs.mkdirSync(testDir);
        process.chdir(testDir);

        console.log('📁 Created test directory:', testDir);

        // Test setup command with environment variables for non-interactive testing
        console.log('🚀 Testing npx jpulse configure...');

        // Set environment variables for automated testing
        process.env.JPULSE_TEST_MODE = 'true';
        process.env.JPULSE_TEST_DEPLOYMENT = 'dev';
        process.env.JPULSE_TEST_SITE_NAME = 'Test Site';
        process.env.JPULSE_TEST_GENERATE_DEPLOY = 'true';

        try {
            execSync('node ../bin/configure.js', {
                stdio: 'inherit',
                env: { ...process.env }
            });
        } finally {
            // Clean up test environment variables
            delete process.env.JPULSE_TEST_MODE;
            delete process.env.JPULSE_TEST_DEPLOYMENT;
            delete process.env.JPULSE_TEST_SITE_NAME;
            delete process.env.JPULSE_TEST_GENERATE_DEPLOY;
        }

        // Verify setup results
        const expectedFiles = [
            'package.json',
            'README.md',
            'LICENSE',
            'webapp/app.js',
            'webapp/controller',
            'site/webapp',
            'site/webapp/app.conf',
            'site/webapp/tests/README.md',
            'site/webapp/tests/run.js',
            'site/webapp/tests/unit/README.md',
            'site/webapp/tests/unit/model/hello-todo.test.js',
            'site/webapp/tests/unit/controller/hello-todo.test.js',
            'site/webapp/tests/unit/view/hello-todo.test.js',
            'site/webapp/tests/unit/utils/example-availability.test.js',
            'site/webapp/tests/helpers/README.md',
            'site/webapp/tests/helpers/example-availability.js',
            'site/webapp/tests/integration/README.md',
            'site/webapp/tests/integration/hello-todo.integration.test.js',
            'site/webapp/tests/manual/browser/README.md',
            'site/webapp/tests/manual/shell/README.md',
            'site/webapp/tests/setup/README.md'
        ];

        // Only check for logs symlink if file logging is configured (LOG_DIR is set)
        // In dev/test mode, STDOUT is used, so no symlink should exist
        let logDir = '';
        try {
            const envContent = fs.readFileSync('.env', 'utf8');
            const logDirMatch = envContent.match(/^export LOG_DIR=(.+)$/m);
            if (logDirMatch && logDirMatch[1] && logDirMatch[1].trim() !== '') {
                logDir = logDirMatch[1].trim();
                expectedFiles.push('logs');  // Only expect logs symlink if LOG_DIR is set
            }
        } catch (error) {
            // .env might not exist or be readable, that's OK - no logs symlink expected
        }

        for (const file of expectedFiles) {
            let exists = false;
            try {
                // Check if file exists or is a symbolic link (even if target doesn't exist)
                exists = fs.existsSync(file) || fs.lstatSync(file).isSymbolicLink();
            } catch (error) {
                // File doesn't exist at all
                exists = false;
            }

            if (!exists) {
                throw new Error(`Expected file/directory not found: ${file}`);
            }
        }

        // Verify deployment files were generated (since we chose option 1)
        const expectedDeployFiles = [
            'deploy/README.md',
            'deploy/ecosystem.dev.config.cjs',
            'deploy/ecosystem.prod.config.cjs',
            'deploy/nginx.prod.conf'
        ];

        // Verify .env file was generated directly
        if (!fs.existsSync('.env')) {
            throw new Error('Expected .env file not found');
        }

        for (const file of expectedDeployFiles) {
            if (!fs.existsSync(file)) {
                throw new Error(`Expected deployment file not found: ${file}`);
            }
        }

        // Verify npm scripts were generated (simplified - no jpulse-* scripts, use npx jpulse instead)
        const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
        const expectedScripts = [
            'start',
            'dev',
            'prod',
            'test',
            'test:unit',
            'test:integration',
            'test:coverage'
        ];

        for (const script of expectedScripts) {
            if (!packageJson.scripts[script]) {
                throw new Error(`Expected npm script not found: ${script}`);
            }
        }

        // Comprehensive deployment validation tests
        console.log('🧪 Running deployment validation tests...');

        // Test 1: Verify package.json completeness
        await runTest('Package.json structure validation', () => {
            const requiredPackageFields = ['name', 'version', 'description', 'type', 'main', 'engines', 'private'];
            for (const field of requiredPackageFields) {
                if (!packageJson[field]) {
                    throw new Error(`Missing required package.json field: ${field}`);
                }
            }
        });

        await runTest('Site-only Jest configuration validation', () => {
            if (JSON.stringify(packageJson.jest?.roots) !== JSON.stringify(['<rootDir>/site'])) {
                throw new Error('Generated Jest roots must include only <rootDir>/site');
            }
            const expectedMatch = '<rootDir>/site/webapp/tests/**/*.test.js';
            if (JSON.stringify(packageJson.jest?.testMatch) !== JSON.stringify([expectedMatch])) {
                throw new Error(`Generated Jest testMatch must be exactly ${expectedMatch}`);
            }
            if (packageJson.jest.globalSetup ||
                packageJson.jest.globalTeardown ||
                packageJson.jest.setupFiles) {
                throw new Error('Site Jest config must not load framework setup or teardown files');
            }
            const requiredDevDependencies = [
                '@babel/core',
                '@babel/preset-env',
                '@jest/globals',
                'babel-jest',
                'jest'
            ];
            for (const dependency of requiredDevDependencies) {
                if (!packageJson.devDependencies?.[dependency]) {
                    throw new Error(`Missing site test development dependency: ${dependency}`);
                }
            }
        });

        await runTest('Starter site tests validation', () => {
            if (!fs.existsSync(jestBin)) {
                throw new Error(`Framework Jest executable not found: ${jestBin}`);
            }
            const output = execFileSync(
                'node',
                ['site/webapp/tests/run.js'],
                {
                    cwd: testDir,
                    encoding: 'utf8',
                    env: {
                        ...process.env,
                        JPULSE_SITE_JEST_BIN: jestBin
                    }
                }
            );
            if (!output.includes('10 passed, 0 failed, 0 skipped, 10 total')) {
                throw new Error('Generated starter tests did not all pass');
            }
            if (!output.includes('1 passed, 0 failed, 0 skipped, 1 total')) {
                throw new Error('Generated starter integration test did not pass');
            }
            if (!output.includes('All site tests passed')) {
                throw new Error('Generated site runner did not report success');
            }
        });

        await runTest('Removed starter example bailout validation', () => {
            fs.rmSync('site/webapp/model/helloTodo.js');
            fs.rmSync('site/webapp/view/hello-todo/index.shtml');

            const output = execFileSync(
                'node',
                ['site/webapp/tests/run.js'],
                {
                    cwd: testDir,
                    encoding: 'utf8',
                    env: {
                        ...process.env,
                        JPULSE_SITE_JEST_BIN: jestBin
                    }
                }
            );
            if (!output.includes('2 passed, 0 failed, 8 skipped, 10 total')) {
                throw new Error('Removed starter example did not skip its dependent suites');
            }
            if (!output.includes('0 passed, 0 failed, 1 skipped, 1 total')) {
                throw new Error('Removed starter example did not skip its integration suite');
            }
            if (!output.includes('All site tests passed')) {
                throw new Error('Removed starter example caused the site test run to fail');
            }
        });

        await runTest('Empty site test scaffold validation', () => {
            const starterTests = [
                'site/webapp/tests/unit/model/hello-todo.test.js',
                'site/webapp/tests/unit/controller/hello-todo.test.js',
                'site/webapp/tests/unit/view/hello-todo.test.js',
                'site/webapp/tests/unit/utils/example-availability.test.js',
                'site/webapp/tests/integration/hello-todo.integration.test.js'
            ];
            starterTests.forEach(file => fs.rmSync(file));

            const output = execFileSync(
                'node',
                ['site/webapp/tests/run.js'],
                {
                    cwd: testDir,
                    encoding: 'utf8',
                    env: {
                        ...process.env,
                        JPULSE_SITE_JEST_BIN: jestBin
                    }
                }
            );
            if (!output.includes('No automated site tests yet')) {
                throw new Error('Empty site scaffold did not report its zero-test state');
            }
        });

        await runTest('Jest site/framework boundary validation', () => {
            const siteTest = path.join(
                testDir,
                'site/webapp/tests/unit/site-boundary.test.js'
            );
            const frameworkTest = path.join(
                testDir,
                'webapp/tests/unit/framework-boundary-should-not-run.test.js'
            );
            fs.writeFileSync(
                siteTest,
                "import { test, expect } from '@jest/globals';\n" +
                "test('site boundary fixture', () => expect(true).toBe(true));\n"
            );
            fs.writeFileSync(
                frameworkTest,
                "import { test } from '@jest/globals';\n" +
                "test('must not run', () => { throw new Error('framework test ran'); });\n"
            );

            const output = execFileSync(
                jestBin,
                ['--listTests', '--runInBand'],
                {
                    cwd: testDir,
                    encoding: 'utf8'
                }
            );
            const listedTests = output.trim().split('\n').filter(Boolean)
                .map(file => path.resolve(file));
            if (!listedTests.includes(siteTest)) {
                throw new Error('Bare Jest did not discover the site test fixture');
            }
            if (listedTests.some(file => file.startsWith(path.join(testDir, 'webapp/tests')))) {
                throw new Error('Bare Jest discovered framework tests');
            }
        });

        // Test 2: Verify no unexpanded template variables in generated files
        await runTest('Template variable expansion check', () => {
            const filesToCheck = ['.env', 'deploy/ecosystem.dev.config.cjs', 'deploy/ecosystem.prod.config.cjs'];
            for (const file of filesToCheck) {
                if (fs.existsSync(file)) {
                    const content = fs.readFileSync(file, 'utf8');
                    // Exclude bash date format strings like %Y%m%d
                    const unexpandedVars = content.match(/%[A-Z_]{2,}%/g);
                    if (unexpandedVars) {
                        throw new Error(`Unexpanded template variables found in ${file}: ${unexpandedVars.join(', ')}`);
                    }
                }
            }
        });

        // Test 3: Verify framework files were copied
        await runTest('Framework file structure validation', () => {
            const criticalFrameworkFiles = [
                'webapp/app.js',
                'webapp/controller/auth.js',
                'webapp/controller/view.js',
                'webapp/model/user.js',
                'webapp/view/jpulse-common.css',
                'webapp/view/jpulse-common.js'
            ];
            for (const file of criticalFrameworkFiles) {
                if (!fs.existsSync(file)) {
                    throw new Error(`Critical framework file missing: ${file}`);
                }
            }
        });

        // Test 4: Verify configuration files are valid JSON/JS
        await runTest('Configuration file syntax validation', () => {
            try {
                JSON.parse(fs.readFileSync('package.json', 'utf8'));
            } catch (e) {
                throw new Error(`Invalid package.json syntax: ${e.message}`);
            }
        });

        // Test 4.5: Verify PM2 ecosystem files are valid JavaScript
        await runTest('PM2 ecosystem file syntax validation', async () => {
            const ecosystemFiles = ['deploy/ecosystem.dev.config.cjs', 'deploy/ecosystem.prod.config.cjs'];
            for (const ecosystemFile of ecosystemFiles) {
                if (fs.existsSync(ecosystemFile)) {
                    try {
                        // Use dynamic import to test ES module syntax
                        const fullPath = path.resolve(ecosystemFile);
                        await import(`file://${fullPath}`);
                    } catch (e) {
                        throw new Error(`Invalid ${ecosystemFile} syntax: ${e.message}`);
                    }
                }
            }
        });

        // Test 5: Verify .env file has required variables
        await runTest('Environment configuration validation', () => {
            const envContent = fs.readFileSync('.env', 'utf8');
            const requiredEnvVars = ['SITE_NAME', 'JPULSE_SITE_ID', 'PORT', 'DB_NAME', 'SESSION_SECRET'];
            for (const envVar of requiredEnvVars) {
                if (!envContent.includes(`export ${envVar}=`)) {
                    throw new Error(`Missing required environment variable: ${envVar}`);
                }
            }
        });

        // Test 6: Verify shell scripts don't have unexpanded template variables
        await runTest('Shell script integrity validation', () => {
            const shellScripts = ['bin/jpulse-setup.sh', 'bin/mongodb-setup.sh', 'bin/jpulse-validate.sh'];
            for (const script of shellScripts) {
                const scriptPath = path.join('..', script);
                if (fs.existsSync(scriptPath)) {
                    const content = fs.readFileSync(scriptPath, 'utf8');
                    // Exclude bash date format strings like %Y%m%d
                    const unexpandedVars = content.match(/%[A-Z_]{2,}%/g);
                    if (unexpandedVars) {
                        throw new Error(`Unexpanded template variables found in ${script}: ${unexpandedVars.join(', ')}`);
                    }
                }
            }
        });

        // Test that setup detects existing site
        await runTest('Setup detection validation', () => {
            try {
                execSync('node ../bin/configure.js', {
                    stdio: ['pipe', 'pipe', 'pipe'],
                    input: '2\n' // Choose "Update framework files" option
                });
                // This should exit with code 0 and suggest using jpulse-sync
            } catch (error) {
                const errorOutput = error.stderr?.toString() || error.stdout?.toString() || '';
                if (errorOutput.includes('Use "npx jpulse update"')) {
                    // Expected behavior - setup detected existing site
                } else {
                    throw new Error(`Unexpected error: ${errorOutput}`);
                }
            }
        });

    } catch (error) {
        console.error('❌ CLI test failed:', error.message);
        failedTests++; // Count the overall failure if not already counted
        if (totalTests === 0) totalTests = 1; // Ensure we have at least one test counted
    } finally {
        // Cleanup
        process.chdir('..');
        cleanup();
        console.log('🧹 Cleaned up test directory');

        // Output standardized test statistics
        console.log('\n================================================');
        console.log('📊 CLI TESTING RESULTS');
        console.log('================================================');
        console.log(`Total Tests: ${totalTests}`);
        console.log(`Passed: ${passedTests}`);
        console.log(`Failed: ${failedTests}`);

        if (failedTests > 0) {
            console.log('\n❌ CLI TESTS FAILED!');
            process.exit(1);
        } else {
            console.log('\n✅ ALL CLI TESTS PASSED!');
            console.log('🎉 CLI tools validation successful!');
        }
    }
}

testCLI().catch(console.error);

// EOF bin/test-cli.js
