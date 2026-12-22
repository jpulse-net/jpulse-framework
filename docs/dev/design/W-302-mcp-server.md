# W-302, W-303, W-304: ai: MCP server for external AI clients

## Status

Design, pending review (2026-12-19, written after two rounds of discussion; updated 2026-12-19 to align with the W-301 design, `W-301-redis-mandatory.md`; extended 2026-12-19 with MCP client readiness, D21 and §12). Planning target: jPulse v3.1.x, after W-301 (mandatory Redis, v3.0.0) and W-300 (icon library). Version numbers are set by the maintainer. No implementation code yet.

The work is split into three work items, one package release each (framework and plugins have independent version numbers; every plugin starts at 1.0.0):

| Item | Package release | Content |
|---|---|---|
| **W-302** | framework v3.1.x, plus an `ai-core` minor | Framework helpers for sessionless principals and revocation; `ai-core` MCP entry points, opt-in tool policy, MCP usage recording and cap |
| **W-303** | `@jpulse-net/plugin-ai-mcp-server` **1.0.0** | Streamable HTTP transport (2026-07-28 plus stateless legacy), jPulse access tokens, admin exposure and token pages, audit log, rate limits, protected resource metadata |
| **W-304** | `@jpulse-net/plugin-auth-oauth` minor (1.1.0); `ai-mcp-server` unchanged at 1.0.0 | External authorization server: JWT access-token verifier registered by `auth-oauth` on a verifier hook already defined by W-303 |

W-304 touches only `auth-oauth`: the verifier hook ships in W-303, and the metadata's `authorization_servers` is computed at runtime from providers with MCP access enabled, so no `ai-mcp-server` release is needed. `auth-oauth` does **not** declare a dependency on `ai-mcp-server`: it must keep working standalone as pure SSO. The verifier handler registers only when the `onAiMcpTokenVerify` hook exists; registration against a not-yet-defined hook is recorded and retro-validated (W-209), so load order does not matter.

W-301 got a short list of requirements from this design (see **Requirements for W-301**). They are now designed in `W-301-redis-mandatory.md`, and this document uses the W-301 names and keys.

## Objective

Let an external MCP client (Cursor, Claude Desktop, Claude Code, any Model Context Protocol client) call a running jPulse site's server-host AI tools. Each call runs as a real jPulse user, under the same authorization that user has in the web UI. The MCP server is a second transport in front of the existing `ai-core` tools layer (W-223 §5.2, §15.1). It adds no second tool model.

The external client brings its own model, so no provider, turn loop, thread, or system prompt of `ai-core` is involved. Only the tools layer is: registry, scope resolution, the four gates, execution, and the result envelope.

**Design principle:** an MCP client never gets more than its user gets in the web UI, and usually less. Every narrowing (admin exposure list, token access level, token scope pin, token tool list) can only remove tools.

---

## Scope

**In scope:**

| Feature | Item |
|---|---|
| `AuthController` helper to load an active user's principal without a session | W-302 |
| Revocation hook fired from W-301's `AuthController.revokeUserAuth()` when a user's auth epoch is bumped (epoch itself is W-301) | W-302 |
| `ai-core`: `AiCore.mcp.listTools()` / `AiCore.mcp.callTool()` facade over resolve + execute | W-302 |
| `ai-core`: allow-list tool policy (`allowedToolNames`) in addition to the agent's deny-list policy | W-302 |
| `ai-core`: MCP usage recorded on the per-user day rows (`provider: 'mcp'`), provider filter on usage sums | W-302 |
| `ai-core`: external-content marking on descriptors and envelopes, prompt-assembly warning (D21) | W-302 |
| `ai-core`: `AI_UPSTREAM_UNAVAILABLE` envelope code; MCP client readiness test (§12) | W-302 |
| `ai-mcp-server` plugin, `@jpulse-net/plugin-ai-mcp-server`, depends on `ai-core` | W-303 |
| Streamable HTTP, POST only, stateless, JSON responses | W-303 |
| Protocol 2026-07-28, plus stateless support for 2025-11-25 and 2025-06-18 clients | W-303 |
| Site-level endpoint and scope-bound endpoints (scope in URL) | W-303 |
| jPulse access tokens: hashed, expiring, revocable, narrowable | W-303 |
| Token verifier hook `onAiMcpTokenVerify` with the jPulse token verifier as default | W-303 |
| Protected Resource Metadata (RFC 9728) and `WWW-Authenticate` challenges | W-303 |
| Admin opt-in exposure list; user token page; admin token page | W-303 |
| Audit log line per tool call; per-token rate limit; per-user MCP tool-call cap | W-303 |
| JWT verifier for access tokens from Okta, Entra ID, Keycloak, and other OIDC providers configured in `auth-oauth` | W-304 |
| Tests and user documentation | all |

**Out of scope** (see `## Technical Debt`):

- jPulse acting as an OAuth 2.1 authorization server
- per-call scope arguments (one MCP session spanning several scopes)
- MCP resources, prompts, subscriptions, and SSE progress streams
- proposal inbox (an MCP client proposes, a user applies in the web UI)
- access tokens for the REST API (`/api/1/*` outside MCP)
- protocol 2025-03-26 and the deprecated 2024-11-05 HTTP+SSE transport

---

## Related Work Items

- **W-223** (`ai-core` 1.0.x): tools layer independence (§5.2), actor context (§6.2), on-behalf-of (§6.3), tool descriptor and hosts (§7.1, §7.2), four gates (§7.5), quota dimensions and subject (§10), MCP readiness (§15.1). The design here consumes these and changes none of them incompatibly
- **W-258**: AI usage redesign. Per-user day rows; caps `maxUserRequestsPerDay`, `maxUserTokensPerDay`, `maxUserCostPerMonth`
- **W-301** (v3.0.0): Redis mandatory. Gets the session and revocation requirements below; design in `W-301-redis-mandatory.md` (session index, auth epoch, `revokeUserAuth()`, `checkRateLimit()`, fail-closed security checks)
- **W-202**: account lockout. Shares the Redis rate limiter with this design. The automatic lockout does not bump the auth epoch (W-301 D9)
- **W-197**: `auth-oauth` plugin. Supplies identity-provider configuration, the `oauth.<providerId>.sub` user link, and `openid-client` / `jose` for W-304
- **W-108**, **W-214**: plugin controllers with `static routes`, including `auth: 'none'` routes
- **W-221**: plugin bundle and npm-package dependency install (`dependencies.plugins.<name>.npmPackage`)

---

## Decisions

| # | Topic | Decision |
|---|---|---|
| D1 | Packaging | New plugin `ai-mcp-server`, separate npm package `@jpulse-net/plugin-ai-mcp-server`, `dependencies.plugins: { 'ai-core': { version: '>=…', npmPackage: '@jpulse-net/plugin-ai-core' } }`, `autoEnable: false`. Not part of the `ai-core` bundle: a site that wants the in-product agent does not automatically get an external attack surface. Framework and `ai-core` gain only what a clean plugin needs (W-302). |
| D2 | Transport | Streamable HTTP only. Every JSON-RPC message is its own POST. The server always answers with `Content-Type: application/json`, which the spec permits and every client must support. No SSE in the first release (TD-05). No stdio: the server is remote. |
| D3 | Protocol versions | 2026-07-28 is primary. 2025-11-25 and 2025-06-18 clients are served statelessly: `initialize` is answered with version negotiation, no `Mcp-Session-Id` is ever minted, GET and DELETE return 405. 2025-03-26 (JSON-RPC batches, older auth model) and 2024-11-05 HTTP+SSE are not supported (TD-08). |
| D4 | Endpoints | `POST /api/1/mcp` (site level) and `POST /api/1/mcp/:scopeType/:scopeId` (scope bound). Metadata at `GET /.well-known/oauth-protected-resource/api/1/mcp` and the same with the scope suffix. All routes are `auth: 'none'` static routes; the plugin authenticates the bearer token itself. |
| D5 | Scope mapping | Scope is in the URL. A scope-bound endpoint resolves tools exactly as a web turn with that `scopeType` / `scopeId` does, so `onAiToolRegister` and `onAiScopeResolve` work unchanged. The site-level endpoint uses an empty scope and offers only tools whose `requires` is `null` or is granted for the empty scope. One client configuration entry per scope; cross-scope sessions are TD-02. |
| D6 | Identity | Every MCP actor is an existing, active jPulse user. No anonymous access, no account creation over MCP. A bot is a user account with a role (W-223 §6.1). Locked, suspended, and terminated users are refused on every call. |
| D7 | Authentication | Bearer tokens only, in the `Authorization` header. Session cookies are ignored on MCP routes, so a browser cannot be tricked into calling them with the user's session. Tokens are verified by the hook `onAiMcpTokenVerify` (executeFirst). W-303 ships the jPulse token verifier; W-304 adds the JWT verifier in `auth-oauth`. |
| D8 | jPulse tokens | Plugin-owned collection `aiMcpTokens`. Secret format `jpmcp_` + 43 base64url characters (32 random bytes). Only a SHA-256 hash is stored. Shown once at creation. Expiry is required. Narrowing fields: access level, scope pin, tool list. |
| D9 | Audience | A token is valid only on this site's MCP routes. The protected resource identifier is the site's MCP base URL (`<baseUrl>/api/1/mcp`); scope-bound endpoints accept tokens for that base. Tokens are never accepted on other routes and never handed to tools: a tool sees the actor, not the credential (no token passthrough). |
| D10 | Tool exposure | Admin opt-in. A newly enabled plugin exposes no tools. The admin picks tools from the registered server-host tools whose `exposeToMcp !== false`. A tool registered later stays unexposed until picked: this is deliberately the inverse of the agent's reviewed-tools seeding (W-223 §7.5), because the audience is external. The agent's own `disabledTools` still applies: a tool disabled for the agent is not exposed either. |
| D11 | Access level | A token is `read` or `write`. A `read` token withholds every tool with `mutates: true` or whose `requires` ends in `:write`, regardless of the user's own capabilities. Default for new tokens: `read`. |
| D12 | Writes | Writes over MCP are server-host tools with `mutates: true`, gated by `scope:write` (or the site's own write capability). Propose tools are client-host and never exposed; a proposal inbox is TD-04. |
| D13 | Quota | Piggybacks on `ai-core` usage. Each MCP tool call settles on the user's day row with `provider: 'mcp'`, `toolCalls: 1`, and zero requests, tokens, and cost, so the existing admin usage page shows MCP traffic. A separate cap `maxUserMcpToolCallsPerDay` (default 1000) counts only `provider: 'mcp'` rows. MCP calls do not count against the request, token, or cost caps. The subject is the token's user, which may be a service account. |
| D14 | Rate limit | Per token, through W-301's `RedisManager.checkRateLimit('plugin:aiMcpServer:rateLimit:token', tokenId, { limit, windowSeconds: 60 })`, default 60 calls per minute; 429 with `Retry-After` (W-301 returns `retryAfter` in seconds) when exceeded. Fails closed: Redis unavailable gives 503 (W-301 D3). |
| D15 | Per-call budgets | Each call gets a fresh `createBudgetState()`. Per-turn budgets and argument dedupe have no meaning without a turn; quota and rate limit are the real bounds. |
| D16 | Audit | One log line per `tools/call`, success or failure: tool, scope, outcome code, duration, token id prefix, `origin=mcp`, and `onBehalfOf` when set. Argument keys are logged, never argument values. The token record keeps `lastUsedAt` and `lastUsedIp`. |
| D17 | On-behalf-of | Only an admin can create a token with `onBehalfOf`, for a service account. It is fixed at creation and never taken from the client. Authorization stays the service account's; `onBehalfOf` is for the audit trail (W-223 §6.3). |
| D18 | Origin | If an `Origin` header is present and not in the plugin's `allowedOrigins` list (empty by default), the request is refused with 403, as the transport spec requires. Native clients send no `Origin`. |
| D19 | Results | The `ai-core` envelope maps to MCP: `ok` becomes `content: [{ type: 'text', text: <JSON of data> }]` plus `structuredContent: data` on versions that have it; `media` becomes image content blocks; a failed envelope becomes `isError: true` with `error` and `hint` as text. A tool the actor is not offered is reported as an unknown tool, never as "forbidden", so the list of hidden tools is not disclosed. |
| D20 | Who may create tokens | Users whose roles intersect the plugin setting `tokenRoles` (default `['admin']`) and the AI `allowedRoles`. An admin widens this deliberately. |
| D21 | External content marking | Tools that return content from outside the site's trust boundary declare `external: true`, optionally with `externalSource` (the configured server name, the fetched host, or similar provenance). The flag is inherited into the result envelope at execution, and prompt assembly wraps such results with a "data, never instructions" warning naming the source. **Boolean plus provenance, not a numeric trust score**: the correct model guidance is categorical (you never "somewhat follow instructions"), a score has no consumer (code would re-implement thresholds, models do not calibrate to numbers), and channel trust — which server may act at all — is a different dimension already handled by the gates. Content is untrusted even from a trusted channel: a company ERP can return a user-entered field containing hostile text. Applies to any external-content tool (a URL fetcher, a future MCP client plugin), not only to MCP. |

---

## Spec Review Notes

Points found while checking the design against the MCP specification and the code. Kept here as rationale.

1. **The current MCP revision has no sessions.** 2026-07-28 removed the `initialize` handshake, `Mcp-Session-Id`, the GET stream, and server-initiated requests. Every POST carries `MCP-Protocol-Version`, `Mcp-Method`, and `Mcp-Name` headers mirroring the body. So the MCP server stores no protocol state at all. What it needs from Redis is revocation and rate limiting, not sessions.
2. **Legacy clients can be served statelessly.** In 2025-06-18 and 2025-11-25 a server *may* assign a session ID; not assigning one is compliant. GET may be answered with 405 when no server stream is offered. The only legacy-only work is answering `initialize` and accepting `notifications/initialized`. We never send sampling or elicitation requests, so the biggest change in 2026-07-28 costs nothing.
3. **Without legacy support, older clients fail outright.** A 2026-aware client can fall back to an older server, but an older client cannot talk to a 2026-only server. Which major clients support 2026-07-28 is not known at the time of writing and must be checked at implementation.
4. **Authorization is optional in the spec, but HTTP servers should follow it.** When implemented, the server is an OAuth 2.1 resource server and MUST publish Protected Resource Metadata. A static bearer token is not forbidden; it just skips discovery. Clients that only support the OAuth discovery flow cannot use jPulse tokens; W-304 covers them for sites with an external authorization server.
5. **Capability gating at list time needs a scope.** `resolveTools()` runs `authorizeTool()` against one scope resolved up front. With the scope in the URL (D5) this works unchanged: the list is resolved for the URL's scope, which is exactly what a web turn does.
6. **BubbleMap's hooks are scope driven.** Its `onAiToolRegister` and `onAiScopeResolve` return nothing unless the actor has a readable map scope, and its `reqFromActor` builds a request from the actor's username and roles. A real jPulse user (D6) in a scope-bound URL (D5) therefore works with no BubbleMap change to the access checks.
7. **View-centric sites expose little by default.** In BubbleMap all map-reading tools (`get_tree`, `find_bubbles`, `get_bubble`, `get_sheet`, `map_outline`, `evaluate_formula`, `get_synapses`, `export_tree`) and all `propose_*` tools are client-host. The server-host tools are `get_docs`, `get_linked_map`, `list_maps`, `get_image_meta`, `get_image`, `get_file_text`. `onAiToolRegister` already receives `actor.origin`, so a site can register MCP-only server-host variants without any framework change (see **Site guidance**).
8. **`toolCalls` is already a dimension.** `ai-core`'s `quota.js` reads `toolCalls`, and settle writes it on rows keyed by day, username, provider, model, and scope. A `toolCalls` cap over all rows would also count the agent's own calls, which are already bounded by rounds per turn, hence the MCP-only cap (D13).
9. **The agent policy is a deny list.** `isToolEnabled(name, policy)` works from `disabledToolNames` and `reviewedToolNames`. Opt-in exposure needs an allow list (`allowedToolNames`), an additive policy field.
10. **No bearer infrastructure exists.** The framework has no API tokens and no per-user session index; sessions live in connect-redis with memory or MongoDB as fallback. Hence the W-301 requirements. W-301 removes the fallbacks and adds the session index and the auth epoch.
11. **`auth: 'none'` routes exist, and the router is mounted at `/`.** A plugin `static routes` entry can serve `/api/1/mcp` and `/.well-known/oauth-protected-resource/...` ahead of the view routes.
12. **The shipped nginx template buffers and times out `/api/` at 30 s.** JSON-only responses (D2) are unaffected by buffering; tool timeouts (default 10 s) stay under the proxy timeout. SSE (TD-05) would need `X-Accel-Buffering: no` and a dedicated location.
13. **`auth-oauth` already has the verifier's parts.** It depends on `openid-client`, which brings `jose` (JWKS fetching and JWT verification). Its provider records hold issuer and discovery URLs, and users are linked by `oauth.<providerId>.sub`.

---

## Technical Design

### 1. Request flow

```
MCP client
   │  POST /api/1/mcp/map/6612…   Authorization: Bearer jpmcp_…
   ▼
ai-mcp-server controller (static route, auth: 'none')
   1. Origin check (D18)
   2. Protocol version from header/body; legacy initialize handling (D3)
   3. Token verify: onAiMcpTokenVerify → { userId, username, tokenId, access, scopePin, tools, onBehalfOf, authEpoch }
   4. Principal: AuthController.getActivePrincipal(userId); auth epoch check against AuthController.getAuthEpoch(userId) (W-301)
   5. Scope pin check; per-token rate limit
   6. Dispatch JSON-RPC method
        tools/list → AiCore.mcp.listTools(actor, narrowing)
        tools/call → MCP cap check → AiCore.mcp.callTool(actor, name, args, narrowing)
                     → settle usage → audit log line
   7. Map envelope to MCP result (D19)
```

`actor` is `normalizeActor({ username, roles, origin: 'mcp', scopeType, scopeId, onBehalfOf, req })`. `req` is the Express request of the POST, kept for the minority of tools that read request state (IP, headers); it carries no session user.

### 2. Endpoints

| Method | Path | Answer |
|---|---|---|
| POST | `/api/1/mcp` | JSON-RPC, site-level scope (`scopeType: ''`, `scopeId: ''`) |
| POST | `/api/1/mcp/:scopeType/:scopeId` | JSON-RPC, scope bound |
| GET, DELETE | both of the above | 405 Method Not Allowed |
| GET | `/.well-known/oauth-protected-resource/api/1/mcp` | Protected Resource Metadata |
| GET | `/.well-known/oauth-protected-resource/api/1/mcp/:scopeType/:scopeId` | Same document |

`scopeType` must match `^[a-z][a-z0-9-]{0,31}$` and `scopeId` `^[A-Za-z0-9._-]{1,128}$`; anything else is a 404 before authentication.

The MCP base URL is `appConfig` site base URL + `/api/1/mcp`. The plugin refuses to start serving (and says so on its config page) when the site base URL is not configured, because audience and metadata depend on it.

### 3. JSON-RPC methods

| Method | First release | Notes |
|---|---|---|
| `tools/list` | ✅ | Tools for the actor, scope, and narrowing; no pagination needed at expected sizes, a cursor is accepted and ignored |
| `tools/call` | ✅ | See §6 |
| `ping` | ✅ | Empty result |
| `initialize` | ✅ legacy only | Negotiates the highest common version, advertises `tools` capability only, no session ID |
| `notifications/initialized` | ✅ legacy only | 202, no body |
| 2026-07-28 discovery method | ✅ | Advertises the same server info and `tools` capability; exact method name and result shape taken from the spec at implementation |
| `resources/*`, `prompts/*`, `subscriptions/listen` | ❌ | Not advertised; `Method not found` (TD-03, TD-05, TD-09) |

Server info: name `jpulse-<site name slug>`, version = plugin version, `instructions` = a short admin-editable text (plugin setting `serverInstructions`, default empty) so a site can tell the client's model what the tools are for.

**Implementation choice, open:** the official MCP TypeScript SDK versus a small in-house dispatcher. Use the SDK if, at implementation time, it supports stateless 2026-07-28 *and* the two legacy revisions without forcing sessions; otherwise write the dispatcher (the method surface above is small). See **Open Questions**.

### 4. Tool listing

`AiCore.mcp.listTools(actor, narrowing)` (W-302) returns the public descriptors after, in order:

1. `resolveTools(actor, { policy })` with `origin: 'mcp'`, which already drops client-host tools and `exposeToMcp === false` (resolve.js), runs capability and policy gates for the URL's scope, and drops impure or missing modules
2. the policy passed in combines the agent's `disabledToolNames` with the plugin's `allowedToolNames` (D10); both must pass
3. token narrowing: access level (D11), token tool list

The AI master switch and AI `allowedRoles` apply: if AI is off, or the user is not in an allowed role, the list is empty and `tools/call` refuses with an unknown-tool error.

Descriptor mapping:

| `ai-core` descriptor | MCP tool |
|---|---|
| `name` | `name` |
| `description` | `description` |
| `schema` | `inputSchema` |
| `mutates` | `annotations.readOnlyHint = !mutates`, `annotations.destructiveHint = mutates` |
| `group`, `module`, `budget`, `owner`, `timeoutMs` | not exposed |

The list is resolved on every `tools/list`, because permissions can change between calls (W-223 §7.5). No caching across requests in the first release.

### 5. Scope

- **Scope-bound URL:** the actor carries the URL's `scopeType` and `scopeId`; `onAiScopeResolve` resolves label and capabilities; `onAiToolRegister` sees the same actor. This is the web turn's path, unchanged.
- **Site-level URL:** empty scope. `onAiScopeResolve` handlers that ignore unknown scope types leave the default (`canRead: false`, `canWrite: false`), so only tools with `requires: null` are offered. A site that wants site-level tools registers them for `scopeType: ''` (for example BubbleMap's `list_maps`, which already has `requires: null`).
- **Token scope pin:** a token may be pinned to one `scopeType` / `scopeId`. A pinned token is refused (403) on the site-level URL and on any other scope.

A client configured for two maps has two MCP server entries. That is the accepted cost of D5; TD-02 records the per-call alternative.

### 6. Tool call

`AiCore.mcp.callTool(actor, name, args, narrowing)` (W-302):

1. recomputes the offered list exactly as §4 and refuses a name not on it with an unknown-tool error (never "forbidden", D19)
2. validates `args` is an object (schema validation stays the tool's job, as in the agent)
3. runs `executeTool({ name, args, actor, scope, policy, budgetState: createBudgetState(), settings, sizeCap })`, with the same four gates as the agent
4. returns the envelope

Around it, the plugin:

- checks the MCP cap before the call (D13); over cap returns `isError: true` with `code: AI_QUOTA_EXCEEDED` and a message the client's model can relay
- settles usage after the call, whether the tool succeeded or failed, but not when the call was refused before execution
- writes the audit line (§9)
- maps the envelope (D19); `stall` has no MCP meaning and is dropped

Cancellation: on Streamable HTTP the client cancels by closing the response. The plugin stops waiting and writes nothing; the tool itself runs to completion or timeout, because the tools layer has no cancel signal (TD-11).

### 7. Authentication and tokens

**Verifier hook** (defined by `ai-mcp-server` through `static hookDefinitions`):

| Hook | Mode | onError | Purpose |
|---|---|---|---|
| `onAiMcpTokenVerify` | executeFirst | abort | Given `{ token, resource, req }`, return `{ userId, username, tokenId, access, scopePin, tools, onBehalfOf, authEpoch, expiresAt, source }` or leave the result unset. First handler that recognizes the token wins. |

`userId` identifies the principal; `username` is informational (usernames are editable, W-301 D5). `authEpoch` is set by the jPulse verifier. External JWT verifiers (W-304) leave it unset; such tokens rely on their short lifetime and the per-call active-user check, not on the epoch.

The plugin registers its own jPulse verifier at a late priority, so W-304's JWT verifier (or a site's own) runs first and only claims tokens it recognizes. A jPulse token is recognized by its `jpmcp_` prefix; a JWT verifier claims only well-formed JWTs whose issuer it knows.

**Token record** (`aiMcpTokens`):

```js
{
    _id:         ObjectId,
    tokenHash:   'sha256 hex',          // unique index
    prefix:      'jpmcp_Ab3x',          // first 10 chars, for display and logs
    userId:      ObjectId,              // owner and subject; index
    username:    'jdoe',                // owner username at creation, for display and logs
    authEpoch:   3,                     // owner's auth epoch at creation (W-301)
    label:       'Cursor on laptop',
    access:      'read',                // 'read' | 'write'
    scopePin:    null,                  // or { scopeType: 'map', scopeId: '6612…' }
    tools:       null,                  // or ['get_docs', 'list_maps']
    onBehalfOf:  null,                  // admin-created service tokens only (D17)
    createdBy:   'jdoe',                // differs from username for admin-created tokens
    createdAt:   Date,
    expiresAt:   Date,                  // required
    lastUsedAt:  Date | null,
    lastUsedIp:  '',
    revokedAt:   Date | null,
    revokedBy:   ''
}
```

- Expiry is required. Plugin settings `tokenDefaultDays` (30) and `tokenMaxDays` (365).
- The secret is generated with `crypto.randomBytes(32)`, shown once in the create response, never logged, never retrievable.
- SHA-256 is enough for hashing because the secret has 256 bits of entropy; a slow hash buys nothing here.
- The `jpmcp_` prefix lets secret scanners and log redaction find leaked tokens.
- Creating a token requires a session login no older than the plugin setting `tokenCreateMaxAuthAgeMinutes` (default 15); otherwise the user is sent to log in again. MFA, LDAP, and SSO logins all qualify, since they produce the same session.
- On create, `authEpoch` is stamped from `AuthController.getAuthEpoch(userId)` of the token's owner (the service account for admin-created service tokens).

**Verification of a jPulse token, per request:**

1. hash the presented token; look up Redis key `aimcp:token:<hash>` (TTL 60 s), falling back to MongoDB
2. refuse if missing, revoked, or expired
3. load the principal with `AuthController.getActivePrincipal(userId)` (W-302): refuses users who are not active, returns current username and roles
4. refuse (as revoked) when `token.authEpoch < AuthController.getAuthEpoch(userId)` (W-301 §6). This is the backstop that makes revocation complete even if the `onUserAuthRevoke` handler did not run or failed; the same rule W-301 applies to sessions
5. Redis unavailable at any step: 503, never a fallback to MongoDB-only verification (W-301 D3)

Revoking a token deletes its Redis key, so revocation is effective cluster-wide immediately (Redis is shared after W-301).

**Revocation sources:**

- the user revokes a token on the token page
- an admin revokes any token on the admin page
- a user's auth epoch is bumped by W-301's `revokeUserAuth()`: the plugin's `onUserAuthRevoke` handler (W-302 hook) marks every token of that user revoked. W-301 reasons: `status-inactive`, `status-suspended`, `status-terminated`, `user-deleted`, `password-change`, `password-reset`, `admin-password-set`, `admin-revoke`, `user-signout-everywhere`. The automatic W-202 lockout is not a reason (W-301 D9)

**Challenges:**

- no token or unrecognized token: 401 with `WWW-Authenticate: Bearer resource_metadata="<baseUrl>/.well-known/oauth-protected-resource/api/1/mcp"`
- expired or revoked token: 401 with `error="invalid_token"`
- token valid but not allowed here (scope pin): 403 with `error="insufficient_scope"`
- rate limited: 429 with `Retry-After`
- Redis unavailable: 503 (W-301 fail closed)

**Protected Resource Metadata** (W-303):

```json
{
    "resource": "https://example.com/api/1/mcp",
    "authorization_servers": [],
    "bearer_methods_supported": ["header"],
    "resource_name": "Example Site",
    "resource_documentation": "https://example.com/jpulse-docs/installed-plugins/ai-mcp-server/README"
}
```

`authorization_servers` is empty in W-303 (only jPulse tokens) and filled by W-304 with the issuers of `auth-oauth` providers that have MCP access enabled.

### 8. External authorization server (W-304)

`auth-oauth` registers a handler on `onAiMcpTokenVerify` when `ai-mcp-server` is active. Per provider, a new section in the provider config:

| Setting | Meaning |
|---|---|
| `mcpEnabled` | Accept access tokens from this provider on MCP routes (default off) |
| `mcpAudience` | Expected `aud`; default the site's MCP base URL |
| `mcpReadScope`, `mcpWriteScope` | OAuth scope values mapped to access `read` / `write` (defaults `mcp:read`, `mcp:write`) |
| `mcpAlgorithms` | Accepted signing algorithms (default `RS256`, `ES256`) |

Verification: parse as JWT; match `iss` to a provider with `mcpEnabled`; verify the signature against the provider's `jwks_uri` from discovery (`jose` remote JWKS, cached); check `aud`, `exp`, `nbf`, and `alg`; derive access from the `scope` claim (no matching scope means refuse); map `sub` to a user through `oauth.<providerId>.sub`, or by verified email when the provider's linking strategy is `link-by-email`. Never `jit-create` over MCP (D6). OIDC ID tokens are refused: their audience is the login client, not the MCP resource.

Client registration with the identity provider is pre-registration by the site admin (an API or app registration whose audience is the MCP base URL). W-304's documentation covers Okta, Entra ID, and Keycloak. Client ID Metadata Documents and Dynamic Client Registration are the identity provider's business, not jPulse's.

### 9. Audit log

One line per `tools/call`, through `LogController`, with the POST's `req` so IP and request id are recorded:

- success: `logInfo(req, 'aiMcpServer.toolCall', 'success: tool=get_docs scope=map:6612… user=jdoe token=jpmcp_Ab3x access=read ms=42 code=ok argKeys=topic')`
- tool failure or refusal: `logError(req, 'aiMcpServer.toolCall', 'error: tool=… code=AI_CAPABILITY_DENIED …')`
- authentication failure: `logWarning(req, 'aiMcpServer.auth', 'invalid token prefix=jpmcp_Ab3x reason=revoked')`; unrecognized secrets are never logged, not even their prefix if they lack `jpmcp_`

`onBehalfOfLogSuffix(actor)` from `actor.js` is appended to every line, so `onBehalfOf` is never left to a call site (W-223 §6.3). `tools/list` is logged at debug level only.

### 10. Admin and user surfaces

- **Plugin config (Admin → Plugins → ai-mcp-server):** `allowedToolNames` (multiselect, options loaded from registered server-host tools with `exposeToMcp !== false`), `tokenRoles`, `tokenDefaultDays`, `tokenMaxDays`, `tokenCreateMaxAuthAgeMinutes`, `rateLimitPerMinute`, `allowedOrigins`, `serverInstructions`. Help text shows the MCP base URL and a client configuration snippet.
- **AI tab (Site Configuration → AI):** `maxUserMcpToolCallsPerDay`, next to the other per-user caps, because it is an `ai-core` cap (W-302).
- **User token page:** list own tokens (prefix, label, access, scope pin, created, expires, last used), create, revoke. Shows the secret once, with copy button and a client configuration snippet for the chosen endpoint.
- **Admin token page:** all tokens, filter by user, revoke; create a service token for a service account, optionally with `onBehalfOf`.

View paths follow the plugin view conventions used by `ai-core` (`webapp/view/admin/…`, `webapp/view/jpulse-plugins/…`); exact file names are set at implementation.

### 11. Site guidance: view-centric sites

A site whose agent tools are mostly client-host, like BubbleMap, exposes little until it adds server-host variants. The interface already supports this without framework changes:

- `onAiToolRegister` receives the actor, including `origin`; register server-host variants when `actor.origin === 'mcp'`
- reuse a server-side projection where one exists (BubbleMap's `get_linked_map` already builds a tree from stored titles via `aiLinkedMapProjection.js`)
- give MCP variants distinct names or the same names; the registry is per request, so the same name can map to the client-host tool for the agent and the server-host variant for MCP
- writes need a server-host tool with `mutates: true` that performs the write and its own validation; propose and apply stays a web-UI feature

**Documented limitation:** data a site computes only in the browser is not available to MCP. For BubbleMap, formula titles are seen as stored source, not as their computed values, because the formula engine runs in the view.

### 12. MCP client readiness (forward-looking)

The reverse direction — a jPulse site as an MCP client, where the in-product agent uses the tools of external MCP servers — is a future `ai-mcp-client` plugin (already sketched in `W-223-ai-agent.md` §15.2). W-302 does not design that plugin. It verifies that the existing public surface already supports it, and closes the two small gaps found in review. Verify and close, not design: nothing ships that only a hypothetical client plugin could consume.

**Already supported without change:**

- dynamic registration: `collectTools()` re-collects `onAiToolRegister` contributions on every resolution, with the actor in the hook context — externally sourced tools can appear, disappear, or differ per actor and per scope
- proxied execution: `onAiToolExecute` routes by owner — the future plugin owns its prefixed tools (`github__create_issue`) and proxies each call to the external server
- authorization: custom capability names in `requires`, granted by the plugin's own `onAiScopeResolve` handler
- the four gates, budgets, quota, admin policy, and audit: automatic once a tool is registered, since a proxied tool is indistinguishable from a local one

**Closed in W-302:**

- external-content marking (D21) — the one real gap; nothing previously marked a tool result as untrusted. Applies to any external-content tool, not only MCP
- an `AI_UPSTREAM_UNAVAILABLE` error code in `envelope.js`, so the model can distinguish "remote server down, do not retry this turn" from "tool call failed" — a documented constant, no logic

**Deliberately not in W-302:** per-user credential delegation ("the agent acts on the external server as this user"), elicitation and sampling pass-through, connection management and reconnection — all of these are the future plugin's own design, or technical debt within it.

`plugins/ai-core/webapp/tests/unit/mcp-client-readiness.test.js` proves that a plugin can contribute, execute, and gate a foreign tool using only the public surface (hooks, registry, envelope). The test is the completeness check: if the list above is wrong, this test fails at implementation time, not the future plugin at integration time.

---

## Requirements for W-301

The MCP protocol stores no sessions, so nothing here requires a session format change. What the MCP server needs is cluster-wide, immediate revocation and shared counters. None of these is a breaking change on its own; they are listed for W-301 because they only work reliably when Redis is mandatory and the memory and MongoDB fallbacks are gone.

1. **Sessions in Redis only.** The session store is connect-redis without fallback. Required for items 2 and 3 to be consistent across the cluster.
2. **Per-user session index.** A Redis set of a user's session ids, added on login, removed on logout and session destroy, cleaned of expired ids lazily. Enables "sign out everywhere", admin kill-sessions on suspend or terminate, and a session list for the user and admin.
3. **Per-user auth epoch.** Integer per user in Redis, no TTL, with a MongoDB copy on the user record so a Redis flush cannot resurrect revoked credentials. The session stores the epoch at login; the authentication middleware rejects a session whose epoch is older than the user's. A session without an epoch counts as epoch 0, so existing sessions survive the upgrade.
4. **Revocation event.** Bumping the epoch fires a framework hook (`onUserAuthRevoke`, named in W-302) so plugins holding their own credentials (this plugin's tokens) revoke them.
5. **Generic rate limiter.** `RedisManager` helper for window counters (`key`, `limit`, `windowSeconds`) returning `{ allowed, remaining, retryAfter }`. Shared by W-202 lockout and this plugin's per-token limit.

Item 4's hook definition and the `getActivePrincipal()` helper are W-302 deliverables; items 1 to 3 and 5 belong in W-301 because they touch the session store and Redis infrastructure.

**How W-301 resolves them** (`W-301-redis-mandatory.md`):

| # | W-301 design | Differences from the original request |
|---|---|---|
| 1 | §3, D4: connect-redis only, `sess:` prefix kept, `connect-mongo` removed | none; the prefix is kept, so existing Redis sessions survive |
| 2 | §5: set `sess:user:<userId>`, TTL = session TTL, `sidHash` in lists | keyed by **user id**, not username (usernames are editable, D5) |
| 3 | §6, §7, D8: `auth:epoch:<userId>` on the cache client, MongoDB `security.authEpoch` as floor, `AuthController.getAuthEpoch()` / `bumpAuthEpoch()`, `sessionEpochMiddleware()` for HTTP and WebSocket | keyed by user id; bump triggers per D9 (status change to `inactive` / `suspended` / `terminated`, user delete, password change and reset, admin password set, admin revoke, user sign out everywhere); the **automatic lockout does not bump**, so an attacker cannot sign a user out everywhere by failing logins |
| 4 | §8, D10: `AuthController.revokeUserAuth(userId, reason, options)` is the single fire site | payload is `{ userId, username, epoch, reason }`; W-302 adds the hook definition and the execute call after the WebSocket broadcast step |
| 5 | §10, D11: `RedisManager.checkRateLimit(path, key, { limit, windowSeconds, failOpen })` → `{ allowed, remaining, retryAfter, count }` | fixed window only (sliding is W-301 TD-04); `retryAfter` in **seconds**; fails closed by default |

W-301 also makes all security checks fail closed while Redis is unreachable (D3); this plugin follows that (D14, §7).

---

## i18n

- `ai-mcp-server` translations (`en.conf`, `de.conf`): config labels and help, token pages, error messages shown in the UI
- JSON-RPC error messages and tool-result error texts go to an external model, not a person in the site's UI, and stay English
- `ai-core`: label for the new cap on the AI tab

---

## Testing

**W-302 (framework and `ai-core`):**

- `AuthController.getActivePrincipal(userId)`: active user returns user id, current username, and roles; locked, suspended, terminated, unknown return null
- `onUserAuthRevoke` fires from `revokeUserAuth()` for every W-301 reason, with `{ userId, username, epoch, reason }`; not fired by the automatic lockout
- `resolveTools` with `allowedToolNames`: unlisted tools withheld with reason `policy`; combination with `disabledToolNames`
- `AiCore.mcp.listTools`: client-host and `exposeToMcp: false` dropped; read access drops `mutates` and `:write` tools; token tool list narrows; AI off or role not allowed gives an empty list
- `AiCore.mcp.callTool`: a tool not offered is unknown; fresh budget state per call; envelope passes through
- usage: MCP settle writes `provider: 'mcp'`, `toolCalls: 1`, `requests: 0`; provider-filtered sum; MCP cap ignores agent rows and agent caps ignore MCP rows
- extend `mcp-readiness.test.js` with a scope-bound actor and a site-level actor

**W-303 (plugin):**

- transport: POST only; 405 on GET and DELETE; JSON responses; 202 for notifications; header and body version mismatch rejected
- versions: 2026-07-28 requests; legacy `initialize` negotiation for 2025-11-25 and 2025-06-18 with no `Mcp-Session-Id` in any response; unsupported versions rejected with the supported list
- Origin: absent allowed; present and unlisted gives 403
- tokens: create shows the secret once; hash stored, secret never stored or logged; expired, revoked, unknown give 401 with the right `WWW-Authenticate`; scope pin gives 403 elsewhere; revoke is effective on the next call (Redis key gone); epoch bump revokes all of a user's tokens; a token with an older `authEpoch` is refused even when the revoke handler did not run; a renamed user's tokens keep working (keyed by user id)
- cookies ignored: a request with a valid session cookie and no bearer token gets 401
- rate limit: 429 with `Retry-After` in seconds; Redis unavailable gives 503
- scope: scope-bound URL resolves the URL's scope; site-level URL offers only `requires: null` tools; malformed scope segments give 404
- results: success, failure with `isError`, media as image blocks, unknown tool
- audit: one line per call, argument values absent, `onBehalfOf` present when set
- metadata document for both paths; `resource` equals the MCP base URL
- integration with `ai-mock` and a site test controller registering server-host tools, no network and no provider

**W-304 (`auth-oauth`):**

- JWT verifier with a local JWKS fixture: valid token maps to the linked user; wrong `aud`, `iss`, `alg`, expired, missing scope, ID token, unlinked `sub`, provider without `mcpEnabled` are all refused
- `link-by-email` provider maps by verified email; `jit-create` never creates over MCP
- metadata lists only issuers with `mcpEnabled`

**Manual:**

- Cursor or Claude Code with a jPulse token against a local site: list, call a read tool, call a write tool with a read token (not offered), revoke and retry
- one client on the 2026-07-28 revision and one on a 2025 revision, if available
- PM2 cluster: revoke on one instance takes effect on the other
- behind the shipped nginx template

---

## Implementation Plan

### W-302: framework and `ai-core`

1. `AuthController.getActivePrincipal(userId)`; `onUserAuthRevoke` hook definition and execute call in W-301's `AuthController.revokeUserAuth()`
2. `ai-core`: `allowedToolNames` in `policy.js` and `isToolEnabled`
3. `ai-core`: `AiCore.mcp.listTools` / `callTool` in the tools layer (no agent-layer import, kept under the existing scan test)
4. `ai-core`: provider filter on `AiUsageModel.sumForUser`, MCP settle helper, `maxUserMcpToolCallsPerDay` setting and AI tab field
5. `ai-core`: external marking in descriptor and envelope (D21), warning in prompt assembly, `AI_UPSTREAM_UNAVAILABLE`, `mcp-client-readiness.test.js`
6. tests, `ai-core` docs (MCP section in the AI guide), framework docs for the two helpers

### W-303: `ai-mcp-server` plugin

1. plugin skeleton, `plugin.json`, `package.json`, LICENSE, README
2. token model, verifier hook definition, jPulse verifier, Redis cache, revocation handler
3. controller: static routes, Origin check, version handling, dispatcher (SDK or in-house, per open question), envelope mapping, challenges
4. quota, rate limit, audit
5. config schema, user and admin token pages, translations
6. metadata route
7. tests, plugin docs (setup, client configuration for Cursor and Claude, security notes, view-centric site guidance and limitations)

### W-304: external authorization server

1. `auth-oauth` provider config fields, verifier handler, metadata contribution
2. tests with a JWKS fixture
3. docs per identity provider

---

## Deliverables

**W-302:**

- `webapp/controller/auth.js`:
    - `getActivePrincipal(userId)`; fire `onUserAuthRevoke` in W-301's `revokeUserAuth()`
- `webapp/utils/hook-definitions.js`:
    - `onUserAuthRevoke`
- `plugins/ai-core/webapp/utils/tools/policy.js`:
    - `allowedToolNames`
- `plugins/ai-core/webapp/utils/tools/mcp.js` (new) and `tools/index.js`:
    - `listTools`, `callTool`, access-level and tool-list narrowing
- `plugins/ai-core/webapp/controller/aiCore.js`:
    - `AiCore.mcp` on the global facade
- `plugins/ai-core/webapp/model/aiUsage.js`, `utils/agent/quota.js`, `utils/agent/settings.js`:
    - provider filter, MCP settle, `maxUserMcpToolCallsPerDay`
- `plugins/ai-core/webapp/utils/tools/descriptor.js`, `utils/tools/envelope.js`, `utils/agent/prompt.js`:
    - `external` / `externalSource` marking (D21), envelope inheritance, prompt warning, `AI_UPSTREAM_UNAVAILABLE`
- `plugins/ai-core/webapp/tests/unit/mcp-client-readiness.test.js` (new):
    - contribute, execute, and gate a foreign tool through the public surface only
- `plugins/ai-core/webapp/tests/unit/…`:
    - tests listed under Testing
- docs: `ai-core` AI guide MCP section; `docs/hooks.md` for `onUserAuthRevoke`; `docs/api-reference.md` for `getActivePrincipal`

**W-303:**

- `plugins/ai-mcp-server/` (new): `plugin.json`, `package.json`, LICENSE, README.md, `docs/`
- `webapp/controller/aiMcpServer.js`: routes, dispatcher, hooks
- `webapp/model/aiMcpToken.js`: token collection and indexes
- `webapp/utils/`: verifier, version handling, envelope mapping, audit helpers
- `webapp/view/…`: user and admin token pages, plugin info page
- `webapp/translations/en.conf`, `de.conf`
- `webapp/tests/unit/…`, integration tests

**W-304:**

- `plugins/auth-oauth/webapp/controller/oauthAuth.js`: `onAiMcpTokenVerify` handler
- `plugins/auth-oauth/webapp/utils/mcpTokenVerifier.js` (new)
- `plugins/auth-oauth/plugin.json`: provider MCP fields
- tests and docs per identity provider

**All:** `docs/CHANGELOG.md`, release highlights, work item text.

---

## Technical Debt

### TD-01 — jPulse as an OAuth 2.1 authorization server

An authorization endpoint with consent screen, PKCE, Client ID Metadata Document support, refresh-token rotation, and authorization-server metadata. It would let OAuth-only MCP clients use sites that have no external identity provider. Large, security-critical, and duplicated by every enterprise identity provider; build only on demand.

### TD-02 — Per-call scope arguments

One MCP session spanning several scopes (compare two maps): inject `scopeType` / `scopeId` into each tool's input schema and resolve scope per call. Requires tool lists that do not depend on scope, which BubbleMap-style register hooks do not provide today, and a descriptor field naming the scope types a tool applies to.

### TD-03 — MCP resources

Expose scopes the user can read as MCP resources (for discovery and client-side attachment). Needs a new hook enumerating scopes for an actor; none exists.

### TD-04 — Proposal inbox

Let an MCP client call propose tools; the proposal is stored and a user applies or discards it in the web UI. Reuses the W-227 proposal records, but needs a home outside a thread and turn.

### TD-05 — SSE responses, progress, subscriptions

SSE response streams for progress notifications on long tools, and `subscriptions/listen` for `notifications/tools/list_changed`. Needs `X-Accel-Buffering: no`, keep-alive comments, and a dedicated nginx location with longer timeouts.

### TD-06 — Site-replaceable MCP quota policy

A hook like `onAiQuotaCheck` for MCP calls, so a site can charge a pool instead of the user (W-223 TD-03). The first release charges the token's user.

### TD-07 — Tokens for the REST API

Promote the token model to the framework with an `audience` field, so the same mechanism covers `/api/1/*` for scripts and integrations. Deliberately not done now: one audience keeps the first release small and auditable.

### TD-08 — Older protocol revisions

2025-03-26 (JSON-RPC batches, older auth discovery) and the 2024-11-05 HTTP+SSE transport. Only if a relevant client still needs them.

### TD-09 — MCP prompts

Map site prompt fragments or slash commands to MCP prompts.

### TD-10 — Cache `tools/list`

Short-lived per user and scope cache if `onAiToolRegister` or `onAiScopeResolve` proves expensive under MCP traffic.

### TD-11 — Cancellation into tools

Propagate a closed response into the running tool, which needs a cancel signal in the tools layer's `onAiToolExecute` context.

---

## Open Questions

1. **SDK or in-house dispatcher** (§3): decide at implementation from the official SDK's support for stateless 2026-07-28 plus the two legacy revisions.
2. **2026-07-28 discovery method:** confirm the exact method name and result shape against the published spec when W-303 starts.
3. **Resource identifier for scope-bound paths** (D9): RFC 9728 expects the metadata's `resource` to match the URL the client used. Keeping the MCP base URL as the single resource is simplest for jPulse tokens; for W-304, check how major clients form the `resource` parameter for a path-suffixed endpoint and whether identity providers can issue one audience accepted for all sub-paths.
4. **Defaults:** `tokenRoles: ['admin']`, `maxUserMcpToolCallsPerDay: 1000`, `rateLimitPerMinute: 60`, `tokenMaxDays: 365` — confirm before W-303.
5. **Lockout and MCP access** (D6): the automatic W-202 lockout does not bump the epoch (W-301 D9), yet `getActivePrincipal()` refuses locked users, so a locked user keeps their web session but loses MCP access, and an attacker can shut down a user's MCP access by failing logins. Decide at W-302 implementation: keep refusing locked users (as designed), or exclude the lockout from `getActivePrincipal()` (the lock gates password guessing, not active access — matching the web session's behavior).

---

## Resolved Questions

Resolved in discussion on 2026-12-19:

1. **Authentication:** hybrid. jPulse tokens behind a pluggable verifier first (W-303), external authorization server JWTs through `auth-oauth` next (W-304), built-in authorization server deferred (TD-01).
2. **Token ownership:** the MCP plugin, MCP audience only (TD-07 for the REST API).
3. **Default exposure:** admin opt-in, no tools until picked.
4. **Protocol versions:** 2026-07-28 plus stateless 2025-11-25 and 2025-06-18.
5. **Scope mapping:** scope in the URL.
6. **Work split:** W-302 framework and `ai-core`, W-303 plugin, W-304 external authorization server verifier; session and revocation infrastructure in W-301.
7. **MCP users are jPulse users:** mandatory; service accounts are user accounts.
8. **Quota:** piggyback on `ai-core` usage rows with a separate MCP tool-call cap.
9. **Breaking changes for 3.0:** none required by MCP. The W-301 requirements are additive on top of W-301's own breaking change.
10. **BubbleMap:** no BubbleMap design work; the interface allows MCP-only server-host variants, and browser-computed values (formula titles) are a documented limitation.
11. **W-301 alignment** (2026-12-19, after `W-301-redis-mandatory.md`): index and epoch keyed by user id; token record carries `authEpoch` as the revocation backstop; `checkRateLimit()` with `retryAfter` in seconds, failing closed; `revokeUserAuth()` is the single revocation entry point; the automatic W-202 lockout is not a revocation reason.
