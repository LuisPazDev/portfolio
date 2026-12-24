import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse, contacts, mapContacts, invoices, safeCSV } from "./batches.mjs";
const h = "vendor,document,cents,revision\n";
test("case and spacing, distinct suppliers and conflicting values", () => {
  const a = invoices(h + "Acme,X1,12000,1\nACME,X1,12000,1");
  assert.equal(a.total, 12000);
  assert.ok(a.events.some((r) => r[4].includes("Held")));
  assert.equal(invoices(h + "Acme,X1,12000,1\nACME,X1,9000,1").total, 0);
  assert.equal(
    invoices("vendor_id," + h + "1,Acme,X1,12000,1\n2,ACME,X1,12000,1").total,
    24000,
  );
  assert.equal(invoices(h + '"Acme, Inc.",X1,12000,1').total, 12000);
  assert.throws(() => parse(h + '"Acme,X1,12000,1'));
  assert.equal(
    invoices(
      h +
        Array.from({ length: 2000 }, (_, i) => "Co," + i + ",100,1").join("\n"),
    ).total,
    200000,
  );
});
test("main file, shared phone, aliases, fuzzy names and export", () => {
  const p = contacts(mapContacts(parse(readFileSync("sample.csv", "utf8"))));
  assert.equal(p.length, 24);
  assert.equal(p.filter((r) => r.status === "Passed").length, 15);
  assert.equal(p[0].id, "0001");
  const a = contacts(
    mapContacts(
      parse(
        "Key,Contact,Mailbox,Company,Phone\n1,Alex Stone,a@example.org,X,2145550111\n2,Alex Ston,b@example.org,X,+1 214 555 0111\n3,Other,c@example.org,Z,07700900123",
      ),
    ),
  );
  assert.ok(a[0].reason.includes("Shared phone"));
  assert.ok(a[1].reason.includes("Similar name"));
  assert.equal(a[2].phone, "+447700900123");
  assert.ok(safeCSV([["=1+1"]]).includes("'="));
});
import { summary, advance, emptySync } from "./delivery.mjs";
test("lost receipt, conflict, recovery and distinct equal order", () => {
  let s = advance(emptySync(), "submit");
  assert.equal(s.orders.A.state, "Unconfirmed");
  s = advance(JSON.parse(JSON.stringify(s)), "retry");
  s = advance(s, "submit", "A", 9900);
  assert.equal(s.orders.A.state, "Conflict");
  assert.equal(summary(s).total, 9800);
  s = advance(s, "resolve");
  s = advance(s, "submit", "B");
  assert.deepEqual(summary(s), {
    total: 19600,
    count: 2,
    waiting: [],
    confirmed: 2,
    attempts: 5,
  });
});
test("offline queue replays once", () => {
  let s = advance(advance(emptySync(), "network"), "submit", "B");
  assert.equal(summary(s).count, 0);
  s = advance(advance(s, "network"), "retry", "B");
  assert.equal(summary(advance(s, "retry", "B")).count, 1);
});

test("recorded local WooCommerce and Tryton readbacks agree", () => {
  const {
    order,
    created: a,
    retried: b,
  } = JSON.parse(readFileSync("checkout-test.json"));
  assert.equal(order, "37");
  assert.equal(a.result, "created");
  assert.equal(b.result, "replayed");
  for (const x of [a, b]) {
    assert.equal(x.order_id, a.order_id);
    assert.equal(x.opportunity_id, 5);
    assert.equal(x.total_cents, 9800);
    assert.equal(x.currency, "USD");
    assert.equal(x.readback, true);
  }
});
