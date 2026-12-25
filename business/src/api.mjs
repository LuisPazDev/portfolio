const rates = [89, 129, 165],
  names = [
    "Robin Ellis",
    "Drew Kim",
    "Jess Blake",
    "Kai Riley",
    "Sam Park",
    "Alex Lane",
    "Taylor Reed",
    "Max Bell",
  ],
  services = ["AC tune-up", "Heating check", "Air quality"],
  zips = ["75060", "75061", "75062", "75063", "75039", "75201", "75019"];
const slots = () =>
  Array.from(
    { length: 6 },
    (_, i) =>
      new Date(Date.now() - 21600000 + 86400000 * (1 + Math.floor(i / 2)))
        .toISOString()
        .slice(0, 10) + (i % 2 ? " · 2 PM" : " · 9 AM"),
  );
function fresh() {
  return {
    role: "Manager",
    auto: true,
    leads: [0, 1, 2, 3, 4].map((i) => ({
      id: i + 1,
      name: names[i],
      company: ["Elm Row", "Oak House", "West Plaza", "Park Villas", "Juniper"][
        i
      ],
      service: services[i % 3],
      stage: [1, 2, 0, 2, 3][i],
      owner: i % 2 ? "Jamie" : "Morgan",
      amount: rates[i % 3] * ((i % 2) + 1),
      zip: zips[i],
      slot: "",
      done: false,
    })),
    products: [
      { sku: "ES-01", price: 9800, a: 14, b: 8 },
      { sku: "FILTER", price: 2900, a: 21, b: 6 },
      { sku: "VENT", price: 4900, a: 5, b: 12 },
    ],
    orders: [],
    history: [],
  };
}
function check(ok, msg = "Check the sample values.") {
  if (!ok) throw Error(msg);
}
const int = (x, low, max) => Number.isInteger(x) && x >= low && x <= max;
function mutate(s, p) {
  const { op, id, rows } = p;
  let note = "";
  if (op === "role") {
    check(["Manager", "Viewer"].includes(p.role));
    s.role = p.role;
    return "Previewing " + s.role;
  }
  check(
    s.role === "Manager",
    "Viewer is read-only. Switch to Manager to edit.",
  );
  const lead = s.leads.find((x) => x.id === id);
  if (op === "book") {
    check(
      !p.website &&
        int(p.person, 5, 7) &&
        int(p.service, 0, 2) &&
        int(p.units, 1, 4) &&
        zips.includes(p.zip) &&
        slots().includes(p.slot),
      "Choose a valid service, covered ZIP and available time.",
    );
    check(
      !s.leads.some((l) => l.slot === p.slot),
      "That time is taken. Choose a different slot.",
    );
    check(s.leads.length < 55, "Workspace full. Reset the demo.");
    const name = names[p.person];
    s.leads.unshift({
      id: s.leads.length + 1,
      name,
      company: "Residential",
      service: services[p.service],
      amount: rates[p.service] * p.units,
      slot: p.slot,
      zip: p.zip,
      stage: 0,
      owner: s.auto ? (p.service === 0 ? "Jamie" : "Morgan") : "Unassigned",
      done: false,
    });
    note = "Visit reserved for " + name + " · #" + s.leads.length;
  } else if (op === "update") {
    check(
      lead &&
        int(p.amount, 1, 50000) &&
        int(p.stage, 0, 3) &&
        ["Jamie", "Morgan", "Unassigned"].includes(p.owner) &&
        typeof p.done === "boolean",
    );
    Object.assign(lead, {
      stage: p.stage,
      amount: p.amount,
      owner: p.owner,
      done: p.done,
    });
    note =
      "Deal #" +
      id +
      " · " +
      ["New", "Qualified", "Quoted", "Won"][p.stage] +
      " · $" +
      p.amount +
      " · " +
      p.owner +
      (p.done ? " · Task complete" : " · Follow up");
  } else if (op === "auto") {
    s.auto = !s.auto;
    note = "Service routing " + (s.auto ? "enabled" : "disabled");
  } else if (op === "contacts" || op === "catalog") {
    check(Array.isArray(rows) && int(rows.length, 1, 30));
    let added = 0;
    for (const row of rows) {
      check(Array.isArray(row) && row.every((x) => typeof x === "string"));
      if (op === "contacts") {
        let [name, company] = row;
        check(
          row.length === 2 &&
            /^Demo [A-Z][a-z]{1,10}$/.test(name) &&
            /^Sample [A-Z]{1,3}$/.test(company),
          "Use Demo Name and Sample ABC format only.",
        );
        if (s.leads.some((l) => l.name === name && l.company === company))
          continue;
        check(s.leads.length < 55);
        s.leads.push({
          id: s.leads.length + 1,
          name,
          company,
          amount: 0,
          service: "Consultation",
          owner: s.auto ? "Jamie" : "Unassigned",
          slot: "",
          stage: 0,
          done: false,
        });
      } else {
        let [sku, price, a, b] = row;
        check(
          row.length === 4 &&
            /^DEMO-[A-Z0-9]{1,6}$/.test(sku) &&
            [price, a, b].every((v) => /^\d{1,6}$/.test(v)) &&
            +price > 0,
          "Use DEMO-XX and whole cents and units.",
        );
        const old = s.products.find((x) => x.sku === sku);
        if (old) {
          check(old.price === +price, "Conflicting SKU price. Batch canceled.");
          continue;
        }
        check(s.products.length < 40);
        s.products.push({ sku, price: +price, a: +a, b: +b });
      }
      added++;
    }
    note = added + " added · " + (rows.length - added) + " duplicates skipped";
  } else if (op === "event") {
    const { sku, site, qty } = p;
    check(
      ["a", "b"].includes(site) &&
        int(qty, 1, 20) &&
        /^(WEB|WC)-[0-9]{1,8}$/.test(String(id)) &&
        typeof id === "string",
    );
    const item = s.products.find((x) => x.sku === sku);
    check(item);
    const total = item.price * qty;
    if (id.startsWith("WC-"))
      check(
        p.total === total && p.currency === "USD",
        "WooCommerce total mismatch.",
      );
    let order = s.orders.find((x) => x.id === id);
    if (order) {
      check(
        order.sku === sku && order.qty === qty && order.site === site,
        "Event conflict. Original order preserved.",
      );
      order.pending = false;
      note = id + " replay · no second stock movement";
    } else {
      check(item[site] >= qty, "Not enough stock at this warehouse.");
      check(s.orders.length < 80, "Reset the demo for a new batch.");
      item[site] -= qty;
      s.orders.unshift({
        id,
        sku,
        qty,
        site,
        total,
        pending: p.loss === true,
        returned: false,
        invoice: null,
      });
      note =
        id +
        (p.loss
          ? " · Confirmation lost after commit. Retry safely."
          : " · Confirmed");
    }
  } else if (op === "return" || op === "invoice") {
    const order = s.orders.find((x) => x.id === id);
    check(
      order && !order.pending && !order.returned,
      "Confirm the order first. Returned orders are closed.",
    );
    if (op === "return") {
      order.returned = true;
      s.products.find((x) => x.sku === order.sku)[order.site] += order.qty;
      note = id + " returned · stock restored";
    } else {
      check(int(p.amount, 0, 99999999));
      order.invoice = p.amount;
      note =
        id +
        (order.total === p.amount ? " · Matched" : " · Invoice discrepancy");
    }
  } else throw Error("Unsupported action.");
  return note;
}
const headers = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "content-security-policy":
    "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; style-src 'self' 'unsafe-inline'; form-action 'self'",
};
export default {
  async fetch(req, env) {
    const url = new URL(req.url),
      path = url.pathname.slice(1),
      db = env.DB;
    const json = (data, status = 200, h = {}) =>
      Response.json(data, { status, headers: { ...headers, ...h } });
    if (!path.startsWith("api/")) {
      const key = [
        "",
        "lone-star",
        "cooling",
        "heating",
        "air",
        "flowdesk",
        "commerce",
      ].includes(path)
        ? "index.html"
        : path;
      if (!Object.hasOwn(files, key))
        return new Response("Not found", { status: 404 });
      const photo = key === "house.jpg";
      return new Response(
        photo
          ? Uint8Array.from(atob(files[key]), (x) => x.charCodeAt(0))
          : files[key],
        {
          headers: {
            ...headers,
            "content-type": photo
              ? "image/jpeg"
              : key.endsWith("css")
                ? "text/css"
                : key.endsWith("js")
                  ? "text/javascript"
                  : "text/html; charset=utf-8",
          },
        },
      );
    }
    if (path === "api/price" && req.method === "GET") {
      try {
        const r = await fetch(
          "https://luispazdev-easyshoes-api.spiritedblackbird32.chatgpt.site/api/catalog",
          { redirect: "error", signal: AbortSignal.timeout(4500) },
        );
        const item = (await r.json()).catalog.find(
          (x) => x.id === 1 && x.name === "Motion 01",
        );
        if (!r.ok || !Number.isSafeInteger(item.price) || item.price < 1)
          throw Error();
        return json({ price: item.price });
      } catch {
        return json({ error: "Catalog unavailable" }, 503);
      }
    }
    const read = path === "api/workspace" && req.method === "GET";
    if (
      !read &&
      !(req.method === "POST" && ["api/actions", "api/webhook"].includes(path))
    )
      return json({ error: "Unknown route" }, 404);
    if (
      req.headers.get("sec-fetch-site") === "cross-site" ||
      (!read &&
        (req.headers.get("origin") !== url.origin ||
          req.headers.get("content-type") !== "application/json"))
    )
      return json({ error: "Origin denied" }, 403);
    let key = req.headers
      .get("cookie")
      ?.match(/(?:^|; )lpd29=([a-f0-9-]{36})(?:;|$)/)?.[1];
    const now = Date.now();
    let row =
      key &&
      (await db
        .prepare("SELECT * FROM workspace WHERE id=? AND expires>?")
        .bind(key, now)
        .first());
    if (read) {
      if (!row)
        return json({
          version: 0,
          state: fresh(),
          slots: slots(),
          zips,
          names,
          services,
          rates,
        });
      return json({
        version: row.version,
        state: JSON.parse(row.body),
        slots: slots(),
        zips,
        names,
        services,
        rates,
      });
    }
    if (
      !/^\d{1,5}$/.test(req.headers.get("content-length") || "") ||
      Number(req.headers.get("content-length")) > 12000
    )
      return json({ error: "Request too large" }, 413);
    let p;
    try {
      p = await req.json();
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }
    if (
      !p ||
      typeof p.op !== "string" ||
      (path === "api/webhook") !== (p.op === "event")
    )
      return json({ error: "Invalid command" }, 400);
    if (p.version !== (row?.version ?? 0))
      return json({ error: "Workspace changed. Reload before editing." }, 409);
    const s = row ? JSON.parse(row.body) : fresh();
    if (p.op === "reset") {
      if (s.role !== "Manager")
        return json({ error: "Switch to Manager to reset." }, 403);
      if (
        row &&
        !(
          await db
            .prepare("DELETE FROM workspace WHERE id=? AND version=?")
            .bind(key, row.version)
            .run()
        ).meta.changes
      )
        return json({ error: "Reload before reset." }, 409);
      return json({ note: "Sample restored." });
    }
    if (s.history.filter((x) => now - x.at < 10000).length >= 24)
      return json({ error: "Please wait ten seconds." }, 429);
    let note;
    try {
      note = mutate(s, p);
    } catch (e) {
      return json(
        { error: e instanceof TypeError ? "Invalid sample" : e.message },
        422,
      );
    }
    s.history.unshift({ at: now, note });
    s.history.length = Math.min(80, s.history.length);
    const h = {};
    if (!row) {
      key = crypto.randomUUID();
      await db
        .prepare("DELETE FROM workspace WHERE expires<=?")
        .bind(now)
        .run();
      await db
        .prepare("INSERT INTO workspace VALUES(?,1,?,?)")
        .bind(key, JSON.stringify(s), now + 86400000)
        .run();
      h["set-cookie"] =
        "lpd29=" +
        key +
        "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=86400";
    } else {
      const r = await db
        .prepare(
          "UPDATE workspace SET body=?,version=version+1 WHERE id=? AND version=?",
        )
        .bind(JSON.stringify(s), key, row.version)
        .run();
      if (!r.meta.changes)
        return json({ error: "Reload the latest version." }, 409);
    }
    return json({ note }, 200, h);
  },
};
