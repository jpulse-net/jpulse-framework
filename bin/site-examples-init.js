#!/usr/bin/env node
/**
 * @name            jPulse Framework / Bin / Site Examples Init
 * @tagline         Installs or reinstalls bundled hello examples
 * @description     Shared example copier for configure and examples-init
 * @file            bin/site-examples-init.js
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
import process from 'process';
import readline from 'readline/promises';
import { nextNumberedSavePath } from './site-save.js';

const SITE_WEBAPP = 'site/webapp';

function helloJsName(name) {
    return name.startsWith('hello') && name.endsWith('.js');
}

function listMatchingFiles(directory, predicate) {
    if (!fs.existsSync(directory)) {
        return [];
    }
    return fs.readdirSync(directory, { withFileTypes: true })
        .filter(entry => entry.isFile() && predicate(entry.name))
        .map(entry => entry.name)
        .sort();
}

function listFilesRecursive(directory, relativeDir, files) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const relativePath = path.join(relativeDir, entry.name);
        const absolutePath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            listFilesRecursive(absolutePath, relativePath, files);
        } else if (entry.isFile()) {
            files.push(relativePath);
        }
    }
}

export function listFrameworkExampleFiles(frameworkRoot) {
    const webapp = path.join(frameworkRoot, SITE_WEBAPP);
    const files = [];
    for (const name of listMatchingFiles(path.join(webapp, 'controller'), helloJsName)) {
        files.push(path.join('controller', name));
    }
    for (const name of listMatchingFiles(path.join(webapp, 'model'), helloJsName)) {
        files.push(path.join('model', name));
    }
    const viewDir = path.join(webapp, 'view');
    if (fs.existsSync(viewDir)) {
        const helloDirs = fs.readdirSync(viewDir, { withFileTypes: true })
            .filter(entry => entry.isDirectory() && entry.name.startsWith('hello'))
            .map(entry => entry.name)
            .sort();
        for (const name of helloDirs) {
            listFilesRecursive(path.join(viewDir, name), path.join('view', name), files);
        }
    }
    return files;
}

function readJson(filePath) {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function fileStatus(filePath) {
    try {
        return fs.lstatSync(filePath);
    } catch (error) {
        if (error.code === 'ENOENT') {
            return null;
        }
        throw error;
    }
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
        throw new Error('examples-init is for installed jPulse sites, not the framework development repository.');
    }
    const hasFramework = packageJson.dependencies?.['@jpulse-net/jpulse-framework'] ||
        packageJson.devDependencies?.['@jpulse-net/jpulse-framework'];
    if (!hasFramework) {
        throw new Error('package.json does not declare @jpulse-net/jpulse-framework.');
    }
}

function expandContent(content, options) {
    if (typeof options.expand === 'function') {
        return options.expand(content, options.config || {}, options.deploymentType || 'prod');
    }
    return content;
}

function writeExampleFile(sourceRoot, destRoot, relativePath, options) {
    const sourcePath = path.join(sourceRoot, relativePath);
    const destPath = path.join(destRoot, relativePath);
    const content = fs.readFileSync(sourcePath, 'utf8');
    const processed = expandContent(content, options);
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.writeFileSync(destPath, processed);
    return destPath;
}

export function copySiteExamples(options = {}) {
    if (!options.frameworkRoot) {
        throw new Error('copySiteExamples requires frameworkRoot.');
    }
    const siteRoot = path.resolve(options.siteRoot || process.cwd());
    const frameworkRoot = path.resolve(options.frameworkRoot);
    const files = listFrameworkExampleFiles(frameworkRoot);
    if (files.length === 0) {
        throw new Error('Framework hello examples were not found.');
    }
    const sourceRoot = path.join(frameworkRoot, SITE_WEBAPP);
    const destRoot = path.join(siteRoot, SITE_WEBAPP);
    for (const relativePath of files) {
        writeExampleFile(sourceRoot, destRoot, relativePath, options);
    }
    return files;
}

function copySnapshotFile(sourcePath, destPath) {
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.copyFileSync(sourcePath, destPath);
}

export function initializeSiteExamples(options = {}) {
    const siteRoot = path.resolve(options.siteRoot || process.cwd());
    if (!options.frameworkRoot) {
        throw new Error('initializeSiteExamples requires frameworkRoot.');
    }
    const frameworkRoot = path.resolve(options.frameworkRoot);
    const reset = options.reset === true;
    validateSiteRoot(siteRoot);

    const files = listFrameworkExampleFiles(frameworkRoot);
    if (files.length === 0) {
        throw new Error('Framework hello examples were not found.');
    }

    const sourceRoot = path.join(frameworkRoot, SITE_WEBAPP);
    const destRoot = path.join(siteRoot, SITE_WEBAPP);
    const existing = [];
    for (const relativePath of files) {
        const destPath = path.join(destRoot, relativePath);
        const status = fileStatus(destPath);
        if (!status) {
            continue;
        }
        if (!status.isFile()) {
            throw new Error(`Expected a file at ${path.relative(siteRoot, destPath)}.`);
        }
        existing.push(relativePath);
    }

    if (existing.length > 0 && !reset) {
        return {
            action: 'unchanged',
            backupPath: null,
            copied: [],
            backedUp: []
        };
    }

    const existingSet = new Set(existing);
    let backupPath = null;
    const written = [];
    const created = [];
    try {
        if (existing.length > 0) {
            backupPath = nextNumberedSavePath(destRoot, 'examples');
            fs.mkdirSync(backupPath);
            for (const relativePath of existing) {
                copySnapshotFile(
                    path.join(destRoot, relativePath),
                    path.join(backupPath, relativePath)
                );
            }
        }
        for (const relativePath of files) {
            writeExampleFile(sourceRoot, destRoot, relativePath, options);
            written.push(relativePath);
            if (!existingSet.has(relativePath)) {
                created.push(relativePath);
            }
        }
    } catch (error) {
        const createdSet = new Set(created);
        for (const relativePath of written) {
            const destPath = path.join(destRoot, relativePath);
            if (createdSet.has(relativePath)) {
                fs.rmSync(destPath, { force: true });
            } else if (backupPath) {
                fs.copyFileSync(path.join(backupPath, relativePath), destPath);
            }
        }
        if (backupPath && fs.existsSync(backupPath)) {
            fs.rmSync(backupPath, { recursive: true, force: true });
        }
        throw error;
    }

    return {
        action: backupPath ? 'reset' : 'created',
        backupPath,
        copied: files,
        backedUp: existing
    };
}

function frameworkExamplesPresent(siteRoot, frameworkRoot) {
    const destRoot = path.join(siteRoot, SITE_WEBAPP);
    return listFrameworkExampleFiles(frameworkRoot).some(relativePath => {
        return fileStatus(path.join(destRoot, relativePath));
    });
}

function showHelp() {
    console.log('Install or reinstall bundled jPulse hello examples');
    console.log('');
    console.log('Usage:');
    console.log('  npx jpulse examples-init');
    console.log('  npx jpulse examples-init --reset');
    console.log('');
    console.log('Options:');
    console.log('  --reset   Back up existing framework examples and reinstall current copies');
    console.log('  --yes     Confirm --reset without an interactive prompt');
}

async function confirmReset() {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    try {
        const answer = await rl.question(
            'Back up existing framework examples and reinstall them? [y/N] '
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

    const frameworkRoot = path.dirname(path.dirname(path.resolve(process.argv[1])));
    const reset = args.includes('--reset');
    if (reset && !args.includes('--yes') && frameworkExamplesPresent(process.cwd(), frameworkRoot)) {
        const confirmed = await confirmReset();
        if (!confirmed) {
            console.log('Example reinstall cancelled.');
            return 0;
        }
    }

    const { expandAllVariables } = await import('./config-registry.js');
    const result = initializeSiteExamples({
        reset,
        frameworkRoot,
        expand: expandAllVariables
    });
    if (result.action === 'unchanged') {
        console.log('✅ Framework examples already exist; no files changed.');
        console.log('   To reinstall safely: npx jpulse examples-init --reset');
    } else if (result.action === 'reset') {
        console.log('✅ Framework examples reinstalled.');
        console.log(`   Previous examples backed up to: ${path.relative(process.cwd(), result.backupPath)}`);
    } else {
        console.log('✅ Framework examples installed.');
    }
    return 0;
}

const isDirectRun = process.argv[1] &&
    path.basename(process.argv[1]) === 'site-examples-init.js';

if (isDirectRun) {
    main().then(code => {
        process.exitCode = code;
    }).catch(error => {
        console.error(`❌ examples-init failed: ${error.message}`);
        process.exitCode = 1;
    });
}

// EOF bin/site-examples-init.js
