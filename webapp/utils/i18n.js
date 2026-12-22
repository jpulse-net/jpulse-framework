/**
 * @name            jPulse Framework / WebApp / Utils / I18N
 * @tagline         Internationalization for the jPulse Framework WebApp
 * @description     This is the i18n file for the jPulse Framework WebApp
 * @file            webapp/utils/i18n.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           60%, Cursor 3.20, Grok 4.6
 */

// Load required modules for path resolution and file system operations
import { join } from 'node:path';
import { existsSync, readdirSync } from 'node:fs';
import cacheManager from './cache-manager.js';
import { getValueByPath, setValueByPath } from './common.js';

/**
 * Deep clone an object
 */
function deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return new Date(obj);
    if (Array.isArray(obj)) return obj.map(item => deepClone(item));
    const cloned = {};
    for (let key in obj) {
        if (obj.hasOwnProperty(key)) {
            cloned[key] = deepClone(obj[key]);
        }
    }
    return cloned;
}

/**
 * Get all paths from an object (dot notation)
 */
function getObjectPaths(obj, prefix = '') {
    const paths = [];
    for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
            const currentPath = prefix ? `${prefix}.${key}` : key;
            if (obj[key] && typeof obj[key] === 'object' && !Array.isArray(obj[key])) {
                // It's a nested object, get its paths
                paths.push(...getObjectPaths(obj[key], currentPath));
            } else {
                // It's a leaf value
                paths.push(currentPath);
            }
        }
    }
    return paths;
}

/**
 * Audit and fix missing translations
 */
function auditAndFixTranslations(defaultLang, targetLang, langCode) {
    const defaultPaths = getObjectPaths(defaultLang);
    const targetPaths = getObjectPaths(targetLang);
    const missing = defaultPaths.filter(keyPath => !targetPaths.includes(keyPath));
    const extra = targetPaths.filter(keyPath => !defaultPaths.includes(keyPath));
    // Group missing paths by parent object for cleaner reporting
    const missingGroups = [];
    const processedPaths = new Set();
    missing.forEach(keyPath => {
        if (processedPaths.has(keyPath)) return;
        const parts = keyPath.split('.');
        const parentPath = parts.slice(0, -1).join('.');
        // Check if entire parent object is missing
        if (parentPath && !getValueByPath(targetLang, parentPath)) {
            missingGroups.push(parentPath);
            // Mark all child paths as processed
            missing.forEach(childPath => {
                if (childPath.startsWith(parentPath + '.')) {
                    processedPaths.add(childPath);
                }
            });
            processedPaths.add(keyPath);
        } else {
            missingGroups.push(keyPath);
            processedPaths.add(keyPath);
        }
    });
    // Group extra paths similarly
    const extraGroups = [];
    const processedExtraPaths = new Set();
    extra.forEach(keyPath => {
        if (processedExtraPaths.has(keyPath)) return;
        const parts = keyPath.split('.');
        const parentPath = parts.slice(0, -1).join('.');
        // Check if entire parent object is extra
        if (parentPath && !getValueByPath(defaultLang, parentPath)) {
            extraGroups.push(parentPath);
            // Mark all child paths as processed
            extra.forEach(childPath => {
                if (childPath.startsWith(parentPath + '.')) {
                    processedExtraPaths.add(childPath);
                }
            });
            processedExtraPaths.add(keyPath);
        } else {
            extraGroups.push(keyPath);
            processedExtraPaths.add(keyPath);
        }
    });
    // Log audit results
    if (missingGroups.length > 0) {
        global.LogController.logWarning(null, 'i18n', `warning: missing in ${langCode}.conf: ${missingGroups.join(', ')}`);
    }
    if (extraGroups.length > 0) {
        global.LogController.logWarning(null, 'i18n', `warning: extra in ${langCode}.conf: ${extraGroups.join(', ')}`);
    }
    // Copy missing fields from default language
    missing.forEach(keyPath => {
        const defaultValue = getValueByPath(defaultLang, keyPath);
        if (defaultValue !== undefined) {
            setValueByPath(targetLang, keyPath, defaultValue);
        }
    });
    return { missing: missingGroups, extra: extraGroups };
}

/**
 * Deep-merge source into target. Objects merge recursively; arrays and leaves replace.
 * Later sources win a leaf without wiping sibling keys.
 * @param {*} target
 * @param {*} source
 * @returns {*}
 */
function deepMerge(target, source) {
    if (source === undefined) {
        return target;
    }
    if (source === null || typeof source !== 'object' || Array.isArray(source)) {
        return source;
    }
    const out = (target && typeof target === 'object' && !Array.isArray(target))
        ? { ...target }
        : {};
    for (const key of Object.keys(source)) {
        out[key] = deepMerge(out[key], source[key]);
    }
    return out;
}

/**
 * Read *.conf translation files from a directory. Missing dir is empty, not an error.
 * @param {string} translationsDir
 * @returns {object} langCode -> language object
 */
function readTranslationDir(translationsDir) {
    const langs = {};
    if (!translationsDir || !existsSync(translationsDir)) {
        return langs;
    }
    const langFiles = readdirSync(translationsDir)
        .filter(file => file.endsWith('.conf'))
        .map(file => ({
            filePath: join(translationsDir, file),
            name: file
        }));

    for (const file of langFiles) {
        try {
            const content = translationCache.getFileSync(file.filePath);
            if (content === null) {
                global.LogController.logError(null, 'i18n', `warning: Translation file not found: ${file.filePath}`);
                continue;
            }
            const fn = new Function(`return (
                ${content}
            )`);
            const obj = fn();
            const lang = Object.keys(obj)[0];
            if (lang && obj[lang]) {
                langs[lang] = obj[lang];
            } else {
                global.LogController.logError(null, 'i18n', `warning: Invalid structure in ${file.filePath}`);
            }
        } catch (fileError) {
            global.LogController.logError(null, 'i18n', `error: Error loading translation file ${file.filePath}: ${fileError.message}`);
        }
    }
    return langs;
}

/**
 * Merge a language map into i18n.langs (deep, later wins a leaf).
 * @param {object} i18n
 * @param {object} langs
 */
function mergeLangs(i18n, langs) {
    for (const lang of Object.keys(langs)) {
        i18n.langs[lang] = deepMerge(i18n.langs[lang], langs[lang]);
    }
}

/**
 * Active plugin translation directories in load order.
 * @param {object} config
 * @returns {string[]}
 */
function getPluginTranslationDirs(config) {
    if (global.PluginManager && global.PluginManager.initialized) {
        const active = global.PluginManager.getActivePlugins() || [];
        return active.map(plugin => join(plugin.path, 'webapp', 'translations'));
    }
    const projectRoot = config.system?.projectRoot;
    if (!projectRoot) {
        return [];
    }
    const pluginsDir = join(projectRoot, 'plugins');
    if (!existsSync(pluginsDir)) {
        return [];
    }
    return [];
}

/**
 * Function to dynamically discover and load all translation files
 * Framework (required), then active plugins in load order, then site.
 * W-079: Enhanced with simplified CacheManager for automatic refresh
 */
async function loadTranslations() {
    // Handle case where appConfig might not be available yet (e.g., in tests)
    const config = global.appConfig;

    if (!config) {
        throw new Error('appConfig must be available before loading translations. Set up global.appConfig first.');
    }

    // W-079: Initialize translation cache using simplified CacheManager
    if (!translationCache) {
        const cacheConfig = config.utils?.i18n?.cache || { enabled: true };

        // In test mode, disable caching to prevent hanging
        const isTestMode = process.env.NODE_ENV === 'test' || global.isTestEnvironment;
        if (isTestMode) {
            cacheConfig.enabled = false; // Disable caching in tests
        }

        translationCache = cacheManager.register(cacheConfig, 'TranslationCache');
    }

    const i18n = {
        langs: {},
        default: config.utils?.i18n?.default || 'en'
    };

    try {
        // Dynamically discover all language files
        const translationsDir = join(config.system.appDir, 'translations');

        // Check if translations directory exists
        if (!existsSync(translationsDir)) {
            global.LogController.logError(null, 'i18n', `error: Translations directory not found: ${translationsDir}`);
            process.exit(1);
        }

        const frameworkLangs = readTranslationDir(translationsDir);
        if (Object.keys(frameworkLangs).length === 0) {
            global.LogController.logError(null, 'i18n', `error: No translation files found in ${translationsDir}`);
            process.exit(1);
        }
        mergeLangs(i18n, frameworkLangs);
        global.LogController.logInfo(null, 'i18n', `Loaded framework translations: ${Object.keys(frameworkLangs).join(', ')}`);

        for (const pluginDir of getPluginTranslationDirs(config)) {
            const pluginLangs = readTranslationDir(pluginDir);
            if (Object.keys(pluginLangs).length === 0) {
                continue;
            }
            mergeLangs(i18n, pluginLangs);
            global.LogController.logInfo(null, 'i18n', `Merged plugin translations from ${pluginDir}`);
        }

        const siteDir = config.system.siteDir;
        if (siteDir) {
            const siteLangs = readTranslationDir(join(siteDir, 'translations'));
            if (Object.keys(siteLangs).length > 0) {
                mergeLangs(i18n, siteLangs);
                global.LogController.logInfo(null, 'i18n', 'Merged site translations');
            }
        }

        // Audit after every source is merged, not while reading files. The old
        // "sort default language first" loop existed because backfill ran inside
        // that loop and needed en.conf already loaded. Plugin keys added only to
        // the default language must be in this snapshot before de is backfilled.
        const defaultLangData = i18n.langs[i18n.default] ? deepClone(i18n.langs[i18n.default]) : null;
        if (defaultLangData) {
            for (const lang of Object.keys(i18n.langs)) {
                if (lang === i18n.default) {
                    continue;
                }
                auditAndFixTranslations(defaultLangData, i18n.langs[lang], lang);
            }
        }
        return i18n;
    } catch (error) {
        global.LogController.logError(null, 'i18n', `error: Failed to load translations: ${error.message}`);
        process.exit(1);
    }
}

/**
 * Enhanced i18n class with additional methods
 */
class I18n {
    constructor(data) {
        this.langs = data.langs;
        this.default = data.default;
        // Validate default language exists
        if (this.default && !this.langs[this.default]) {
            global.LogController.logError(null, 'i18n', `warning: Default language '${this.default}' not found. Available languages: ${Object.keys(this.langs).join(', ')}`);
            // Fallback to first available language
            this.default = Object.keys(this.langs)[0] || 'en';
        }
    }

    /**
     * Get language object by language code
     * @param {string} langCode - Language code (e.g., 'en', 'de')
     * @returns {object} Language object or fallback to default language
     */
    getLang(langCode) {
        if (!langCode) {
            return this.langs[this.default] || {};
        }
        // Return requested language if it exists
        if (this.langs[langCode]) {
            return this.langs[langCode];
        }
        // Fallback to default language
        global.LogController.logError(null, 'i18n', `warning: Language '${langCode}' not found, falling back to '${this.default}'`);
        return this.langs[this.default] || {};
    }

    /**
     * Get list of available languages
     * @returns {Array<Array<string>>} Array of [langCode, langName] pairs
     */
    getList() {
        return Object.entries(this.langs).map(([code, data]) => {
            // Use the 'lang' property if available, otherwise use the code
            const name = data.lang || code.charAt(0).toUpperCase() + code.slice(1);
            return [code, name];
        });
    }

    /**
     * Get available language codes
     * @returns {Array<string>} Array of language codes
     */
    getCodes() {
        return Object.keys(this.langs);
    }

    /**
     * Check if a language exists
     * @param {string} langCode - Language code to check
     * @returns {boolean} True if language exists
     */
    hasLang(langCode) {
        return langCode && this.langs.hasOwnProperty(langCode);
    }

    /**
     * Get translation for a nested key path (internal function)
     * @param {string} langCode - Language code
     * @param {string} keyPath - Dot-separated key path (e.g., 'login.notAuthenticated')
     * @param {object} context - Context object (single level key/value pairs)
     * @returns {string|object} Translation string, or a nested object/array when keyPath resolves to a subtree (W-185),
     *                          or the keyPath as a string fallback if not found
     */
    _translate(langCode, keyPath, context = {}) {
        const lang = this.getLang(langCode);
        const keys = keyPath.split('.');
        let result = lang;
        for (const key of keys) {
            if (result && typeof result === 'object' && result.hasOwnProperty(key)) {
                result = result[key];
            } else {
                global.LogController.logError(null, 'i18n', `error: Translation not found: ${langCode}.${keyPath}`);
                return keyPath; // Return key path as fallback
            }
        }
        // W-185: Only apply {{name}} context substitution to string leaves.
        // Subtree (object/array) results are returned as-is so callers like _expandI18nExpression
        // can embed them as JSON for client-side consumers.
        if (context && typeof result === 'string') {
            result = this.substitute(result, context);
        }
        return result;
    }

    /**
     * Substitute {{name}} tokens in a string from a flat context object (single-level key/value
     * pairs, no dotted paths). Shared by _translate() and by callers (e.g.
     * EmailController.sendEmailFromTranslation()) that need to substitute into a translation
     * string themselves - e.g. to apply substitution separately to parts of a resolved string
     * (see model.user.emailVerify's unix-mail-style Subject/body format).
     * W-205: uses `p1 in context` rather than `context[p1] ||`, so a legitimately falsy or empty
     * substitution value (e.g. an empty firstName) is substituted, not left as the literal
     * "{{firstName}}" placeholder.
     * @param {string} text - Text containing {{name}} tokens
     * @param {object} context - Flat key/value pairs; unknown tokens are left as-is
     * @returns {string} Text with known tokens substituted
     */
    substitute(text, context = {}) {
        if (typeof text !== 'string') {
            return text;
        }
        return text.replace(/{{(.*?)}}/g, (match, p1) => (p1 in context ? context[p1] : match));
    }

    /**
     * Get translation with user's preferred language from request session
     * @param {object} req - Express request object (to get user's language preference)
     * @param {string} keyPath - Dot-separated key path
     * @param {object} context - Context object (single level key/value pairs)
     * @param {string} fallbackLang - Fallback language code (optional)
     * @returns {string|object} Translation string, or a nested object/array when keyPath resolves to a subtree (W-185)
     */
    translate(req, keyPath, context = {}, fallbackLang = this.default) {
        // Delegate to translateForUser() - the acting request's session user is just the most
        // common case of "whose language should this resolve in"
        return this.translateForUser(req?.session?.user, keyPath, context, fallbackLang);
    }

    /**
     * Get translation using an explicit recipient user's language preference, independent of
     * any request/session. W-205: use this (never translate()) for outbound
     * email/notifications, where the recipient may differ from the acting user - e.g. an
     * admin's email-change notice must reach the affected user in THEIR language, not the
     * admin's, and a signup confirmation has no session user at all yet to read from.
     * @param {object} user - Recipient user document (or user-shaped object) with preferences.language
     * @param {string} keyPath - Dot-separated key path
     * @param {object} context - Context object (single level key/value pairs)
     * @param {string} fallbackLang - Fallback language code (optional)
     * @returns {string|object} Translation string, or a nested object/array when keyPath resolves to a subtree (W-185)
     */
    translateForUser(user, keyPath, context = {}, fallbackLang = this.default) {
        const userLang = user?.preferences?.language || this.default;

        // Try user's preferred language first
        let result = this._translate(userLang, keyPath, context);

        // If not found and fallback is different, try fallback
        // Note: subtree results are objects; the keyPath-fallback comparison is a string equality,
        // so object results never trigger the fallback (correct behavior).
        if (result === keyPath && fallbackLang !== userLang) {
            result = this._translate(fallbackLang, keyPath, context);
        }

        return result;
    }

    /**
     * Expand a single i18n handlebar expression to translated string or embedded JSON (shared by
     * expandI18nHandlebars and expandI18nDeep).
     * W-185: When the resolved translation is a nested object (subtree), the result is serialized
     * with JSON.stringify so it embeds as a valid JS literal in `.js` / `.shtml` contexts.
     * @param {object} req - Express request object
     * @param {string} expression - Inner part of handlebar, e.g. 'i18n.view.admin.config.general.roles'
     * @returns {string} Translated string, JSON-serialized subtree, or original match on failure
     */
    _expandI18nExpression(req, expression) {
        try {
            const cleanExpression = expression.replace(/^@/, '');
            const parts = cleanExpression.split(/\s+/);
            const key = parts[0].replace('i18n.', '');
            let params = {};
            if (parts.length > 1) {
                try {
                    params = JSON.parse(parts.slice(1).join(' '));
                } catch (e) {
                    params = {};
                }
            }
            const result = this.translate(req, key, params);
            return (typeof result === 'string') ? result : JSON.stringify(result);
        } catch (error) {
            return `{{${expression}}}`;
        }
    }

    /**
     * Expand only i18n handlebars in content, leaving other handlebars untouched
     * This is used to preprocess i18n translations before main template processing
     * @param {object} req - Express request object (for user language preference)
     * @param {string} content - Template content with handlebars
     * @returns {string} Content with i18n handlebars expanded
     */
    expandI18nHandlebars(req, content) {
        return content.replace(/\{\{(@?i18n\.[^}]+)\}\}/g, (match, expression) => {
            return this._expandI18nExpression(req, expression);
        });
    }

    /**
     * Deep-expand i18n handlebars in an object. Walks the object recursively; for any string value
     * that contains the full handlebar pattern {{i18n....}}, replaces it with the translated string.
     * Consistent with expandI18nHandlebars: only full handlebar pattern is expanded. No third param.
     * @param {object} req - Express request object (for user language preference)
     * @param {*} obj - Object (or array, or string) to expand
     * @returns {*} New structure with i18n handlebars in string values expanded
     */
    expandI18nDeep(req, obj) {
        if (typeof obj === 'string') {
            return obj.replace(/\{\{(@?i18n\.[^}]+)\}\}/g, (match, expression) => {
                return this._expandI18nExpression(req, expression);
            });
        }
        if (Array.isArray(obj)) {
            return obj.map((item) => this.expandI18nDeep(req, item));
        }
        if (obj !== null && typeof obj === 'object' && !(obj instanceof Date)) {
            const out = {};
            for (const [k, v] of Object.entries(obj)) {
                out[k] = this.expandI18nDeep(req, v);
            }
            return out;
        }
        return obj;
    }
}

let i18nInstance = null;
let translationCache = null;  // W-079: Cache instance from CacheManager

/**
 * Initialize i18n (LogController must be globally available)
 * @returns {object} Initialized i18n instance
 */
export async function initialize() {
    if (i18nInstance) {
        return i18nInstance;
    }

    // LogController should already be available globally from bootstrap
    if (!global.LogController) {
        throw new Error('LogController must be initialized before i18n. Check bootstrap sequence.');
    }

    // Load translations using existing functionality
    const translationData = await loadTranslations();
    i18nInstance = new I18n(translationData);

    // Validate that we have at least one language
    if (Object.keys(i18nInstance.langs).length === 0) {
        global.LogController.logError(null, 'i18n', 'error: No valid translations loaded');
        process.exit(1);
    }

    global.LogController.logInfo(null, 'i18n', `Initialized with languages: ${i18nInstance.getCodes().join(', ')}`);
    global.LogController.logInfo(null, 'i18n', `Default language: ${i18nInstance.default}`);

    return i18nInstance;
}


/**
 * Get the initialized i18n instance
 */
export function getInstance() {
    if (!i18nInstance) {
        throw new Error('i18n not initialized. Call initialize() first.');
    }
    return i18nInstance;
}

// Module is ready for initialization - call initialize() to set up i18n

/**
 * Reset cached instance (tests only).
 */
export function resetForTests() {
    i18nInstance = null;
    translationCache = null;
}

export { loadTranslations, deepMerge };

export default {
    initialize,
    getInstance,
    resetForTests
};

// EOF webapp/utils/i18n.js
