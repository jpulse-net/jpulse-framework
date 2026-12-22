# W-301: redis: make mandatory (breaking change)

## Status

Design, pending review (2026-12-19, written after one round of discussion). Target: jPulse v3.0.0, the first release of the 3.0 line. Version numbers are set by the maintainer. No implementation code yet.

Release context:

| Item | Version | Content |
|---|---|---|
| **W-299** | v2.0.32 | Last 2.0.x release. Announces mandatory Redis: startup warning when Redis is disabled or unreachable, docs and changelog notes |
| **W-301** | v3.0.0 | This design. Redis mandatory, session and revocation infrastructure, new license parameters |
| **W-300** | 3.0 line | Lucide icon library |
| **W-302 / W-303 / W-304** | ~3.1 | MCP server, consumes the W-301 infrastructure (see `W-302-mcp-server.md`, **Requirements for W-301**) |

This design replaces the pending backlog item "W-0: redis: fix bugs when redis is disabled", which already suggested "or, better: always require redis".

## Objective

Make Redis a hard requirement of jPulse 3.0, remove every local fallback path that exists only because Redis was optional, and build the cluster-wide session and revocation infrastructure that only works reliably once Redis is guaranteed:

- one session store (Redis), no memory or MongoDB fallback
- a per-user session index, so a user's sessions can be listed and destroyed
- a per-user auth epoch, so access can be revoked immediately on every instance
- one place where revocation happens, ready for W-302's `onUserAuthRevoke` hook
- a generic, atomic Redis rate limiter shared by login protection, lockout, and the MCP plugin

**Design principle:** in 3.0, "Redis down" is an outage, not an operating mode. The framework fails fast at startup, reconnects at runtime, and fails closed on security decisions while Redis is unreachable. It never silently degrades to single-instance behavior.

The only breaking change is Redis itself (plus removed config keys). Everything else is additive.

---

## Scope

**In scope:**

| Feature | Section |
|---|---|
| Fail-fast startup check, runtime outage behavior, 503 on session-store errors | §1, §2 |
| Redis-only session store; `connect-mongo` dependency removed | §3 |
| Session id regenerated on login | §4 |
| Per-user session index `sess:user:<userId>` | §5 |
| Per-user auth epoch `auth:epoch:<userId>` with MongoDB copy | §6 |
| Epoch check middleware for HTTP and WebSocket | §7 |
| `AuthController.revokeUserAuth()` as the single revocation point | §8 |
| Session list and "sign out everywhere" API; admin "revoke all sessions"; minimal UI | §9 |
| `RedisManager.checkRateLimit()` atomic rate limiter; legacy wrapper | §10 |
| Removal of local fallback branches (broadcast, websocket, cache, locks, metrics) | §11 |
| Config migration: `redis.enabled`, `redis.fallback.*` | §12 |
| Onboarding: `npx jpulse configure` Redis check, install docs, startup hints | §13 |
| Test infrastructure: in-repo Redis fake for unit tests, real Redis for integration and CI | §14 |
| License parameters for the 3.0 line | §15 |
| Docs, changelog, v2 to v3 migration notes | Deliverables |

**Out of scope** (see `## Technical Debt`):

- per-session revoke ("sign out this one device") and a full session management page
- bumping the epoch on role reduction
- sliding-window rate limiting
- Redis Sentinel support
- the `onUserAuthRevoke` hook definition and `AuthController.getActivePrincipal()` (W-302)

---

## Related Work Items

- **W-076** (v1.0.0): Redis infrastructure, `RedisManager`, `configureSessionStore()` with fallback. See `W-076-redis-caching-and-1o-release-prep.md`
- **W-143**: Redis cache infrastructure (`cache*` helpers, path convention). See `W-143-redis-based-cache-infrastructure.md`
- **W-181**: distributed locks (`cacheLockAcquire` / `cacheLockRelease`) with "treated as granted" fallback
- **W-199**: per-connection `getClient()` status handling
- **W-204**: per-IP login rate limit (`controller:auth:rateLimit:login`), currently fail-open
- **W-202**: per-account lockout (`security.lockedUntil`, Redis counter keyed by user id), currently "no new lock without Redis"
- **W-205 / W-206**: multi-step login, `pendingAuth`, `pendingWarnings`, `beginAuthenticatedSession()`
- **W-299** (v2.0.32): announcement release
- **W-302** (v3.1): MCP server; source of the session index, epoch, revocation event, and rate limiter requirements

---

## Decisions

| # | Topic | Decision |
|---|---|---|
| D1 | Startup | Fail fast. `RedisManager.initialize()` pings with retries up to `redis.startup.timeoutSeconds` (default 30). On failure: log a clear error with fix hints (§13) and exit with code 1. |
| D2 | Runtime outage | Reconnect and retry (ioredis built-in), do not crash. Requests whose session cannot be read get 503, never "anonymous". Health endpoint returns 503 so a load balancer drains the instance. Optional `redis.maxOutageSeconds` (default 0 = off) exits the process after a long outage so PM2 restarts it. |
| D3 | Security decisions during an outage | Fail closed: the epoch check, the login rate limit, and the lockout counter refuse the request with 503. Reverses the W-204 / W-202 fail-open behavior. Non-security paths keep their existing error handling (cache miss, publish error) without a local fallback. |
| D4 | Session store | connect-redis only. Memory and MongoDB fallbacks removed, `connect-mongo` removed from `package.json`. Key prefix stays `sess:`, so existing Redis sessions survive the upgrade and count as epoch 0. |
| D5 | Identity key | Index and epoch are keyed by **user id**, not username: usernames are editable, and W-202's lockout counter already uses the id. Differs from the W-302 design text (`<username>`); W-302 is aligned when it starts. |
| D6 | Epoch check location | One async middleware right after the session middleware. `AuthController.isAuthenticated()` stays synchronous and unchanged. The WebSocket upgrade and periodic re-check run the same check. |
| D7 | Session fixation | `req.session.regenerate()` before the user is written to the session at login completion. New session id is what goes into the index. |
| D8 | Epoch source of truth | MongoDB `security.authEpoch` is the floor; Redis is the fast path. Bump writes MongoDB first, then Redis. A Redis cache miss repopulates from MongoDB, including value 0, so a never-bumped user is not a MongoDB read per request. |
| D9 | Epoch bump triggers | Status change from `active` to `inactive` / `suspended` / `terminated`, user delete, password change, password reset confirm, admin password set, admin "revoke all sessions", user "sign out everywhere". The automatic W-202 lockout does **not** bump (see Open Questions). |
| D10 | Revocation entry point | `AuthController.revokeUserAuth(userId, reason, options)`: bump epoch, destroy indexed sessions, broadcast to close WebSocket connections. W-302 adds the `onUserAuthRevoke` execute call there. |
| D11 | Rate limiter | New `RedisManager.checkRateLimit(path, key, { limit, windowSeconds, failOpen })`, fixed window, atomic Lua, returns `{ allowed, remaining, retryAfter, count }` with `retryAfter` in **seconds**. Fails closed by default. `cacheCheckRateLimit()` stays as a deprecated wrapper with its current contract (ms, fail-open) for external plugins. |
| D12 | Fallback removal | Remove local-fallback paths in session store, broadcast, websocket, cache locks, and metrics. Keep `isRedisAvailable()` as a health indicator only. `redis.enabled` no longer exists as a code branch. |
| D13 | Config migration | `redis.enabled: false` in a site config: startup error with migration message. `redis.enabled: true`: one deprecation warning, ignored. `redis.fallback.*`: one warning, ignored. Both keys removed from framework `app.conf`. |
| D14 | Tests | Unit tests use a small in-repo Redis fake (no new dependency). Integration tests use a real Redis and skip with a clear message when none is reachable. CI gets a Redis service container. |
| D15 | Onboarding | `npx jpulse configure` pings Redis after the Redis section and prints install hints on failure (warning, not abort). `installation.md` gains a Redis prerequisites section. Startup error prints the same hints. |
| D16 | License | 3.0 line ships new BUSL parameters: Change Date 2031-01-01, Licensed Work version range covering 3.x. Versions 1.0.0 through 2.0.x keep their own LICENSE (2030-01-01). |

---

## Technical Design

### 1. Startup

`webapp/utils/bootstrap.js` step 9 currently calls `RedisManager.initialize(appConfig.redis)`, logs `Available: true|false`, and continues either way.

New behavior:

1. Config migration check (§12) runs first; `redis.enabled: false` aborts here.
2. `RedisManager.initialize()` creates the connections (unchanged factory) and calls `_testConnection()` in a retry loop: ping the session client, wait `redis.startup.retryDelayMs` (default 1000) between attempts, give up after `redis.startup.timeoutSeconds`.
3. On success: register instance (unchanged), subscribe broadcast pattern (unchanged), continue.
4. On failure: `initialize()` throws `RedisUnavailableError` with host/port or cluster nodes and the last ioredis error. Bootstrap logs it via `bootstrapLog` and `LogController.logError`, prints the hints from §13, and exits with code 1.

`skipRedis` (tests) no longer means "fallback mode". It means "use the injected client" (§14).

### 2. Runtime outage

- ioredis reconnects automatically. `isAvailable` and per-client `status` (W-199) keep working as today.
- `maxRetriesPerRequest` (default 3) bounds how long a command waits during an outage before it rejects.
- **Session store:** express-session passes a store error to `next(err)`. The framework error handler maps Redis errors (`RedisUnavailableError`, ioredis `MaxRetriesPerRequestError`, connection errors) to:
    - API requests: `503` JSON via `CommonUtils.sendError()`, code `SERVICE_UNAVAILABLE`
    - page requests: the standard error page with status 503
- **Health:** `/api/1/health` reports `redis: error` and returns HTTP 503 while Redis is unreachable.
- **`redis.maxOutageSeconds`** (default 0, off): when > 0, a timer starts on the first `close`/`error` with no ready connection and is cleared on `ready`. When it fires, log an error and call the normal graceful shutdown with exit code 1. Intended for PM2/systemd setups that prefer a restart over a long degraded instance.
- No local fallback is entered at any point.

### 3. Session store

`RedisManager.configureSessionStore()` becomes:

```js
static async configureSessionStore() {
    const RedisStore = (await import('connect-redis')).default;
    const store = new RedisStore({
        client: RedisManager.getClient('session'),
        prefix: RedisManager.getKey('session', ''),
        ttl: RedisManager.getTTL('session')
    });
    global.LogController?.logInfo(null, 'redis-manager.configureSessionStore', 'Session store: Redis');
    return store;
}
```

- The `database` parameter goes away; `connect-mongo` is removed from `package.json`.
- `getClient('session')` is guaranteed non-null after a successful `initialize()`. If it is null anyway, `configureSessionStore()` throws (startup bug, not a fallback case).
- Key prefix stays `sess:` (namespaced `${siteId}:${mode}:sess:`). Sites that ran 2.x with Redis keep their sessions across the upgrade; sites that ran with memory or MongoDB fallback log in once.
- The MongoDB `sessions` collection of fallback-mode sites is left in place; the migration notes tell admins they may drop it.

### 4. Session id regeneration on login

`AuthController._completeLoginSession()` sets `req.session.user` on the pre-login session id today. W-301 adds, before that assignment:

1. Save the keys that must survive (`pendingWarnings`, and any key on a small documented allowlist).
2. `await` a promisified `req.session.regenerate()`.
3. Restore the saved keys, set `req.session.user` (with `authEpoch`, §6), add the new `req.sessionID` to the index (§5).

`pendingAuth` is deleted at this point already. OAuth/LDAP plugin state is consumed before login completion, so it does not need to survive. The W-205 "waiting tab" case works because the new cookie is set on the browser's shared cookie jar; verify in tests (see Testing).

### 5. Per-user session index

Redis set `${siteId}:${mode}:sess:user:<userId>` on the session client, members are raw session ids.

| Operation | Where | Redis |
|---|---|---|
| Add | `_completeLoginSession()` after regenerate | `SADD`, then `EXPIRE` to the session TTL (refreshed on every add) |
| Remove | `logout()` before `req.session.destroy()` | `SREM` |
| List | `RedisManager.sessionIndexList(userId)` | `SMEMBERS`, then `EXISTS` per member; missing members `SREM`ed (lazy cleanup) |
| Destroy all | `RedisManager.sessionIndexDestroyAll(userId, { exceptSessionId })` | `SMEMBERS`, `store.destroy(sid)` for each (except the kept one), then `DEL` or `SREM` |

- The set TTL is the session TTL, so an abandoned user's index expires on its own.
- Raw session ids never leave the server. Lists return `sidHash` (first 12 hex chars of SHA-256 of the session id).
- Session metadata for the list is stored at login in `req.session.meta = { createdAt, ip, userAgent }` (user agent truncated to 200 chars). No extra Redis keys.
- The index is an aid, not a security boundary: the epoch (§6) is what makes revocation complete even if the index misses a session.

### 6. Per-user auth epoch

- **Redis:** `${siteId}:${mode}:cache:auth:epoch:<userId>` on the cache client, integer, no TTL. Built through the existing cache path helpers (`controller:auth:epoch` path).
- **MongoDB:** `security.authEpoch` on the user document (integer, default 0), next to W-202's `security.lockedUntil`. Added to the user schema; not shown in the admin profile, not logged in change diffs as a sensitive field.
- **Session:** `req.session.user.authEpoch`, stamped at login completion from `getAuthEpoch(userId)`. A session without the field counts as epoch 0.

`AuthController.getAuthEpoch(userId)`:

1. `GET` the Redis key. Hit: return it.
2. Miss: read `security.authEpoch` from MongoDB (0 if absent), `SET` it in Redis (also when 0), return it.
3. Redis error: throw (callers fail closed, D3).

`AuthController.bumpAuthEpoch(userId)`:

1. MongoDB `findOneAndUpdate` with `$inc: { 'security.authEpoch': 1 }`, return the new value.
2. Redis: Lua "set to max(current, new)" so concurrent bumps from two instances never move the value backwards.
3. If step 2 fails: try `DEL` (the next read repopulates from MongoDB), log an error, and throw so the calling admin action reports the failure. While Redis is unreachable, every epoch check already fails closed, so no stale value is accepted in the meantime.

A Redis flush therefore cannot resurrect revoked access: the next miss reads the higher MongoDB value.

### 7. Epoch check middleware

`AuthController.sessionEpochMiddleware(req, res, next)`, registered in `webapp/app.js` right after `app.use(sessionMiddleware)`:

```
if no req.session?.user?.isAuthenticated: next()
current = await getAuthEpoch(req.session.user.id)        // throws on Redis error -> 503
if (req.session.user.authEpoch || 0) < current:
    log warning 'auth.sessionEpoch' (username, session epoch, current epoch)
    SREM from index, destroy session, continue as anonymous
next()
```

- Cost: one Redis `GET` per authenticated request. No in-process cache: revocation must be immediate across instances.
- A revoked session continues as anonymous, so API routes return their normal 401 and pages their normal login redirect.
- **WebSocket:** the upgrade handler (`websocket.js`, session middleware call around line 638) and the periodic re-authentication (around lines 1219-1285) run the same check after the session middleware and reject or close on a stale epoch.

### 8. Revocation entry point

`AuthController.revokeUserAuth(userId, reason, options = {})`:

1. `bumpAuthEpoch(userId)` -> `epoch`.
2. `sessionIndexDestroyAll(userId, { exceptSessionId: options.keepSessionId })`.
3. If `options.keepSessionId`: the caller re-stamps that session with the new epoch (`req.session.user.authEpoch = epoch`).
4. Publish `controller:auth:revoke` `{ userId, epoch }`; every instance's `WebSocketController` closes that user's connections. Clients reconnect, and the upgrade check admits only still-valid sessions.
5. `LogController.logInfo(req, 'auth.revokeUserAuth', ...)` with username, reason, epoch, sessions destroyed.
6. Return `{ epoch, sessionsDestroyed }`.

W-302 inserts `HookManager.execute('onUserAuthRevoke', { username, userId, epoch, reason })` after step 4.

**Reasons and call sites:**

| Reason | Call site | Keeps current session |
|---|---|---|
| `status-inactive`, `status-suspended`, `status-terminated` | `UserController.update()` when status changes from `active` | no (it is another user's) |
| `user-deleted` | user delete | no |
| `password-change` | `UserController.changePassword()` | yes |
| `password-reset` | password-reset confirm, before `beginAuthenticatedSession()` | n/a (new session stamped with the new epoch) |
| `admin-password-set` | `UserController.update()` with `password` | no |
| `admin-revoke` | admin "revoke all sessions" (§9) | no |
| `user-signout-everywhere` | user "sign out everywhere" (§9) | optional (`keepCurrent`) |

### 9. API and UI

New endpoints, registered the same way as the existing auth/user endpoints (W-202 `POST /api/1/user/unlock` is the model):

| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /api/1/auth/sessions` | logged in | Own sessions: `[{ sidHash, createdAt, ip, userAgent, current }]` |
| `POST /api/1/auth/signout-everywhere` `{ keepCurrent }` | logged in | `revokeUserAuth(self, 'user-signout-everywhere')`; `keepCurrent` default false |
| `GET /api/1/user/sessions?username=` | admin | Same list for another user |
| `POST /api/1/user/revoke-sessions` `{ id \| username }` | admin | `revokeUserAuth(user, 'admin-revoke')` |

All follow the standard pattern: `logRequest` / `logInfo` / `logError` as `[controller].[method]`, try-catch, `CommonUtils.sendError()`, 503 on Redis errors.

Minimal UI:

- `webapp/view/user/profile.tmpl` (own profile): "Active sessions" card with the list and a "Sign out everywhere" button (with a "keep this device" checkbox).
- `webapp/view/admin/user-profile.shtml`: session count with the list, and a "Revoke all sessions" button next to the W-202 unlock control.
- Dates via `jPulse.date.formatLocalDateAndTime()`. i18n in `en.conf` and `de.conf`.

### 10. Rate limiter

```js
static async checkRateLimit(path, key, { limit, windowSeconds = 3600, failOpen = false } = {})
// -> { allowed, remaining, retryAfter, count }   retryAfter in seconds, 0 when allowed
```

- Path convention and key building are the same as `cacheCheckRateLimit()` (`component:namespace:rateLimit:category`), so existing keys keep their names.
- Atomic Lua script: `INCR`; if result is 1, `EXPIRE windowSeconds`; also `EXPIRE` when `TTL` is -1 (heals keys left without TTL by the old non-atomic code); return count and TTL.
- Redis error: `failOpen ? allowed : { allowed: false, remaining: 0, retryAfter: windowSeconds, count: 0, error: 'REDIS_UNAVAILABLE' }` and a logged error. Callers map `error` to 503 rather than 429.
- `cacheCheckRateLimit()` becomes a wrapper: calls `checkRateLimit(..., { failOpen: true })` and converts `retryAfter` to milliseconds. Marked deprecated in JSDoc and docs; external plugins (e.g. `auth-oauth`) keep working unchanged.
- Framework callers move to `checkRateLimit()`: the W-204 login limit (`controller:auth:rateLimit:login`) and the W-202 lockout counter (`LOCKOUT_RATE_PATH`). Their `Retry-After` values stay as they are exposed today (adjust the unit conversion at the call site).

### 11. Fallback removal

| Location | Today | 3.0 |
|---|---|---|
| `redis-manager.js` `initialize()` | `enabled: false` branch, "graceful fallback mode" log | removed |
| `redis-manager.js` `getClient()` | returns null when `!config.enabled` | `enabled` check removed; W-199 status logic kept |
| `redis-manager.js` `isRedisAvailable()` | `config.enabled && isAvailable` | `isAvailable` only; documented as health indicator |
| `redis-manager.js` `configureSessionStore()` | memory / MongoDB fallback | Redis only (§3) |
| `redis-manager.js` `publishBroadcast()` / `registerBroadcastCallback()` | local callbacks when Redis unavailable | publish to Redis; on error log and return false. Same-instance delivery keeps working through the existing local path |
| `redis-manager.js` `cacheLockAcquire()` / `cacheLockRelease()` | "treated as granted / success (single-instance fallback)" | acquire returns denied on Redis error (two instances must never both hold a lock); release logs and returns false. Counters renamed from `*Fallback` to `*Unavailable` in metrics |
| `redis-manager.js` cache helpers | return null/false when no client | unchanged behavior (cache miss), log text no longer says "fallback" |
| `controller/websocket.js` | `!currentRedisAvailable` local-only message paths, `redis.enabled` flag | always cluster mode; remove the single-instance branches |
| `controller/log.js` | `isRedisAvailable()` guard around debug cache | guard removed; normal error handling |
| `controller/appCluster.js`, `controller/handlebar.js`, `view/jpulse-common.js` | `redisAvailable` / `broadcastEnabled` / `appCluster.available` | kept as health indicators (reflect live status, no longer config) |
| `controller/health.js` | Redis "disabled" states | "disabled" state removed; `ok` / `error` only; 503 on error (§2) |
| `site/webapp/controller/helloWebsocket.js`, `helloClusterTodo.js` | `isRedisAvailable()` guards | guards removed; examples show the 3.0 pattern |
| bootstrap `skipRedis` | `initialize({ enabled: false })` + `MemoryStore` | injected test client (§14) |

### 12. Config migration

Framework `webapp/app.conf` `redis` section after W-301:

```js
redis: {
    mode:                       'single',   // 'single' (default), or 'cluster'
    startup: {
        timeoutSeconds:         30,         // Fail fast if Redis is not reachable within this time
        retryDelayMs:           1000        // Delay between startup connection attempts
    },
    maxOutageSeconds:           0,          // > 0: exit after this long without Redis (PM2 restarts); 0 = off
    single: { ... },                        // unchanged
    cluster: { ... },                       // unchanged
    connections: { ... }                    // unchanged
}
```

`enabled` and `fallback` are removed. The header comment changes from "Redis is required for multi-instance ..." to "Redis is required".

Migration check in bootstrap, on the merged config before `RedisManager.initialize()`, reading the site config source so the message can name the file:

| Site config has | Result |
|---|---|
| `redis.enabled: false` | Startup error: "jPulse 3.0 requires Redis. Remove `redis.enabled` from site/webapp/app.conf and configure a Redis server. See docs/installation.md#redis." Exit code 1 |
| `redis.enabled: true` | One warning: "`redis.enabled` is no longer used and is ignored; remove it." |
| `redis.fallback` (any) | One warning: "`redis.fallback` is no longer used and is ignored; remove it." |

`bin/config-registry.js` / `bin/configure.js`: no longer emit `enabled` or `fallback` into generated config templates (check `templates/` for the site `app.conf` template too).

### 13. Onboarding

- **`npx jpulse configure`:** after the "Redis Configuration" section, ping the configured host/port (single mode) or the first reachable node (cluster mode) with a 3-second timeout, using `ioredis` (already a dependency).
    - success: `✅ Redis reachable at host:port`
    - failure: warning, not abort (the user may install Redis next), with hints:
        - macOS: `brew install redis && brew services start redis`
        - Debian/Ubuntu: `sudo apt install redis-server`
        - RHEL/Rocky/Alma: `sudo dnf install redis && sudo systemctl enable --now redis`
        - Docker: `docker run -d --name redis -p 6379:6379 redis:7`
- **Startup error (§1):** the same hint block, plus the configured host/port.
- **`docs/installation.md`:** new "Redis" prerequisites section (Redis 6.2 or later recommended; the hints above; `redis-cli ping` to verify; pointer to `app.conf` `redis.single` / `redis.cluster`). Note that a Redis-protocol-compatible server such as Valkey is expected to work but is not part of the test matrix.
- **`bin/jpulse-setup.sh`:** already installs and enables Redis; no change beyond verifying the summary text.
- **`docs/deployment.md`:** Redis listed as a required service; remove "optional" wording.

### 14. Test infrastructure

**Unit tests:** `webapp/tests/helpers/redis-fake.js`, a small in-memory fake implementing only what the framework uses:

- strings: `get`, `set` (EX, NX), `setex`, `del`, `exists`, `incr`, `incrby`, `decr`, `expire`, `ttl`, `keys`/`scan` for pattern helpers
- sets: `sadd`, `srem`, `smembers`
- scripts: `eval` / `evalsha` dispatch for the framework's own scripts (rate limit, lock release, epoch max), implemented in JS and keyed by script text
- pub/sub: `publish`, `psubscribe`, `on('pmessage')` within one process
- connection: `ping`, `status: 'ready'`, `disconnect`, event emitter

Bootstrap with `skipRedis: true` calls `RedisManager.initialize(config, { clientFactory })`, which uses the fake for all seven connections; the session store is a connect-redis store over the fake. Tests that today set `RedisManager.isAvailable = false` to exercise fallback paths are rewritten to test outage behavior (D2, D3) instead.

Why not `ioredis-mock`: it is not a dependency today, and its Lua support does not cover our scripts reliably. The fake stays small because the command surface is small.

**Integration tests:** connect to the Redis from `app-test.conf`. When unreachable, skip the Redis-dependent integration suites with one clear message ("Redis not reachable at host:port, skipping ..."). `JPULSE_REQUIRE_REDIS=1` turns the skip into a failure (set in CI).

**CI:** `.github/workflows/publish.yml` adds a `services: redis: image: redis:7, ports: 6379:6379` block with a health check, and `JPULSE_REQUIRE_REDIS=1` for `npm test`.

**Manual:** `webapp/tests/manual/redis/` gains an outage checklist: stop Redis at runtime, verify 503s and health; restart, verify recovery; set `maxOutageSeconds`, verify exit.

### 15. License

- `LICENSE` parameter block for the 3.0 line: Licensed Work "jPulse Framework (https://jpulse.net), versions 3.0.0 through 3.x", Change Date `2031-01-01`, Change License unchanged (AGPL v3.0), copyright years per the release year. Exact wording confirmed by the maintainer (see Open Questions).
- Versions 1.0.0 through 2.0.x keep the LICENSE they were released with (Change Date 2030-01-01); that is stated in the docs, not in the new LICENSE file.
- `docs/license.md`: add `- 2031-01-01: v3.0.0 to v3.x` to the Change Date list in Overview, and update the "License Conversion" section and FAQ answers that name only 2030-01-01.
- `README.md` license section: same list entry.
- Framework-bundled plugin LICENSE files (e.g. `plugins/hello-world/LICENSE`) and the plugin LICENSE template referenced by `docs/creating-plugins.md`: same parameters.
- Source file headers (`@license BUSL-1.1 -- see LICENSE file`) are unchanged.

---

## i18n

New strings in `webapp/translations/en.conf` and `de.conf`:

- `controller.auth.serviceUnavailable` (503 message)
- `controller.auth.signoutEverywhere.*` (success, error)
- `controller.user.revokeSessions.*` (success, error, user not found)
- profile and admin profile labels: "Active sessions", "Sign out everywhere", "Keep this device signed in", "Revoke all sessions", column headers, confirm dialogs

Startup errors, migration warnings, and `npx jpulse configure` output stay English (console/log output for operators).

---

## Testing

**Unit:**

- `redis-manager`: startup retry loop succeeds after N failures; throws `RedisUnavailableError` after timeout; `configureSessionStore()` returns a RedisStore and throws without a client; no `enabled` branches left (`getClient()` with ready / end / ambiguous status)
- `checkRateLimit()`: allowed / denied / remaining / retryAfter in seconds; window expiry; TTL healing; fail-closed and `failOpen` on Redis error; `cacheCheckRateLimit()` wrapper keeps ms and fail-open contract
- locks: acquire denied and release false on Redis error
- auth epoch: miss repopulates from MongoDB including 0; bump order (MongoDB then Redis); max-merge under concurrent bumps; Redis failure path deletes key and throws
- session index: add with TTL, remove on logout, lazy cleanup of expired ids, destroy-all with and without kept session, `sidHash` only in output
- epoch middleware: no session, current epoch, missing epoch (0) with user epoch 0 and > 0, stale epoch destroys session, Redis error -> 503
- `revokeUserAuth()`: each reason's call site triggers it; keep-current re-stamps; broadcast published; log line
- login: session id changes on completion; `pendingWarnings` survives; index contains the new id; `authEpoch` stamped
- config migration: `enabled: false` aborts with message; `enabled: true` and `fallback` warn once
- W-204 and W-202 tests updated from fail-open to fail-closed expectations
- API endpoints: auth, admin-only, validation, 503 mapping

**Integration (real Redis):**

- startup against real Redis; session survives app restart
- two app instances on one Redis: revoke on instance A rejects the session on instance B on its next request; WebSocket on B is closed
- Redis flush: revoked session stays revoked (MongoDB floor)
- rate limiter atomicity under concurrent requests

**Manual:** outage checklist (§14), W-205 waiting-tab login with session regeneration, upgrade from a 2.0.32 site with Redis (sessions survive) and from one with memory fallback (one re-login, clear startup message).

---

## Implementation Plan

1. **Test fake and bootstrap injection** (§14): land the fake and `clientFactory` first so every later step has tests.
2. **Startup, config migration, fallback removal** (§1, §11, §12): `RedisManager`, bootstrap, `app.conf`, websocket, log, health, examples.
3. **Session store and outage handling** (§2, §3): Redis-only store, error handler 503, `maxOutageSeconds`, remove `connect-mongo`.
4. **Rate limiter** (§10): new helper, wrapper, migrate W-204 and W-202 call sites.
5. **Session regeneration and index** (§4, §5).
6. **Auth epoch, middleware, revocation** (§6, §7, §8), including WebSocket.
7. **API and UI** (§9), i18n.
8. **Onboarding and CI** (§13, §14).
9. **License and docs** (§15, Deliverables).

---

## Deliverables

- `webapp/utils/redis-manager.js`:
    - startup retry and `RedisUnavailableError`; `clientFactory` injection; `enabled` branches removed
    - `configureSessionStore()` Redis only
    - `checkRateLimit()`; `cacheCheckRateLimit()` as deprecated wrapper
    - session index helpers; epoch Lua script
    - lock fail-closed; metrics counter names
    - `maxOutageSeconds` timer
- `webapp/utils/bootstrap.js`: config migration check, fail-fast exit, test client injection, no `MemoryStore`
- `webapp/app.js`: epoch middleware after session middleware; Redis error -> 503 in the error handler
- `webapp/app.conf`: `redis` section per §12
- `webapp/controller/auth.js`:
    - session regeneration, `authEpoch` stamping, index add/remove
    - `getAuthEpoch()`, `bumpAuthEpoch()`, `sessionEpochMiddleware()`, `revokeUserAuth()`
    - `apiSessions` / `signoutEverywhere` endpoints
    - login rate limit and lockout counter on `checkRateLimit()`, fail closed
- `webapp/controller/user.js`: revocation on status change, delete, password change, password reset confirm, admin password set; admin sessions list and revoke endpoints
- `webapp/model/user.js`: `security.authEpoch` schema field, excluded from logs/diffs
- `webapp/controller/websocket.js`: single-instance branches removed; epoch check on upgrade and re-check; `controller:auth:revoke` handler
- `webapp/controller/health.js`, `log.js`, `appCluster.js`, `handlebar.js`: per §11
- `webapp/routes.js`: new endpoints (if not auto-discovered)
- `webapp/view/user/profile.tmpl` and `webapp/view/admin/user-profile.shtml`: sessions card and buttons
- `webapp/translations/en.conf`, `de.conf`: §i18n strings
- `site/webapp/controller/helloWebsocket.js`, `helloClusterTodo.js`: guards removed
- `bin/configure.js`, `bin/config-registry.js`: Redis ping and hints; no `enabled` / `fallback` in generated config
- `package.json`: remove `connect-mongo`
- `.github/workflows/publish.yml`: Redis service, `JPULSE_REQUIRE_REDIS=1`
- `webapp/tests/helpers/redis-fake.js` (new); unit and integration tests per Testing; `webapp/tests/manual/redis/` outage checklist
- `LICENSE`, bundled plugin LICENSE files, plugin LICENSE template: §15
- docs:
    - `docs/installation.md`: Redis prerequisites section
    - `docs/deployment.md`: Redis required; 503/health troubleshooting
    - `docs/application-cluster.md`, `docs/cache-infrastructure.md`: remove fallback-mode descriptions; `checkRateLimit()`; lock behavior
    - `docs/security-and-auth.md`: session regeneration, auth epoch and revocation, sign out everywhere, fail-closed rate limits and lockout
    - `docs/api-reference.md`: new endpoints; `checkRateLimit()`; deprecation of `cacheCheckRateLimit()`
    - `docs/site-administration.md`: revoke sessions in the user profile
    - `docs/license.md`, `README.md`: §15
    - `docs/CHANGELOG.md`: v3.0.0 entry with a "Migrating from 2.x" section (Redis required, removed keys, one re-login for fallback-mode sites, optional drop of the MongoDB `sessions` collection, fail-closed behavior)
    - release highlights in `README.md` and `docs/README.md`
- `docs/dev/work-items.md`: W-301 entry text

---

## Technical Debt

### TD-01 — Per-session revoke

"Sign out this device" from the session list, by `sidHash`. Needs a reverse lookup from hash to session id within the user's index (cheap: iterate the set). Left out to keep the first release's surface small.

### TD-02 — Session management page

A dedicated page with last-seen time, location hints, and per-session actions. Last-seen needs a write per request or a touch interval; not worth it until asked for.

### TD-03 — Epoch bump on role reduction

Session roles are copied at login, so removing a role from a user takes effect only at their next login. Bumping the epoch when an admin removes a role would close that gap. Existing behavior, not introduced by W-301.

### TD-04 — Sliding-window rate limiter

`checkRateLimit()` is fixed window (bursts of up to 2x at the window edge). A sliding-log or sliding-counter variant can be added behind an option if a caller needs it.

### TD-05 — Redis Sentinel

`mode: 'sentinel'` for high availability without a full cluster. ioredis supports it; needs config and docs.

### TD-06 — Remove `cacheCheckRateLimit()`

Deprecated in 3.0; remove in a later major once known plugins have moved to `checkRateLimit()`.

---

## Open Questions

1. **Automatic lockout and the epoch** (D9): the W-302 text lists "lock" as a bump trigger. This design does not bump on the automatic W-202 lockout, because the lockout is triggered by failed attempts that may come from an attacker; bumping would let an attacker sign the legitimate user out everywhere by typing wrong passwords. An existing session also proves nothing about the attacker. Confirm, or bump only on an explicit admin action (there is no admin "lock" today, only unlock).
2. **License wording** (§15): confirm "versions 3.0.0 through 3.x" and the copyright years for the 3.0 LICENSE, and whether bundled plugin LICENSE files move to the same parameters.
3. **`keepCurrent` default** for "sign out everywhere": false (everywhere includes this device) as designed, or true?
4. **Defaults:** `startup.timeoutSeconds: 30`, `startup.retryDelayMs: 1000`, `maxOutageSeconds: 0`. Confirm.

---

## Resolved Questions

Resolved in discussion on 2026-12-19:

1. **Failure behavior:** fail fast at startup; reconnect at runtime with 503s and health 503; optional exit after a long outage; security decisions fail closed.
2. **Sessions:** Redis only, `sess:` prefix kept, `connect-mongo` removed.
3. **Tests:** in-repo fake for unit tests, real Redis for integration tests and CI.
4. **Config migration:** `enabled: false` is an error; `enabled: true` and `fallback` warn and are ignored.
5. **Onboarding:** configure-time ping with hints, install docs, startup hints.
6. **Identity key:** user id, not username.
7. **Epoch check:** separate middleware; `isAuthenticated()` stays synchronous.
8. **Session fixation fix:** included (regenerate at login).
9. **Rate limiter:** new atomic helper with seconds, legacy wrapper kept.
10. **W-202 under 3.0:** login is refused (503) while Redis is down instead of proceeding without the lockout check.
11. **License:** new parameters ship with W-301, v3.0.0.
12. **Design doc:** written as a separate document (this file) rather than only in the work item.
