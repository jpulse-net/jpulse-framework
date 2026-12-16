/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Bin / Site Examples Init
 * @tagline         Tests copy-once hello example install and numbered reset
 * @description     Uses isolated temporary site roots; never changes the live site
 * @file            webapp/tests/unit/bin/site-examples-init.test.js
 * @version         2.0.30
 * @release         2026-12-15
 * @repository      https://github.com/jpulse-net/jpulse-framework/tree/main/webapp/tests/unit/bin
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.32, GPT-Sol 5.6
 */

import { afterEach, beforeEach, describe, expect, test } from '@jest/globals';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
    initializeSiteExamples
} from '../../../../bin/site-examples-init.js';
import { nextNumberedSavePath } from '../../../../bin/site-save.js';

const frameworkRoot = process.cwd();
const frameworkTodo = path.join(frameworkRoot, 'site/webapp/controller/helloTodo.js');

function writeJson(filePath, value) {
    fs.writeFileSync(filePath, `${JSON.stringify(value, null, 4)}\n`);
}

function createSite(root) {
    fs.mkdirSync(path.join(root, 'site/webapp'), { recursive: true });
    fs.writeFileSync(path.join(root, 'site/webapp/app.conf'), '{}\n');
    writeJson(path.join(root, 'package.json'), {
        name: 'test-site',
        version: '1.0.0',
        dependencies: {
            '@jpulse-net/jpulse-framework': '^2.0.0'
        }
    });
}

function listFiles(directory, relativeDir, files) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const relativePath = path.join(relativeDir, entry.name);
        const absolutePath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            listFiles(absolutePath, relativePath, files);
        } else if (entry.isFile()) {
            files.push(relativePath);
        }
    }
    return files;
}

describe('site example initializer', () => {
    let siteRoot;

    beforeEach(() => {
        siteRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'jpulse-site-examples-'));
    });

    afterEach(() => {
        fs.rmSync(siteRoot, { recursive: true, force: true });
    });

    test('installs framework hello examples when none are present', () => {
        createSite(siteRoot);

        const result = initializeSiteExamples({ siteRoot, frameworkRoot });
        const todoPath = path.join(siteRoot, 'site/webapp/controller/helloTodo.js');

        expect(result.action).toBe('created');
        expect(result.backupPath).toBeNull();
        expect(fs.readFileSync(todoPath, 'utf8')).toBe(fs.readFileSync(frameworkTodo, 'utf8'));
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/model/helloTodo.js'))).toBe(true);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/view/hello-todo/index.shtml'))).toBe(true);
        expect(fs.existsSync(path.join(siteRoot, 'README.md'))).toBe(false);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/bump-version.conf'))).toBe(false);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/view/jpulse-common.css.tmpl'))).toBe(false);
    });

    test('applies the supplied template expander', () => {
        createSite(siteRoot);

        initializeSiteExamples({
            siteRoot,
            frameworkRoot,
            expand: content => content.replaceAll('helloTodo', 'HELLO_EXPANDED')
        });

        const todoPath = path.join(siteRoot, 'site/webapp/controller/helloTodo.js');
        expect(fs.readFileSync(todoPath, 'utf8')).toContain('HELLO_EXPANDED');
        expect(fs.readFileSync(todoPath, 'utf8')).not.toContain('helloTodo');
    });

    test('is a no-op when any framework example already exists', () => {
        createSite(siteRoot);
        initializeSiteExamples({ siteRoot, frameworkRoot });

        const todoPath = path.join(siteRoot, 'site/webapp/controller/helloTodo.js');
        const modelPath = path.join(siteRoot, 'site/webapp/model/helloTodo.js');
        fs.writeFileSync(todoPath, 'custom controller\n');
        fs.rmSync(modelPath);
        const kept = path.join(siteRoot, 'site/webapp/controller/helloMine.js');
        fs.writeFileSync(kept, 'site controller\n');

        const result = initializeSiteExamples({ siteRoot, frameworkRoot });

        expect(result.action).toBe('unchanged');
        expect(fs.readFileSync(todoPath, 'utf8')).toBe('custom controller\n');
        expect(fs.existsSync(modelPath)).toBe(false);
        expect(fs.readFileSync(kept, 'utf8')).toBe('site controller\n');
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/examples.save1'))).toBe(false);
    });

    test('reset snapshots replaced examples and leaves site-authored files', () => {
        createSite(siteRoot);
        initializeSiteExamples({ siteRoot, frameworkRoot });

        const todoPath = path.join(siteRoot, 'site/webapp/controller/helloTodo.js');
        const modelPath = path.join(siteRoot, 'site/webapp/model/helloTodo.js');
        const extraView = path.join(siteRoot, 'site/webapp/view/hello-todo/local-note.shtml');
        const siteController = path.join(siteRoot, 'site/webapp/controller/helloMine.js');
        const siteView = path.join(siteRoot, 'site/webapp/view/hello-mine/index.shtml');
        const readmePath = path.join(siteRoot, 'README.md');
        fs.writeFileSync(todoPath, 'first custom\n');
        fs.rmSync(modelPath);
        fs.writeFileSync(extraView, 'keep this page\n');
        fs.writeFileSync(siteController, 'site controller\n');
        fs.mkdirSync(path.dirname(siteView), { recursive: true });
        fs.writeFileSync(siteView, 'site view\n');
        fs.writeFileSync(readmePath, 'site readme\n');

        const result = initializeSiteExamples({ siteRoot, frameworkRoot, reset: true });
        const snapshotFiles = listFiles(result.backupPath, '', []);

        expect(result.action).toBe('reset');
        expect(path.basename(result.backupPath)).toBe('examples.save1');
        expect(fs.readFileSync(path.join(result.backupPath, 'controller/helloTodo.js'), 'utf8'))
            .toBe('first custom\n');
        expect(snapshotFiles).not.toContain(path.join('model', 'helloTodo.js'));
        expect(snapshotFiles).not.toContain(path.join('view', 'hello-todo', 'local-note.shtml'));
        expect(snapshotFiles).not.toContain(path.join('controller', 'helloMine.js'));
        expect(fs.readFileSync(todoPath, 'utf8')).toBe(fs.readFileSync(frameworkTodo, 'utf8'));
        expect(fs.readFileSync(modelPath, 'utf8')).toBe(
            fs.readFileSync(path.join(frameworkRoot, 'site/webapp/model/helloTodo.js'), 'utf8')
        );
        expect(fs.readFileSync(extraView, 'utf8')).toBe('keep this page\n');
        expect(fs.readFileSync(siteController, 'utf8')).toBe('site controller\n');
        expect(fs.readFileSync(siteView, 'utf8')).toBe('site view\n');
        expect(fs.readFileSync(readmePath, 'utf8')).toBe('site readme\n');

        fs.writeFileSync(todoPath, 'second custom\n');
        const second = initializeSiteExamples({ siteRoot, frameworkRoot, reset: true });
        expect(path.basename(second.backupPath)).toBe('examples.save2');
        expect(fs.readFileSync(path.join(result.backupPath, 'controller/helloTodo.js'), 'utf8'))
            .toBe('first custom\n');
        expect(fs.readFileSync(path.join(second.backupPath, 'controller/helloTodo.js'), 'utf8'))
            .toBe('second custom\n');
    });

    test('uses the next free snapshot name', () => {
        createSite(siteRoot);
        initializeSiteExamples({ siteRoot, frameworkRoot });
        fs.mkdirSync(path.join(siteRoot, 'site/webapp/examples.save1'));

        const result = initializeSiteExamples({ siteRoot, frameworkRoot, reset: true });

        expect(path.basename(result.backupPath)).toBe('examples.save2');
    });

    test('refuses to replace an example path that is not a file', () => {
        createSite(siteRoot);
        fs.mkdirSync(path.join(siteRoot, 'site/webapp/controller/hello.js'), { recursive: true });

        expect(() => initializeSiteExamples({ siteRoot, frameworkRoot, reset: true }))
            .toThrow(/Expected a file/);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/examples.save1'))).toBe(false);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/model/helloTodo.js'))).toBe(false);
    });

    test('refuses a non-site and the framework development repository', () => {
        writeJson(path.join(siteRoot, 'package.json'), {
            name: 'not-a-site',
            dependencies: {
                '@jpulse-net/jpulse-framework': '^2.0.0'
            }
        });
        expect(() => initializeSiteExamples({ siteRoot, frameworkRoot }))
            .toThrow(/site\/webapp\/app\.conf/);

        fs.mkdirSync(path.join(siteRoot, 'site/webapp'), { recursive: true });
        fs.writeFileSync(path.join(siteRoot, 'site/webapp/app.conf'), '{}\n');
        writeJson(path.join(siteRoot, 'package.json'), {
            name: '@jpulse-net/jpulse-framework',
            dependencies: {
                '@jpulse-net/jpulse-framework': '^2.0.0'
            }
        });
        expect(() => initializeSiteExamples({ siteRoot, frameworkRoot }))
            .toThrow(/not the framework development repository/);
    });
});

describe('numbered save paths', () => {
    let directory;

    beforeEach(() => {
        directory = fs.mkdtempSync(path.join(os.tmpdir(), 'jpulse-save-path-'));
    });

    afterEach(() => {
        fs.rmSync(directory, { recursive: true, force: true });
    });

    test('fills the lowest free number and stops at 99', () => {
        fs.mkdirSync(path.join(directory, 'examples.save1'));
        fs.mkdirSync(path.join(directory, 'examples.save3'));
        expect(path.basename(nextNumberedSavePath(directory, 'examples'))).toBe('examples.save2');

        for (let number = 2; number <= 99; number += 1) {
            const savePath = path.join(directory, `examples.save${number}`);
            if (!fs.existsSync(savePath)) {
                fs.mkdirSync(savePath);
            }
        }
        expect(() => nextNumberedSavePath(directory, 'examples')).toThrow(/1-99/);
    });
});

// EOF webapp/tests/unit/bin/site-examples-init.test.js
