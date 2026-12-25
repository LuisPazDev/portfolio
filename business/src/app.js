import { fileText } from "./sheet.mjs";
import { csv, usd } from "./logic.mjs";
const $ = (s) => document.querySelector(s),
  root = $("#root"),
  page = location.pathname.slice(1),
  flow = page === "flowdesk",
  hub = page === "commerce",
  slugs = ["cooling", "heating", "air"],
  focus = slugs.indexOf(page);
const stages = ["New", "Qualified", "Quoted", "Won"],
  num = (n) => usd(n * 100).replace(".00", ""),
  options = (arr, selected) =>
    arr
      .map((x) => `<option ${x === selected ? "selected" : ""}>${x}</option>`)
      .join(""),
  button = (label, cmd, cl = "") =>
    `<button class="${cl}" data-do="${cmd}">${label}</button>`;
let data,
  s,
  busy = false,
  section = location.hash.slice(1),
  picked = 0;
const notify = (msg, bad = false) => {
  const box = $("#alert");
  box.textContent = msg;
  box.className = bad ? "error" : "";
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => (box.textContent = ""), 6500);
};
const nav = `<footer>Fictional data · 24-hour browser workspace <a href="/lone-star">Lone Star</a> <a href="/flowdesk">FlowDesk</a> <a href="/commerce">Commerce Hub</a> <a href="https://luispazdev.github.io/portfolio/">Portfolio ↗</a></footer>`;
async function load() {
  const response = await fetch("/api/workspace", { cache: "no-store" });
  if (!response.ok) throw Error("Workspace unavailable. Reload to retry.");
  data = await response.json();
  s = data.state;
  document.title =
    (flow
      ? "FlowDesk CRM"
      : hub
        ? "Commerce Operations Hub"
        : focus < 0
          ? "Lone Star Home Services"
          : data.services[focus] + " | Lone Star") + " · Luis Paz Dev demo";
  document.body.className = flow ? "flow" : hub ? "hub" : "home";
  root.innerHTML = (flow || hub ? desk() : home()) + nav;
  if (!flow && !hub) estimate();
}
async function send(p) {
  if (busy) return;
  busy = true;
  root.inert = true;
  $("#reset").disabled = true;
  notify("Saving changes…");
  try {
    const r = await fetch(p.op === "event" ? "/api/webhook" : "/api/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...p, version: data.version }),
    });
    const j = await r.json();
    if (!r.ok) {
      if (r.status === 409) await load();
      throw Error(j.error);
    }
    await load();
    notify(j.note);
    if (p.op === "book") {
      $("#booking").innerHTML =
        `<p class="tag">Reserved in this demo</p><h2>${j.note}</h2><p>${p.slot} Central · No technician will be dispatched.</p><a class="primary" href="/flowdesk">Track request in FlowDesk →</a>`;
      $("#booking").scrollIntoView();
    }
  } catch (e) {
    notify(e.message, true);
  } finally {
    busy = false;
    root.inert = false;
    $("#reset").disabled = false;
  }
}
function home() {
  const desc = [
    "Check airflow, inspect the coils and review thermostat settings before peak summer heat.",
    "Review the ignition cycle, inspect the blower and check how evenly rooms warm up.",
    "Identify filter issues, inspect return vents and plan a maintenance schedule.",
  ];
  const open = data.slots.filter((t) => !s.leads.some((l) => l.slot === t));
  return `<header><a class="brand" href="/lone-star"><i>★</i> Lone Star <small>HOME SERVICES</small></a><a href="#services">Services</a><a href="#areas">Service area</a><a class="primary" href="#booking">Book a visit ↗</a></header>
 <main><section class="hero"><div><p class="tag">● &nbsp; North Texas &nbsp; / &nbsp; HVAC care</p><h1>${focus < 0 ? "Your home.<br><em>Comfortably</em><br>in season." : data.services[focus] + "<br><em>at home.</em>"}</h1><p>${focus < 0 ? "Heating, cooling and cleaner air for homes in Irving, Coppell and Dallas. Choose a service and see your estimate before you book." : desc[focus]}</p><a class="primary" href="#booking">Get an estimate →</a></div><figure><img src="/house.jpg" alt="A sunlit home with a backyard pool"><figcaption>★ &nbsp; ${focus < 0 ? "AC tune-ups" : data.services[focus]} from ${num(data.rates[Math.max(0, focus)])}</figcaption></figure></section>
 <section id="services"><p class="tag">01 / Our services</p><h2>What does your home need?</h2><div class="grid">${data.services.map((x, i) => `<a class="card" href="/${slugs[i]}"><strong class="symbol">${["❄", "☀", "≋"][i]}</strong><h3>${x} ↗</h3><p>${desc[i]}</p><b>From ${num(data.rates[i])} / unit</b></a>`).join("")}</div></section>
 <section id="booking"><div><p class="tag">02 / Plan a visit</p><h2>Choose a time.</h2><p>Sample reservation · Central time. No real bookings or charges. Only fictional visitors are available.</p><div id="areas"><b>Covered ZIP codes</b><p>${data.zips.join(" · ")}</p></div></div>
 ${open.length ? `<form id="book"><label>Sample visitor<select name="visitor">${options(data.names.slice(5))}</select></label><label>Service<select name="service">${options(data.services, data.services[Math.max(0, focus)])}</select></label><label>Units<select name="units">${options([1, 2, 3, 4])}</select></label><label>ZIP code<input name="zip" required inputmode="numeric" maxlength="5" pattern="[0-9]{5}" value="75060"></label><input type="hidden" name="website"><label class="wide">Available times<select name="slot">${options(open)}</select></label><output class="wide"></output><button class="primary wide">Reserve sample visit →</button></form>` : "<p>All appointments booked. Reset the demo to start again.</p>"}</section></main>`;
}
function estimate() {
  const f = $("#book");
  if (!f) return;
  const k = f.elements;
  k.zip.setCustomValidity(
    !data.zips.includes(k.zip.value)
      ? "Choose a ZIP in the listed service area."
      : "",
  );
  $("output").textContent =
    "Estimated visit · " +
    num(data.rates[k.service.selectedIndex] * k.units.value);
}
document.addEventListener("input", estimate);
const sum = (a, fn) => a.reduce((r, x) => r + fn(x), 0),
  cards = (a) =>
    `<section class="stats">${a.map(([x, y]) => `<article><small>${x}</small><strong>${y}</strong></article>`).join("")}</section>`;
function desk() {
  const pages = hub
    ? ["Orders", "Inventory", "Invoices", "Activity"]
    : ["Pipeline", "Calendar", "Contacts", "Automation", "Activity"];
  if (!pages.includes(section)) section = pages[0];
  return `<header><a class="brand" href="${location.pathname}"><i>${hub ? "◫" : "◩"}</i> ${hub ? "Commerce Hub" : "FlowDesk"}</a><span class="spacer"></span><small>Role preview</small>${button(s.role + " ⇄", "role")}</header>
 <div class="layout"><aside>${pages.map((x, i) => `<a href="#${x}" ${section === x ? 'aria-current="page"' : ""}><span>${["▦", "◷", "▤", "⚡", "◌"][i]}</span> ${x}</a>`).join("")}<hr><a href="/lone-star">Lone Star ↗</a><a href="${hub ? "/flowdesk" : "/commerce"}">${hub ? "FlowDesk" : "Commerce Hub"} ↗</a></aside>
 <main><div class="row"><div><small class="tag">${hub ? "North Texas / Fulfillment" : "Lone Star / Sales workspace"}</small><h1>${section === "Orders" ? "Order operations" : section === "Pipeline" ? "Sales pipeline" : section}</h1></div>${button("↓ Export CSV", "export")}</div>
 ${s.role === "Viewer" ? "<p>Read-only preview. Switch to Manager to make changes.</p>" : ""}
 ${section === "Activity" ? `<section class="panel"><h2>Event history</h2>${s.history.map((h) => `<p>${new Date(h.at).toLocaleString("en-US")} · ${h.note}</p>`).join("") || "No changes yet. Your next action will appear here."}</section>` : hub ? commerce() : crm()}
 </main></div>`;
}
function importBox(catalog) {
  const example = catalog
    ? "DEMO-01,5500,8,12\nDEMO-02,6200,4,6"
    : "Demo Sky,Sample TX\nDemo Sky,Sample TX\nDemo Ray,Sample AB";
  return `<details class="panel"><summary>Import ${catalog ? "catalog" : "contacts"} · CSV / Excel</summary><p>Only synthetic rows, no headers. Up to 30 lines. ${catalog ? "DEMO-SKU, cents, Irving units, Dallas units. Existing SKUs never overwrite stock." : "Demo Name, Sample ABC. Duplicate name and company pairs are skipped."}</p><form id="batch"><label class="wide">Load a sample file<input type="file" id="upload" accept=".csv,.xlsx"></label><label class="wide">Preview before import<textarea rows="4" name="entries" required>${example}</textarea></label><button>Import batch</button></form></details>`;
}
function crm() {
  const leads = s.leads;
  const deal = (l) =>
    `<button data-do="lead-${l.id}" class="deal"><small>${l.company} · #${l.id}</small><strong>${l.name}</strong><span>${l.service}</span><b>${num(l.amount)}</b><small>${l.owner} · ${l.done ? "Done" : "Follow up"}</small></button>`;
  let l = leads.find((x) => x.id === picked);
  const edit = l
    ? `<section class="panel" id="edit"><div class="row"><h2>${l.name} / #${l.id}</h2>${button("Close", "close")}</div><p>${l.company} · ${l.service} · ${l.zip || "Imported"} · ${l.slot || "No appointment"}</p><form id="update"><label>Stage<select name="stage">${options(stages, stages[l.stage])}</select></label><label>Owner<select name="owner">${options(["Jamie", "Morgan", "Unassigned"], l.owner)}</select></label><label>Quote in USD<input name="amount" type="number" min="1" max="50000" required value="${l.amount}"></label><label>Task<select name="task">${options(["Follow up", "Completed"], l.done ? "Completed" : "Follow up")}</select></label><button>Save deal</button>${button("Print estimate", "print")}</form><p>Saved estimate · ${num(l.amount)} · Fictional proposal · USD</p></section>`
    : "";
  if (section === "Calendar")
    return `<section class="panel"><h2>Upcoming visits · Central time</h2>${
      leads
        .filter((x) => x.slot)
        .sort((a, b) => a.slot.localeCompare(b.slot))
        .map((x) => `<p>${x.slot} · ${x.name} · ${x.owner}</p>`)
        .join("") || "<p>No appointments yet.</p>"
    }<a class="primary" href="/lone-star#booking">Reserve a visit ↗</a></section>`;
  if (section === "Automation")
    return `<section class="panel"><h2>Route incoming visits</h2><p>When enabled, new AC requests go to Jamie and all other bookings go to Morgan. When off, new work stays unassigned. Existing deals keep their owner.</p>${button(s.auto ? "Disable routing" : "Enable routing", "auto")}</section>`;
  if (section === "Contacts")
    return (
      importBox(false) +
      edit +
      `<div class="grid">${leads.map(deal).join("")}</div>`
    );
  return (
    cards([
      ["Open value", num(sum(leads, (x) => (x.stage === 3 ? 0 : x.amount)))],
      ["Open deals", leads.filter((x) => x.stage !== 3).length],
      ["Follow-ups", leads.filter((x) => !x.done).length],
      ["Won", num(sum(leads, (x) => (x.stage === 3 ? x.amount : 0)))],
    ]) +
    edit +
    `<div class="row"><h2>Deals by stage</h2><a class="primary" href="/lone-star#booking">+ Book visit</a></div><p>Select a card to set a quote, assign a task or move the deal.</p><div class="board">${stages
      .map(
        (st, i) =>
          `<section><h3>${st} · ${leads.filter((l) => l.stage === i).length}</h3>${leads
            .filter((l) => l.stage === i)
            .map(deal)
            .join("")}</section>`,
      )
      .join("")}</div>`
  );
}
function commerce() {
  const items = s.products,
    orders = s.orders,
    open = orders.filter((x) => !x.returned);
  const grid = (rows) =>
    `<div class="panel table">${rows.join("") || "<p>Send your first sample event to see the reconciliation.</p>"}</div>`;
  if (section === "Inventory")
    return (
      importBox(true) +
      grid(
        items.map(
          (i) =>
            `<article><b>${i.sku}</b><span>${usd(i.price)}</span><span>Irving · ${i.a}</span><span>Dallas · ${i.b}</span></article>`,
        ),
      )
    );
  if (section === "Invoices")
    return grid(
      orders.map(
        (x) =>
          `<article><b>${x.id}</b><span>${usd(x.total)}</span><b>${x.returned ? "Credited" : x.pending ? "Pending" : x.invoice === null ? "Unchecked" : x.invoice === x.total ? "Matched" : "Off by " + usd(x.invoice - x.total)}</b>${x.returned || x.pending ? "" : `<form class="inline" data-invoice="${x.id}"><label>Invoice USD<input type="number" step=".01" min="0" max="999999.99" required name="bill" value="${(x.invoice ?? x.total) / 100}"></label><button>Compare</button></form>`}</article>`,
      ),
    );
  return (
    cards([
      ["Net sales", usd(sum(open, (x) => x.total))],
      ["Orders", orders.length],
      ["Awaiting receipt", open.filter((x) => x.pending).length],
      ["Units available", sum(items, (i) => i.a + i.b)],
    ]) +
    `<section class="panel"><div class="row"><h2>Incoming orders</h2><small>Webhook simulator</small></div><p>Lose the first confirmation, then retry. The stock total should change only once.</p>
 <form id="event"><label>Order number<input name="ref" required type="number" min="1" max="99999999" value="${1 + Math.max(100, ...orders.filter((x) => x.id.startsWith("WEB")).map((x) => Number(x.id.slice(4))))}"></label><label>Warehouse<select name="site"><option>Irving</option><option>Dallas</option></select></label>
 <label>SKU<select name="sku">${options(items.map((i) => i.sku))}</select></label><label>Units<input name="qty" type="number" min="1" max="20" required value="1"></label><label class="check"><input type="checkbox" name="loss" checked> Lose confirmation</label><button>Send event →</button></form></section>
 <div class="row"><h2>Order ledger</h2><a href="#Inventory">View stock ↗</a></div>` +
    grid(
      orders.map(
        (x) =>
          `<article><b>${x.id}<small>${x.sku} × ${x.qty}</small></b><span>${x.site === "a" ? "Irving" : "Dallas"} · ${usd(x.total)}</span><span class="pill ${x.pending ? "warn" : ""}">${x.returned ? "Returned" : x.pending ? "Receipt missing" : "Confirmed"}</span><div>${x.returned ? "" : button(x.pending ? "Retry" : "Replay", "retry:" + x.id) + (x.pending ? "" : button("Return", "return:" + x.id))}</div></article>`,
      ),
    ) +
    `<section class="grid"><div class="panel"><small>EasyShoes · live catalog</small><h3>Motion 01 / ES-01</h3><p id="check">Compare the demo SKU with the current storefront API price.</p>${button("Check live price", "price")}</div><div class="panel"><small>WooCommerce · local test</small><h3>Replay a sample order</h3><p>Import one recorded order for Motion 01. No live merchant connection.</p>${button("Import Woo order", "woo")}</div></section>`
  );
}
function parse(text) {
  return text
    .trim()
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) =>
      line.split(",").map((v) => v.trim().replace(/^"([^"]*)"$/, "$1")),
    );
}
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target,
    k = f.elements;
  if (!f.reportValidity()) return;
  if (f.id === "book")
    send({
      op: "book",
      person: k.visitor.selectedIndex + 5,
      service: k.service.selectedIndex,
      units: +k.units.value,
      slot: k.slot.value,
      zip: k.zip.value,
      website: k.website.value,
    });
  if (f.id === "update")
    send({
      op: "update",
      id: picked,
      amount: +k.amount.value,
      owner: k.owner.value,
      stage: k.stage.selectedIndex,
      done: k.task.selectedIndex === 1,
    });
  if (f.id === "batch")
    send({ op: hub ? "catalog" : "contacts", rows: parse(k.entries.value) });
  if (f.id === "event")
    send({
      op: "event",
      id: "WEB-" + Number(k.ref.value),
      site: k.site.selectedIndex ? "b" : "a",
      sku: k.sku.value,
      qty: +k.qty.value,
      loss: k.loss.checked,
    });
  if (f.dataset.invoice)
    send({
      op: "invoice",
      id: f.dataset.invoice,
      amount: Math.round(+k.bill.value * 100),
    });
});
document.addEventListener("change", async (e) => {
  if (e.target.id === "upload") {
    const box = $("textarea");
    box.value = "";
    try {
      box.value = await fileText(e.target.files[0]);
    } catch (err) {
      notify(err.message, true);
    }
  }
});
function download() {
  const obj = hub ? (section === "Inventory" ? s.products : s.orders) : s.leads;
  if (!obj.length) return notify("Nothing to export yet.");
  const keys = hub
    ? section === "Inventory"
      ? ["sku", "price", "a", "b"]
      : ["id", "sku", "qty", "site", "total", "pending", "returned", "invoice"]
    : [
        "id",
        "name",
        "company",
        "service",
        "amount",
        "stage",
        "owner",
        "zip",
        "slot",
        "done",
      ];
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([csv([keys, ...obj.map((x) => keys.map((k) => x[k] ?? ""))])], {
      type: "text/csv",
    }),
  );
  link.download = section + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
$("#reset").onclick = () => {
  if (confirm("Clear your demo workspace for all three apps?")) {
    picked = 0;
    send({ op: "reset" });
  }
};
document.addEventListener("click", async (e) => {
  const c = e.target.closest("[data-do]")?.dataset.do;
  if (!c) return;
  e.preventDefault();
  if (c === "role")
    send({ op: "role", role: s.role === "Viewer" ? "Manager" : "Viewer" });
  if (c === "auto") send({ op: c });
  if (c === "export") download();
  if (c === "print") window.print();
  if (c === "price") {
    const box = $("#check");
    box.textContent = "Checking…";
    try {
      const r = await fetch("/api/price");
      const j = await r.json();
      if (!r.ok) throw Error();
      box.textContent =
        "Live API · " +
        usd(j.price) +
        (j.price === 9800 ? " · Matched" : " · Review mismatch");
    } catch {
      box.textContent = "Catalog unavailable. Try again.";
    }
  }
  if (c === "woo") send({ op: "event", site: "a", ...WOO_SAMPLE });
  if (c.startsWith("lead-") || c === "close") {
    picked = Number(c.slice(5));
    root.innerHTML = desk() + nav;
    $("#edit")?.scrollIntoView();
    $("#edit select")?.focus();
  }
  if (c.startsWith("retry:")) {
    const { id, sku, site, qty, total } = s.orders.find(
      (x) => x.id === c.split(":")[1],
    );
    send({ op: "event", id, sku, site, qty, total, currency: "USD" });
  }
  if (c.startsWith("return:")) send({ op: "return", id: c.split(":")[1] });
});
function fail() {
  root.innerHTML =
    '<main><h2>Could not open the workspace.</h2><a href="">Retry</a></main>';
}
onhashchange = () => {
  if (flow || hub) {
    picked = 0;
    section = location.hash.slice(1);
    if (s) {
      root.innerHTML = desk() + nav;
      scrollTo(0, 0);
    }
  }
};
load()
  .then(() => {
    if (!flow && !hub) document.getElementById(section)?.scrollIntoView();
  })
  .catch(fail);

const WOO_SAMPLE = {
  id: "WC-11",
  sku: "ES-01",
  qty: 1,
  total: 9800,
  currency: "USD",
  wc: "11.4.1",
};
