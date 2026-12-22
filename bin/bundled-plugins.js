/**
 * @name            jPulse Framework / Bin / Bundled Plugins
 * @tagline         Data-driven sync policy for framework-bundled plugins
 * @description     Shared bundled-plugin discovery and copy helpers for configure and update
 * @file            bin/bundled-plugins.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           90%, Devin, SWE-2.1
 */

import fs from 'fs';
import path from 'path';

function copyDirectory(src, dest) {
    if (!fs.existsSync(dest)) {
        fs.mkdirSync(dest, { recursive: true });
    }

    const entries = fs.readdirSync(src, { withFileTypes: true });
    for (const entry of entries) {
        const srcPath = path.join(src, entry.name);
        const destPath = path.join(dest, entry.name);

        if (entry.isSymbolicLink()) {
            continue;
        }
        if (entry.isDirectory()) {
            copyDirectory(srcPath, destPath);
        } else {
            fs.copyFileSync(srcPath, destPath);
        }
    }
}

function copyPluginFresh(source, destination) {
    if (fs.existsSync(destination)) {
        fs.rmSync(destination, { recursive: true, force: true });
    }
    copyDirectory(source, destination);
}

/**
 * Determine which plugin directories package.json publishes. In the framework
 * source repository, plugins/ also contains separately developed plugins that
 * are not bundled in the npm package; only the entries in package.json files
 * are part of the framework package. A missing package.json or files list is
 * treated as already-packaged content and does not constrain the scan.
 * @param {string} frameworkRoot - Framework package root
 * @returns {Set<string>|null} Published plugin names, or null for no constraint
 */
function getPublishedPluginNames(frameworkRoot) {
    const packageJsonPath = path.join(frameworkRoot, 'package.json');
    if (!fs.existsSync(packageJsonPath)) {
        return null;
    }

    let packageJson;
    try {
        packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    } catch (error) {
        return null;
    }
    if (!Array.isArray(packageJson.files)) {
        return null;
    }

    const names = new Set();
    for (const entry of packageJson.files) {
        if (typeof entry !== 'string') {
            continue;
        }
        const normalized = entry.replace(/^\.\//, '').replace(/\/+$/, '');
        if (normalized === 'plugins') {
            return null;
        }
        if (!normalized.startsWith('plugins/')) {
            continue;
        }
        const firstSegment = normalized.slice('plugins/'.length).split('/')[0];
        if (!firstSegment || firstSegment === '*' || firstSegment === '**') {
            return null;
        }
        names.add(firstSegment);
    }
    return names;
}

/**
 * List plugin directories bundled in the framework package.
 * @param {string} frameworkRoot - Framework package root
 * @returns {Array} Bundled plugins: { name, path, metadata, preventDisable }
 */
export function listBundledPlugins(frameworkRoot) {
    const bundledPluginsDir = path.join(frameworkRoot, 'plugins');
    if (!fs.existsSync(bundledPluginsDir)) {
        return [];
    }

    const plugins = [];
    const publishedNames = getPublishedPluginNames(frameworkRoot);
    const entries = fs.readdirSync(bundledPluginsDir, { withFileTypes: true })
        .filter(entry => entry.isDirectory())
        .sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
        if (publishedNames && !publishedNames.has(entry.name)) {
            continue;
        }
        const pluginPath = path.join(bundledPluginsDir, entry.name);
        const pluginJsonPath = path.join(pluginPath, 'plugin.json');
        if (!fs.existsSync(pluginJsonPath)) {
            continue;
        }
        const metadata = JSON.parse(fs.readFileSync(pluginJsonPath, 'utf8'));
        plugins.push({
            name: entry.name,
            path: pluginPath,
            metadata,
            preventDisable: metadata.preventDisable === true
        });
    }
    return plugins;
}

/**
 * Sync bundled plugins during framework update.
 * preventDisable plugins are framework infrastructure: refresh if present,
 * install if missing. All other bundled plugins are samples: refresh if
 * present, skip if the admin deleted them.
 *
 * @param {object} options
 * @param {string} options.frameworkRoot - Framework package root
 * @param {string} [options.siteRoot=process.cwd()] - Site project root
 * @returns {object} { results, installed, refreshed, skipped }
 */
export function syncBundledPluginsOnUpdate(options = {}) {
    if (!options.frameworkRoot) {
        throw new Error('syncBundledPluginsOnUpdate requires frameworkRoot.');
    }
    const frameworkRoot = path.resolve(options.frameworkRoot);
    const siteRoot = path.resolve(options.siteRoot || process.cwd());
    const pluginsRoot = path.join(siteRoot, 'plugins');
    const results = [];

    for (const plugin of listBundledPlugins(frameworkRoot)) {
        const destination = path.join(pluginsRoot, plugin.name);
        const exists = fs.existsSync(destination);

        if (!exists && !plugin.preventDisable) {
            results.push({
                name: plugin.name,
                action: 'skipped',
                preventDisable: false
            });
            continue;
        }

        fs.mkdirSync(pluginsRoot, { recursive: true });
        copyPluginFresh(plugin.path, destination);
        results.push({
            name: plugin.name,
            action: exists ? 'refreshed' : 'installed',
            preventDisable: plugin.preventDisable
        });
    }

    return {
        results,
        installed: results.filter(result => result.action === 'installed').length,
        refreshed: results.filter(result => result.action === 'refreshed').length,
        skipped: results.filter(result => result.action === 'skipped').length
    };
}

/**
 * Install bundled plugins during configure/onboarding. Existing plugin
 * directories are never overwritten. Samples and infrastructure plugins both
 * use install-if-missing semantics here; refresh and resurrection policy is
 * intentionally left to the update-time sync.
 *
 * @param {object} options
 * @param {string} options.frameworkRoot - Framework package root
 * @param {string} [options.siteRoot=process.cwd()] - Site project root
 * @returns {object} { results, installed, skipped }
 */
export function installBundledPluginsOnConfigure(options = {}) {
    if (!options.frameworkRoot) {
        throw new Error('installBundledPluginsOnConfigure requires frameworkRoot.');
    }
    const frameworkRoot = path.resolve(options.frameworkRoot);
    const siteRoot = path.resolve(options.siteRoot || process.cwd());
    const pluginsRoot = path.join(siteRoot, 'plugins');
    const results = [];

    for (const plugin of listBundledPlugins(frameworkRoot)) {
        const destination = path.join(pluginsRoot, plugin.name);
        if (fs.existsSync(destination)) {
            results.push({
                name: plugin.name,
                action: 'skipped',
                preventDisable: plugin.preventDisable
            });
            continue;
        }

        fs.mkdirSync(pluginsRoot, { recursive: true });
        copyDirectory(plugin.path, destination);
        results.push({
            name: plugin.name,
            action: 'installed',
            preventDisable: plugin.preventDisable
        });
    }

    return {
        results,
        installed: results.filter(result => result.action === 'installed').length,
        skipped: results.filter(result => result.action === 'skipped').length
    };
}

// EOF bin/bundled-plugins.js
