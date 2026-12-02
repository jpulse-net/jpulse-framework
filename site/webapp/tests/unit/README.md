# jPulse Framework / Site / WebApp / Tests / Unit / Unit Tests Overview v2.0.24

Put fast, isolated `*.test.js` files in the matching directory:

- `model/` - schemas, validation, defaults, and mocked persistence
- `controller/` - routes, validation, response data, logging, and service calls
- `view/` - HTML structure and required client-side framework usage
- `utils/` - pure site utilities and test-helper behavior

Run only this area:

```bash
npm run test:unit
```

Set globals and mocks before importing a site module that reads them at module
load time. Prefer testing observable behavior, and mock database, network, email,
authentication, and framework services unless those services are the behavior
being tested.

The HelloTodo starter tests demonstrate each area with real site code. They skip
when that optional bundled example has been removed or renamed, but fail if its
files are present and regress.

Keep one-off mocks beside the owning test, as the controller starter does. Add a
shared `__mocks__/` directory only after multiple suites need the same stable
adapter; global mocks added too early can hide dependencies.
