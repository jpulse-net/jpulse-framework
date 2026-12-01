# jPulse Framework / Site / WebApp / Tests Overview v2.0.21

This directory is owned by your site. Framework updates do not overwrite it.

`npm test` runs only automated tests below `site/webapp/tests/`. It never runs the
framework tests in `webapp/tests/`.

## Test areas

- `unit/model/` - fast tests for site models
- `unit/controller/` - isolated request/response and route behavior
- `unit/view/` - structural checks for site-rendered views
- `unit/utils/` - tests for site utilities and shared test helpers
- `integration/` - tests that connect multiple real site modules
- `manual/browser/` - browser-console and hands-on UI/session checks
- `manual/shell/` - Node or shell checks run explicitly
- `helpers/` - utilities shared across test areas
- `setup/` - shared Jest setup and fixtures

## Commands

```bash
npm test
npm run test:unit
npm run test:integration
npm run test:coverage
```

The included HelloTodo model, controller, view, and MVC integration tests provide
working examples that you can adapt to your own site. If you intentionally
remove or rename the HelloTodo example, those starter suites skip automatically.
If the example files are present but broken, the tests fail normally.

An empty automated-test tree is still valid after you remove the starters. The
runner reports that no tests exist yet and exits successfully.

Name automated tests `*.test.js`. Do not give manual scripts that suffix because
Jest intentionally discovers only automated tests.

See the framework's Site Testing guide at
`webapp/static/assets/jpulse-docs/site-testing.md`.
