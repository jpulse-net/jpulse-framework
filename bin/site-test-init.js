#!/usr/bin/env node
/**
 * @name            jPulse Framework / Bin / Site Test Init
 * @tagline         Initializes or resets site-owned test infrastructure
 * @description     Shared copy-once initializer for configure and test-init
 * @file            bin/site-test-init.js
 * @version         2.0.29
 * @release         2026-12-14
 * @repository      https://github.com/jpulse-net/jpulse-framework/tree/main/bin
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.32, GPT-Sol 5.6
 */

import fs from 'fs';
import path from 'path';
import process from 'process';
import readline from 'readline/promises';
import { nextNumberedSavePath } from './site-save.js';

export const SITE_TEST_DIR = 'site/webapp/tests';

export const SITE_TEST_SCRIPTS = {
    test: 'node site/webapp/tests/run.js',
    'test:unit': 'jest site/webapp/tests/unit --runInBand --passWithNoTests',
    'test:integration': 'jest site/webapp/tests/integration --runInBand --passWithNoTests',
    'test:coverage': 'jest --runInBand --coverage --passWithNoTests'
};

export function buildSiteJestConfig() {
    return {
        roots: [
            '<rootDir>/site'
        ],
        transform: {
            '^.+\\.js$': [
                'babel-jest',
                {
                    presets: [
                        [
                            '@babel/preset-env',
                            {
                                targets: {
                                    node: 'current'
                                }
                            }
                        ]
                    ]
                }
            ]
        },
        testMatch: [
            '<rootDir>/site/webapp/tests/**/*.test.js'
        ],
        collectCoverageFrom: [
            'site/webapp/**/*.js',
            '!site/webapp/tests/**'
        ],
        coverageDirectory: 'coverage',
        coverageReporters: [
            'text',
            'lcov',
            'html'
        ],
        testEnvironment: 'node',
        clearMocks: true
    };
}

export function getSiteTestDevDependencies(frameworkPackage) {
    const names = [
        '@babel/core',
        '@babel/preset-env',
        '@jest/globals',
        'babel-jest',
        'jest'
    ];
    const dependencies = {};
    for (const name of names) {
        const version = frameworkPackage.devDependencies?.[name];
        if (!version) {
            throw new Error(`Framework package is missing required test dependency: ${name}`);
        }
        dependencies[name] = version;
    }
    return dependencies;
}

function valuesEqual(left, right) {
    return JSON.stringify(left) === JSON.stringify(right);
}

const JEST_FAMILY = ['jest', 'babel-jest', '@jest/globals'];

function existingJestRange(devDependencies) {
    for (const name of JEST_FAMILY) {
        if (devDependencies[name]) {
            return devDependencies[name];
        }
    }
    return null;
}

export function alignAddedJestDependencies(siteDevDependencies, frameworkDependencies) {
    const anchor = existingJestRange(siteDevDependencies);
    const aligned = { ...frameworkDependencies };
    if (!anchor) {
        return aligned;
    }
    for (const name of JEST_FAMILY) {
        if (siteDevDependencies[name] === undefined && aligned[name] !== undefined) {
            aligned[name] = anchor;
        }
    }
    return aligned;
}

export function wireSiteTestPackage(packageJson, frameworkPackage, options = {}) {
    const overwrite = options.overwrite === true;
    const conflicts = [];
    let changed = false;

    packageJson.scripts = packageJson.scripts || {};
    for (const [name, command] of Object.entries(SITE_TEST_SCRIPTS)) {
        if (packageJson.scripts[name] === undefined || overwrite) {
            if (packageJson.scripts[name] !== command) {
                packageJson.scripts[name] = command;
                changed = true;
            }
        } else if (packageJson.scripts[name] !== command) {
            conflicts.push(`scripts.${name}`);
        }
    }

    const jestConfig = buildSiteJestConfig();
    if (packageJson.jest === undefined || overwrite) {
        if (!valuesEqual(packageJson.jest, jestConfig)) {
            packageJson.jest = jestConfig;
            changed = true;
        }
    } else if (!valuesEqual(packageJson.jest, jestConfig)) {
        conflicts.push('jest');
    }

    packageJson.devDependencies = packageJson.devDependencies || {};
    const testDependencies = alignAddedJestDependencies(
        packageJson.devDependencies,
        getSiteTestDevDependencies(frameworkPackage)
    );
    for (const [name, version] of Object.entries(testDependencies)) {
        if (packageJson.devDependencies[name] === undefined) {
            packageJson.devDependencies[name] = version;
            changed = true;
        }
    }

    if (conflicts.length > 0) {
        throw new Error(
            `Existing test configuration conflicts with the jPulse scaffold: ${conflicts.join(', ')}. ` +
            'Keep the existing stack or run "npx jpulse test-init --reset" to start over.'
        );
    }

    return { changed, packageJson };
}

function readJson(filePath) {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJsonAtomic(filePath, value) {
    const tempPath = `${filePath}.jpulse-test-init-${process.pid}`;
    fs.writeFileSync(tempPath, `${JSON.stringify(value, null, 4)}\n`);
    fs.renameSync(tempPath, filePath);
}

function copyDirectory(src, dest) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
        const srcPath = path.join(src, entry.name);
        const destPath = path.join(dest, entry.name);
        if (entry.isDirectory()) {
            copyDirectory(srcPath, destPath);
        } else if (entry.isSymbolicLink()) {
            fs.symlinkSync(fs.readlinkSync(srcPath), destPath);
        } else {
            fs.copyFileSync(srcPath, destPath);
        }
    }
}

function nextBackupPath(siteRoot) {
    return nextNumberedSavePath(path.join(siteRoot, 'site/webapp'), 'tests');
}

function validateSiteRoot(siteRoot) {
    const packagePath = path.join(siteRoot, 'package.json');
    const appConfigPath = path.join(siteRoot, 'site/webapp/app.conf');
    if (!fs.existsSync(packagePath) || !fs.existsSync(appConfigPath)) {
        throw new Error(
            'This command must run from a jPulse site root containing package.json and ' +
            'site/webapp/app.conf.'
        );
    }

    const packageJson = readJson(packagePath);
    if (packageJson.name === '@jpulse-net/jpulse-framework') {
        throw new Error('test-init is for installed jPulse sites, not the framework development repository.');
    }
    const hasFramework = packageJson.dependencies?.['@jpulse-net/jpulse-framework'] ||
        packageJson.devDependencies?.['@jpulse-net/jpulse-framework'];
    if (!hasFramework) {
        throw new Error('package.json does not declare @jpulse-net/jpulse-framework.');
    }
    return { packageJson, packagePath };
}

export function initializeSiteTests(options = {}) {
    const siteRoot = path.resolve(options.siteRoot || process.cwd());
    if (!options.frameworkRoot) {
        throw new Error('initializeSiteTests requires frameworkRoot.');
    }
    const frameworkRoot = path.resolve(options.frameworkRoot);
    const reset = options.reset === true;
    const testDir = path.join(siteRoot, SITE_TEST_DIR);
    const sourceDir = path.join(frameworkRoot, SITE_TEST_DIR);

    if (!fs.existsSync(sourceDir)) {
        throw new Error(`Site test scaffold source not found: ${sourceDir}`);
    }

    const { packageJson, packagePath } = validateSiteRoot(siteRoot);
    if (fs.existsSync(testDir) && !reset) {
        return {
            action: 'unchanged',
            testDir,
            backupPath: null,
            packageChanged: false
        };
    }

    const frameworkPackage = readJson(path.join(frameworkRoot, 'package.json'));
    const nextPackage = JSON.parse(JSON.stringify(packageJson));
    const wiring = wireSiteTestPackage(nextPackage, frameworkPackage, { overwrite: reset });

    const parentDir = path.dirname(testDir);
    fs.mkdirSync(parentDir, { recursive: true });
    const tempDir = path.join(parentDir, `.tests.init-${process.pid}-${Date.now()}`);
    copyDirectory(sourceDir, tempDir);

    let backupPath = null;
    try {
        if (fs.existsSync(testDir)) {
            backupPath = nextBackupPath(siteRoot);
            fs.renameSync(testDir, backupPath);
        }
        fs.renameSync(tempDir, testDir);
        if (wiring.changed) {
            writeJsonAtomic(packagePath, nextPackage);
        }
    } catch (error) {
        if (fs.existsSync(testDir)) {
            fs.rmSync(testDir, { recursive: true, force: true });
        }
        if (backupPath && fs.existsSync(backupPath)) {
            fs.renameSync(backupPath, testDir);
        }
        if (fs.existsSync(tempDir)) {
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
        throw error;
    }

    return {
        action: backupPath ? 'reset' : 'created',
        testDir,
        backupPath,
        packageChanged: wiring.changed
    };
}

function showHelp() {
    console.log('Initialize site-owned jPulse test infrastructure');
    console.log('');
    console.log('Usage:');
    console.log('  npx jpulse test-init');
    console.log('  npx jpulse test-init --reset');
    console.log('');
    console.log('Options:');
    console.log('  --reset   Back up existing site tests as tests.saveN and create a fresh scaffold');
    console.log('  --yes     Confirm --reset without an interactive prompt');
}

async function confirmReset(testDir) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    try {
        const answer = await rl.question(
            `Back up and reset ${path.relative(process.cwd(), testDir)}? [y/N] `
        );
        return /^(y|yes)$/i.test(answer.trim());
    } finally {
        rl.close();
    }
}

async function main() {
    const args = process.argv.slice(2);
    const knownArgs = new Set(['--reset', '--yes', '--help', '-h']);
    const unknown = args.filter(arg => !knownArgs.has(arg));
    if (unknown.length > 0) {
        throw new Error(`Unknown option: ${unknown.join(', ')}`);
    }
    if (args.includes('--help') || args.includes('-h')) {
        showHelp();
        return 0;
    }

    const reset = args.includes('--reset');
    const testDir = path.join(process.cwd(), SITE_TEST_DIR);
    if (reset && fs.existsSync(testDir) && !args.includes('--yes')) {
        const confirmed = await confirmReset(testDir);
        if (!confirmed) {
            console.log('Site test reset cancelled.');
            return 0;
        }
    }

    const frameworkRoot = path.dirname(path.dirname(path.resolve(process.argv[1])));
    const result = initializeSiteTests({ reset, frameworkRoot });
    if (result.action === 'unchanged') {
        console.log('✅ Site test infrastructure already exists; no files changed.');
        console.log('   To start over safely: npx jpulse test-init --reset');
    } else if (result.action === 'reset') {
        console.log('✅ Site test infrastructure reset.');
        console.log(`   Previous tests backed up to: ${path.relative(process.cwd(), result.backupPath)}`);
    } else {
        console.log('✅ Site test infrastructure initialized.');
    }
    console.log('   Run: npm test');
    if (result.packageChanged) {
        console.log('   Run npm install first to install the test development dependencies.');
    }
    return 0;
}

const isDirectRun = process.argv[1] &&
    path.basename(process.argv[1]) === 'site-test-init.js';

if (isDirectRun) {
    main().then(code => {
        process.exitCode = code;
    }).catch(error => {
        console.error(`❌ test-init failed: ${error.message}`);
        process.exitCode = 1;
    });
}

// EOF bin/site-test-init.js
