const $ = (id) => document.getElementById(id);
const usd = (c) =>
  (c / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const pages = {
  estimate: "Estimator",
  jobs: "Production",
  stock: "Inventory",
  crm: "CRM",
  reports: "Reports",
};
let state,
  version,
  busy = false,
  form = { ...initial },
  timer;
const time = (t) =>
  new Date(t).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
function notify(text, err = false) {
  const el = $("notice");
  el.textContent = text;
  el.className = err ? "error" : "ok";
  clearTimeout(timer);
  timer = setTimeout(() => (el.className = ""), 5200);
}
async function request(data) {
  if (busy) return;
  busy = true;
  try {
    const res = await fetch(
      data ? "/api/actions" : "/api/workspace",
      data
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...data, scope: state.scope, version }),
          }
        : {},
    );
    const r = await res.json();
    if (!res.ok) throw Error(r.error);
    state = r.state;
    version = r.version;
    if (r.note) notify(r.note);
    if (data?.op === "reset") {
      form = { ...initial };
      location.hash = "estimate";
    }
    if (data?.op === "quote") location.hash = "jobs";
    render();
  } catch (e) {
    notify(
      e.message || "Connection lost. Reload to check the last action.",
      true,
    );
    if (!state)
      $("page").innerHTML =
        '<h1>Workshop unavailable</h1><button onclick="">Reload</button>'.replace(
          'onclick=""',
          'id="retry"',
        );
  } finally {
    busy = false;
  }
}
const button = (label, act, id = "", style = "") =>
  `<button type="button" class="${style}" data-act="${act}" data-id="${id}">${label}</button>`;
const title = (t, sub, actions = "") =>
  `<div class="heading"><div><div class="eyebrow">WORKSHOP &nbsp; / &nbsp; OPERATIONS</div><h1>${t}</h1><p>${sub}</p></div><div class="actions">${actions}</div></div>`;
const num = (key, name, min, max, val = form[key]) =>
  `<label>${name}<input type="number" required min="${min}" max="${max}" step="1" name="${key}" value="${val}"></label>`;
const options = (list, v) =>
  list
    .map(
      (n, i) =>
        `<option value="${i}" ${i === v ? "selected" : ""}>${n}</option>`,
    )
    .join("");
function estimator() {
  $("page").innerHTML =
    title(
      "Job estimator",
      "See how one more piece changes your cost and margin.",
      button("Download PDF", "pdf") +
        button("Save quote →", "quote", "", "primary"),
    ) +
    `<div class="grid">
 <form id="spec" class="panel"><h2>Job details</h2><label>Customer<select name="client">${options(clients, form.client)}</select></label><label>Product<select name="product">${options(
   products.map((p) => p.name),
   form.product,
 )}</select></label>
 <div class="pair">${num("count", "Finished pieces", 1, 500)}${num("lost", "Expected rejects", 0, 30)}</div>
 <div id="quick"></div>
 ${num("margin", "Target margin (%)", 0, 75)}
 <details><summary>Rates & assumptions</summary><div class="pair">${num("rate", "Labor ($/hr)", 1, 200)}${num("machine", "Machine ($/hr)", 1, 200)}</div><p id="rates"></p></details>
 </form>
 <div id="results" aria-live="polite"></div></div>`;
  $("spec").onsubmit = (e) => e.preventDefault();
  $("spec").oninput = update;
  update();
}
function update() {
  const f = $("spec");
  if (!f.checkValidity()) {
    $("results").innerHTML =
      '<div class="panel">Check the highlighted fields to refresh the estimate.</div>';
    return;
  }
  form = Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, +v]));
  const q = plan(form),
    p = products[q.product];
  const samples = [
    [22, 23, 30],
    [6, 7, 10],
    [12, 24, 48],
  ][q.product];
  $("quick").innerHTML = samples
    .map((n) => button(n + " pcs", "sample", n, n === q.count ? "chosen" : ""))
    .join("");
  $("rates").textContent =
    usd(p.price) +
    " per stock unit · " +
    p.yield +
    " pieces per unit · " +
    p.bed +
    " per " +
    p.cycle +
    " min cycle · 15 min setup + " +
    p.active +
    " min active labor per cycle · " +
    usd(p.pack) +
    " packaging per piece · $3 overhead · 10% + $0.45 fee · 25% deposit. Tax excluded.";
  const next = q.cap < 500 ? plan({ ...q, count: q.cap + 1 }) : null;
  const kept = next ? q.unit * next.count : 0;
  const margin = next
    ? (100 * (kept - Math.round(kept / 10) - 45 - next.cost)) / kept
    : 0;
  const alt = next ? plan({ ...q, count: Math.min(next.cap, 500) }) : null;
  const comp = [...new Set([...samples, q.count])]
    .sort((a, b) => a - b)
    .map((count) => plan({ ...q, count }));
  const max = Math.max(...comp.map((j) => j.total));
  $("results").innerHTML =
    `<article class="hero"><div><div class="eyebrow">ESTIMATED QUOTE</div><strong>${usd(q.total)}</strong><span>${usd(q.unit)} per piece &nbsp; · &nbsp; ${q.count} pieces</span></div>
 <div class="figure">${drawing(q)}<small>${p.material.toUpperCase()} &nbsp; / &nbsp; ${q.sheets} STOCK UNITS</small></div>
 <div class="metrics">${[
   ["Production cost", usd(q.cost)],
   ["Contribution", usd(q.profit)],
   ["Margin", ((100 * q.profit) / q.total).toFixed(2) + "%"],
 ]
   .map(([k, v]) => `<div>${k}<b>${v}</b></div>`)
   .join("")}</div></article>
 <div class="insight"><b>${next ? "Capacity break at " + next.count + " pieces" : "Maximum demo capacity"}</b><p>${next ? `Moving to ${next.count} pieces adds ${usd(next.cost - q.cost)} in cost versus ${q.count} pieces. Keeping ${usd(q.unit)} each would leave ${margin.toFixed(2)}% margin. ${alt.count > next.count ? "Compare " + next.count + " for " + usd(next.total) + " with " + alt.count + " for " + usd(alt.total) + "." : ""}` : "Choose a smaller run to compare capacity."}</p></div>
 <article class="panel"><h2>Volume comparison</h2><div class="legend">Quoted price <i></i> Production cost</div>
 ${comp.map((j) => `<button class="bar ${j.count === q.count ? "active" : ""}" data-act="sample" data-id="${j.count}"><span>${j.count} pcs</span><span class="track"><span style="width:${(100 * j.total) / max}%"><i style="width:${(100 * j.cost) / j.total}%"></i></span></span><b>${usd(j.total)}</b></button>`).join("")}
 </article>
 <article class="panel"><h2>Cost breakdown</h2><p>${q.cycles} cycles · ${q.runtime} machine minutes · ${q.minutes} labor minutes</p>${q.parts.map((v, i) => line(["Material", "Machine", "Labor", "Packaging", "Overhead"][i], usd(v))).join("")}${line("Fees outside production cost", usd(q.total - q.profit - q.cost))}</article>`;
}
function drawing(q) {
  const shape = [
    "M0 0H43L56 14L43 28H0Z",
    "M0 0H56V28H0Z",
    "M8 0H49L44 28H13Z",
  ][q.product];
  return `<svg viewBox="0 0 240 124" aria-hidden="true"><g transform="translate(4 28) skewY(-9) scale(1 .88)">${Array.from({ length: 12 }, (_, i) => `<g transform="translate(${(i % 4) * 60} ${Math.floor(i / 4) * 36})"><path d="${shape}" stroke="#ffb886" fill="${i < q.lost ? "#354340" : "#bd6034"}"/><circle cx="43" cy="14" r="3" fill="#192829"/><path d="M15 11h18m-18 5h12" stroke="#ffd2a9"/></g>`).join("")}</g></svg>`;
}
const line = (k, v) => `<div class="line"><span>${k}</span><b>${v}</b></div>`;
function jobs() {
  return (
    title(
      "Production",
      "Save a quote, issue material and record actual time. Non-time costs stay fixed.",
      button("+ New estimate", "new", "", "primary"),
    ) +
    (state.jobs
      .map(
        (
          j,
        ) => `<article class="panel job"><div class="row"><h2>${j.id} &nbsp; ${products[j.product].name}</h2><em>${j.stage}</em></div><p>${clients[j.client]} · ${j.count} pieces · ${time(j.time)}</p>
 ${line("Quoted total", usd(j.total))}${line("Planned cost", usd(j.cost))}${line("Material required", j.sheets + " units")}
 ${j.lots ? line("Issued lots", j.lots.map((l) => l.id + " × " + l.used).join(", ")) : ""}
 ${j.actualCost ? line("Labor / machine", j.actualMinutes + " / " + j.actualRuntime + " min") + line("Actual cost", usd(j.actualCost)) + line("Cost variance", usd(j.actualCost - j.cost)) + line("Actual margin", (((j.profit + j.cost - j.actualCost) * 100) / j.total).toFixed(2) + "%") : ""}
 <div class="actions">${button("Quote PDF", "pdf", j.id)}${j.stage === "Quoted" ? button("Start job →", "start", j.id, "primary") : j.stage === "In production" ? num("minutes", "Actual labor (min)", 1, 50000, j.minutes) + num("runtime", "Machine (min)", 1, 50000, j.runtime) + button("Complete job", "finish", j.id, "primary") : ""}</div></article>`,
      )
      .join("") || empty())
  );
}
const empty = () =>
  '<article class="panel"><h2>No quotes yet</h2><p>Save your first estimate to track the job here.</p><a href="#estimate">Open estimator →</a></article>';
function stock() {
  return (
    title(
      "Inventory",
      "Material is issued oldest lot first when a job starts.",
    ) +
    `<div class="cards">${products
      .map((p, i) => {
        const lots = state.lots.filter((l) => l.product === i);
        return `<article class="panel job"><h2>${p.material}</h2><p>${p.supplier} · ${usd(p.price)} per unit</p><strong>${lots.reduce((n, l) => n + l.left, 0)} units</strong>${lots.map((l) => line(l.id, l.left)).join("")}<div class="actions">${num("qty", "Stock units", 1, 500, 10)}${button("Receive lot", "receive", i, "primary")}</div></article>`;
      })
      .join("")}</div>`
  );
}
function crm() {
  return (
    title(
      "Customer pipeline",
      "Sample CRM · Each saved quote follows the job through production.",
      button("CRM export", "crm"),
    ) +
    (state.jobs
      .map(
        (j) =>
          `<article class="panel job"><div class="row"><h2>${clients[j.client]}</h2><em>${j.stage}</em></div>${line(j.id + " · " + products[j.product].name, usd(j.total))}<div class="actions"><label>Account owner<select>${options(owners, j.owner || 0)}</select></label>${button("Assign", "assign", j.id, "primary")}</div></article>`,
      )
      .join("") || empty())
  );
}
function reports() {
  const done = state.jobs.filter((j) => j.actualCost);
  const sum = (fn) => done.reduce((n, j) => n + fn(j), 0);
  return (
    title(
      "Workshop report",
      "Completed work only. Quotes are not payments.",
      button("Excel workbook", "xlsx") + button("CRM export", "crm"),
    ) +
    `<div class="cards">${[
      ["Completed jobs", done.length],
      ["Actual cost", usd(sum((j) => j.actualCost))],
      ["Contribution", usd(sum((j) => j.profit + j.cost - j.actualCost))],
    ]
      .map(([k, v]) => `<div class="panel">${k}<strong>${v}</strong></div>`)
      .join("")}</div>
 <div class="panel"><h2>Estimated vs. actual cost</h2>${
   done
     .map((j) => {
       let max = Math.max(j.cost, j.actualCost);
       return `<h3>${j.id} · ${clients[j.client]}</h3>${[j.cost, j.actualCost].map((v, i) => `<div class="bar"><span>${i ? "Actual" : "Plan"}</span><span class="track"><span style="width:${(100 * v) / max}%;background:${i ? "#de7440" : "#176459"}"></span></span><b>${usd(v)}</b></div>`).join("")}`;
     })
     .join("") || "<p>Complete a production job to compare costs.</p>"
 }</div>
 <div class="panel"><h2>Activity log</h2>${state.history.map((h) => line(h.note, time(h.at))).join("") || "<p>No activity yet.</p>"}</div>`
  );
}
function render() {
  if (!state) return;
  const v = Object.hasOwn(pages, location.hash.slice(1))
    ? location.hash.slice(1)
    : "estimate";
  $("nav").innerHTML = Object.entries(pages)
    .map(
      ([k, n]) =>
        `<a href="#${k}" ${k === v ? 'aria-current="page"' : ""}>${n}</a>`,
    )
    .join("");
  if (v === "estimate") estimator();
  else $("page").innerHTML = { jobs, stock, reports, crm }[v]();
}
window.onhashchange = () => {
  render();
  window.scrollTo(0, 0);
};
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b || busy) return;
  if (b.id === "retry") return request();
  if (!state) return;
  if (b.id === "reset") {
    if (confirm("Replace all workshop data in this session with samples?"))
      request({ op: "reset" });
    return;
  }
  const { act, id } = b.dataset;
  if (act === "new") {
    form = { ...initial };
    location.hash = "estimate";
    return;
  }
  if (act === "sample") {
    const f = $("spec");
    f.elements.count.value = id;
    update();
    f.reportValidity();
    return;
  }
  if (["quote", "pdf"].includes(act) && !id) {
    if (!$("spec").reportValidity()) return;
    update();
  }
  if (act === "pdf")
    return quotePDF(id ? state.jobs.find((j) => j.id === id) : plan(form));
  if (act === "xlsx") return workbook(state);
  if (act === "crm") {
    try {
      const r = await fetch("/api/crm");
      if (!r.ok) throw Error();
      download("sample-crm.json", await r.blob());
    } catch {
      notify("Reload to recover your session.", true);
    }
    return;
  }
  if (act === "quote") return request({ op: "quote", ...form });
  if (act === "assign")
    return request({
      op: "assign",
      id,
      owner: +b.closest("article").querySelector("select").value,
    });
  if (act === "start") return request({ op: act, id });
  const input = b.closest("article").querySelector("input");
  const rt = b.closest("article").querySelector("[name=runtime]");
  if (input.reportValidity() && (!rt || rt.reportValidity()))
    request(
      act === "finish"
        ? { op: act, id, minutes: +input.value, runtime: +rt.value }
        : { op: act, product: +id, qty: +input.value },
    );
});
request();
