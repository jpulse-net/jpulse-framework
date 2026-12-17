# jPulse Docs / Site Customization Guide v2.0.31

This guide covers jPulse's powerful site override architecture for creating custom sites while maintaining clean framework updates.

**💡 Using AI assistance?** See the [Gen-AI Development Guide](genai-development.md) to leverage AI coding assistants while following these customization patterns.

________________________________________________
## Overview

The site override system enables:
- **Seamless framework updates** without losing customizations
- **Zero-configuration** site development
- **Automatic file resolution** with site priority
- **Clean separation** between framework and site code

________________________________________________
## Architecture Principles

### File Resolution Priority
jPulse automatically resolves files in this order:

1. **Site files first**: `site/webapp/[path]`
2. **Plugin files**: `plugins/[plugin-name]/webapp/[path]` (v1.3.0+)
3. **Framework fallback**: `webapp/[path]`

This means you only override what you need to customize. Plugins provide a middle layer between your site customizations and the framework core.

### Directory Structure
```
my-jpulse-site/
├── site/                   # Site custom code (highest priority, update-safe)
│   └── webapp/             # Site-specific MVC components (overrides)
│       ├── app.conf        # Site configuration (committed — no secrets)
│       ├── app-secret.conf # Per-environment secrets (gitignored — never commit)
│       ├── controller/     # Custom controllers
│       ├── model/          # Custom models
│       ├── view/           # Custom templates
│       ├── static/         # Site assets
│       └── translations/   # Site translation overrides (optional)
├── plugins/                # Plugins (middle priority, v1.3.0+)
│   └── hello-world/        # Example plugin
│       ├── plugin.json     # Plugin metadata & config schema
│       ├── docs/           # Plugin documentation
│       └── webapp/         # Plugin MVC components
│           ├── controller/ # Plugin controllers
│           ├── model/      # Plugin models
│           ├── view/       # Plugin views
│           ├── static/     # Plugin assets (symlinked on start into
│           │               # webapp/static/plugins/{name}; runtime, do not commit)
│           └── translations/ # Plugin strings (optional)
└── webapp/                 # Framework files (lowest priority, managed by jpulse update)
    ├── controller/         # Base controllers
    ├── model/              # Data models
    ├── view/               # Base templates
    ├── static/             # Framework assets
    ├── translations/       # Framework strings
    └── utils/              # Framework utilities
```

### Site translations

Put overrides in `site/webapp/translations/` using the same `*.conf` shape as the framework files (`en.conf`, `de.conf`, …). At startup the framework deep-merges **framework, then each active plugin in load order, then the site**. A later source wins a leaf and does not wipe sibling keys. A missing plugin or site `translations/` directory is skipped. Restart the app after editing translation files.

Do not edit `webapp/translations/` — those files are framework-managed and come back on `jpulse update`. Plugin authors ship `plugins/<name>/webapp/translations/`; see [Creating Plugins](plugins/creating-plugins.md). Full guide: [Internationalization](internationalization.md).

________________________________________________
## Configuration System

> **Admin Configuration**: For MongoDB-based configuration (email, broadcast messages, etc.), see the [Site Administration Guide](site-administration.md). The `app.conf` file is for framework defaults and site overrides (committed, no secrets). Per-environment secrets and `deployment.mode` go in `site/webapp/app-secret.conf` (gitignored). See [Installation](installation.md#site-configuration) for the three-layer config.

### Site Configuration
Create or edit `site/webapp/app.conf` to override framework defaults. This file is **committed** to the repo and must **not** contain secrets (session secret, DB passwords, Redis passwords). Put those in `site/webapp/app-secret.conf` (gitignored):

```javascript
{
    app: {
        siteName: 'My Organization Portal',
        siteDescription: 'Internal web application',
        adminEmail: 'admin@myorg.com',

        // Override framework defaults
        sessionTimeout: 3600,  // 1 hour
        maxLoginAttempts: 5
    },

    // Email configuration
    email: {
        smtp: {
            host: 'smtp.myorg.com',
            port: 587,
            secure: false,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        },
        from: 'noreply@myorg.com'
    },

    // Database settings
    database: {
        enabled: true,
        name: 'myorg_portal'
    },

    // UI customization
    ui: {
        theme: 'corporate',
        showBranding: true,
        headerColor: '#2c3e50'
    }
}
```

### Configuration Merging
jPulse automatically merges configurations in priority order:
1. Framework defaults (`webapp/app.conf`)
2. Plugin configurations (`plugins/[plugin-name]/webapp/app.conf`, in dependency order)
3. Site overrides (`site/webapp/app.conf` — committed, no secrets)
4. Site secrets (`site/webapp/app-secret.conf` — gitignored, optional; sets `deployment.mode`, session secret, DB/Redis credentials)
5. Environment variables

**Note**: Without `app-secret.conf`, `deployment.mode` defaults to `'dev'` from `app.conf`, so `npm start` works after clone with no extra setup.

#### Appending to Framework Arrays with `{ $concat: [...] }`

By default, when a site config sets an array, it **replaces** the framework's array entirely. Use the `{ $concat: [...] }` directive to **append** to the existing framework array instead.

**Example — expose a site controller's settings in Handlebars templates:**

The framework's `controller.handlebar.contextFilter.alwaysAllow` array lists config paths that are always passed through to Handlebars, even for authenticated users. To add your own path without copying the full framework list:

```javascript
// site/webapp/app.conf
controller: {
    handlebar: {
        contextFilter: {
            alwaysAllow:    { $concat: [ 'controller.myCustomSettings' ] }
        }
    }
}
```

This appends `'controller.myCustomSettings'` to the framework's list. The framework list is never affected if it changes in a future update.

**Example — view file-header privacy:**

Views sent to the browser (`.shtml`, `.js`, `.css`, `.tmpl`) drop selected `@tag` rows from the first file-header comment. The default list is `repository`, `author`, and `genai`. A site array **replaces** that list; `{ $concat: [...] }` **appends**. `[]` keeps every tag. Source files on disk are unchanged.

```javascript
// site/webapp/app.conf
controller: {
    view: {
        fileHeaders: {
            // replace the default list:
            remove:         [ 'repository', 'author', 'genai', 'copyright' ]
            // or append to the default:
            // remove:      { $concat: [ 'copyright' ] }
            // or keep every tag:
            // remove:      []
        }
    }
}
```

**Rules:**
- The value must be exactly `{ $concat: [...] }` — one key, value is an array.
- The target key in the framework config must already be an array (or absent, in which case the result is just the `$concat` items).
- Plain arrays in site config still **replace** the framework value, as before.
- Available in all merge layers: site overrides, site secrets, and (when implemented) plugin configs.

### Site Identity and Branding

Override site name, logo, and branding in `site/webapp/app.conf` under `app.site`:

```javascript
app: {
    site: {
        name:       'My Organization Portal',
        shortName:  'My Site',
        logoUrl:    '/images/jpulse-logo/jpulse-logo-reverse.svg',
        logoAlt:    'My Organization'
    }
}
```

- **name** – Full site name (footer, about pages)
- **shortName** – Short name for headers and page titles
- **logoUrl** – Header logo image URL
  - use a path like `/images/site-logo.svg`
  - place the file in `site/webapp/static/images/site-logo.svg` to override the default
  - external URLs are also supported
  - expected size: 22×22 pixels
- **logoAlt** – Alt text for the logo (accessibility)

### Authentication Policy

Once an external auth plugin (OAuth, LDAP, SAML) is trusted, restrict or disable local username/password login site-wide in `site/webapp/app.conf`:

```javascript
controller: {
    auth: {
        localAuthRestriction: 'admins-only'  // 'none' (default) | 'admins-only' | 'disabled'
    }
}
```

A bootstrap safety check automatically prevents `'disabled'` from locking everyone out if no plugin provides a login option. See [Security & Authentication](security-and-auth.md#restricting-local-usernamepassword-login) for the full policy and the break-glass recovery runbook.

### View Configuration

#### Heading Anchor Links

Configure heading anchor links (GitHub-style deep linking) in `view.jPulse.UI.headingAnchors`:

```javascript
// webapp/app.conf or site/webapp/app.conf
view: {
    jPulse: {
        UI: {
            headingAnchors: {
                enabled: true,                  // Enable/disable feature
                levels: [1, 2, 3, 4, 5, 6],     // Which heading levels
                // icon omitted: default is a flat SVG link icon using currentColor
            }
        }
    }
}
```

Heading text remains flush-left. The visible copy control is a singleton fixed-position element shown just outside the active heading with a 4px horizontal gap, vertically aligned to the first line of heading text; visually hidden per-heading links preserve keyboard and screen-reader access. Because the visual control is high in the DOM, it is not clipped by cards or panels with `overflow: hidden`.

**Disable Feature:**
```javascript
view: {
    jPulse: {
        UI: {
            headingAnchors: {
                enabled: false
            }
        }
    }
}
```

**Only Process h1-h3:**
```javascript
view: {
    jPulse: {
        UI: {
            headingAnchors: {
                levels: [1, 2, 3]
            }
        }
    }
}
```

**Custom Icon:**
```javascript
view: {
    jPulse: {
        UI: {
            headingAnchors: {
                icon: '#'  // Use # instead of the default SVG icon
            }
        }
    }
}
```

> **See Also:** [jPulse.UI Widget Reference](jpulse-ui-reference.md#heading-anchor-links) for complete documentation on heading anchor links, including API reference and examples.

________________________________________________
## Controller Customization

### Creating Custom Controllers

Create `site/webapp/controller/dashboard.js`:

```javascript
import { LogController } from '../../../webapp/controller/log.js';
import { ViewController } from '../../../webapp/controller/view.js';
import { UserModel } from '../../../webapp/model/user.js';

class DashboardController {
    constructor() {
        this.viewController = new ViewController();
        this.userModel = new UserModel();
    }

    // Web page handler
    async index(req, res) {
        LogController.logInfo(req, 'DashboardController.index', 'Loading dashboard');

        const context = {
            pageTitle: 'Organization Dashboard',
            user: req.session.user,
            stats: await this.getDashboardStats()
        };

        await this.viewController.renderView(req, res, 'dashboard/index', context);
    }

    // API endpoints (automatically registered as /api/1/dashboard/*)
    api() {
        return {
            'GET /stats': this.getStats.bind(this),
            'POST /update': this.updateDashboard.bind(this)
        };
    }

    async getStats(req, res) {
        LogController.logInfo(req, 'DashboardController.getStats', 'API stats requested');

        const stats = await this.getDashboardStats();
        res.json({ success: true, data: stats });
    }

    async getDashboardStats() {
        // Custom business logic
        return {
            totalUsers: await this.userModel.getUserCount(),
            activeToday: await this.userModel.getActiveUserCount(1),
            systemHealth: 'good'
        };
    }
}

export { DashboardController };
```

### Controller Auto-Discovery
jPulse automatically:
- **Discovers controllers** in `site/webapp/controller/`
- **Registers routes** based on filename and methods
- **Creates API endpoints** from `api()` method
- **Registers Handlebars helpers** from `handlebar*` methods
- **Runs startup code** from the `initialize()` method
- **No manual configuration** required

### Startup Code: `static async initialize()`

Add a `static async initialize()` method to any site controller and jPulse calls it once at
startup, right after it discovers your controllers and before the user and config schemas are
finalized. This is the one place for site-wide setup — no registration, no bootstrap file to edit.

```javascript
// site/webapp/controller/myCompany.js
class MyCompanyController {

    static async initialize() {
        // Add a "My Company" tab to Admin → Site Configuration
        global.ConfigModel.extendSchema({
            myCompany: {
                _meta: { tabLabel: 'My Company', order: 50, description: 'Company-wide settings.' },
                supportEmail: { type: 'string', default: 'support@example.com', label: 'Support email' },
                apiKey: { type: 'string', inputType: 'password', default: '', label: 'API key' },
                showBanner: { type: 'boolean', default: true, label: 'Show announcement banner' }
            }
        });

        // Add a department field to every user document
        global.UserModel.extendSchema({
            myCompany: {
                department: { type: 'string', default: '' }
            }
        });
    }
}

export default MyCompanyController;
```

**What belongs here:**
- Config and user schema extensions (`ConfigModel.extendSchema()`, `UserModel.extendSchema()`). A config field with `inputType: 'password'` (or `sensitive: true`) is masked in bulk reads and `siteConfig`; server code that needs the stored value uses `ConfigModel.findById(id, true)`.
- WebSocket namespace registration (see `site/webapp/controller/helloWebsocket.js`)
- Custom Redis broadcast channels and subscriptions
- In-process registries your own code reads later
- Cache warmup

**What does not belong here:** request handling (that is what `api*()` methods are for) and long
blocking work — every initializer runs before the server accepts requests, so slow work here is
slow startup.

**Good to know:**
- `global.ConfigModel` and `global.UserModel` are already available, and both schemas are computed
  *after* all initializers run, so `extendSchema()` calls are picked up.
- If your `initialize()` throws, the framework logs the error, prints a warning in the startup
  banner, and keeps going — the rest of the site still starts.
- Controllers initialize in a defined order: by priority, then alphabetically by controller name.
  Plugin controllers are in the same ordered list as your site controllers.

**Ordering (rarely needed):** if one controller must run after another, declare a priority. Lower
runs earlier, the default is `100`:

```javascript
class MyCompanyController {
    static initializePriority = 200;    // run after everything with the default priority

    static async initialize() {
        // e.g. adjust a config tab a plugin registered at priority 100
    }
}
```

### Hooks: define and handle

Site controllers are first-class on both sides of a hook. Put `static hookDefinitions` on the
controller that **fires** a hook, and `static hooks` on the controller that **handles** one —
the same syntax plugins use. Registration runs after `initialize()`, so a handler can use state
that `initialize()` set up. See [Hooks](hooks.md).

```javascript
class BubbleController {
    static hookDefinitions = {
        onBubbleWidgetConfigBeforeSave: {
            description: 'Veto a widget config save',
            onError: 'abort',
            contextKeys: ['req', 'widgetConfig'],
            canModify: true
        }
    };
}
```

### Creating Custom Handlebars Helpers

Site developers can create custom Handlebars helpers by adding static methods to any site controller. Helpers are automatically discovered and registered during bootstrap, following the same auto-discovery pattern as API endpoints.

**Location:** `site/webapp/controller/*.js`

**Naming Convention:** Methods starting with `handlebar` are automatically registered
- `handlebarUppercase` → `{{uppercase}}`
- `handlebarFormatDate` → `{{formatDate}}`
- `handlebarRepeat` → `{{#repeat}}` (block helper)

**Example: Regular Helper**
```javascript
// site/webapp/controller/custom.js
class CustomController {
    /**
     * Format a date value
     * @description Format date using specified format string
     * @example {{formatDate user.lastLogin "YYYY-MM-DD"}}
     * @param {object} args - Parsed arguments (already evaluated)
     * @param {object} context - Template context
     * @returns {string} Formatted date string
     */
    static handlebarFormatDate(args, context) {
        const date = args._target || args.date;
        const format = args.format || args._args?.[1] || 'YYYY-MM-DD';

        if (!date) return '';

        // Simple date formatting (use a library like date-fns in production)
        const d = new Date(date);
        return d.toISOString().split('T')[0]; // Simplified example
    }
}

export { CustomController };
```

**Example: Block Helper**
```javascript
// site/webapp/controller/custom.js
class CustomController {
    /**
     * Repeat content N times
     * @description Repeat block content a specified number of times
     * @example {{#repeat count=3}}Item {{@index}}{{/repeat}}
     * @param {object} args - Parsed arguments (already evaluated)
     * @param {string} blockContent - Content inside the block
     * @param {object} context - Template context
     * @returns {string} Repeated content
     */
    static async handlebarRepeat(args, blockContent, context) {
        const count = parseInt(args.count || args._target || 1, 10);
        let result = '';

        for (let i = 0; i < count; i++) {
            const iterationContext = {
                ...context,
                '@index': i,
                '@first': i === 0,
                '@last': i === count - 1,
                '@count': count
            };

            // Expand block content with iteration context
            const expanded = await context._handlebar.expandHandlebars(blockContent, iterationContext);
            result += expanded;
        }

        return result;
    }
}

export { CustomController };
```

**Helper Arguments Structure:**
All helpers receive a parsed `args` object:
- `args._helper` - Helper name (e.g., "formatDate")
- `args._target` - First positional argument or property path value (already evaluated)
- `args._args[]` - Array of all positional arguments
- `args.{key}` - Named arguments (e.g., `args.count` from `count=3`)

**Context Utilities:**
Block helpers have access to framework utilities via `context._handlebar`:
- `context._handlebar.req` - Express request object
- `context._handlebar.depth` - Current recursion depth
- `context._handlebar.expandHandlebars(template, additionalContext)` - Expand nested Handlebars
- `context._handlebar.getNestedProperty(obj, path)` - Get nested property
- `context._handlebar.setNestedProperty(obj, path, value)` - Set nested property

**Helper Priority:**
Helpers follow override priority: `site` → `plugin 1` → `plugin 2` → `core`
- Site helpers override plugin and core helpers
- Plugin helpers override core helpers
- Core helpers are the fallback

**Auto-Documentation:**
Include JSDoc comments with `@description` and `@example` tags to automatically document your helpers. The framework extracts these during registration and includes them in helper documentation.

> **See Also:** [Handlebars Reference](handlebars.md) for complete documentation on creating custom helpers, including detailed examples, argument parsing, and best practices.

________________________________________________
## View Customization

### Template Override
Create `site/webapp/view/home/index.shtml` to override the framework home page:

```html
{{file.include webapp/view/jpulse-header.tmpl}}

<div class="jp-container">
    <!-- Custom welcome banner -->
    <div class="site-welcome-banner">
        <h1>Welcome to {{app.siteName}}</h1>
        <p>{{app.siteDescription}}</p>
    </div>

    <!-- Feature grid -->
    <div class="site-feature-grid">
        <div class="site-feature-card">
            <h3>User Management</h3>
            <p>Manage user accounts and permissions</p>
            <a href="/admin/users/" class="jp-btn jp-btn-primary">Manage Users</a>
        </div>

        <div class="site-feature-card">
            <h3>Dashboard</h3>
            <p>View system statistics and reports</p>
            <a href="/dashboard/" class="jp-btn jp-btn-primary">View Dashboard</a>
        </div>

        <div class="site-feature-card">
            <h3>Configuration</h3>
            <p>System settings and preferences</p>
            <a href="/admin/config/" class="jp-btn jp-btn-primary">Settings</a>
        </div>
    </div>
</div>

<!-- Site-specific styling -->
<style>
.site-welcome-banner {
    background: linear-gradient(135deg, {{ui.headerColor}} 0%, #34495e 100%);
    color: white;
    padding: 3rem 2rem;
    border-radius: 8px;
    margin-bottom: 2rem;
    text-align: center;
}

.site-feature-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 2rem;
    margin: 2rem 0;
}

.site-feature-card {
    background: white;
    border: 1px solid #e9ecef;
    border-radius: 8px;
    padding: 2rem;
    text-align: center;
    transition: transform 0.2s ease;
}

.site-feature-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 25px rgba(0,0,0,0.1);
}
</style>

{{file.include webapp/view/jpulse-footer.tmpl}}
```

### Sidebar Customization

The framework provides a flexible sidebar system with left and right sidebars. Sites can customize sidebar configuration and create custom sidebar components.

**Configuration in `site/webapp/app.conf`:**

```javascript
view: {
    pageDecoration: {
        sidebar: {
            left: {
                enabled: true,
                mode: 'always',           // 'toggle', 'always', or 'hover'
                width: 250,
                behavior: 'reflow',       // 'reflow' or 'overlay'
                hideIfEmpty: true,        // Hide complete sidebar chrome when empty
                components: [
                    'sidebar.siteNav',    // Site navigation
                    'sidebar.customWidget' // Your custom component
                ]
            },
            right: {
                enabled: true,
                mode: 'toggle',
                initState: 'closed',
                width: 300,
                behavior: 'overlay',
                hideIfEmpty: true,
                components: ['sidebar.toc']
            }
        }
    }
}
```

**Creating Custom Sidebar Components:**

Create `site/webapp/view/components/site-sidebars.tmpl`:

```handlebars
{{#component "sidebar.customWidget"}}
    <div class="jp-sidebar-component site-custom-widget" id="site-custom-widget">
        <h3 class="jp-sidebar-component-title">Quick Links</h3>
        <ul>
            <li><a href="/dashboard/">Dashboard</a></li>
            <li><a href="/reports/">Reports</a></li>
            <li><a href="/settings/">Settings</a></li>
        </ul>
    </div>
{{/component}}
```

> 📚 **Complete Documentation**: See [Sidebars Guide](sidebars.md) for configuration options, built-in components, JavaScript API, and responsive design details. See [Sidebar Components Guide](sidebar-components.md) for creating custom components with dynamic content, API integration, and advanced patterns.

________________________________________________
## Site Documentation System

jPulse includes a powerful markdown-based documentation system that allows sites to create multiple documentation namespaces for different audiences.

> 📚 **Comprehensive Guide**: See [Markdown Documentation](markdown-docs.md) for complete documentation including dynamic content, `.markdown` configuration, styling, and best practices.

### Initialize a Collection

From an installed site, create one collection at a time:

```bash
npx jpulse docs-init
```

The command asks for a directory under `docs/` (such as `admin` or `faq`), a reader-facing title (such as `Admin Docs`), and an optional website URI (such as `admin-docs`). An empty URI keeps the files in the repository. A URI also creates `site/webapp/view/{uri}/index.shtml` and a relative symlink at `site/webapp/static/assets/{uri}`.

Run it again to add another collection, or to publish an existing directory later. Existing Markdown is kept. The command does not edit site navigation, and it is not part of `npx jpulse configure` or `npx jpulse update`.

Published Markdown is publicly readable through the Markdown API. A title such as Admin Docs does not restrict access.

The quick start below is the manual alternative.

### Quick Start: Adding Site Documentation

The namespace of the documentation can be anything, such as `docs`, `faq`, `manual`. The namespace can also be language specific, such as `manual-de`, `manual-fr`. The following uses the `docs` namespace.

#### 1. Create Documentation Directory

```bash
# Create your primary documentation namespace
mkdir -p site/webapp/static/assets/docs
```

#### 2. Add Your First Document

```bash
# Create a welcome document
cat > site/webapp/static/assets/docs/README.md << 'EOF'
# Welcome to Our Documentation

This is your site's documentation system. You can organize content using markdown files.

## Getting Started

- [User Guide](user-guide.md)
- [FAQ](../faq/README.md)
- [Help Center](../help/README.md)

## Features

- **Markdown Support**: Write documentation in markdown
- **Multiple Namespaces**: Organize docs by audience or topic
- **Auto-Discovery**: Files are automatically available via API
- **Clean URLs**: `/docs/user-guide` loads `user-guide.md`
EOF

# Add a user guide
cat > site/webapp/static/assets/docs/user-guide.md << 'EOF'
# User Guide

## Overview

This guide helps users understand how to use our system.

## Basic Operations

### Getting Started
1. Log in to your account
2. Navigate to the dashboard
3. Follow the on-screen instructions

### Advanced Features
- Feature A: Description and usage
- Feature B: Description and usage
EOF
```

#### 3. Create Documentation Viewer

Copy and customize the jPulse documentation template:

```bash
# Create the view directory
mkdir -p site/webapp/view/docs

# Copy the jPulse template as a starting point
cp -p webapp/view/jpulse-docs/index.shtml site/webapp/view/docs/index.shtml
```

#### 4. Customize the Template

Edit `site/webapp/view/docs/index.shtml` to match your site's branding:

```html
<!-- Update the title and branding -->
<title>{{#if docTitle}}{{docTitle}} - {{/if}}{{app.siteName}} Documentation</title>

#### 5. Access Your Documentation

Your documentation is now available at:
- `/docs/` → loads `README.md`
- `/docs/user-guide` → loads `user-guide.md`

### Multiple Documentation Namespaces

Create different documentation sets for different audiences:

```bash
# Help system for end users
mkdir -p site/webapp/static/assets/help
mkdir -p site/webapp/view/help

# Technical manual for administrators
mkdir -p site/webapp/static/assets/manual
mkdir -p site/webapp/view/manual

# FAQ system
mkdir -p site/webapp/static/assets/faq
mkdir -p site/webapp/view/faq
```

Each namespace needs:
1. **Asset directory**: `site/webapp/static/assets/{namespace}/`
  - The namespace may have a hierarchy of directories
  - Each directory needs a README.md
2. **View template**: `site/webapp/view/{namespace}/index.shtml`
  - Only one view tempalte per namespace is needed, regardless of directory hierarchy
3. **README.md**: Default document for the namespace

### API Usage

The markdown system provides REST API endpoints:

```javascript
// List all documents in a namespace
GET /api/1/markdown/docs/
// Returns: { success: true, files: [{ path: "README.md", name: "README.md", title: "README" }, ...] }

// Get specific document content
GET /api/1/markdown/docs/user-guide.md
// Returns: { success: true, content: "# User Guide\n...", path: "user-guide.md" }

// Access subdirectories
GET /api/1/markdown/docs/admin/setup.md
// Returns content from site/webapp/static/assets/docs/admin/setup.md
```

### Advanced Features

#### File Filtering and Content Control

The markdown system supports excluding files and directories from publication using the `.markdown` configuration file:

- **Configuration file**: Place `.markdown` in your namespace root to control publishing
- **`[ignore]` section**: Use gitignore-like patterns to filter files and directories
- **Development content**: Hide draft files, working directories, and backup files
- **Custom ordering**: Use `[publish-list]` section to control sidebar order and titles

For detailed configuration syntax and examples, see the [Markdown Documentation](markdown-docs.md#configuration-file-markdown) and [Markdown API Reference](api-reference.md#file-filtering-markdown).

#### Organizing Content with Subdirectories

```bash
# Create organized structure
mkdir -p site/webapp/static/assets/docs/{admin,user,developer}

# Admin documentation
echo "# Admin Guide" > site/webapp/static/assets/docs/admin/README.md
echo "# User Management" > site/webapp/static/assets/docs/admin/users.md

# User documentation
echo "# User Guide" > site/webapp/static/assets/docs/user/README.md
echo "# Getting Started" > site/webapp/static/assets/docs/user/getting-started.md

# Developer documentation
echo "# API Documentation" > site/webapp/static/assets/docs/developer/README.md
echo "# Integration Guide" > site/webapp/static/assets/docs/developer/integration.md
```

#### Custom Styling

Add site-specific styling to your documentation viewer:

```css
/* In site/webapp/view/docs/index.shtml */
<style>
    .jp-docs-container {
        /* Override framework styles */
        max-width: 1400px;
        grid-template-columns: 300px 1fr;
    }

    .local-docs-nav a.active {
        background: var(--site-accent-color);
    }
</style>
```

#### Performance and Caching

The markdown system includes built-in caching controlled by configuration:

```javascript
// In site/webapp/app.conf
{
    controller: {
        markdown: {
            cache: true  // Enable file caching for better performance
        }
    }
}
```

### Best Practices

#### Content Organization

1. **Use clear filenames**: `user-guide.md`, `admin-setup.md`, `api-reference.md`
2. **Create logical hierarchies**: Group related content in subdirectories
3. **Include navigation**: Link between related documents
4. **Maintain README files**: Each directory should have a README.md

#### Writing Guidelines

1. **Use descriptive headings**: Help users scan content quickly
2. **Include code examples**: Show practical usage where applicable
3. **Link between documents**: Create a connected documentation experience
4. **Keep it current**: Regular review and updates

#### Multiple Audiences

Consider creating separate namespaces for different user types:

- **`/docs/`**: General site documentation
- **`/help/`**: End-user help and support
- **`/manual/`**: Detailed operational procedures
- **`/faq/`**: Frequently asked questions
- **`/api/`**: Developer API documentation

Translations: Use one namespace per language

- **`/api-de/`**: Developer API documentation in German
- **`/api-fr/`**: Developer API documentation in French


### Troubleshooting

**Documentation not loading:**
- Verify directory structure: `site/webapp/static/assets/{namespace}/`
- Check file permissions and markdown file extensions (`.md`)
- Ensure view template exists: `site/webapp/view/{namespace}/index.shtml`

**API endpoints not working:**
- Restart server after adding new namespaces
- Check browser console for JavaScript errors
- Verify API calls use correct namespace

**Styling issues:**
- Check CSS conflicts between framework and site styles
- Use browser developer tools to debug styling
- Ensure proper CSS class prefixes (`jp-*` for framework, `site-*` for local)

### Integration with jPulse Framework Docs

Your site documentation works alongside the built-in jPulse framework documentation:

- **Framework docs**: `/jpulse-docs/` (for developers and site administrators)
- **Site docs**: `/docs/`, `/help/`, etc. (for your site's users)

This separation ensures framework updates don't affect your site-specific documentation.

### Image Assets Organization

#### Recommended Strategy: Co-located Images

Organize images alongside your markdown files:

```bash
site/webapp/static/assets/docs/
├── README.md
├── user-guide.md
├── images/                    # Shared images
│   ├── logo.png
│   └── screenshot-login.png
├── admin/
│   ├── setup.md
│   └── images/               # Admin-specific images
│       └── admin-dashboard.png
└── developer/
    ├── api-guide.md
    └── images/               # Developer-specific images
        └── api-flow.svg
```

#### Markdown Image References

```markdown
![Login Screenshot](images/screenshot-login.png)
![Admin Dashboard](images/admin-dashboard.png)
![Company Logo](../images/logo.png)
```

#### Automatic Image Serving

Images are automatically served by the static file system:
- `/docs/images/logo.png` → `site/webapp/static/assets/docs/images/logo.png`
- `/help/images/screenshot.png` → `site/webapp/static/assets/help/images/screenshot.png`

**No code changes needed** - existing static file serving handles images!



________________________________________________
## Bundled examples

A new site receives the framework hello examples: `hello*.js` controllers,
`hello*.js` models, and `hello*` view directories. Later framework updates leave
those copies alone, because the site owns them.

To reinstall the current framework copies on a showcase site:

```bash
npx jpulse examples-init --reset
```

The command asks for confirmation, copies each framework example that already
exists into the next free `site/webapp/examples.save1` snapshot, then writes the
current framework examples in their place. A hello file the framework does not
ship, and an extra file inside an example directory, stays where it is. README,
LICENSE, the bump configuration, and the `jpulse-common` templates are outside
this command.

`npx jpulse examples-init` without `--reset` installs the examples only when none
of them are present. `npx jpulse update` never runs this command.

A new site also receives the bundled `hello-world` sample plugin during `npx jpulse configure`. It is onboarding sample content rather than framework infrastructure: `npx jpulse update` refreshes it only while it is present, so deleting `plugins/hello-world/` is sticky across updates. Running configure again treats the sample as a first-time install and restores it when missing.

Framework infrastructure plugins use the reserved `preventDisable` flag instead: configure installs them when missing without overwriting existing plugin directories, update refreshes or restores them, and the normal disable action is rejected. See [Plugin Architecture](plugins/plugin-architecture.md#preventdisable-infrastructure-plugins).

The HelloTodo example also ships with starter tests. See [Site Testing](site-testing.md).

________________________________________________
## Best Practices

### 1. Minimal Overrides
- Only override what you need to customize
- Leverage framework components when possible
- Use configuration over code changes

### 2. Consistent Naming
- Use `site-*` prefix for site-specific CSS classes
- Use `local-*` prefix for page-specific styles
- Follow framework naming conventions

### 3. Testing
- Run `npm test` from the site root; it discovers only `site/webapp/tests/**/*.test.js`
- Put isolated tests in `site/webapp/tests/unit/` and cross-module tests in
  `site/webapp/tests/integration/`
- Keep browser and shell checks under `site/webapp/tests/manual/`; they are never run automatically
- Verify framework updates don't break customizations
- See [Site Testing](site-testing.md) for the full workflow, safe test data, and scaffold reset

________________________________________________
## Troubleshooting

### Common Issues

**Site files not loading:**
- Check file paths and naming conventions
- Verify site directory structure
- Restart server after adding new controllers

**Configuration not merging:**
- Validate JavaScript syntax in `app.conf`
- Check for conflicting property names
- Review console logs for configuration errors

---

*The Site Override Architecture provides powerful customization capabilities while maintaining clean framework updates.*
