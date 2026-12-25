# Luis Paz Dev · Service and commerce demos

An isolated, fictional workspace per browser, valid for 24 hours. No payment gateway, customer records or external notifications. This is a demonstration. The session cookie identifies a workspace, not a real employee. Anyone in that browser can switch between the Manager and Viewer previews. Use Reset demo to clear the current workspace. Expired rows are inaccessible and cleaned on subsequent workspace creation.

## Three paths

- /lone-star — try a covered ZIP and reserve two cooling units for $178. The server checks time and area, then creates the visit in FlowDesk. Test /cooling, /air and /heating. Prices are illustrative.
- /flowdesk — pick an owner, set a quote, advance the stage, print the sample estimate and export the pipeline. Contacts accepts small CSV or values-only XLSX samples using Demo Name and Sample ABC. Check the routing switch and calendar.
- /commerce — simulate a lost acknowledgment. Reload, retry and compare units before and after returning the order. The Woo fixture is the recorded output of a local WordPress Playground order, not an active store. The live price lookup reads the EasyShoes demo catalog only. Inventory prices and invoice totals are cents in the API and CSV. Warehouse keys a and b mean Irving and Dallas.

## HTTP interface

GET /api/workspace returns version, state and allowed sample options. Read this after a write. The first successful write sets a secure, HTTP-only cookie. Requests from other browser origins are rejected. POST same-origin JSON under 12 KB with the last version. A 409 requires a fresh read. Invalid business data produces 422. No uploads to merchants. Keep synthetic data only.

- POST /api/actions with op book, service 0–2, person 5–7, units 1–4, zip and slot from the options. update expects id, owner, stage 0–3, amount in whole USD, done. Other operations are auto, contacts, catalog, return, invoice, role and reset.
- POST /api/webhook with op event, id WEB-101, sku ES-01, qty 1, site a, loss true. Replay with the same key and payload to acknowledge without a second movement. WC-prefixed records require matching USD total in cents. Demo event simulator only.
- GET /api/price checks Motion 01. A failed lookup does not block order management.

## Verification

Node 24. Run node scripts/assemble.mjs, bash scripts/build.sh, node scripts/validate-artifact.mjs, node verify.mjs. Start node test-server.mjs on loopback. The local adapter uses node:sqlite, hosted storage uses D1. Use a new disposable local DBFILE for restart tests. Deploy the migration before the Worker. Roll back to a saved version with compatible schema.

House photograph via Unsplash, https://images.unsplash.com/photo-1564013799919-ab600027ffc6 . Spreadsheet reader reused from LuisPazDev/portfolio.
