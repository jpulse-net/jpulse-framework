/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Bin / Site Test Init
 * @tagline         Tests copy-once site test initialization and safe reset
 * @description     Uses isolated temporary site roots; never changes the live site
 * @file            webapp/tests/unit/bin/site-test-init.test.js
 * @version         2.0.29
 * @release         2026-12-14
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
    initializeSiteTests,
    SITE_TEST_SCRIPTS
} from '../../../../bin/site-test-init.js';

const frameworkRoot = process.cwd();

function writeJson(filePath, value) {
    fs.writeFileSync(filePath, `${JSON.stringify(value, null, 4)}\n`);
}

function createSite(root, packageOverrides = {}) {
    fs.mkdirSync(path.join(root, 'site/webapp'), { recursive: true });
    fs.writeFileSync(path.join(root, 'site/webapp/app.conf'), '{}\n');
    writeJson(path.join(root, 'package.json'), {
        name: 'test-site',
        version: '1.0.0',
        private: true,
        scripts: {
            dev: 'node webapp/app.js'
        },
        dependencies: {
            '@jpulse-net/jpulse-framework': '^2.0.0'
        },
        customField: {
            keep: true
        },
        ...packageOverrides
    });
}

describe('site test infrastructure initializer', () => {
    let siteRoot;

    beforeEach(() => {
        siteRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'jpulse-site-tests-'));
    });

    afterEach(() => {
        fs.rmSync(siteRoot, { recursive: true, force: true });
    });

    test('creates the scaffold and wires a site-only Jest package', () => {
        createSite(siteRoot);

        const result = initializeSiteTests({ siteRoot, frameworkRoot });
        const packageJson = JSON.parse(
            fs.readFileSync(path.join(siteRoot, 'package.json'), 'utf8')
        );

        expect(result.action).toBe('created');
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/tests/run.js'))).toBe(true);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/tests/unit/README.md'))).toBe(true);
        expect(fs.existsSync(
            path.join(siteRoot, 'site/webapp/tests/unit/model/hello-todo.test.js')
        )).toBe(true);
        expect(fs.existsSync(
            path.join(siteRoot, 'site/webapp/tests/unit/controller/hello-todo.test.js')
        )).toBe(true);
        expect(fs.existsSync(
            path.join(siteRoot, 'site/webapp/tests/unit/view/hello-todo.test.js')
        )).toBe(true);
        expect(fs.existsSync(
            path.join(siteRoot, 'site/webapp/tests/unit/utils/example-availability.test.js')
        )).toBe(true);
        expect(fs.existsSync(
            path.join(siteRoot, 'site/webapp/tests/helpers/example-availability.js')
        )).toBe(true);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/tests/integration/README.md'))).toBe(true);
        expect(fs.existsSync(
            path.join(siteRoot, 'site/webapp/tests/integration/hello-todo.integration.test.js')
        )).toBe(true);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/tests/manual/browser/README.md'))).toBe(true);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/tests/manual/shell/README.md'))).toBe(true);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/tests/setup/README.md'))).toBe(true);
        expect(packageJson.scripts).toMatchObject(SITE_TEST_SCRIPTS);
        expect(packageJson.jest.roots).toEqual(['<rootDir>/site']);
        expect(packageJson.jest.testMatch).toEqual([
            '<rootDir>/site/webapp/tests/**/*.test.js'
        ]);
        expect(packageJson.jest.globalSetup).toBeUndefined();
        expect(packageJson.jest.globalTeardown).toBeUndefined();
        expect(packageJson.jest.setupFiles).toBeUndefined();
        expect(packageJson.devDependencies.jest).toBeDefined();
        expect(packageJson.devDependencies['babel-jest']).toBeDefined();
        expect(packageJson.customField).toEqual({ keep: true });
        expect(packageJson.scripts.dev).toBe('node webapp/app.js');
        const frameworkPackage = JSON.parse(
            fs.readFileSync(path.join(frameworkRoot, 'package.json'), 'utf8')
        );
        expect(packageJson.devDependencies.jest).toBe(frameworkPackage.devDependencies.jest);
        expect(packageJson.devDependencies['babel-jest']).toBe(
            frameworkPackage.devDependencies['babel-jest']
        );
        expect(packageJson.devDependencies['@jest/globals']).toBe(
            frameworkPackage.devDependencies['@jest/globals']
        );
    });

    test('matches an existing Jest major when adding the missing globals package', () => {
        createSite(siteRoot, {
            devDependencies: {
                '@babel/core': '^7.26.0',
                '@babel/preset-env': '^7.26.0',
                'babel-jest': '^29.7.0',
                jest: '^29.7.0'
            }
        });

        initializeSiteTests({ siteRoot, frameworkRoot });
        const packageJson = JSON.parse(
            fs.readFileSync(path.join(siteRoot, 'package.json'), 'utf8')
        );

        expect(packageJson.devDependencies.jest).toBe('^29.7.0');
        expect(packageJson.devDependencies['babel-jest']).toBe('^29.7.0');
        expect(packageJson.devDependencies['@jest/globals']).toBe('^29.7.0');
    });

    test('uses an existing babel-jest range for the other Jest packages it adds', () => {
        createSite(siteRoot, {
            devDependencies: {
                'babel-jest': '~29.7.0'
            }
        });

        initializeSiteTests({ siteRoot, frameworkRoot });
        const packageJson = JSON.parse(
            fs.readFileSync(path.join(siteRoot, 'package.json'), 'utf8')
        );

        expect(packageJson.devDependencies['babel-jest']).toBe('~29.7.0');
        expect(packageJson.devDependencies.jest).toBe('~29.7.0');
        expect(packageJson.devDependencies['@jest/globals']).toBe('~29.7.0');
    });

    test('is a no-op when the site test tree already exists', () => {
        createSite(siteRoot);
        initializeSiteTests({ siteRoot, frameworkRoot });

        const customPath = path.join(siteRoot, 'site/webapp/tests/unit/custom.test.js');
        fs.writeFileSync(customPath, 'custom site test\n');
        const packagePath = path.join(siteRoot, 'package.json');
        const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
        packageJson.scripts.test = 'my custom runner';
        writeJson(packagePath, packageJson);
        const packageBefore = fs.readFileSync(packagePath, 'utf8');

        const result = initializeSiteTests({ siteRoot, frameworkRoot });

        expect(result.action).toBe('unchanged');
        expect(fs.readFileSync(customPath, 'utf8')).toBe('custom site test\n');
        expect(fs.readFileSync(packagePath, 'utf8')).toBe(packageBefore);
    });

    test('reset backs up developer tests and restores current package wiring', () => {
        createSite(siteRoot);
        initializeSiteTests({ siteRoot, frameworkRoot });

        const customPath = path.join(siteRoot, 'site/webapp/tests/unit/custom.test.js');
        fs.writeFileSync(customPath, 'custom site test\n');
        const packagePath = path.join(siteRoot, 'package.json');
        const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
        packageJson.scripts.test = 'my custom runner';
        packageJson.jest = { testEnvironment: 'jsdom' };
        writeJson(packagePath, packageJson);

        const result = initializeSiteTests({
            siteRoot,
            frameworkRoot,
            reset: true
        });
        const nextPackage = JSON.parse(fs.readFileSync(packagePath, 'utf8'));

        expect(result.action).toBe('reset');
        expect(path.basename(result.backupPath)).toBe('tests.save1');
        expect(
            fs.readFileSync(path.join(result.backupPath, 'unit/custom.test.js'), 'utf8')
        ).toBe('custom site test\n');
        expect(fs.existsSync(customPath)).toBe(false);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/tests/run.js'))).toBe(true);
        expect(nextPackage.scripts.test).toBe(SITE_TEST_SCRIPTS.test);
        expect(nextPackage.jest.roots).toEqual(['<rootDir>/site']);
        expect(nextPackage.customField).toEqual({ keep: true });

        fs.writeFileSync(customPath, 'second custom site test\n');
        const second = initializeSiteTests({
            siteRoot,
            frameworkRoot,
            reset: true
        });
        expect(path.basename(second.backupPath)).toBe('tests.save2');
        expect(
            fs.readFileSync(path.join(result.backupPath, 'unit/custom.test.js'), 'utf8')
        ).toBe('custom site test\n');
        expect(
            fs.readFileSync(path.join(second.backupPath, 'unit/custom.test.js'), 'utf8')
        ).toBe('second custom site test\n');
    });

    test('refuses a conflicting custom test stack before creating files', () => {
        createSite(siteRoot, {
            scripts: {
                test: 'vitest'
            },
            jest: {
                testEnvironment: 'jsdom'
            }
        });

        expect(() => initializeSiteTests({ siteRoot, frameworkRoot }))
            .toThrow(/conflicts with the jPulse scaffold/);
        expect(fs.existsSync(path.join(siteRoot, 'site/webapp/tests'))).toBe(false);
    });

    test('refuses a non-site and the framework development repository', () => {
        writeJson(path.join(siteRoot, 'package.json'), {
            name: 'not-a-site',
            dependencies: {
                '@jpulse-net/jpulse-framework': '^2.0.0'
            }
        });
        expect(() => initializeSiteTests({ siteRoot, frameworkRoot }))
            .toThrow(/site\/webapp\/app\.conf/);

        fs.mkdirSync(path.join(siteRoot, 'site/webapp'), { recursive: true });
        fs.writeFileSync(path.join(siteRoot, 'site/webapp/app.conf'), '{}\n');
        writeJson(path.join(siteRoot, 'package.json'), {
            name: '@jpulse-net/jpulse-framework',
            dependencies: {
                '@jpulse-net/jpulse-framework': '^2.0.0'
            }
        });
        expect(() => initializeSiteTests({ siteRoot, frameworkRoot }))
            .toThrow(/not the framework development repository/);
    });
});

// EOF webapp/tests/unit/bin/site-test-init.test.js
