#!/usr/bin/env node
/**
 * @name            jPulse Framework / Bin / Site Docs Init
 * @tagline         Initializes one site-owned documentation collection
 * @description     Interactive, additive scaffold for docs under docs/ with optional publishing
 * @file            bin/site-docs-init.js
 * @version         2.0.30
 * @release         2026-12-15
 * @repository      https://github.com/jpulse-net/jpulse-framework/tree/main/bin
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.32, Grok 4.7
 */

import fs from 'fs';
import path from 'path';
import process from 'process';
import readline from 'readline/promises';

export const RESERVED_DOC_NAMESPACES = [
    'jpulse-docs',
    'jpulse-examples',
    'jpulse-plugins',
    'common',
    'themes'
];

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TITLE_MAX_LENGTH = 200;

const TEMPLATE_FILES = {
    readme: 'README.md.tmpl',
    markdown: '.markdown.tmpl',
    view: 'index.shtml.tmpl'
};

function readJson(filePath) {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function lstatOrNull(filePath) {
    try {
        return fs.lstatSync(filePath);
    } catch (error) {
        if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
            return null;
        }
        throw error;
    }
}

export function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function applyTemplate(source, tokens) {
    return source.replace(/%([A-Z_]+)%/g, (match, key) => {
        if (Object.prototype.hasOwnProperty.call(tokens, key)) {
            return tokens[key];
        }
        return match;
    });
}

export function relativeDocsTarget(directory) {
    return path.posix.relative('site/webapp/static/assets', path.posix.join('docs', directory));
}

function validateSlug(value, label) {
    const slug = String(value ?? '').trim();
    if (!slug) {
        throw new Error(`${label} is required.`);
    }
    if (slug.includes('\\') || slug.includes('/') || slug.includes('..') || path.isAbsolute(slug)) {
        throw new Error(
            `${label} must be a single lowercase segment such as admin or knowledge-base.`
        );
    }
    if (!SLUG_PATTERN.test(slug)) {
        throw new Error(
            `${label} must be a single lowercase segment such as admin or knowledge-base.`
        );
    }
    if (RESERVED_DOC_NAMESPACES.includes(slug)) {
        throw new Error(`${label} "${slug}" is reserved.`);
    }
    return slug;
}

export function normalizeDocsUri(value) {
    if (value === undefined || value === null) {
        return null;
    }
    let slug = String(value).trim();
    if (!slug) {
        return null;
    }
    if (slug.startsWith('/')) {
        slug = slug.replace(/^\/+|\/+$/g, '');
    }
    return validateSlug(slug, 'Website URI');
}

export function validateDocsInitInput(input = {}) {
    const directory = validateSlug(input.directory, 'Directory slug');
    const title = String(input.title ?? '').trim();
    if (!title) {
        throw new Error('Reader-facing title is required.');
    }
    if (/[\u0000-\u001F\u007F]/.test(title)) {
        throw new Error('Reader-facing title must be a single line.');
    }
    if (title.length > TITLE_MAX_LENGTH) {
        throw new Error(`Reader-facing title must be ${TITLE_MAX_LENGTH} characters or fewer.`);
    }
    const uri = normalizeDocsUri(input.uri);
    return { directory, title, uri };
}

function assertSiteRoot(siteRoot) {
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
        throw new Error('docs-init is for installed jPulse sites, not the framework development repository.');
    }
    const hasFramework = packageJson.dependencies?.['@jpulse-net/jpulse-framework'] ||
        packageJson.devDependencies?.['@jpulse-net/jpulse-framework'];
    if (!hasFramework) {
        throw new Error('package.json does not declare @jpulse-net/jpulse-framework.');
    }
}

function loadTemplates(frameworkRoot) {
    const templateDir = path.join(frameworkRoot, 'templates/site-docs');
    const templates = {};
    for (const [key, name] of Object.entries(TEMPLATE_FILES)) {
        const filePath = path.join(templateDir, name);
        if (!fs.existsSync(filePath)) {
            throw new Error(`Documentation template not found: ${filePath}`);
        }
        templates[key] = fs.readFileSync(filePath, 'utf8');
        if (!templates[key].endsWith('\n')) {
            templates[key] += '\n';
        }
    }
    return templates;
}

function renderScaffold(templates, input) {
    const tokens = {
        TITLE: input.title,
        TITLE_HTML: escapeHtml(input.title),
        DIRECTORY: input.directory,
        URI: input.uri || ''
    };
    return {
        readme: applyTemplate(templates.readme, tokens),
        markdown: applyTemplate(templates.markdown, tokens),
        view: input.uri ? applyTemplate(templates.view, tokens) : null
    };
}

function sameFile(filePath, content) {
    const stat = lstatOrNull(filePath);
    if (!stat) {
        return false;
    }
    if (!stat.isFile()) {
        return false;
    }
    return fs.readFileSync(filePath, 'utf8') === content;
}

export function planSiteDocs(options = {}) {
    const siteRoot = path.resolve(options.siteRoot || process.cwd());
    if (!options.frameworkRoot) {
        throw new Error('planSiteDocs requires frameworkRoot.');
    }
    const frameworkRoot = path.resolve(options.frameworkRoot);
    assertSiteRoot(siteRoot);
    const input = validateDocsInitInput(options);
    const templates = loadTemplates(frameworkRoot);
    const rendered = renderScaffold(templates, input);

    const docsDir = path.join(siteRoot, 'docs', input.directory);
    const viewDir = input.uri ? path.join(siteRoot, 'site/webapp/view', input.uri) : null;
    const viewPath = viewDir ? path.join(viewDir, 'index.shtml') : null;
    const linkPath = input.uri
        ? path.join(siteRoot, 'site/webapp/static/assets', input.uri)
        : null;
    const relativeTarget = input.uri ? relativeDocsTarget(input.directory) : null;
    const conflicts = [];

    const docsStat = lstatOrNull(docsDir);
    let createDocs = false;
    if (!docsStat) {
        const docsParent = path.dirname(docsDir);
        const parentStat = lstatOrNull(docsParent);
        if (parentStat && !parentStat.isDirectory()) {
            conflicts.push(`${path.relative(siteRoot, docsParent)} exists and is not a directory`);
        } else {
            createDocs = true;
        }
    } else if (!docsStat.isDirectory()) {
        conflicts.push(`${path.relative(siteRoot, docsDir)} exists and is not a directory`);
    }

    let createView = false;
    if (viewPath) {
        const viewStat = lstatOrNull(viewPath);
        if (!viewStat) {
            const viewDirStat = lstatOrNull(viewDir);
            if (viewDirStat && !viewDirStat.isDirectory()) {
                conflicts.push(`${path.relative(siteRoot, viewDir)} exists and is not a directory`);
            } else {
                createView = true;
            }
        } else if (!viewStat.isFile()) {
            conflicts.push(`${path.relative(siteRoot, viewPath)} exists and is not a file`);
        } else if (!sameFile(viewPath, rendered.view)) {
            conflicts.push(
                `${path.relative(siteRoot, viewPath)} already exists and does not match this collection`
            );
        }
    }

    let createLink = false;
    if (linkPath) {
        const linkStat = lstatOrNull(linkPath);
        if (!linkStat) {
            const assetsDir = path.dirname(linkPath);
            const assetsStat = lstatOrNull(assetsDir);
            if (assetsStat && !assetsStat.isDirectory()) {
                conflicts.push(`${path.relative(siteRoot, assetsDir)} exists and is not a directory`);
            } else {
                createLink = true;
            }
        } else if (!linkStat.isSymbolicLink()) {
            conflicts.push(`${path.relative(siteRoot, linkPath)} exists and is not a symlink`);
        } else if (fs.readlinkSync(linkPath) !== relativeTarget) {
            conflicts.push(
                `${path.relative(siteRoot, linkPath)} already points at ${fs.readlinkSync(linkPath)}`
            );
        }
    }

    if (conflicts.length > 0) {
        throw new Error(
            'docs-init refused to write because of existing paths:\n' +
            conflicts.map(item => `- ${item}`).join('\n')
        );
    }

    const creates = [];
    if (createDocs) {
        creates.push(path.posix.join('docs', input.directory, 'README.md'));
        creates.push(path.posix.join('docs', input.directory, '.markdown'));
    }
    if (createView) {
        creates.push(path.posix.join('site/webapp/view', input.uri, 'index.shtml'));
    }
    if (createLink) {
        creates.push(`site/webapp/static/assets/${input.uri} -> ${relativeTarget}`);
    }

    return {
        action: creates.length === 0 ? 'unchanged' : 'create',
        siteRoot,
        frameworkRoot,
        directory: input.directory,
        title: input.title,
        uri: input.uri,
        publicUrl: input.uri ? `/${input.uri}/` : null,
        docsDir,
        viewDir,
        viewPath,
        linkPath,
        relativeTarget,
        rendered,
        createDocs,
        createView,
        createLink,
        creates
    };
}

function writeTreeAtomic(dirPath, files) {
    const parent = path.dirname(dirPath);
    fs.mkdirSync(parent, { recursive: true });
    const temp = path.join(parent, `.${path.basename(dirPath)}.docs-init-${process.pid}-${Date.now()}`);
    fs.mkdirSync(temp);
    try {
        for (const [name, content] of Object.entries(files)) {
            fs.writeFileSync(path.join(temp, name), content);
        }
        fs.renameSync(temp, dirPath);
    } catch (error) {
        fs.rmSync(temp, { recursive: true, force: true });
        throw error;
    }
}

function writeFileAtomic(filePath, content) {
    const dir = path.dirname(filePath);
    fs.mkdirSync(dir, { recursive: true });
    const temp = path.join(dir, `.${path.basename(filePath)}.docs-init-${process.pid}-${Date.now()}`);
    try {
        fs.writeFileSync(temp, content);
        fs.renameSync(temp, filePath);
    } catch (error) {
        fs.rmSync(temp, { force: true });
        throw error;
    }
}

function symlinkAtomic(target, linkPath) {
    const dir = path.dirname(linkPath);
    fs.mkdirSync(dir, { recursive: true });
    const temp = path.join(dir, `.${path.basename(linkPath)}.docs-init-${process.pid}-${Date.now()}`);
    try {
        fs.symlinkSync(target, temp);
        fs.renameSync(temp, linkPath);
    } catch (error) {
        fs.rmSync(temp, { force: true });
        throw error;
    }
}

function checkpoint(options, name) {
    if (options.failAfter === name) {
        throw new Error(`Simulated docs-init failure after ${name}`);
    }
}

export function initializeSiteDocs(options = {}) {
    const plan = planSiteDocs(options);
    if (plan.action === 'unchanged') {
        return {
            action: 'unchanged',
            directory: plan.directory,
            title: plan.title,
            uri: plan.uri,
            publicUrl: plan.publicUrl,
            created: []
        };
    }

    const undo = [];
    try {
        if (plan.createDocs) {
            writeTreeAtomic(plan.docsDir, {
                'README.md': plan.rendered.readme,
                '.markdown': plan.rendered.markdown
            });
            undo.push(() => fs.rmSync(plan.docsDir, { recursive: true, force: true }));
            checkpoint(options, 'docs');
        }
        if (plan.createView) {
            const viewDirExisted = lstatOrNull(plan.viewDir);
            writeFileAtomic(plan.viewPath, plan.rendered.view);
            undo.push(() => {
                fs.rmSync(plan.viewPath, { force: true });
                if (!viewDirExisted) {
                    fs.rmSync(plan.viewDir, { recursive: true, force: true });
                }
            });
            checkpoint(options, 'view');
        }
        if (plan.createLink) {
            symlinkAtomic(plan.relativeTarget, plan.linkPath);
            undo.push(() => fs.rmSync(plan.linkPath, { force: true }));
            checkpoint(options, 'symlink');
        }
    } catch (error) {
        for (const step of undo.reverse()) {
            try {
                step();
            } catch (rollbackError) {
                error.message += ` (rollback also failed: ${rollbackError.message})`;
            }
        }
        throw error;
    }

    return {
        action: 'created',
        directory: plan.directory,
        title: plan.title,
        uri: plan.uri,
        publicUrl: plan.publicUrl,
        created: plan.creates
    };
}

export function parseDocsInitArgs(argv) {
    const parsed = {
        help: false,
        yes: false,
        dir: undefined,
        title: undefined,
        uri: undefined,
        uriProvided: false
    };
    const known = new Set(['--help', '-h', '--yes', '--dir', '--title', '--uri']);
    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index];
        if (arg === '--help' || arg === '-h') {
            parsed.help = true;
            continue;
        }
        if (arg === '--yes') {
            parsed.yes = true;
            continue;
        }
        const inline = arg.match(/^--(dir|title|uri)=(.*)$/);
        if (inline) {
            const key = inline[1];
            if (key === 'uri') {
                parsed.uriProvided = true;
            }
            parsed[key] = inline[2];
            continue;
        }
        if (arg === '--dir' || arg === '--title' || arg === '--uri') {
            const value = argv[index + 1];
            if (value === undefined || known.has(value) || value.startsWith('--')) {
                throw new Error(`Missing value for ${arg}.`);
            }
            index += 1;
            const key = arg.slice(2);
            if (key === 'uri') {
                parsed.uriProvided = true;
            }
            parsed[key] = value;
            continue;
        }
        throw new Error(`Unknown option: ${arg}`);
    }
    return parsed;
}

function printIntro() {
    console.log('Create a site documentation collection.');
    console.log('');
    console.log('Each collection is a directory under docs/. The directory slug is only the');
    console.log('folder name, such as admin, faq, or kb. The reader-facing title is what');
    console.log('people see, such as Admin Docs or Knowledge Base.');
    console.log('');
    console.log('The website URI is optional, and it can differ from the directory. Leave it');
    console.log('empty to keep the collection in the repository. Enter a URI such as');
    console.log('admin-docs to publish the collection at /admin-docs/. Publishing creates');
    console.log('the page and a symlink. Published Markdown is publicly readable. The title');
    console.log('is not an access control, so do not put secrets in a published collection.');
    console.log('');
    console.log('Site navigation is not changed. Run this command again for another');
    console.log('collection, or later to publish an existing directory. Existing files are');
    console.log('kept. There is no reset.');
    console.log('');
}

function showHelp() {
    printIntro();
    console.log('Usage:');
    console.log('  npx jpulse docs-init');
    console.log('  npx jpulse docs-init --dir admin --title "Admin Docs"');
    console.log('  npx jpulse docs-init --dir admin --title "Admin Docs" --uri admin-docs --yes');
    console.log('');
    console.log('Options:');
    console.log('  --dir <slug>     Collection directory under docs/, such as admin or faq');
    console.log('  --title <text>   Reader-facing title, such as Admin Docs');
    console.log('  --uri <slug>     Optional public URI, such as admin-docs or /admin-docs');
    console.log('  --yes            Write without the confirmation prompt');
}

function printPlan(plan) {
    console.log('Create:');
    for (const item of plan.creates) {
        console.log(`  ${item}`);
    }
    if (plan.publicUrl) {
        console.log(`Public URL: ${plan.publicUrl}`);
        console.log('');
        console.log('Published Markdown is publicly readable through the Markdown API.');
        console.log('A reader-facing title is not an authorization boundary. Do not store secrets here.');
        console.log('');
        console.log('Site navigation is not edited. Add the page in site/webapp/view/jpulse-navigation.js.');
    } else {
        console.log('Repository only. No view or symlink will be created.');
    }
}

async function promptUntilValid(rl, label, parse) {
    for (;;) {
        const answer = await rl.question(label);
        try {
            return parse(answer);
        } catch (error) {
            console.log(error.message);
        }
    }
}

async function collectInput(args) {
    const canPrompt = process.stdin.isTTY && !args.yes;
    let directory = args.dir;
    let title = args.title;
    let uri = args.uriProvided ? args.uri : undefined;

    if (canPrompt) {
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
        try {
            printIntro();
            if (directory === undefined) {
                directory = await promptUntilValid(
                    rl,
                    'Directory slug under docs/ (example: admin): ',
                    value => validateSlug(value, 'Directory slug')
                );
                console.log(`directory: docs/${directory}`);
            }
            if (title === undefined) {
                title = await promptUntilValid(
                    rl,
                    'Reader-facing title (example: Admin Docs): ',
                    value => validateDocsInitInput({ directory, title: value, uri: null }).title
                );
            }
            if (uri === undefined) {
                uri = await promptUntilValid(
                    rl,
                    'Website URI (optional, example: admin-docs; empty for repository-only): ',
                    value => normalizeDocsUri(value)
                );
                if (uri) {
                    console.log(`uri: /${uri}`);
                }
            }
        } finally {
            rl.close();
        }
    } else {
        if (directory === undefined) {
            throw new Error('Directory slug is required. Pass --dir <slug>.');
        }
        if (title === undefined) {
            throw new Error('Reader-facing title is required. Pass --title <text>.');
        }
        if (uri === undefined) {
            uri = null;
        }
    }

    return { directory, title, uri: uri === undefined ? null : uri };
}

async function confirmCreate() {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    try {
        const answer = await rl.question('Proceed? [y/N] ');
        return /^(y|yes)$/i.test(answer.trim());
    } finally {
        rl.close();
    }
}

async function main() {
    const args = parseDocsInitArgs(process.argv.slice(2));
    if (args.help) {
        showHelp();
        return 0;
    }

    const siteRoot = process.cwd();
    assertSiteRoot(siteRoot);
    const input = await collectInput(args);
    const frameworkRoot = path.dirname(path.dirname(path.resolve(process.argv[1])));
    const plan = planSiteDocs({
        siteRoot,
        frameworkRoot,
        directory: input.directory,
        title: input.title,
        uri: input.uri
    });
    if (plan.action === 'unchanged') {
        console.log('✅ Documentation collection already matches; no files changed.');
        return 0;
    }

    printPlan(plan);
    if (!args.yes) {
        if (!process.stdin.isTTY) {
            throw new Error('Refusing to write without --yes when input is not a terminal.');
        }
        const confirmed = await confirmCreate();
        if (!confirmed) {
            console.log('Documentation initialization cancelled.');
            return 0;
        }
    }

    const result = initializeSiteDocs({
        siteRoot,
        frameworkRoot,
        directory: input.directory,
        title: input.title,
        uri: input.uri
    });
    if (result.publicUrl) {
        console.log(`✅ Documentation collection published at ${result.publicUrl}`);
        console.log('   Add a navigation entry in site/webapp/view/jpulse-navigation.js when you want it in the menu.');
    } else {
        console.log(`✅ Documentation collection created at docs/${result.directory} (repository only).`);
    }
    return 0;
}

const isDirectRun = process.argv[1] &&
    path.basename(process.argv[1]) === 'site-docs-init.js';

if (isDirectRun) {
    main().then(code => {
        process.exitCode = code;
    }).catch(error => {
        console.error(`❌ docs-init failed: ${error.message}`);
        process.exitCode = 1;
    });
}

// EOF bin/site-docs-init.js
