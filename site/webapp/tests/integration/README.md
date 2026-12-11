# jPulse Framework / Site / WebApp / Tests / Integration / Integration Tests Overview v2.0.26

Put `*.test.js` files here when a behavior crosses multiple real site modules,
such as a controller plus its model or a request policy shared by several
controllers.

The HelloTodo starter demonstrates this boundary with the real controller and
model. It uses a small in-memory collection and mocks only framework logging,
error delivery, and WebSocket broadcasting, so it needs no running database or
server. The suite skips if the optional HelloTodo example is removed.

Run only this area:

```bash
npm run test:integration
```

The starter does not automatically connect to MongoDB, Redis, or a running site.
If a test needs a live service:

- use a dedicated test database or explicitly identified sandbox data
- never point it at production data
- create unique test records
- clean them up in `afterEach()` or `afterAll()`
- document the required environment variables at the top of the test

The framework application currently starts listening when imported, so do not
assume that importing `webapp/app.js` creates a side-effect-free HTTP test app.
Test real module wiring first; add an HTTP harness only when your site provides
one deliberately.
