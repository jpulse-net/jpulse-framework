# jPulse Framework / Site / WebApp / Tests / Setup / Shared Test Setup Overview v2.0.20

Put site-owned fixtures, factories, mock builders, and cleanup helpers here.

Keep helpers free of product-specific global side effects. A test should opt in
to database, Redis, network, or filesystem behavior explicitly rather than
enabling those services for every test.

Files here are imported by tests and should not use the `*.test.js` suffix.
