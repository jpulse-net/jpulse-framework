# jPulse Framework / Site / WebApp / Tests / Manual / Manual Tests Overview v2.0.25

Manual checks complement automated tests when behavior depends on a real browser,
session, WebSocket connection, external service, or operator workflow.

- Put browser-console scripts and UI checklists in `browser/`.
- Put explicitly invoked Node or shell scripts in `shell/`.

Manual scripts are not run by `npm test`. Do not name them `*.test.js`.

Document prerequisites, the command or page used to run the check, expected
results, and cleanup steps in each script.
