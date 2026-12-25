# ForgeDesk

An interactive sample workshop for quoting short production runs. No real orders, payments, customer data, connected machines or external CRM. USD before taxes. Quotes are simulations.

## Walkthrough

Select 22, 23 and 30 maple tags with two rejects. Compare stock and machine capacity, save a quote, start it, enter actual labor and machine minutes and compare contribution in Reports. Stock units are issued oldest lot first. Replenish from Inventory. CRM associates each quote with a sample account and owner. Reports exports job amounts in USD to XLSX and offers a JSON snapshot for CRM integrations. The PDF preview is not an invoice.

## Run

Node 24. Run `node build.mjs`, `node verify.mjs`, then `DBFILE=../local.sqlite node test-server.mjs`. Visit http://127.0.0.1:9133/. Without DBFILE the local database is in memory. The hosted Worker uses DB with the migration in drizzle. Workspaces expire after 24 hours. Expired rows are removed on a subsequent new session. Reset only affects this sample workspace.

## Session API

GET /api/workspace opens or reads a cookie-scoped sample. POST /api/actions accepts same-origin JSON with current version, scope and op. Send quote with integer product and client indices 0–2, count 1–500, lost 0–30, margin 0–75, rate and machine 1–200 USD/hour. Receive uses product and qty 1–500. Start uses id. Finish requires id, minutes and runtime 1–50000. Assign uses id and owner index 0–2. Reset replaces samples. On 409 reload before editing, on 422 correct input. GET /api/crm returns account, owner, reference, stage, amountCents and currency. No outbound delivery.

The server recomputes prices in cents. Runtime and labor are rounded separately. Stock, packaging and overhead remain fixed after start. Contribution deducts production cost and a simulated fee of 10% plus 45 cents. It is not net business income. Single-browser simulation, not production access control.
