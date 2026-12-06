# jPulse Docs / Site Testing v2.0.25

jPulse sites include a ready-to-use, site-owned test scaffold under
`site/webapp/tests/`. It is copied when the site is created and is never
overwritten by framework updates.

________________________________________________
## Quick start

From the site root:

```bash
npm test
```

The command runs unit tests first and integration tests second, then prints a
warning summary and combined test totals.

Other commands:

```bash
npm run test:unit
npm run test:integration
npm run test:coverage
```

A new site includes working unit and integration tests for the bundled HelloTodo
MVC example. They are real site-code tests, not `expect(true)` placeholders. If
you remove or rename that example, its starter suites skip automatically. An
empty automated-test tree still reports **NO TESTS YET** and exits successfully.

________________________________________________
## Site tests versus framework tests

A site installation contains two test trees with different ownership:

- `site/webapp/tests/` belongs to the site and is the only tree used by the
  site's Jest configuration and npm test commands.
- `webapp/tests/` belongs to the framework. It is copied with managed framework
  files but is not discovered or run by site tests.

Jest uses `roots: ["<rootDir>/site"]` plus an exact
`site/webapp/tests/**/*.test.js` match. This keeps `npm test` and bare
`npx jest` site-only. The site configuration does not load the framework's Jest
global setup, teardown, or setup files.

________________________________________________
## Directory layout

```text
site/webapp/tests/
├── unit/
│   ├── model/         Model schema, validation, and persistence boundaries
│   ├── controller/    Routes, requests, responses, and service calls
│   ├── view/          Rendered-view structure and client behavior
│   └── utils/         Site utilities and test-helper behavior
├── integration/       Tests across multiple real site modules
├── manual/
│   ├── browser/       Browser-console and hands-on UI/session checks
│   └── shell/         Explicitly invoked Node or shell checks
├── helpers/           Utilities shared across test areas
├── setup/             Shared Jest setup and fixtures
├── README.md
└── run.js             Unit + integration summary runner
```

Automated tests must use the `*.test.js` suffix. Manual scripts must not use that
suffix.

The scaffold's HelloTodo tests show model, controller, view, and cross-layer
integration techniques in those directories. A helper checks whether all source
files needed by each starter suite still exist. Missing example files cause a
descriptive skip; present but broken files cause a normal failure.

________________________________________________
## Unit tests

Use unit tests for a model, controller, utility, or client-side helper in
isolation. Mock database, network, email, authentication, and framework services
unless that service is the behavior under test.

```javascript
import { describe, expect, test } from '@jest/globals';
import { normalizeLabel } from '../../utils/labels.js';

describe('normalizeLabel()', () => {
    test('trims repeated whitespace', () => {
        expect(normalizeLabel('  Alpha   Beta  ')).toBe('Alpha Beta');
    });
});
```

Place the file somewhere below `site/webapp/tests/unit/`, for example
`unit/utils/labels.test.js`.

Some jPulse modules read globals when they are imported. Set those globals and
declare Jest mocks before dynamically importing such a module.

Keep a mock local to its owning suite until multiple tests need the same stable
adapter. At that point, promote it to a shared helper or `__mocks__/` directory.
This keeps early tests explicit and avoids hiding dependencies behind global
mocks.

________________________________________________
## Integration tests

Integration tests connect multiple real site layers. For example, they can test
that several controllers enforce the same site model policy.

The HelloTodo starter connects its real controller and model through an in-memory
collection while mocking framework logging, error delivery, and WebSocket
broadcasting. It deliberately does not connect to MongoDB, Redis, or a running
server.
When a test needs a live service:

- use a dedicated test database or clearly identified sandbox
- never use production data
- create unique records
- clean up in `afterEach()` or `afterAll()`
- document required environment variables in the test

The framework application currently starts listening when imported. Do not treat
`webapp/app.js` as a side-effect-free SuperTest app unless your site deliberately
adds a testable HTTP bootstrap.

________________________________________________
## Manual tests

Use `manual/browser/` for behavior that needs a real DOM, authenticated browser
session, or WebSocket. A browser-console script should print its usage and expose
named methods such as `run()` and `cleanup()`.

Use `manual/shell/` for explicit Node or shell checks:

```bash
node site/webapp/tests/manual/shell/example.js
```

Document prerequisites, expected results, and cleanup. Manual tests are not run
by `npm test`.

________________________________________________
## Initialize or start over

For a current jPulse site whose scaffold is missing:

```bash
npx jpulse test-init
```

If the scaffold already exists, the command changes nothing.

To start over:

```bash
npx jpulse test-init --reset
```

After confirmation, jPulse moves the existing directory to the next free
`site/webapp/tests.save1` name (`tests.save2`, and so on through `tests.save99`)
and creates a fresh scaffold. It never silently deletes site tests. Reset restores
jPulse's test scripts and Jest configuration while preserving unrelated
`package.json` fields. These snapshots use the site's existing `*.saveN`
gitignore rules.

If initialization adds development dependencies, run `npm install` before
`npm test`.

________________________________________________
## Related guides

The HelloTodo starter tests follow the bundled example in
[Examples](app-examples.md). Reinstalling those examples is covered in
[Site Customization](site-customization.md).
