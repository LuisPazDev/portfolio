# Luis Paz Dev · Workflow portfolio

[Open the portfolio](https://luispazdev.github.io/portfolio/)

A selection of interactive sample workflows for small businesses and agencies. These are independent demonstrations with fictional records. All examples use synthetic data.

## Featured projects

### [Commerce Hub](https://luispazdev-business.spiritedblackbird32.chatgpt.site/commerce)

Retry an order after a lost confirmation, reconcile the invoice and check stock after a return.

[![Warehouse dashboard showing orders, invoices and available stock](hub.jpg)](https://luispazdev-business.spiritedblackbird32.chatgpt.site/commerce)

[Open demo](https://luispazdev-business.spiritedblackbird32.chatgpt.site/commerce) · [Read the case study](https://luispazdev.github.io/portfolio/hub.html)

### [FlowDesk CRM](https://luispazdev-business.spiritedblackbird32.chatgpt.site/flowdesk)

Assign a lead, prepare a quote and schedule a follow-up. Try importing a duplicate contact.

[![Sales pipeline with deals grouped by stage](flow.jpg)](https://luispazdev-business.spiritedblackbird32.chatgpt.site/flowdesk)

[Open demo](https://luispazdev-business.spiritedblackbird32.chatgpt.site/flowdesk) · [Read the case study](https://luispazdev.github.io/portfolio/flow.html)

### [ForgeDesk](https://luispazdev-forgedesk.spiritedblackbird32.chatgpt.site/)

Compare three batch sizes, issue stock by lot and see how actual machine time affects the margin on a sample job.

[![ForgeDesk estimate for 22 maple tags with a volume comparison](forge.jpg)](https://luispazdev-forgedesk.spiritedblackbird32.chatgpt.site/)

[Open demo](https://luispazdev-forgedesk.spiritedblackbird32.chatgpt.site/) · [Read the case study](https://luispazdev.github.io/portfolio/forge.html) · [Source and tests](https://github.com/LuisPazDev/portfolio/tree/main/forgedesk)

### [Lone Star Home Services](https://luispazdev-business.spiritedblackbird32.chatgpt.site/lone-star)

Check a service area and book a sample visit. Open FlowDesk in the same browser to find the request.

[![Texas home services website with an estimate and booking form](star.jpg)](https://luispazdev-business.spiritedblackbird32.chatgpt.site/lone-star)

[Open demo](https://luispazdev-business.spiritedblackbird32.chatgpt.site/lone-star) · [Read the case study](https://luispazdev.github.io/portfolio/star.html)

These independent demos use fictional records. Lone Star and FlowDesk share a temporary workspace in the same browser. Commerce Hub checks the EasyShoes catalog and replays a sample order from a local WooCommerce test. [API guide and tests](https://github.com/LuisPazDev/portfolio/tree/main/business).

| Demo | Reproduce | Check |
| --- | --- | --- |
| [Invoice review](https://luispazdev.github.io/portfolio/#invoices) | Replay INV-101, then approve the revision of INV-102. | The starting $465.50 remains unchanged after the replay. The replacement adds only $10. Export the sample ledger to inspect the rows. |
| [Order pricing](https://luispazdev.github.io/portfolio/#orders) | Choose a size and quantity. Check the live EasyShoes quote and inspect the JSON. | The server returns the total in cents. The UI checks the amount against its catalog request and invalidates it when a selection changes. |
| [CRM cleanup](https://luispazdev.github.io/portfolio/#contacts) | Inspect the review queue and export the passed contacts. | 15 of 24 rows pass these sample checks. Nine remain separate for review. Import original IDs as text to keep leading zeros. |

## Business workflows you can test

| [Invoice approval](https://luispazdev.github.io/portfolio/lab.html#invoices) | [CRM cleanup](https://luispazdev.github.io/portfolio/lab.html#contacts) | [Order recovery](https://luispazdev.github.io/portfolio/lab.html#sync) |
| --- | --- | --- |
| [![Sample invoice approval dashboard](ledger.jpg)](https://luispazdev.github.io/portfolio/lab.html#invoices) | [![Contact review dashboard](people.jpg)](https://luispazdev.github.io/portfolio/lab.html#contacts) | [![Order reconciliation dashboard](monitor.jpg)](https://luispazdev.github.io/portfolio/lab.html#sync) |
| Compare supplier invoices from CSV or Excel and approve a $10 correction. | Review shared phones and similar names. Undo a merge before exporting. | Simulate an outage and replay a delivery without adding a second sale. |

These browser demos use fictional records. In a separate local WooCommerce and Tryton test, two imports of one sample order returned the same $98 opportunity. [Inspect the recorded evidence](https://github.com/LuisPazDev/portfolio/blob/main/checkout-test.json).

[Texas Weather](https://luispazdev.github.io/weatherdashboard/) is a public API dashboard. Compare station readings across four cities and check forecast availability when one feed fails.


## Boundaries

The invoice demo uses one fictional ledger with unique invoice IDs and explicit conflict decisions. The quick CRM example uses a fixed fixture. The full lab also accepts fictional batches. Neither writes to a third-party system. The API demo calls the [EasyShoes backend](https://github.com/LuisPazDev/easyshoes-be) on demand using only product ID, size and quantity. It has no payment or order creation endpoint.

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
- Compare the original and reordered CSV examples. Expect $465.50, then $475.50 after approval. Use the CSV editor for fictional records, with the four sample columns in any order. Up to 2,000 records, quoted or unquoted CSV fields, integer cents, v1 posting and v2 replacement only. No real files or client data. Download the decision log.
- Review 24 fictional contacts. Sample US phone numbers are formatted with country code 1. Keep one valid shared email separate, reload and undo. Expect 15 ready again. Inspect the CSV as text to preserve IDs. Reset decisions clears this sample only.

Approval is linked to vendor, document, revision and both amounts. Exported +1 phone cells have a leading apostrophe to keep spreadsheet applications from interpreting them as formulas. Read IDs and phone numbers as text.

### Local data exercises

Use the portfolio CSV in the contact lab, map columns and verify 24 IDs, 15 ready and nine unresolved. The optional phone field normalizes fictional North American 555-01xx and UK 07700 900xxx examples. Use numeric text IDs, example.org emails and fictional data only. Similarity flags include shared normalized phones, emails and similar names at the same company. The name heuristic checks common single-character deletions for alphabetic names. It is a review signal. Merging retains the selected target fields and links the source as an alias. Undo restores the prior decision. CRM preview is a local projection keyed by ID.

Invoice batches accept vendor, document, cents and revision. Use vendor_id on every row to separate suppliers sharing a name. Without an ID, capitalization and whitespace variants share a key and spelling differences can require review. Two incompatible amounts at the same revision are held. Use a new import to clear prior approvals. The example Excel file is invoices.xlsx.

For both imports use UTF-8 CSV with quoted fields or a single plain .xlsx worksheet with text IDs. Limits are 1 MB, 2,000 records, 32 columns and 1,024 characters per field. The bounded browser reader supports ordinary stored or deflated worksheet XML and shared strings. It rejects formulas, merged cells and unsupported layouts. No legacy .xls, macro execution, formatted date conversion or general Excel compatibility. Use current browsers with DecompressionStream. Exports are reports, not source templates.

Built-in contact decisions and synthetic order history persist in local storage when available. Custom batches and decision logs live in the current page. Reloading loses unsaved changes. Use one tab per exercise. Only test with fictional data.

### Verification

Run node --test *.test.mjs for the data rules and recorded integration assertions. Run python3 test_sync.py for the independent local SQLite restart model. The snapshot check verifies matching order, opportunity, amount, currency and readback fields. It does not start a WooCommerce or Tryton installation. Build both React entry points with npm run build. Deploy lab.html, lab.css, lab.mjs, invoices.xlsx, ledger.jpg, people.jpg, monitor.jpg and the existing portfolio assets.

