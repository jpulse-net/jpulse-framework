# jPulse Framework / Site / WebApp / Tests / Manual / Browser / Browser Tests Overview v2.0.20

Use this directory for checks that need a real browser, authenticated session,
DOM, or WebSocket connection.

A console script should be self-contained, state its required page and role, print
short usage instructions when pasted, and expose named methods such as `run()` and
`cleanup()`. Keep destructive actions inside a clearly identified sandbox and
clean up any records the script creates.

Browser scripts are manual and must not use the `*.test.js` suffix.
