/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Bin / Bundled Plugins
 * @tagline         Tests data-driven bundled plugin install and update policy
 * @description     Uses isolated temporary framework and site roots; never changes the live site
 * @file            webapp/tests/unit/bin/bundled-plugins.test.js
 * @version         2.0.31
 * @release         2026-12-16
 * @repository      https://github.com/jpulse-net/jpulse-framework/tree/main/webapp/tests/unit/bin
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           90%, Devin, SWE-2.1
 */

import { afterEach, beforeEach, describe, expect, test } from '@jest/globals';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
    installBundledPluginsOnConfigure,
    listBundledPlugins,
    syncBundledPluginsOnUpdate
} from '../../../../bin/bundled-plugins.js';

function writeJson(filePath, value) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, `${JSON.stringify(value, null, 4)}\n`);
}

function writeFrameworkPlugin(frameworkRoot, name, options = {}) {
    const pluginDir = path.join(frameworkRoot, 'plugins', name);
    fs.mkdirSync(path.join(pluginDir, 'webapp'), { recursive: true });
    writeJson(path.join(pluginDir, 'plugin.json'), {
        name,
        version: '1.0.0',
        description: `Test plugin ${name}`,
        author: 'Test Author',
        preventDisable: options.preventDisable
    });
    fs.writeFileSync(path.join(pluginDir, 'webapp', 'marker.txt'), options.marker || `${name}-framework\n`);
    return pluginDir;
}

function writeSitePlugin(siteRoot, name, marker) {
    const pluginDir = path.join(siteRoot, 'plugins', name);
    fs.mkdirSync(path.join(pluginDir, 'webapp'), { recursive: true });
    fs.writeFileSync(path.join(pluginDir, 'webapp', 'marker.txt'), marker);
    fs.writeFileSync(path.join(pluginDir, 'stale.txt'), 'stale\n');
    return pluginDir;
}

describe('bundled plugin sync policy', () => {
    let tempRoot;
    let frameworkRoot;
    let siteRoot;

    beforeEach(() => {
        tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'jpulse-bundled-plugins-'));
        frameworkRoot = path.join(tempRoot, 'framework');
        siteRoot = path.join(tempRoot, 'site');
        fs.mkdirSync(frameworkRoot, { recursive: true });
        fs.mkdirSync(siteRoot, { recursive: true });
    });

    afterEach(() => {
        fs.rmSync(tempRoot, { recursive: true, force: true });
    });

    test('sync-if-present refreshes an existing sample plugin and removes stale files', () => {
        writeFrameworkPlugin(frameworkRoot, 'hello-world', { marker: 'new-framework\n', preventDisable: false });
        writeSitePlugin(siteRoot, 'hello-world', 'old-site\n');

        const result = syncBundledPluginsOnUpdate({ frameworkRoot, siteRoot });
        const pluginDir = path.join(siteRoot, 'plugins', 'hello-world');

        expect(result.refreshed).toBe(1);
        expect(result.results).toEqual([
            expect.objectContaining({ name: 'hello-world', action: 'refreshed', preventDisable: false })
        ]);
        expect(fs.readFileSync(path.join(pluginDir, 'webapp', 'marker.txt'), 'utf8')).toBe('new-framework\n');
        expect(fs.existsSync(path.join(pluginDir, 'stale.txt'))).toBe(false);
    });

    test('sync-if-present leaves a deleted sample plugin deleted', () => {
        writeFrameworkPlugin(frameworkRoot, 'hello-world', { preventDisable: false });

        const result = syncBundledPluginsOnUpdate({ frameworkRoot, siteRoot });

        expect(result.skipped).toBe(1);
        expect(result.results).toEqual([
            expect.objectContaining({ name: 'hello-world', action: 'skipped', preventDisable: false })
        ]);
        expect(fs.existsSync(path.join(siteRoot, 'plugins', 'hello-world'))).toBe(false);
    });

    test('preventDisable resurrects a deleted infrastructure plugin', () => {
        writeFrameworkPlugin(frameworkRoot, 'icons-jpulse', { preventDisable: true });

        const result = syncBundledPluginsOnUpdate({ frameworkRoot, siteRoot });
        const pluginDir = path.join(siteRoot, 'plugins', 'icons-jpulse');

        expect(result.installed).toBe(1);
        expect(result.results).toEqual([
            expect.objectContaining({ name: 'icons-jpulse', action: 'installed', preventDisable: true })
        ]);
        expect(fs.readFileSync(path.join(pluginDir, 'webapp', 'marker.txt'), 'utf8')).toBe('icons-jpulse-framework\n');
    });

    test('scan loop applies independent policies to multiple bundled plugins', () => {
        writeFrameworkPlugin(frameworkRoot, 'aaa-infra', { preventDisable: true });
        writeFrameworkPlugin(frameworkRoot, 'mmm-sample', { preventDisable: false });
        writeFrameworkPlugin(frameworkRoot, 'zzz-sample', { preventDisable: false });
        writeSitePlugin(siteRoot, 'zzz-sample', 'old-site\n');

        const result = syncBundledPluginsOnUpdate({ frameworkRoot, siteRoot });
        const byName = Object.fromEntries(result.results.map(entry => [entry.name, entry.action]));

        expect(result.results).toHaveLength(3);
        expect(byName).toEqual({
            'aaa-infra': 'installed',
            'mmm-sample': 'skipped',
            'zzz-sample': 'refreshed'
        });
        expect(fs.existsSync(path.join(siteRoot, 'plugins', 'aaa-infra'))).toBe(true);
        expect(fs.existsSync(path.join(siteRoot, 'plugins', 'mmm-sample'))).toBe(false);
        expect(fs.readFileSync(path.join(siteRoot, 'plugins', 'zzz-sample', 'webapp', 'marker.txt'), 'utf8'))
            .toBe('zzz-sample-framework\n');
    });

    test('listBundledPlugins reads plugin metadata in deterministic name order', () => {
        writeFrameworkPlugin(frameworkRoot, 'zzz-sample', { preventDisable: false });
        writeFrameworkPlugin(frameworkRoot, 'aaa-infra', { preventDisable: true });
        fs.mkdirSync(path.join(frameworkRoot, 'plugins', 'not-a-plugin'), { recursive: true });

        const plugins = listBundledPlugins(frameworkRoot);

        expect(plugins.map(plugin => plugin.name)).toEqual(['aaa-infra', 'zzz-sample']);
        expect(plugins[0].preventDisable).toBe(true);
        expect(plugins[1].preventDisable).toBe(false);
    });

    test('listBundledPlugins excludes plugin directories not published by package.json files', () => {
        writeFrameworkPlugin(frameworkRoot, 'hello-world', { preventDisable: false });
        writeFrameworkPlugin(frameworkRoot, 'auth-oauth', { preventDisable: false });
        writeJson(path.join(frameworkRoot, 'package.json'), {
            name: '@jpulse-net/jpulse-framework',
            files: ['plugins/hello-world/']
        });

        const plugins = listBundledPlugins(frameworkRoot);

        expect(plugins.map(plugin => plugin.name)).toEqual(['hello-world']);
    });
});

describe('bundled plugin install during configure', () => {
    let tempRoot;
    let frameworkRoot;
    let siteRoot;

    beforeEach(() => {
        tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'jpulse-bundled-install-'));
        frameworkRoot = path.join(tempRoot, 'framework');
        siteRoot = path.join(tempRoot, 'site');
        fs.mkdirSync(frameworkRoot, { recursive: true });
        fs.mkdirSync(siteRoot, { recursive: true });
    });

    afterEach(() => {
        fs.rmSync(tempRoot, { recursive: true, force: true });
    });

    test('installs missing sample plugins and leaves existing sample plugins untouched', () => {
        writeFrameworkPlugin(frameworkRoot, 'hello-world', { preventDisable: false });
        writeFrameworkPlugin(frameworkRoot, 'sample-two', { preventDisable: false });
        writeSitePlugin(siteRoot, 'sample-two', 'site-custom\n');

        const result = installBundledPluginsOnConfigure({ frameworkRoot, siteRoot });
        const byName = Object.fromEntries(result.results.map(entry => [entry.name, entry.action]));

        expect(byName).toEqual({
            'hello-world': 'installed',
            'sample-two': 'skipped'
        });
        expect(fs.existsSync(path.join(siteRoot, 'plugins', 'hello-world'))).toBe(true);
        expect(fs.readFileSync(path.join(siteRoot, 'plugins', 'sample-two', 'webapp', 'marker.txt'), 'utf8'))
            .toBe('site-custom\n');
    });

    test('installs a missing infrastructure plugin during configure', () => {
        writeFrameworkPlugin(frameworkRoot, 'icons-jpulse', { preventDisable: true });

        const result = installBundledPluginsOnConfigure({ frameworkRoot, siteRoot });
        const pluginDir = path.join(siteRoot, 'plugins', 'icons-jpulse');

        expect(result.installed).toBe(1);
        expect(result.results).toEqual([
            expect.objectContaining({ name: 'icons-jpulse', action: 'installed', preventDisable: true })
        ]);
        expect(fs.readFileSync(path.join(pluginDir, 'webapp', 'marker.txt'), 'utf8'))
            .toBe('icons-jpulse-framework\n');
    });

    test('does not overwrite an existing infrastructure plugin during configure', () => {
        writeFrameworkPlugin(frameworkRoot, 'icons-jpulse', {
            preventDisable: true,
            marker: 'framework-new\n'
        });
        writeSitePlugin(siteRoot, 'icons-jpulse', 'site-custom\n');

        const result = installBundledPluginsOnConfigure({ frameworkRoot, siteRoot });
        const pluginDir = path.join(siteRoot, 'plugins', 'icons-jpulse');

        expect(result.installed).toBe(0);
        expect(result.skipped).toBe(1);
        expect(result.results).toEqual([
            expect.objectContaining({ name: 'icons-jpulse', action: 'skipped', preventDisable: true })
        ]);
        expect(fs.readFileSync(path.join(pluginDir, 'webapp', 'marker.txt'), 'utf8')).toBe('site-custom\n');
        expect(fs.existsSync(path.join(pluginDir, 'stale.txt'))).toBe(true);
    });
});

// EOF webapp/tests/unit/bin/bundled-plugins.test.js
