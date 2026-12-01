# jPulse Docs / Site Administration v2.0.20

Complete guide to managing your jPulse site through the admin interface.

## Overview

The jPulse Framework provides a comprehensive admin interface at `/admin/` for managing site configuration, users, plugins, and system monitoring.

### Configuration Types

jPulse uses two distinct configuration systems:

1. **Site Configuration** (MongoDB-based):
   - Admin-managed settings stored in MongoDB
   - Accessible via `/admin/config.shtml` interface
   - Includes: email settings, broadcast messages, and site manifest (license/compliance settings)
   - **Dynamic Updates**: Changes take effect immediately without restarts
   - **Per-Deployment**: Different settings for dev/staging/production
   - **Admin UI**: Intuitive interface for non-technical administrators

2. **Application Configuration** (File-based):
   - Framework and application defaults in `webapp/app.conf`
   - Can be overridden in `site/webapp/app.conf`
   - Includes: framework settings, view configuration, middleware settings
   - **Static**: Requires application restart for changes
   - **Developer-Focused**: JavaScript configuration files
   - See [Site Customization Guide](site-customization.md) for details

### Key Features

- **Site Configuration**: Email settings, broadcast messages, and site-wide preferences
- **User Management**: User accounts, roles, and profile management
- **Plugin Management**: Install, configure, enable/disable plugins
- **System Monitoring**: Health metrics, logs, WebSocket status, and system status
- **Real-Time Updates**: Site configuration changes take effect immediately

---

## Site Configuration (MongoDB)

Access the site configuration page at `/admin/config.shtml` to manage site-wide settings.

### Email Configuration

Configure SMTP settings for sending emails from your jPulse application at `/admin/config.shtml#email-tab`. See the [Sending Email Guide](sending-email.md) for complete documentation including:

- SMTP server configuration
- Provider-specific setup (Gmail, SendGrid, AWS SES, Office 365, Mailgun)
- Test email functionality
- Template support
- **Notify admin on new signup** (off until you turn it on): email the admin address when someone creates their own account. An account you add from the Users page does not send this notice

### Broadcast Message Configuration

Configure site-wide messages at `/admin/config.shtml#broadcast-tab`. They are shown to all users with a prominent yellow banner positioned below the header.

1. **Enable Broadcast Message**: Check the box to activate the broadcast system
2. **Broadcast Message**: Enter your message content (HTML supported)
3. **Nag Time (hours)**: How long before a minimized message auto-reopens
   - Options: 0 (disable), 1, 2, 4, 8 hours
   - Default: 4 hours
4. **Auto-Disable Time (hours)**: Automatically disable message after N hours
   - Options: 0 (no auto-disable), 1, 2, 4, 8, 12, 24, 48 hours
   - Default: 0 (disabled)

### Manifest (License, Compliance, Monitoring)

The **Manifest** section at `/admin/config.shtml#manifest-tab` manages license and compliance-related settings stored in MongoDB. This is the single source of truth for these settings across app-cluster deployments.

**Fields:**
- **License Key**: Commercial license key (stored server-side). Bulk API reads and templates show it as configured or not configured; an admin can reveal the value, and that reveal is recorded in Admin → Logs.
- **License Tier**: License tier selection (e.g., BSL, commercial, enterprise)
- **Site UUID**: Deployment UUID used for compliance reporting and monitoring
- **Admin Email Opt-In**: Optional opt-in to share the admin email address with `jpulse.net` for site monitoring services
  - If you opt-in, you will gain access to your deployment dashboard where you can monitor compliance status, view historical reports, and receive alerts about potential license issues.

**Notes:**
- **Cluster-safe**: Values are stored in MongoDB and shared across all app instances in a cluster.
- **Security**: The license key is a sensitive field. List and get responses return `********` when a key is stored, or empty when it is not. The admin form shows **Configured** or **Not configured**; **Reveal** fetches that one value and writes a `read` entry in Admin → Logs (path only, never the value). Saving the form without touching the field leaves the stored key unchanged. Clearing the field and saving removes it.
- **Monitoring**: Opting in to admin email sharing is optional and is only used for monitoring services.

### Site Configuration Storage: MongoDB

All admin-managed site configuration is stored in MongoDB, not in `app.conf` files. This enables:

- **Per-Instance Configuration**: Different settings for dev/staging/production
- **Dynamic Updates**: Changes take effect immediately without restarts
- **Admin UI**: Intuitive interface for non-technical administrators
- **Validation**: Schema-based validation prevents invalid configurations

**Configuration Document**:
- Collection: `configs`
- Document ID: `'global'` by default (configurable via `ConfigController.getDefaultDocName()`)
- Schema: Defined in `ConfigModel` with validation
- Access: `/admin/config.shtml` admin interface

---

## Broadcast Messages (1.4.11+)

Display site-wide messages to all users with a prominent yellow banner positioned below the header.

### Features

- **Fixed Position**: Appears below the site header, doesn't affect page layout
- **HTML Content**: Supports full HTML formatting (admin-controlled, no sanitization)
- **Minimize/Restore**: Users can minimize messages with a toggle button
- **Nag Time**: Auto-reopens minimized messages after a configurable time period
- **Auto-Disable**: Automatically disables messages after a set duration
- **Smooth Animation**: Opens/closes with left-to-right animation

### Enable a Broadcast Message

See **Broadcast Message Configuration** section above.

### User Experience

**Button Behavior**:
- Always visible toggle button with `＋` (open) / `－` (closed) Unicode characters
- Button positioned at top-left with minimal styling that blends into the interface
- Click to minimize/restore the message

**Message Display**:
- Yellow warning-style banner with rounded corners
- Positioned below the header, centered relative to the toggle button
- Message text uses standard font size (16px) matching regular page content
- Content width adapts to text, up to full viewport width minus margins

**Nag Time Behavior**:
- Per-user setting stored in browser `localStorage`
- When a user minimizes a message, a timestamp is saved
- After the nag time expires, the message automatically reopens
- Useful for important announcements that users might dismiss too quickly

**Auto-Disable Behavior**:
- Server-side global setting
- Timer starts when admin enables the broadcast
- Once the duration expires, the message is automatically disabled for all users
- Useful for time-sensitive announcements (maintenance windows, temporary alerts)

### Technical Details

**Storage**:
- Configuration: MongoDB `config` collection (document ID: `'site'`)
- User preferences: Browser `localStorage` (key: `jpulse-broadcast-minimized`)

### Example Configuration

```javascript
// MongoDB config document (data.broadcast)
{
    enable: true,
    message: '<strong>Important:</strong> System maintenance scheduled for Saturday, 2:00 AM - 4:00 AM.',
    nagTime: 4,        // Reopen after 4 hours if minimized
    disableTime: 24,   // Auto-disable after 24 hours
    enabledAt: Date    // Automatically set when enabled
}
```

### Best Practices

1. **Keep Messages Concise**: Long messages may be dismissed quickly
2. **Use HTML Sparingly**: While HTML is supported, keep formatting simple
3. **Set Appropriate Nag Time**: Balance between being helpful and annoying
4. **Use Auto-Disable**: For time-sensitive messages, set `disableTime` to avoid stale announcements
5. **Test Before Enabling**: Use the preview in the admin interface before enabling

---

## User Management

Manage user accounts, roles, and permissions through the admin interface.

**Access**: `/admin/users.shtml` (requires `admin` or `root` role)

### Features

- View all users with search and filtering
- Add a user and let them choose their own password from an emailed link
- Edit user profiles and roles
- Disable a user account by setting its status
- Require a new password at the next sign-in
- Last admin protection (prevents removing the last admin role, and prevents suspending the last admin)
- See which accounts are temporarily locked (a Locked badge next to the account status), and filter the list to locked accounts from the status filter
- Unlock an account that was locked by repeated failed logins (see below)

See [Security & Authentication Guide](security-and-auth.md) for roles, permissions, and authentication.

### Adding a User

**Users** → **Add user** asks for first name, last name, email, username, and role. There is no password field. The administrator never sees or chooses the password.

The account is created active. The person cannot sign in until they open the invite and choose a password. The Users list shows an **Invited** badge beside Active until they do. The email address stays unverified until that same step; opening the link is the proof, so they are not asked to verify the address a second time.

**The link.** An email is sent when mail is configured. The same address is shown in a box under the form so it can be copied if the email does not arrive. Use **Copy invite link**. Opening that address in the same browser signs the new person in and replaces the admin session, so try it in a private window. The link lasts 7 days (`controller.user.inviteExpiryDays` in `app.conf`, read live). A normal password-reset link is still one hour.

**Send it again.** Open the user's profile, **Security**, **Resend invite**. That emails a new link, shows it in a box on the page, and the previous link stops working. While the invite is still open, **Forgot password?** on the login page also sends a new link. The reply is the same generic sentence used for any address.

**Cancel the invite.** Set the account status to `suspended` or `terminated`. The existing link then refuses to set a password, and **Forgot password?** does not send a new one. The link is kept: setting the status back to `active` makes that same link work again until it expires. `inactive` blocks sign-in, but an invite link can still set a password, so it does not cancel an invite. There is no delete-user action.

**After they choose a password.** The Invited badge goes away, the address is verified, and the next sign-in goes straight in (any later sign-in step, such as MFA, still applies).

### Require a New Password at Next Sign-in

On the profile **Security** panel, for someone who already has a password, **Require a new password at next sign-in** starts unchecked. Leave it unchecked when setting a password and that password signs them in. Check it and the next sign-in asks for a different password before the session starts. The password they just typed is refused. The row is hidden for an invited account and for an account whose password is managed by a directory.

### Unlocking an Account

After too many failed password attempts, an account is temporarily locked and the user is told to
wait or reset their password (see [Account Lockout](security-and-auth.md#account-lockout)). The lock
lifts on its own when the lockout window passes, and a successful password reset also clears it, so
most users never need help. When someone needs to get back in sooner, an admin can clear the lock
immediately:

- **Users list**: `/admin/users.shtml` shows a **Locked** badge beside the account status while the lock is in effect, with a tooltip for when it lifts. The status filter can also include **Locked**. The page sends that as its own `locked=1` parameter, together with any real statuses selected. It is offered only when the site has at least one account with a locally managed password. The profile header shows the same badge next to the account status.
- **Admin UI**: open the user's profile (`/admin/user-profile.shtml`). When the account is locked,
  the security panel shows when the lock lifts and an **Unlock account** button; clicking it (after
  a confirmation) clears the lock at once.
- **API**: `POST /api/1/user/unlock` with `{ "username": "..." }` (or `{ "id": "..." }`), admin/root
  only — see [REST API Reference](api-reference.md#unlock-account).

Unlocking clears both the lock timestamp on the user and the rolling failed-attempt counter, and is
recorded in the audit log. The lockout thresholds themselves (`maxAttempts`, `lockoutDurationMinutes`,
and `enabled`) are set in `app.conf` under `controller.auth.lockout` — see
[Account Lockout](security-and-auth.md#account-lockout) for the config block and defaults.

---

## Plugin Management

Install, configure, and manage plugins through the admin interface.

**Access**: `/admin/plugins.shtml` (requires `admin` or `root` role)

### Features

- View installed plugins with status indicators. Enabled plugins are listed in load order; every other plugin follows by name. Search filters by name, summary (the description when a plugin has no summary), and author
- Enable/disable plugins
- Configure plugin settings
- View plugin documentation
- Install/update/remove plugins via CLI or UI

See [Managing Plugins Guide](plugins/managing-plugins.md) for complete documentation.

---

## System Monitoring

Monitor system health, view logs, and track metrics.

### System Status

**Access**: `/admin/system-status.shtml` (requires `admin` or `root` role)

View real-time system metrics including:
- Instance health and uptime
- Request/error rates
- WebSocket connections
- Component metrics
- Multi-instance aggregation (when using Redis)

**License Compliance and Site Monitoring (BSL Period Only):**

- View the compliance reporting status, last report/response, and the next scheduled report time.
- Review the report payload and server response details (admin-only).
- Manual report sending may be available for administrators (intended for testing and troubleshooting).

> **See**: [License Guide](license.md#site-monitoring-bsl-period-only) for complete details about compliance reporting requirements, what data is collected, and privacy information.

### Cache Performance Monitoring

**Access**: `/admin/system-status.shtml` → Component Health section (requires `admin` or `root` role)

jPulse provides two independent cache systems, both visible in the System Status page:

**File Cache** (framework-managed, disk-based):
- Located in **ViewController** component card
- **Metrics**:
  - Cached Files: Total templates/i18n/markdown cached
  - Served Last 24h: Template renders in last 24 hours
  - View Directories: Number of view directories configured

**Redis Cache** (developer-controlled, memory-based):
- Located in **Redis Cache** component card (cluster-wide view)
- Located in **RedisManager** section (per-instance view)
- **Metrics**:
  - **Cache Hit Rate**: Percentage of successful cache retrievals (higher is better)
    - 90%+ = Excellent caching strategy
    - 70-90% = Good performance
    - 50-70% = Fair, consider TTL adjustments
    - <50% = Review cache strategy
  - **Cache Gets**: Total cache read operations
  - **Cache Sets**: Total cache write operations
  - **Cache Deletes**: Total cache delete operations
  - **Cache Hits**: Successful cache retrievals (data found)
  - **Cache Misses**: Cache misses (data not found or expired)

**Interpreting Cache Metrics:**

- **High Hit Rate** (>80%): Cache strategy is effective, good TTL values
- **Low Hit Rate** (<50%): TTL too short or cache keys not reused effectively
- **High Gets, Low Sets**: Effective cache reuse (good for read-heavy applications)
- **High Deletes**: Frequent cache invalidation (normal for rate limiting or session cleanup)

**Multi-Instance Considerations:**

- **Cluster-wide metrics**: Aggregated across all instances
- **Per-instance metrics**: Individual instance performance
- Redis cache is shared across all instances in cluster mode

> **See**: [Cache Infrastructure Guide](cache-infrastructure.md) for complete documentation on using and optimizing both cache systems.

### Logs

**Access**: `/admin/logs.shtml` (requires `admin` or `root` role)

Search and analyze system logs with:
- Date range filtering, including the Today / Yesterday / This Month presets
- Username, action, and document-type filters in the table header. Action and document type are multi-selects
- Sortable results table
- Expandable change details
- Export capabilities

### WebSocket Status

**Access**: `/admin/websocket-status.shtml` (requires `admin` or `root` role)

Real-time monitoring of WebSocket server status and activity:

**Overview Statistics**:
- **Uptime**: WebSocket server uptime
- **Total Messages**: Total messages sent/received
- **Active Namespaces**: Number of registered WebSocket namespaces
- **Total Clients**: Current connected clients across all namespaces

**Namespace Statistics**:
- Per-namespace client counts
- Message statistics per namespace
- Connection status for each namespace
- Real-time updates via WebSocket connection

**Activity Log**:
- Live activity feed showing WebSocket events
- Connection/disconnection events
- Message activity
- Error notifications
- Auto-scrolling with pause/resume controls

**Features**:
- Real-time updates via WebSocket connection to `/api/1/ws/jpulse-ws-status`
- Connection status indicator (connecting/connected/disconnected)
- Automatic reconnection on connection loss
- Activity log filtering and search
- Responsive design for mobile and desktop

See [WebSocket Guide](websockets.md) for complete WebSocket documentation.

---

## Application Configuration (app.conf)

Application configuration is stored in JavaScript files, not MongoDB. This is for framework defaults and developer settings.

### Configuration Files

1. **Framework Defaults**: `webapp/app.conf`
   - Base framework configuration
   - Managed by framework updates
   - **Do not edit directly** - changes will be overwritten

2. **Site Overrides**: `site/webapp/app.conf`
   - Site-specific configuration overrides
   - Merged with framework defaults (site takes priority)
   - **Update-safe**: Preserved during framework updates

### Configuration Structure

```javascript
// site/webapp/app.conf
{
    app: {
        siteName: 'My Organization Portal',
        siteDescription: 'Internal web application',
        adminEmail: 'admin@myorg.com'
    },

    // View configuration
    view: {
        pageDecoration: {
            headerHeight: 50,
            siteNavigation: {
                enabled: true,
                openDelay: 300,
                closeDelay: 500
            }
        }
    },

    // Middleware settings
    middleware: {
        session: {
            secret: process.env.SESSION_SECRET,
            cookie: {
                maxAge: 28800000  // 8 hours, from sign-in
            }
        }
    },

    // Controller settings
    controller: {
        auth: {
            disableLogin: false,
            localAuthRestriction: 'none'  // 'none' | 'admins-only' | 'disabled'
        }
    }
}
```

External authentication (OAuth/OIDC, LDAP, SAML) is not a built-in `mode` switch - it's provided
by plugins (e.g. `auth-oauth`) that register via the plugin hook system and store their own
provider configuration through the admin UI, not in `app.conf`. See
[Site Customization](site-customization.md) and the plugin's own documentation for setup.

### Key Configuration Areas

- **Application Info**: Site name, description, version
- **View Settings**: Header height, navigation delays, sidebar configuration
- **Middleware**: Session, CORS, security headers
- **Controller Settings**: Local-auth restriction policy, API limits
- **Database**: Connection settings (development/production)
- **Redis**: Connection settings for clustering
- **Utils**: i18n defaults, theme defaults

### Configuration Merging

jPulse automatically merges configurations in priority order:
1. Framework defaults (`webapp/app.conf`)
2. Plugin configurations (`plugins/[plugin-name]/webapp/app.conf`)
3. Site overrides (`site/webapp/app.conf` — committed; no secrets)
4. Site secrets (`site/webapp/app-secret.conf` — gitignored; optional; overrides deployment.mode, session secret, DB/Redis credentials)

See [Site Customization Guide](site-customization.md) and [Installation — Site Configuration](installation.md#site-configuration) for complete documentation.

---

## See Also

- [Sending Email Guide](sending-email.md) - Complete email configuration documentation
- [Security & Authentication Guide](security-and-auth.md) - User roles, permissions, and authentication
- [Managing Plugins Guide](plugins/managing-plugins.md) - Plugin installation and configuration
- [Site Customization Guide](site-customization.md) - Developer customization options
- [Site Navigation Guide](site-navigation.md) - Configuring site navigation
