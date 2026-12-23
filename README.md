# Luis Paz Dev · Workflow portfolio

[Open the portfolio](https://luispazdev.github.io/portfolio/)

A selection of interactive sample workflows for small businesses and agencies. These are independent demonstrations with fictional records. All examples use synthetic data.

| Demo | Reproduce | Check |
| --- | --- | --- |
| [Invoice review](https://luispazdev.github.io/portfolio/#invoices) | Replay INV-101, then approve the revision of INV-102. | The starting $465.50 remains unchanged after the replay. The replacement adds only $10. Export the sample ledger to inspect the rows. |
| [Order pricing](https://luispazdev.github.io/portfolio/#orders) | Choose a size and quantity. Check the live EasyShoes quote and inspect the JSON. | The server returns the total in cents. The UI checks the amount against its catalog request and invalidates it when a selection changes. |
| [CRM cleanup](https://luispazdev.github.io/portfolio/#contacts) | Inspect the review queue and export the passed contacts. | 15 of 24 rows pass these sample checks. Nine remain separate for review. Import original IDs as text to keep leading zeros. |

## Boundaries

The invoice demo uses one fictional ledger with unique invoice IDs and explicit conflict decisions. The CRM demo detects issues in the included fixture only. Neither writes to a third-party system. The API demo calls the [EasyShoes backend](https://github.com/LuisPazDev/easyshoes-be) on demand using only product ID, size and quantity. It has no payment or order creation endpoint.

## Verify and build

Use Node 22+, npm ci, node --test logic.test.mjs and npm run build. The main branch contains the React source. GitHub Pages serves the compiled folio.js, index.html, style.css, mark.svg, portrait.png, sporthome.webp, sample.csv and license notices from gh-pages.

With Python Playwright and its browsers installed, run python test.py for local builds or LIVE=1 python test.py after deployment. ENGINE=webkit selects WebKit. The local test intercepts the portfolio origin to serve the build, injects a temporary catalog outage and checks recovery against the real demo API. Browser checks require network access to that service. CSV downloads are checked with Chromium.

The earlier portfolio remains in Git history.

## Order recovery case study

The interactive receipt is a client-side simulation with fictional data. Its first state represents a lost acknowledgement. Retry uses a stable key, leaving the amount at $98.00 even after repeated attempts. A new ID with the same amount represents a separate order. The three original examples remain accessible through their deep links.

The [integration evidence](checkout-test.json) is a separate snapshot from a local WooCommerce and Tryton CRM lab. An automated browser submitted one synthetic order. The importer read WooCommerce orders with wc_get_orders and wc_get_order, mapped the order to a Tryton opportunity via JSON-RPC, then read the amount, reference, contact and state from Tryton. A second run matched the existing record. The lab used a single local writer and synthetic USD orders. It did not test hosted CRM credentials, real payments or production traffic.

[EasyShoes](https://luispazdev.github.io/easyshoes-fe/) and [PizzApp](https://luispazdev.github.io/pizzapp/) demonstrate pricing and pickup flows independently of the private lab.

Run node --test logic.test.mjs replay.test.mjs, npm run build and python check_intro.py. Set ENGINE=webkit for WebKit. Set LIVE=1 after deployment. Include pickup.webp and checkout-test.json alongside the original public files when deploying.
