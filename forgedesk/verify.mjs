import { DB } from "./test-server.mjs";
import worker from "./dist/server/index.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const calc = vm.runInNewContext(
  fs.readFileSync("src/logic.js", "utf8") + ";plan",
);
const q = {
  op: "quote",
  count: 22,
  lost: 2,
  product: 0,
  client: 0,
  margin: 35,
  rate: 24,
  machine: 18,
};
for (const [count, cost, total] of [
  [22, 5760, 10560],
  [23, 7490, 13708],
  [30, 7700, 14100],
]) {
  const v = calc({ ...q, count });
  assert.equal(v.cost, cost);
  assert.equal(v.total, total);
}
for (let product = 0; product < 3; product++)
  for (let count = 1; count <= 500; count++)
    for (const margin of [0, 35, 75]) {
      const j = calc({ ...q, product, count, margin });
      assert(j.profit * 100 >= j.total * margin && j.cap >= count);
    }
const origin = "https://demo.invalid";
let cookie = "",
  v = 0,
  scope;
async function send(o, code = 200, site = origin) {
  const body = o && JSON.stringify({ version: v, scope, ...o });
  const r = await worker.fetch(
    new Request(origin + "/api/" + (body ? "actions" : "workspace"), {
      method: body ? "POST" : "GET",
      headers: {
        cookie,
        origin: site,
        "content-type": "application/json",
        "content-length": String(body?.length || 0),
      },
      body,
    }),
    { DB },
  );
  assert.equal(r.status, code);
  if (r.headers.has("set-cookie"))
    cookie = r.headers.get("set-cookie").split(";")[0];
  let d = await r.json();
  if (d.state) {
    v = d.version;
    scope = d.state.scope;
  }
  return d.state;
}
await send();
await send({ ...q, count: 0 }, 422);
await send(q, 403, "https://other.invalid");
await send({ ...q, scope: "stale" }, 409);
let s = await send({ ...q, count: 150 });
let id = s.jobs[0].id;
await send({ op: "start", id }, 422);
assert.equal((await send()).lots[0].left, 12);
await send({ op: "receive", qty: 4, product: 0 });
const prev = v;
s = await send({ op: "start", id });
assert.equal(s.jobs[0].lots.length, 2);
assert.equal(s.lots[3].left, 3);
await send({ op: "start", id, version: prev }, 409);
await send({ op: "start", id }, 422);
await send({ op: "assign", id, owner: 1 });
await send({ op: "finish", id, minutes: -5, runtime: 10 }, 422);
s = await send({ op: "finish", id, minutes: 60, runtime: 70 });
assert.equal(
  s.jobs[0].actualCost,
  s.jobs[0].cost - s.jobs[0].parts[1] - s.jobs[0].parts[2] + 4500,
);
await send({ op: "finish", id, minutes: 60, runtime: 70 }, 422);
const first = cookie;
cookie = "";
assert.equal((await send()).jobs.length, 0);
cookie = first;
assert.equal((await send()).jobs[0].owner, 1);
assert.equal((await send({ op: "reset" })).jobs.length, 0);
console.log(
  "PASS 4500 margin & capacity cases, reference pricing, stock, workflow, conflict, CRM, isolation & recovery",
);
