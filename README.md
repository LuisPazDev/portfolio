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

## Retail and restaurant demos

| [EasyShoes](https://luispazdev.github.io/easyshoes-fe/) | [PizzApp](https://luispazdev.github.io/pizzapp/) |
| --- | --- |
| [![EasyShoes storefront](easyshoes.jpg)](https://luispazdev.github.io/easyshoes-fe/) | [![PizzApp menu](pizzapp.jpg)](https://luispazdev.github.io/pizzapp/) |
| Filter 36 styles, compare pairs and test a declined payment. Complete a shipment and a return to check inventory. [Code and tests](https://github.com/LuisPazDev/easyshoes-fe) | Build a pizza, schedule pickup and track a kitchen ticket across tabs. Test the reservation waitlist with a party of eight at half past the hour. [Code and tests](https://github.com/LuisPazDev/pizzapp) |

The public demos use synthetic orders and browser storage. Each project includes a separate local HTTP and SQLite lab. No real merchant accounts or payment processors are connected.

[Discuss a project on LinkedIn](https://www.linkedin.com/in/luispazdev/) with a short description of the workflow you need.


## Verify and build

Use Node 22+, npm ci, node --test logic.test.mjs and npm run build. The main branch contains the React source. GitHub Pages serves the compiled folio.js, index.html, style.css, mark.svg, portrait.jpg, motion.webp, easyshoes.jpg, pizzapp.jpg, sample.csv and license notices from gh-pages.

With Python Playwright and its browsers installed, run python test.py for local builds or LIVE=1 python test.py after deployment. ENGINE=webkit selects WebKit. The local test intercepts the portfolio origin to serve the build, injects a temporary catalog outage and checks recovery against the real demo API. Browser checks require network access to that service. CSV downloads are checked with Chromium.

The earlier portfolio remains in Git history.

## Order recovery case study

The interactive receipt is a client-side simulation with fictional data. Its first state represents a lost acknowledgement. Retry uses a stable key, leaving the amount at $98.00 even after repeated attempts. A new ID with the same amount represents a separate order. The three original examples remain accessible through their deep links.

The [integration evidence](checkout-test.json) is a separate snapshot from a local WooCommerce and Tryton CRM lab. An automated browser submitted one synthetic order. The importer read WooCommerce orders with wc_get_orders and wc_get_order, mapped the order to a Tryton opportunity via JSON-RPC, then read the amount, reference, contact and state from Tryton. A second run matched the existing record. The lab used a single local writer and synthetic USD orders. It did not test hosted CRM credentials, real payments or production traffic.

[EasyShoes](https://luispazdev.github.io/easyshoes-fe/) and [PizzApp](https://luispazdev.github.io/pizzapp/) run independently of the local WooCommerce and Tryton lab.

Run node --test logic.test.mjs replay.test.mjs, npm run build and python check_intro.py. Set ENGINE=webkit for WebKit. Set LIVE=1 after deployment. Include checkout-test.json alongside the original public files when deploying.

## Recover a workflow locally

Use Node 24 and Python 3. From this directory run npm ci, npm run build and python3 -m http.server 8080 --bind 127.0.0.1. Open /lab.html on localhost. Run node --test *.test.mjs and python3 test_sync.py separately.

- Send A, reload, retry A, change its total and send B. Expect two saved orders for $196 and a held conflict. Reset ledger removes the synthetic history. This single-browser model uses local storage. A separate SQLite test starts independent worker processes against a temporary destination. Commit → lose response → restart → replay → read back two unique rows and six attempts. This test does not run WooCommerce or Tryton.
- Compare the original and reordered CSV examples. Expect $465.50, then $475.50 after approval. Use the CSV editor for fictional records, with the four sample columns in any order. Up to 250 rows, unquoted fields, integer cents, v1 posting and v2 replacement only. No real files or client data. Download the decision log.
- Review 24 fictional contacts. Sample US phone numbers are formatted with country code 1. Keep one valid shared email separate, reload and undo. Expect 15 ready again. Inspect the CSV as text to preserve IDs. Reset decisions clears this sample only.

Approval is linked to vendor, document, revision and both amounts. Exported +1 phone cells have a leading apostrophe to keep spreadsheet applications from interpreting them as formulas. Read IDs and phone numbers as text.

### Local file exercises
In lab.html use the invoice editor or the contact sample download. Choose only synthetic unquoted CSV files of at most 24 KB and 250 rows. Headers can be reordered. Invoice columns: vendor,document,cents,revision. Contact columns: id,name,email,company,phone. Use numeric IDs, example.org and fictional 214-555-01xx phone numbers. The contact exercise uses a temporary review queue for uploaded samples. Only decisions on the original example are saved between sessions. The browser never posts these files. Worksheet formulas are plain text on export. For static builds include lab.html, lab.css, lab.mjs, batches.mjs, logic.mjs and contacts.json alongside the current home-page assets.
