/**
 * @name            jPulse Framework / WebApp / Utils / Bootstrap
 * @tagline         Shared bootstrap sequence for app and tests
 * @description     Ensures proper module loading order for both app and test environments
 * @file            webapp/utils/bootstrap.js
 * @version         2.0.31
 * @release         2026-12-16
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           60%, Cursor 3.19, Grok 4.6
 */

import CommonUtils from './common.js';
import UrlFetch from './url-fetch.js';
import StreamBody from './stream-body.js';

let isBootstrapped = false;

/**
 * Startup line in the same TSV format as LogController.
 * level must be a documented severity: 'info', 'warning', or 'ERROR'.
 * @param {string} message
 * @param {string} [level='info']
 */
function bootstrapLog(message, level = 'info') {
    console.log(CommonUtils.formatLogMessage('bootstrap', message, level));
}

/**
 * W-195: Prevent total self-lockout when localAuthRestriction is 'disabled'. If local login is
 * fully disabled AND no plugin provides an external login method, nobody could ever sign in -
 * downgrade to 'admins-only' instead, which still allows recovery via
 * /auth/login.shtml?localFallback=1 for admin accounts. Extracted as a standalone function
 * (rather than inlined in bootstrap()) so it can be unit-tested without running the full
 * bootstrap sequence.
 * @param {object} appConfig - global.appConfig (mutated in place if downgraded)
 * @param {object} hookManager - HookManager module (needs hasHandlers())
 * @param {function} log - Logging function (message, level)
 */
export function checkLocalAuthRestrictionSafety(appConfig, hookManager, log = bootstrapLog) {
    if (appConfig?.controller?.auth?.localAuthRestriction === 'disabled' &&
        !hookManager.hasHandlers('onAuthGetLoginProviders')) {
        appConfig.controller.auth.localAuthRestriction = 'admins-only';
        log(`⚠️  localAuthRestriction: 'disabled' with no external auth plugin enabled - ` +
            `downgraded to 'admins-only' to prevent self-lockout (see docs/deployment.md, ` +
            `Break-Glass Account Runbook)`, 'warning');
    }
}

/**
 * W-205: Warn at startup if 'required' email verification policy is configured but SMTP isn't,
 * so no verification mail could ever be sent and every new signup would otherwise be unable to
 * log in. Unlike checkLocalAuthRestrictionSafety() above, this does NOT mutate appConfig - the
 * actual degrade from 'required' to 'nag' is evaluated live, on every read, by
 * UserModel.getEmailVerificationPolicy() (webapp/model/user.js), so an admin who fixes SMTP
 * after startup gets 'required' enforcement back with no restart. This check exists purely to
 * surface the degraded state in the startup log, following the same non-throwing pattern as
 * checkLocalAuthRestrictionSafety() (W-195).
 * @param {object} appConfig - global.appConfig (read-only, never mutated here)
 * @param {object} emailController - EmailController module (needs isConfigured())
 * @param {function} log - Logging function (message, level)
 */
export function checkEmailVerificationSafety(appConfig, emailController, log = bootstrapLog) {
    if (appConfig?.controller?.user?.emailVerification === 'required' && !emailController.isConfigured()) {
        log(`⚠️  emailVerification: 'required' with SMTP not configured - verification mail ` +
            `cannot be sent, so enforcement is degraded to 'nag' at runtime until SMTP is ` +
            `configured`, 'warning');
    }
}

/**
 * Warn at startup if the SSRF private-address guard is switched off in production.
 * Does not mutate appConfig - turning the guard off is an explicit operator choice;
 * this check exists so that choice cannot be silent.
 * @param {object} appConfig - global.appConfig (read-only)
 * @param {function} log - Logging function (message, level)
 */
export function checkUrlFetchSafety(appConfig, log = bootstrapLog) {
    if (appConfig?.utils?.urlFetch?.allowPrivateAddresses !== true) {
        return;
    }
    const mode = appConfig?.deployment?.mode;
    if (mode === 'prod' || mode === 'production') {
        log(`⚠️  utils.urlFetch.allowPrivateAddresses is true in production - ` +
            `the private-address SSRF guard is off. This switch is for local development ` +
            `and tests only (see docs/url-fetch.md)`, 'warning');
    }
}

/**
 * Bootstrap the jPulse Framework in the correct dependency order
 * @param {object} options - Bootstrap options
 * @param {boolean} options.isTest - Whether this is a test environment
 * @param {boolean} options.skipDatabase - Whether to skip database initialization
 * @param {boolean} options.skipRedis - Whether to skip Redis initialization (for tests)
 * @returns {object} Initialized modules
 */
export async function bootstrap(options = {}) {
    const { isTest = false, skipDatabase = false, skipRedis = false } = options;

    if (isBootstrapped) {
        bootstrapLog('⏭️  Bootstrap already completed, skipping...');
        return;
    }
    isBootstrapped = true;

    bootstrapLog(`🚀 Starting ${isTest ? 'test' : 'app'} initialization...`);

    try {
        // Step 1: Ensure appConfig is available
        if (!global.appConfig) {
            throw new Error('appConfig must be available before bootstrap. Call loadAppConfig() first.');
        }
        bootstrapLog('✅ appConfig: Available');

        // Step 2: Set CommonUtils globally before any controller loads (e.g. appCluster -> websocket in Step 9)
        global.CommonUtils = CommonUtils;
        bootstrapLog('✅ CommonUtils: Available globally');

        global.UrlFetch = UrlFetch;
        bootstrapLog('✅ UrlFetch: Available globally');
        checkUrlFetchSafety(global.appConfig, bootstrapLog);

        global.StreamBody = StreamBody;
        bootstrapLog('✅ StreamBody: Available globally');

        // Step 3: Initialize LogController
        const LogControllerModule = await import('../controller/log.js');
        bootstrapLog('LogController: Module loaded, ready for initialization');
        await LogControllerModule.default.initialize();
        global.LogController = LogControllerModule.default;
        bootstrapLog('✅ LogController: Initialized');

        // Step 4: Initialize Database (depends on LogController)
        // i18n waits until PluginManager so plugin translations merge in load order
        let database = null;
        if (!skipDatabase) {
            const databaseModule = await import('../database.js');
            bootstrapLog('database: Module loaded, ready for initialization');
            const connected = await databaseModule.default.initialize();
            global.Database = databaseModule.default;
            bootstrapLog(`✅ Database: ${connected ? 'Connected' : 'Failed (continuing without)'}`);
            database = databaseModule.default;

            // Step 5: Post-initialize LogController now that database is ready
            if (connected) {
                await LogControllerModule.default.postInitialize();
                bootstrapLog('✅ LogController: Post-initialized with database');
            }
        } else {
            bootstrapLog('⏭️  Database: Skipped');
        }

        // Step 6: Initialize HookManager (W-105 - must be before PluginManager)
        const HookManagerModule = await import('./hook-manager.js');
        global.HookManager = HookManagerModule.default;
        bootstrapLog('✅ HookManager: Initialized (available for plugin hook registration)');

        // Step 7: Initialize PluginManager (W-045 - moved up for cleaner dependency flow)
        // Discovers and validates plugins BEFORE views and controllers
        const PluginManagerModule = await import('./plugin-manager.js');
        global.PluginManager = PluginManagerModule.default;
        bootstrapLog('PluginManager: Module loaded, ready for initialization');

        // Step 7.1: Initialize PluginManager
        const pluginStats = await PluginManagerModule.default.initialize();
        // PluginManager.initialize() returns getMetrics() which exposes counts under stats.*
        const discoveredPlugins = pluginStats?.stats?.total ?? 0;
        const enabledPlugins = pluginStats?.stats?.enabled ?? 0;
        const disabledPlugins = pluginStats?.stats?.disabled ?? 0;
        bootstrapLog(`✅ PluginManager: Discovered ${discoveredPlugins} plugins (${enabledPlugins} enabled, ${disabledPlugins} disabled)`);

        // Step 7.1.1: Initialize i18n after plugins so translations merge
        // framework, then active plugins in loadOrder, then site
        const i18nModule = await import('./i18n.js');
        bootstrapLog('i18n: Module loaded, ready for initialization');
        const i18n = await i18nModule.initialize();
        global.i18n = i18n;
        bootstrapLog('✅ i18n: Initialized');

        // Step 7.2: Load Plugin Model (W-045)
        const PluginModelModule = await import('../model/plugin.js');
        await PluginModelModule.default.ensureIndexes(isTest);
        bootstrapLog('✅ PluginModel: Indexes ensured');

        // Step 7.2.1: Ensure User Model indexes (W-198 - unique email/username, case backfill)
        const UserModelModule = await import('../model/user.js');
        await UserModelModule.default.ensureIndexes(isTest);
        bootstrapLog('✅ UserModel: Indexes ensured');

        // Step 7.3: Get active plugins for logging
        const activePlugins = PluginManagerModule.default.getActivePlugins();
        bootstrapLog(`PluginManager: ${activePlugins.length} active plugins in load order: ${activePlugins.map(p => p.name).join(', ') || 'none'}`);

        // Step 7.4: Register plugin hooks (W-105)
        const hookStats = await PluginManagerModule.default.registerPluginHooks();
        if (hookStats.registered > 0) {
            bootstrapLog(`✅ PluginHooks: Registered ${hookStats.registered} hook(s) from ${hookStats.plugins.length} plugin(s)`);
        }

        // Step 7.5: Bootstrap safety check for localAuthRestriction: 'disabled' (W-195)
        checkLocalAuthRestrictionSafety(global.appConfig, HookManagerModule.default, bootstrapLog);

        // Step 8: ViewController (depends on LogController, i18n, database, PluginManager)
        // Now builds view registry WITH plugin directories automatically (no rebuild needed!)
        const ViewControllerModule = await import('../controller/view.js');
        bootstrapLog('ViewController: Module loaded, ready for initialization');
        await ViewControllerModule.default.initialize();
        global.ViewController = ViewControllerModule.default;
        bootstrapLog('✅ ViewController: Initialized');

        // Step 9: Initialize Redis Manager (W-076 - depends on LogController)
        let redisManager = null;
        let sessionStore = null;

        if (!skipRedis) {
            const RedisManagerModule = await import('./redis-manager.js');
            bootstrapLog('RedisManager: Module loaded, ready for initialization');
            await RedisManagerModule.default.initialize(global.appConfig.redis);
            global.RedisManager = RedisManagerModule.default;
            bootstrapLog(`✅ RedisManager: Initialized - Instance: ${RedisManagerModule.default.getInstanceId()}, Available: ${RedisManagerModule.default.isRedisAvailable()}`);

            // Step 9.1: Configure session store with Redis fallback (W-076)
            sessionStore = await RedisManagerModule.default.configureSessionStore(database);
            bootstrapLog('✅ SessionStore: Configured with Redis/fallback');

            redisManager = RedisManagerModule.default;
        } else {
            bootstrapLog('⏭️  RedisManager: Skipped for test environment');

            // W-076: Even in tests, we need a global RedisManager instance in fallback mode
            const RedisManagerModule = await import('./redis-manager.js');
            await RedisManagerModule.default.initialize({ enabled: false });
            global.RedisManager = RedisManagerModule.default;
            bootstrapLog('✅ RedisManager: Initialized in fallback mode for tests');

            // For tests, use simple memory store
            const session = await import('express-session');
            const MemoryStore = session.default.MemoryStore;
            sessionStore = new MemoryStore();
            bootstrapLog('✅ SessionStore: Configured with MemoryStore for tests');
        }

        // WebSocketController class must be on global before AppCluster and
        // before plugin initialize() (SiteControllerRegistry). createNamespace
        // writes static patternNamespaces; a plugin that imported this file via
        // a real path outside the host (symlink checkout) would otherwise stamp
        // the pattern on a different class than _handleUpgrade uses.
        const WebSocketControllerModule = await import('../controller/websocket.js');
        global.WebSocketController = WebSocketControllerModule.default;
        bootstrapLog('✅ WebSocketController: Class available (server init pending)');

        // Step 10: Initialize app cluster controller (W-143 - merged broadcast functionality)
        try {
            const AppClusterControllerModule = await import('../controller/appCluster.js');
            AppClusterControllerModule.default.initialize();
            bootstrapLog('✅ AppClusterController: Initialized (WebSocket namespace + broadcast + cache APIs)');
        } catch (error) {
            bootstrapLog(`❌ AppClusterController initialization failed: ${error.message}`, 'ERROR');
            bootstrapLog(`Error details: ${error.stack || error}`, 'ERROR');
        }

        // Step 11: Initialize health controller clustering (W-076)
        const HealthControllerModule = await import('../controller/health.js');
        await HealthControllerModule.default.initialize();
        global.HealthController = HealthControllerModule.default;
        bootstrapLog('✅ HealthController: Initialized with Redis clustering and registered globally');

        // Step 11.1: Initialize compliance reporting scheduler (W-137)
        if (!isTest) {
            HealthControllerModule.default.initializeComplianceScheduler();
            bootstrapLog('✅ ComplianceScheduler: Initialized (checking every 15 minutes)');
        }

        // Step 12: Make UserModel available globally for plugin schema extensions
        // Plugins may call global.UserModel.extendSchema() during controller initialization
        const UserModelModuleEarly = await import('../model/user.js');
        global.UserModel = UserModelModuleEarly.default;

        // Step 13: Make ConfigModel available globally for plugin schema extensions (W-147)
        // Plugins may call global.ConfigModel.extendSchema() during controller initialization
        const ConfigModelModuleEarly = await import('../model/config.js');
        global.ConfigModel = ConfigModelModuleEarly.default;

        // Step 14: Initialize site controller registry (W-014, W-045)
        // Discovers site controllers and their API methods
        // W-045: Can now also discover plugin controllers since PluginManager is initialized
        let siteControllerRegistry = null;
        if (!isTest) {  // Only for app, not tests
            const SiteControllerRegistryModule = await import('./site-controller-registry.js');
            const registryStats = await SiteControllerRegistryModule.default.initialize();
            global.SiteControllerRegistry = SiteControllerRegistryModule.default;
            siteControllerRegistry = SiteControllerRegistryModule.default;
            bootstrapLog(`✅ SiteControllerRegistry: ${registryStats.controllers} controllers, ${registryStats.apis} APIs, ${registryStats.initialized} initialized`);
            // W-207: a failing initialize() does not abort bootstrap, so surface it here as well as in the log
            const failedInitializers = registryStats.failedInitializers || [];
            if (failedInitializers.length > 0) {
                bootstrapLog(`⚠️  SiteControllerRegistry: ${failedInitializers.length} initializer(s) failed: ${failedInitializers.join(', ')} (see log for details)`, 'ERROR');
            }
        }

        // Hook audit after site controllers have defined/registered (step 14 is skipped in tests)
        HookManagerModule.default.logAudit(bootstrapLog);

        // Step 15: Initialize context extensions (W-014)
        // Extends template context with site-specific data
        const ContextExtensionsModule = await import('./context-extensions.js');
        await ContextExtensionsModule.default.initialize();
        global.ContextExtensions = ContextExtensionsModule.default;
        bootstrapLog('✅ ContextExtensions: Initialized with providers');

        // Step 16: Initialize UserModel schema (W-045 - after plugins loaded, so they can extend schemas)
        // global.UserModel is already available from Step 12
        global.UserModel.initializeSchema();
        bootstrapLog('✅ UserModel: Schema initialized with extensions');

        // Step 17: Initialize ConfigModel schema (W-147 - after plugins loaded, so they can extend config schema)
        global.ConfigModel.initializeSchema();
        bootstrapLog('✅ ConfigModel: Schema initialized with extensions');

        // Step 18: Initialize ThemeManager and extend UserModel theme enum (W-129)
        try {
            const ThemeManagerModule = await import('./theme-manager.js');
            ThemeManagerModule.default.initialize({ isTest });
            global.ThemeManager = ThemeManagerModule.default;
            bootstrapLog('✅ ThemeManager: Initialized');

            // Extend schema with discovered themes for preferences.theme selector
            global.ThemeManager.extendUserModelSchema(global.UserModel);
            bootstrapLog('✅ ThemeManager: Schema extended');
        } catch (error) {
            bootstrapLog(`⚠️  ThemeManager: Initialization failed (continuing without): ${error.message}`, 'ERROR');
        }

        // Step 19: Initialize ConfigController
        const ConfigControllerModule = await import('../controller/config.js');
        ConfigControllerModule.default.initialize();
        global.ConfigController = ConfigControllerModule.default;
        bootstrapLog(`✅ ConfigController: Initialized (defaultDocName: ${ConfigControllerModule.default.getDefaultDocName()})`);

        // Step 20: Initialize HandlebarController (W-088)
        const HandlebarControllerModule = await import('../controller/handlebar.js');
        await HandlebarControllerModule.default.initialize();
        global.HandlebarController = HandlebarControllerModule.default;
        bootstrapLog('✅ HandlebarController: Initialized');

        // Step 21: Auto-discover and register custom Handlebars helpers (W-116)
        // Must be after HandlebarController.initialize() and SiteControllerRegistry.initialize()
        if (!isTest && siteControllerRegistry) {
            const helperCount = await HandlebarControllerModule.default.initializeHandlebarHandlers();
            if (helperCount > 0) {
                bootstrapLog(`✅ Handlebars Helpers: Registered ${helperCount} custom helper(s) from controllers`);
            }
        }

        // Step 22: Initialize EmailController (W-087)
        const EmailControllerModule = await import('../controller/email.js');
        const emailReady = await EmailControllerModule.default.initialize();
        global.EmailController = EmailControllerModule.default;
        if (emailReady) {
            bootstrapLog('✅ EmailController: Initialized');
        } else {
            bootstrapLog('⚠️  EmailController: Not configured (email sending disabled)');
        }
        checkEmailVerificationSafety(global.appConfig, EmailControllerModule.default, bootstrapLog);

        // Step 23: Initialize UserController (W-112 - register metrics provider)
        const UserControllerModule = await import('../controller/user.js');
        await UserControllerModule.default.initialize();
        global.UserController = UserControllerModule.default;
        bootstrapLog('✅ UserController: Initialized with metrics provider');

        // Step 24: Build viewRegistry for routes.js compatibility
        // Legacy global for routes.js to use
        global.viewRegistry = {
            viewList: global.ViewController.getViewList(),
            viewRouteRE: global.ViewController.getViewRouteRE()
        };
        bootstrapLog(`✅ viewRegistry: Built with ${global.viewRegistry.viewList.length} directories`);

        bootstrapLog(`🎉 ${isTest ? 'Test' : 'App'} initialization complete!`);

        return {
            LogController: LogControllerModule.default,
            i18n: i18n,
            database: database,
            redisManager: redisManager,
            sessionStore: sessionStore,
            healthController: HealthControllerModule.default,
            siteControllerRegistry: siteControllerRegistry,
            webSocketController: WebSocketControllerModule.default
        };

    } catch (error) {
        bootstrapLog(`❌ Bootstrap failed: ${error.message}`, 'ERROR');
        throw error;
    }
}

// EOF webapp/utils/bootstrap.js
