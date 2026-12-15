/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Bin / Site Docs Init
 * @tagline         Tests additive site documentation initialization
 * @description     Uses isolated temporary site roots; never changes the live site
 * @file            webapp/tests/unit/bin/site-docs-init.test.js
 * @version         2.0.29
 * @release         2026-12-14
 * @repository      https://github.com/jpulse-net/jpulse-framework/tree/main/webapp/tests/unit/bin
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor, Grok 4.7
 */

import { afterEach, beforeEach, describe, expect, test } from '@jest/globals';
import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
    initializeSiteDocs,
    parseDocsInitArgs,
    relativeDocsTarget
} from '../../../../bin/site-docs-init.js';

const frameworkRoot = process.cwd();
const cliPath = path.join(frameworkRoot, 'bin/site-docs-init.js');

function writeJson(filePath, value) {
    fs.writeFileSync(filePath, `${JSON.stringify(value, null, 4)}\n`);
}

function createSite(root, packageOverrides = {}) {
    fs.mkdirSync(path.join(root, 'site/webapp'), { recursive: true });
    fs.writeFileSync(path.join(root, 'site/webapp/app.conf'), '{}\n');
    writeJson(path.join(root, 'package.json'), {
        name: 'test-site',
        version: '1.0.0',
        dependencies: {
            '@jpulse-net/jpulse-framework': '^2.0.0'
        },
        ...packageOverrides
    });
}

function readText(root, relativePath) {
    return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function init(root, overrides = {}) {
    return initializeSiteDocs({
        siteRoot: root,
        frameworkRoot,
        directory: 'admin',
        title: 'Admin Docs',
        uri: null,
        ...overrides
    });
}

describe('site documentation initializer', () => {
    let siteRoot;

    beforeEach(() => {
        siteRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'jpulse-site-docs-'));
        createSite(siteRoot);
    });

    afterEach(() => {
        fs.rmSync(siteRoot, { recursive: true, force: true });
    });

    test('creates a repository-only collection', () => {
        const result = init(siteRoot);

        expect(result.action).toBe('created');
        expect(result.publicUrl).toBeNull();
        expect(readText(siteRoot, 'docs/admin/README.md')).toContain('# Admin Docs');
        expect(readText(siteRoot, 'docs/admin/README.md')).toContain('docs/admin/');
        expect(readText(siteRoot, 'docs/admin/.markdown')).toContain('README.md  Admin Docs');
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/view/admin'))).toBe(false);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/static/assets/admin'))).toBe(false);
    });

    test('publishes a collection with the title, view, and relative symlink', () => {
        const title = 'Admin & "Docs" <guide>';
        const result = init(siteRoot, {
            title,
            uri: '/admin-docs/'
        });
        const view = readText(siteRoot, 'site/webapp/view/admin-docs/index.shtml');
        const linkPath = path.join(siteRoot, 'site/webapp/static/assets/admin-docs');

        expect(result.action).toBe('created');
        expect(result.publicUrl).toBe('/admin-docs/');
        expect(readText(siteRoot, 'docs/admin/README.md')).toContain(`# ${title}`);
        expect(readText(siteRoot, 'docs/admin/.markdown')).toContain(`README.md  ${title}`);
        expect(view).toContain('<title>Admin &amp; &quot;Docs&quot; &lt;guide&gt; - {{app.site.shortName}}</title>');
        expect(view).toContain('id="docs-nav-title-link">Admin &amp; &quot;Docs&quot; &lt;guide&gt;</a>');
        expect(view).toContain("jPulse.UI.sidebars.initComponent('sidebar.pageComponentLeft'");
        expect(view).not.toContain('<h3');
        expect(view).toContain("namespace: 'admin-docs'");
        expect(view).toContain('jPulse.dom.ready');
        expect(view).toContain('jPulse.UI.docs.init');
        expect(view).toContain('{{appConfig.system.htmlAttrs}}');
        expect(view).toContain('{{file.include "jpulse-header.tmpl"}}');
        expect(view).toContain('{{file.include "jpulse-footer.tmpl"}}');
        expect(fs.readlinkSync(linkPath)).toBe(relativeDocsTarget('admin'));
        expect(fs.readlinkSync(linkPath)).toBe('../../../../docs/admin');
        expect(fs.realpathSync(linkPath)).toBe(fs.realpathSync(path.join(siteRoot, 'docs/admin')));
        expect(view).not.toContain('jpulse-navigation');
    });

    test('preserves an existing collection and can publish it later', () => {
        fs.mkdirSync(path.join(siteRoot, 'docs/admin'), { recursive: true });
        fs.writeFileSync(path.join(siteRoot, 'docs/admin/README.md'), '# Custom admin notes\n');
        fs.writeFileSync(path.join(siteRoot, 'docs/admin/local.md'), 'keep me\n');

        const kept = init(siteRoot);
        expect(kept.action).toBe('unchanged');
        expect(readText(siteRoot, 'docs/admin/README.md')).toBe('# Custom admin notes\n');
        expect(fs.existsSync(path.join(siteRoot, 'docs/admin/.markdown'))).toBe(false);

        const published = init(siteRoot, { uri: 'admin-docs' });
        expect(published.action).toBe('created');
        expect(readText(siteRoot, 'docs/admin/README.md')).toBe('# Custom admin notes\n');
        expect(readText(siteRoot, 'docs/admin/local.md')).toBe('keep me\n');
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/view/admin-docs/index.shtml'))).toBe(true);
        expect(fs.readlinkSync(path.join(siteRoot, 'site/webapp/static/assets/admin-docs'))).toBe(
            '../../../../docs/admin'
        );
    });

    test('reports a matching collection as unchanged', () => {
        init(siteRoot, { uri: 'admin-docs' });
        const viewPath = path.join(siteRoot, 'site/webapp/view/admin-docs/index.shtml');
        const old = new Date('2020-01-01T00:00:00Z');
        fs.utimesSync(viewPath, old, old);

        const result = init(siteRoot, { uri: '/admin-docs' });
        const stat = fs.statSync(viewPath);

        expect(result.action).toBe('unchanged');
        expect(result.created).toEqual([]);
        expect(stat.mtime.toISOString()).toBe(old.toISOString());
    });

    test('refuses conflicting paths before writing anything', () => {
        fs.mkdirSync(path.join(siteRoot, 'docs'), { recursive: true });
        fs.writeFileSync(path.join(siteRoot, 'docs/admin'), 'not a directory\n');
        expect(() => init(siteRoot)).toThrow(/docs\/admin exists and is not a directory/);
        expect(fs.readFileSync(path.join(siteRoot, 'docs/admin'), 'utf8')).toBe('not a directory\n');

        fs.rmSync(path.join(siteRoot, 'docs/admin'));
        fs.mkdirSync(path.join(siteRoot, 'site/webapp/view/admin-docs'), { recursive: true });
        fs.writeFileSync(
            path.join(siteRoot, 'site/webapp/view/admin-docs/index.shtml'),
            '<html>other docs</html>\n'
        );
        expect(() => init(siteRoot, { uri: 'admin-docs' })).toThrow(/does not match this collection/);
        expect(fs.existsSync(path.join(siteRoot, 'docs/admin'))).toBe(false);
        expect(readText(siteRoot, 'site/webapp/view/admin-docs/index.shtml')).toBe('<html>other docs</html>\n');

        fs.rmSync(path.join(siteRoot, 'site/webapp/view/admin-docs/index.shtml'));
        fs.mkdirSync(path.join(siteRoot, 'site/webapp/static/assets/admin-docs'), { recursive: true });
        expect(() => init(siteRoot, { uri: 'admin-docs' })).toThrow(/is not a symlink/);
        expect(fs.existsSync(path.join(siteRoot, 'docs/admin'))).toBe(false);

        fs.rmSync(path.join(siteRoot, 'site/webapp/static/assets/admin-docs'), { recursive: true });
        fs.symlinkSync('../somewhere-else', path.join(siteRoot, 'site/webapp/static/assets/admin-docs'));
        expect(() => init(siteRoot, { uri: 'admin-docs' })).toThrow(/already points at/);
        expect(fs.readlinkSync(path.join(siteRoot, 'site/webapp/static/assets/admin-docs'))).toBe(
            '../somewhere-else'
        );
    });

    test('rejects invalid, nested, and reserved input', () => {
        expect(() => init(siteRoot, { directory: '' })).toThrow(/Directory slug is required/);
        expect(() => init(siteRoot, { directory: 'Admin' })).toThrow(/single lowercase segment/);
        expect(() => init(siteRoot, { directory: '../admin' })).toThrow(/single lowercase segment/);
        expect(() => init(siteRoot, { directory: '/tmp/admin' })).toThrow(/single lowercase segment/);
        expect(() => init(siteRoot, { directory: 'admin/secret' })).toThrow(/single lowercase segment/);
        expect(() => init(siteRoot, { directory: 'jpulse-docs' })).toThrow(/reserved/);
        expect(() => init(siteRoot, { title: '   ' })).toThrow(/Reader-facing title is required/);
        expect(() => init(siteRoot, { title: 'Admin\nDocs' })).toThrow(/single line/);
        expect(() => init(siteRoot, { uri: 'admin/docs' })).toThrow(/Website URI/);
        expect(() => init(siteRoot, { uri: 'common' })).toThrow(/reserved/);
        expect(fs.existsSync(path.join(siteRoot, 'docs'))).toBe(false);
    });

    test('rolls back a partial scaffold', () => {
        expect(() => init(siteRoot, { uri: 'admin-docs', failAfter: 'docs' })).toThrow(
            /Simulated docs-init failure after docs/
        );
        expect(fs.existsSync(path.join(siteRoot, 'docs/admin'))).toBe(false);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/view/admin-docs'))).toBe(false);

        expect(() => init(siteRoot, { uri: 'admin-docs', failAfter: 'view' })).toThrow(
            /Simulated docs-init failure after view/
        );
        expect(fs.existsSync(path.join(siteRoot, 'docs/admin'))).toBe(false);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/view/admin-docs'))).toBe(false);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/static/assets/admin-docs'))).toBe(false);

        const leftovers = [];
        const walk = directory => {
            if (!fs.existsSync(directory)) {
                return;
            }
            for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
                const fullPath = path.join(directory, entry.name);
                if (entry.name.includes('.docs-init-')) {
                    leftovers.push(fullPath);
                }
                if (entry.isDirectory()) {
                    walk(fullPath);
                }
            }
        };
        walk(siteRoot);
        expect(leftovers).toEqual([]);
    });

    test('refuses a non-site directory and the framework repository', () => {
        const emptyRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'jpulse-site-docs-empty-'));
        try {
            expect(() => init(emptyRoot)).toThrow(/package.json and site\/webapp\/app.conf/);
        } finally {
            fs.rmSync(emptyRoot, { recursive: true, force: true });
        }

        const frameworkLike = fs.mkdtempSync(path.join(os.tmpdir(), 'jpulse-site-docs-framework-'));
        try {
            createSite(frameworkLike, { name: '@jpulse-net/jpulse-framework' });
            expect(() => init(frameworkLike)).toThrow(/framework development repository/);
        } finally {
            fs.rmSync(frameworkLike, { recursive: true, force: true });
        }

        const undeclared = fs.mkdtempSync(path.join(os.tmpdir(), 'jpulse-site-docs-undeclared-'));
        try {
            createSite(undeclared, { dependencies: {} });
            expect(() => init(undeclared)).toThrow(/does not declare @jpulse-net\/jpulse-framework/);
        } finally {
            fs.rmSync(undeclared, { recursive: true, force: true });
        }
    });

    test('parses noninteractive flags', () => {
        expect(parseDocsInitArgs([
            '--dir', 'faq',
            '--title', 'Questions',
            '--uri', '/faq/',
            '--yes'
        ])).toMatchObject({
            dir: 'faq',
            title: 'Questions',
            uri: '/faq/',
            uriProvided: true,
            yes: true
        });
        expect(() => parseDocsInitArgs(['--reset'])).toThrow(/Unknown option: --reset/);
        expect(() => parseDocsInitArgs(['--title'])).toThrow(/Missing value for --title/);
    });

    test('creates a published collection from the CLI', () => {
        const result = spawnSync(process.execPath, [
            cliPath,
            '--dir', 'admin',
            '--title', 'Admin Docs',
            '--uri', 'admin-docs',
            '--yes'
        ], {
            cwd: siteRoot,
            encoding: 'utf8'
        });

        expect(result.status).toBe(0);
        expect(result.stdout).toContain('/admin-docs/');
        expect(result.stdout).toContain('publicly readable');
        expect(readText(siteRoot, 'docs/admin/README.md')).toContain('# Admin Docs');
        expect(fs.readlinkSync(path.join(siteRoot, 'site/webapp/static/assets/admin-docs'))).toBe(
            '../../../../docs/admin'
        );
    });

    test('CLI help and missing input do not write a collection', () => {
        const help = spawnSync(process.execPath, [cliPath, '--help'], {
            cwd: siteRoot,
            encoding: 'utf8'
        });
        expect(help.status).toBe(0);
        expect(help.stdout).toContain('--title');
        expect(help.stdout).toContain('no reset');

        const missing = spawnSync(process.execPath, [cliPath, '--dir', 'admin', '--yes'], {
            cwd: siteRoot,
            encoding: 'utf8'
        });
        expect(missing.status).toBe(1);
        expect(missing.stderr).toContain('Reader-facing title is required');
        expect(fs.existsSync(path.join(siteRoot, 'docs/admin'))).toBe(false);
    });

    test('configure does not initialize site docs', () => {
        const configure = fs.readFileSync(path.join(frameworkRoot, 'bin/configure.js'), 'utf8');
        const dispatcher = fs.readFileSync(path.join(frameworkRoot, 'bin/jpulse-framework.js'), 'utf8');
        expect(configure).not.toContain('site-docs-init');
        expect(configure).not.toContain('docs-init');
        expect(dispatcher).toContain("'docs-init': './site-docs-init.js'");
    });
});

// EOF webapp/tests/unit/bin/site-docs-init.test.js
