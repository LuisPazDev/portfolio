import assert from "node:assert/strict";
import worker from "./worker/index.js";
import { DB } from "./test-server.mjs";
const origin = "https://demo.test";
let cookie = "",
  version = 0,
  count = 0;
async function call(p, status = 200, v = version, o = origin) {
  const body = p ? JSON.stringify({ ...p, version: v }) : undefined;
  const req = new Request(
    origin +
      "/api/" +
      (!p ? "workspace" : p.op === "event" ? "webhook" : "actions"),
    {
      method: p ? "POST" : "GET",
      headers: {
        origin: o,
        cookie,
        "content-type": "application/json",
        "content-length": String(Buffer.byteLength(body || "")),
      },
      body,
    },
  );
  const res = await worker.fetch(req, { DB });
  const data = await res.json();
  assert.equal(res.status, status, JSON.stringify(data).slice(0, 100));
  if (res.headers.has("set-cookie"))
    cookie = res.headers.get("set-cookie").split(";")[0];
  if (!p) version = data.version;
  else if (status === 200) version++;
  count++;
  return data;
}
const start = await call();
const book = {
  op: "book",
  person: 5,
  service: 0,
  zip: "75060",
  units: 2,
  slot: start.slots[0],
};
await call(book, 403, 0, "https://invalid.example");
await call({ ...book, zip: "99999" }, 422);
await call({ ...book, website: "bot" }, 422);
await call(book);
const session = cookie;
assert.ok(session);
await call(book, 409, 0);
await call(book, 422);
assert.equal((await call()).state.leads[0].amount, 178);
cookie = "";
assert.equal((await call()).state.leads.length, 5);
cookie = session;
await call();
await call({ op: "role", role: "Viewer" });
await call({ op: "auto" }, 422);
await call({ op: "reset" }, 403);
await call({ op: "role", role: "Manager" });
await call({
  op: "contacts",
  rows: [
    ["Demo Fox", "Sample TX"],
    ["Demo Fox", "Sample TX"],
  ],
});
await call(
  {
    op: "catalog",
    rows: [
      ["DEMO-X", "500", "1", "2"],
      ["DEMO-X", "900", "3", "4"],
    ],
  },
  422,
);
let db = (await call()).state;
assert.equal(db.products.length, 3);
assert.equal(db.leads.length, 7);
const sale = {
  op: "event",
  id: "WEB-1",
  site: "a",
  sku: "ES-01",
  qty: 2,
  loss: true,
};
await call({ ...sale, qty: 19 }, 422);
await call(sale);
await call({ op: "return", id: sale.id }, 422);
await call({ ...sale, qty: 1 }, 422);
await call(sale);
await call(sale);
db = (await call()).state;
assert.equal(db.orders.length, 1);
assert.equal(db.orders[0].total, 19600);
assert.equal(db.products[0].a, 12);
await call({ ...sale, id: "WEB-2", loss: false });
await call({ op: "invoice", id: "WEB-2", amount: 19600 });
await call({ op: "return", id: sale.id });
await call({ op: "return", id: sale.id }, 422);
db = (await call()).state;
assert.equal(db.products[0].a, 12);
assert.equal(db.orders[0].invoice, 19600);
await call({ ...sale, id: "WC-11", currency: "USD", total: 9800 }, 422);
const woo = { ...sale, id: "WC-11", currency: "USD", total: 9800, qty: 1 };
await call(woo);
await call({ ...woo, currency: "EUR" }, 422);
await call({ ...woo, total: 9700 }, 422);
assert.equal((await call()).state.orders[0].pending, true);
await call(woo);
assert.equal((await call()).state.products[0].a, 11);
await call({ op: "reset" });
assert.equal((await call()).state.orders.length, 0);
console.log(
  "PASS",
  count,
  "API requests, including duplicate, permission, stale edit, stock and reset checks",
);
