# jPulse Framework / Site / WebApp / Tests / Helpers / Helpers Overview v2.0.22

Put utilities shared by more than one test area here.

The starter uses `example-availability.js` so its HelloTodo tests skip cleanly
after a site intentionally removes or renames that bundled example. A present but
broken example still fails its tests.

Keep one-off mocks beside the test that owns them. Add a shared `__mocks__/`
directory only when multiple suites need the same stable framework adapter;
premature global mocks can hide real dependencies.
