import Replay from "./intro.jsx";
import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { review, classify, csv, usd } from "./logic.mjs";
import contacts from "./contacts.json";
const api =
  "https://luispazdev-easyshoes-api.spiritedblackbird32.chatgpt.site/api";
const clean = classify(contacts);
function File({ rows, name, children }) {
  return (
    <a
      className="download"
      download={name + ".csv"}
      href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv(rows))}
    >
      {children} ↓
    </a>
  );
}
function Invoice() {
  const [choices, set] = useState({});
  const { rows, ledger, total } = review(choices);
  const held = rows.filter((x) => x.status === "Held").length;
  return (
    <>
      <div className="head">
        <div>
          <small>Ledger total</small>
          <strong>{usd(total)}</strong>
        </div>
        <div role="status">
          {ledger.length} unique · {held} held
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Invoice</th>
            <th>Amount</th>
            <th>Decision</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>
                {r.id}
                <small>{r.name || "Unknown"}</small>
              </td>
              <td>{usd(r.amount)}</td>
              <td>
                <span className={r.status}>{r.status}</span>
                <small>{r.reason}</small>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="controls">
        {[
          ["corrected", "Assign INV-103 to Oak Goods"],
          ["replace", "Replace $340 with $350 on INV-102"],
          ["repeat", "Replay INV-101 once more"],
        ].map(([key, title]) => (
          <label key={key}>
            <input
              type="checkbox"
              checked={!!choices[key]}
              onChange={(e) => set({ ...choices, [key]: e.target.checked })}
            />
            {title}
          </label>
        ))}
      </div>
      <div className="actions">
        <button onClick={() => set({})}>Reset</button>
        <File
          name="sample-ledger"
          rows={[
            ["invoice", "supplier", "amount_usd"],
            ...ledger.map((x) => [x.id, x.name, (x.amount / 100).toFixed(2)]),
          ]}
        >
          Export ledger
        </File>
      </div>
    </>
  );
}
function CRM() {
  const [filter, setFilter] = useState("Review");
  const shown = clean.filter((r) => filter === "All" || r.status === filter);
  const rows = [
    ["source_id", "name", "email", "company", "status", "reason"],
    ...shown.map((r) => [r.id, r.name, r.email, r.company, r.status, r.reason]),
  ];
  return (
    <>
      <div className="head">
        <div>
          <small>Sample import</small>
          <strong>{clean.length} contacts</strong>
        </div>
        <div>
          {clean.filter((x) => x.status === "Passed").length} passed ·{" "}
          {clean.filter((x) => x.status === "Review").length} held
        </div>
      </div>
      <div className="switch">
        {["Review", "Passed", "All"].map((f) => (
          <button
            key={f}
            aria-pressed={f === filter}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>
      <p role="status">Showing {shown.length} contacts</p>
      <div
        className="list"
        tabIndex="0"
        role="region"
        aria-label="Contact review"
      >
        {shown.map((x) => (
          <details key={x.id}>
            <summary>
              {x.id} · {x.name || "Name missing"}
              <small>{x.reason || "Passed sample checks"}</small>
            </summary>
            <dl>
              <dt>Company</dt>
              <dd>{x.company}</dd>
              <dt>Original</dt>
              <dd>
                <code>
                  {contacts.find((r) => r[0] === x.id)[2] || "Missing"}
                </code>
              </dd>
              <dt>Normalized</dt>
              <dd>{x.email || "Missing"}</dd>
            </dl>
          </details>
        ))}
      </div>
      <div className="actions">
        <a href="sample.csv" download>
          Source CSV ↓
        </a>
        <File name={"contacts-" + filter.toLowerCase()} rows={rows}>
          Export {shown.length} rows
        </File>
      </div>
      <small>Import IDs as text to preserve leading zeros.</small>
    </>
  );
}
async function request(path, opts = {}) {
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 35000);
  try {
    const r = await fetch(api + path, { ...opts, signal: controller.signal });
    if (!r.ok) throw Error();
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}
function Pricing() {
  const [qty, setQty] = useState(2),
    [size, setSize] = useState("9"),
    [status, setStatus] = useState(""),
    [result, setResult] = useState(null);
  const busy = status === "Checking the live API…";
  async function verify() {
    if (busy) return;
    setStatus("Checking the live API…");
    setResult(null);
    try {
      const { catalog } = await request("/catalog"),
        product = catalog.find((x) => x.id === 1);
      if (
        !product?.options.includes(size) ||
        !Number.isSafeInteger(product.price)
      )
        throw Error();
      const order = {
        items: [{ id: product.id, option: size, quantity: qty }],
      };
      const answer = await request("/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(order),
      });
      if (
        answer.simulation !== true ||
        answer.currency !== "USD" ||
        answer.count !== qty ||
        answer.total !== qty * product.price
      )
        throw Error();
      setResult({ order, answer, price: product.price });
      setStatus("Total verified");
    } catch {
      setStatus("Could not verify the price. Try again.");
    }
  }
  function change(set, value) {
    set(value);
    setResult(null);
    setStatus("");
  }
  return (
    <>
      <div className="head">
        <div>
          <small>EasyShoes · Demo API</small>
          <strong>Motion 01</strong>
        </div>
        <div>US sizes</div>
      </div>
      <img
        className="shoe"
        src="motion.webp"
        alt="Cream Motion 01 sneakers with orange laces"
      />
      <div className="selects">
        <label>
          Size
          <select
            value={size}
            disabled={busy}
            onChange={(e) => change(setSize, e.target.value)}
          >
            {[6, 7, 8, 9, 10, 11, 12].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Pairs
          <select
            value={qty}
            disabled={busy}
            onChange={(e) => change(setQty, Number(e.target.value))}
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      <button className="verify" disabled={busy} onClick={verify}>
        Check price with API
      </button>
      <div role="status">
        {status}
        {result && (
          <strong>
            {qty} × {usd(result.price)} = {usd(result.answer.total)}
          </strong>
        )}
      </div>
      {result && (
        <details>
          <summary>Inspect request and response</summary>
          <pre>
            {JSON.stringify(result.order, null, 2) +
              "\n" +
              JSON.stringify(result.answer, null, 2)}
          </pre>
        </details>
      )}
      <small>Only product ID, size and quantity go to the demo API.</small>
    </>
  );
}
const cases = [
  {
    id: "invoices",
    tab: "Invoice review",
    title: "Catch a duplicate before it changes the total.",
    body: "A batch of five submissions includes a repeat, an invoice without a supplier and a price change. The ledger holds the two uncertain entries for review.",
    action:
      "Replay the first invoice. Then approve the revised amount. The ledger should grow by $10, not $350.",
    note: "This demo checks structured records in your browser. It does not connect to accounting software.",
    Panel: Invoice,
  },
  {
    id: "orders",
    tab: "Order pricing",
    title: "Check a cart against live catalog prices.",
    body: "This EasyShoes example checks Motion 01 sizes and quantities against the pricing API. The original six styles use this service. Carts with newer styles use browser pricing.",
    action:
      "Choose a quantity, request a quote and inspect the response. Change the quantity to invalidate the old result.",
    note: "An updated educational store with a live demo API. It cannot charge a card or reserve stock.",
    Panel: Pricing,
  },
  {
    id: "contacts",
    tab: "CRM cleanup",
    title: "Separate uncertain contacts before import.",
    body: "Shared email addresses can belong to different people. This check standardizes spacing and email case, then flags possible conflicts without merging records.",
    action:
      "Expand a flagged row to see the original email. Switch to Passed to download only the rows that cleared the checks.",
    note: "The records are fictional. No email is sent or verified for delivery. No CRM records are changed.",
    Panel: CRM,
  },
];
function App() {
  const current = () =>
    cases.find((x) => "#" + x.id === location.hash) || cases[0];
  const [selected, set] = useState(current);
  useEffect(() => {
    function open() {
      if (cases.some((x) => "#" + x.id === location.hash)) {
        set(current());
        document.getElementById("root").scrollIntoView();
      }
    }
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return (
    <>
      <div className="tabs" aria-label="Workflow demos">
        {cases.map((x, i) => (
          <a
            key={x.id}
            href={"#" + x.id}
            aria-current={selected === x ? "true" : undefined}
            onClick={() => set(x)}
          >
            {x.tab}
          </a>
        ))}
      </div>
      {cases.map(({ id, title, body, action, note, Panel }, i) => (
        <article key={id} hidden={selected.id !== id}>
          <div className="story">
            <div className="label">
              0{i + 1} / {cases[i].tab}
            </div>
            <h3>{title}</h3>
            <p>{body}</p>
            <div className="tip">
              <b>Try this</b>
              <p>{action}</p>
            </div>
            {id === "orders" && (
              <div className="links">
                <a href="https://luispazdev.github.io/easyshoes-fe/">
                  Open EasyShoes
                </a>
                <a href="https://github.com/LuisPazDev/easyshoes-be">
                  Backend source
                </a>
              </div>
            )}
            <small>{note}</small>
          </div>
          <div className="panel">
            <Panel />
          </div>
        </article>
      ))}
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
createRoot(document.querySelector("#replay")).render(<Replay />);
