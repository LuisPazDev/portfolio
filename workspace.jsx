import React, { useState as use, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  samples,
  invoices,
  contacts,
  parse,
  safeCSV,
  mapContacts,
  mapping,
} from "./batches.mjs";
import { csv, usd } from "./logic.mjs";
import { fileText } from "./sheet.mjs";
import people from "./contacts.json";
import evidence from "./checkout-test.json";
import { advance, emptySync, summary } from "./delivery.mjs";
const routes = {
  invoices: "Invoices",
  contacts: "Contacts",
  sync: "Order sync",
};
function save(file, rows) {
  const a = document.createElement("a");
  a.download = file + ".csv";
  a.href = URL.createObjectURL(
    new Blob([safeCSV(rows)], { type: "text/csv;charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
const now = () => new Date().toISOString();
function Metrics({ values }) {
  return (
    <div className="metrics" role="status">
      {Object.entries(values).map(([key, value]) => (
        <div key={key}>
          <small>{key}</small>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
function Status({ children, good = false }) {
  return <span className={good ? "ok" : "hold"}>{children}</span>;
}
function Heading({ area, title, children }) {
  return (
    <div className="hero">
      <small>{area}</small>
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  );
}
function FileBox({ apply, label }) {
  const [error, E] = use(""),
    [busy, W] = use(false);
  return (
    <>
      <label>
        {label}
        <input
          disabled={busy}
          type="file"
          accept=".csv,.xlsx"
          onChange={async (e) => {
            const node = e.target,
              file = node.files[0];
            if (!file) return;
            W(true);
            E("");
            try {
              const text = await fileText(file);
              if (node.isConnected) apply(text);
            } catch (err) {
              E(err.message + " Previous results retained.");
            } finally {
              node.value = "";
              W(false);
            }
          }}
        />
      </label>
      {busy && <p>Checking sample…</p>}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
function History({ entries, name }) {
  return (
    <details>
      <summary>Decision history · {entries.length}</summary>
      <p>Current session · newest first</p>
      <button
        disabled={!entries.length}
        onClick={() => save(name + "-history", [["UTC", "Action"], ...entries])}
      >
        Export history
      </button>
      {entries.map(([at, text], i) => (
        <p key={i}>
          <time>{at}</time> {text}
        </p>
      ))}
    </details>
  );
}
function useLog() {
  const [log, L] = use([]);
  return [log, (msg) => L((old) => [[now(), msg], ...old])];
}
function PageRows({ rows, render, title = "records" }) {
  const [page, P] = use(0),
    pages = Math.ceil(rows.length / 20),
    at = Math.min(page, Math.max(0, pages - 1));
  return (
    <>
      {rows.length ? (
        rows.slice(at * 20, at * 20 + 20).map(render)
      ) : (
        <p>No matching {title}.</p>
      )}
      {pages > 1 && (
        <div className="row">
          <button onClick={() => P(at - 1)} disabled={!at}>
            Previous
          </button>
          {at + 1} of {pages}
          <button onClick={() => P(at + 1)} disabled={at + 1 === pages}>
            Next
          </button>
        </div>
      )}
    </>
  );
}
function App() {
  const route = () =>
    Object.hasOwn(routes, location.hash.slice(1))
      ? location.hash.slice(1)
      : "sync";
  const [tab, S] = use(route);
  useEffect(() => {
    const on = () => {
      S(route());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  useEffect(() => {
    document.title = routes[tab] + " · Workflow lab | Luis Paz Dev";
  }, [tab]);
  return (
    <>
      <header>
        <div className="wrap row">
          <a href="index.html#work">← Luis Paz Dev</a>
          <small>Workflow lab / Demo</small>
        </div>
      </header>
      <main className="wrap">
        <nav>
          {Object.entries(routes).map(([k, v]) => (
            <a
              key={k}
              href={"#" + k}
              aria-current={tab === k ? "page" : undefined}
            >
              {v}
            </a>
          ))}
        </nav>
        <div hidden={tab !== "invoices"}>
          <Bills />
        </div>
        <div hidden={tab !== "contacts"}>
          <CRM />
        </div>
        <div hidden={tab !== "sync"}>
          <Sync />
        </div>
        <footer>
          <div>
            <b>Have a similar workflow?</b>
            <p>
              These examples run locally with sample data. No live CRM, payments
              or accounting writes.
            </p>
          </div>
          <a href="index.html#contact">Discuss a project ↗</a>
        </footer>
      </main>
    </>
  );
}
function Bills() {
  const [batch, B] = use({ name: "Original", text: samples[0] }),
    [draft, D] = use(samples[0]),
    [approvals, A] = use(new Set()),
    [vendor, V] = use(""),
    [filter, F] = use("All"),
    [log, record] = useLog(),
    [msg, M] = use("");
  const report = React.useMemo(
    () => invoices(batch.text, approvals),
    [batch, approvals],
  );
  const vendors = [
    ...new Set(report.events.map((r) => r[5] || r[0]).filter(Boolean)),
  ].sort();
  const events = report.events.filter(
    (r) =>
      (!vendor || (r[5] || r[0]) === vendor) &&
      (filter === "All" || r[4].startsWith(filter)),
  );
  const ledger = report.ledger.filter(
    (r) => !vendor || (r.id || r.vendor) === vendor,
  );
  const posted = ledger.reduce((n, r) => n + r.posted, 0);
  function load(name, text) {
    invoices(text);
    B({ name, text });
    D(text);
    A(new Set());
    V("");
    F("All");
    M("");
    record("Opened " + name + " · prior approvals cleared");
  }
  function toggle(r) {
    const a = new Set(approvals);
    if (r.accepted) a.delete(r.key);
    else a.add(r.key);
    try {
      const next = invoices(batch.text, a);
      A(a);
      M("");
      record(
        [
          batch.name,
          r.vendor,
          r.id,
          r.document,
          r.accepted ? "Reverted" : "Approved",
          usd(report.total) + " → " + usd(next.total),
        ].join(" · "),
      );
    } catch (e) {
      M(e.message);
    }
  }
  return (
    <>
      <Heading area="01 / Accounts payable" title="Review before posting.">
        A repeated invoice should never raise the balance. Compare the proposed
        change, then approve it or leave it on hold.
      </Heading>
      <Metrics
        values={{
          "Ledger total": usd(report.total),
          "Invoices posted": report.ledger.length,
          "On hold": report.events.filter((r) => r[4].startsWith("Held"))
            .length,
          "Repeats skipped": report.events.filter((r) =>
            r[4].startsWith("Skipped"),
          ).length,
        }}
      />
      <section>
        <div className="row split">
          <h2>Invoice batch</h2>
          <button
            onClick={() =>
              save("invoice-review", [
                [
                  "Vendor",
                  "Document",
                  "Cents",
                  "Revision",
                  "Result",
                  "Vendor ID",
                ],
                ...report.events,
              ])
            }
          >
            Download report ↓
          </button>
        </div>
        <div className="row">
          {["Original", "Reordered", "Two vendors"].map((n, i) => (
            <button
              key={n}
              aria-pressed={batch.name === n}
              onClick={() => {
                if (i < 2 && ["Original", "Reordered"].includes(batch.name)) {
                  B({ name: n, text: samples[i] });
                  D(samples[i]);
                  record("Viewed " + n + " · same batch");
                } else load(n, samples[i]);
              }}
            >
              {n}
            </button>
          ))}
          <button
            onClick={() => {
              B({ ...batch });
              record("Replayed " + batch.name + " · " + usd(report.total));
            }}
          >
            Replay
          </button>
        </div>
        <details>
          <summary>Import CSV or Excel · edit sample</summary>
          <p>
            Fictional data only. Up to 2,000 rows and 1 MB. Use CSV or a single
            .xlsx sheet with plain values. Keep IDs as text. Edits stay in this
            tab. A new import resets approvals.
          </p>
          <p>
            Use vendor, document, cents and revision. Add vendor_id to
            distinguish suppliers with the same name. Without IDs, spelling
            variants may need review. Version 1 posts the original. Version 2
            requires approval.
          </p>
          <FileBox
            label="Load invoice file"
            apply={(text) => load("Imported", text)}
          />
          <label>
            Invoice CSV
            <textarea value={draft} onChange={(e) => D(e.target.value)} />
          </label>
          <div className="row">
            <button
              className="primary"
              onClick={() => {
                try {
                  load("Edited", draft);
                } catch (e) {
                  M(e.message);
                }
              }}
            >
              Check changes
            </button>
            <button onClick={() => save("invoices", parse(samples[0]))}>
              Sample CSV ↓
            </button>
            <a href="invoices.xlsx" download>
              Sample Excel ↓
            </a>
          </div>
        </details>
        {msg && <p role="alert">{msg}</p>}
        {report.pending.length > 0 && (
          <div className="well">
            <div className="row split">
              <h3>Revision review</h3>
              <button
                onClick={() => {
                  A(new Set());
                  record("Reset approvals");
                }}
              >
                Reset approvals
              </button>
            </div>
            <PageRows
              rows={report.pending}
              render={(r) => (
                <div className="line" key={r.key}>
                  <div>
                    <b>
                      {r.vendor} {r.id} · {r.document}
                    </b>
                    <p>
                      {usd(r.posted)} → {usd(r.amount)} ·{" "}
                      {r.amount >= r.posted ? "+" : ""}
                      {usd(r.amount - r.posted)}
                    </p>
                  </div>
                  <button className="primary" onClick={() => toggle(r)}>
                    {r.accepted ? "Undo approval" : "Approve revision"}
                  </button>
                </div>
              )}
            />
          </div>
        )}
      </section>
      <section>
        <div className="row split">
          <h2>Supplier ledger</h2>
          <button
            onClick={() =>
              save("posted", [
                ["Vendor ID", "Vendor", "Document", "Cents"],
                ...ledger.map((r) => [r.id, r.vendor, r.document, r.posted]),
              ])
            }
          >
            Export ledger ↓
          </button>
        </div>
        <div className="row">
          <label>
            Supplier
            <select value={vendor} onChange={(e) => V(e.target.value)}>
              <option value="">All suppliers</option>
              {vendors.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Activity
            <select value={filter} onChange={(e) => F(e.target.value)}>
              {["All", "Posted", "Held", "Skipped", "Replacement"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <b>Supplier total · {usd(posted)}</b>
        </div>
        <p>
          {batch.name} · {events.length} activity entries. Totals count only the
          current approved value per invoice.
        </p>
        <PageRows
          key={JSON.stringify([vendor, filter, batch.name])}
          rows={events}
          render={([name, doc, value, rev, status, id], i) => (
            <div key={i} className="line">
              <div>
                <b>
                  {name || "Missing supplier"} {id}
                </b>
                <p>
                  {doc || "Missing document"} · v{rev}
                </p>
              </div>
              <b>
                {value && Number.isSafeInteger(+value)
                  ? usd(+value)
                  : value || "—"}
              </b>
              <Status good={!status.startsWith("Held")}>{status}</Status>
            </div>
          )}
        />
        <History entries={log} name="invoice" />
      </section>
    </>
  );
}
const built = people.map((r) => [...r, "+121455501" + r[0].slice(-2)]);
const keyCRM = "lp-demo-decisions-22";
function recallCRM() {
  try {
    return JSON.parse(localStorage.getItem(keyCRM)) || {};
  } catch {
    return {};
  }
}
function CRM() {
  const [data, Data] = use(built),
    [file, setFile] = use(null),
    [map, MapCols] = use({}),
    [filter, F] = use("Review"),
    [q, Q] = use(""),
    [decisions, S] = use(recallCRM),
    [choice, C] = use(""),
    [log, record] = useLog(),
    [preview, P] = use(false),
    [error, E] = use(""),
    [memory, W] = use(false);
  const rows = React.useMemo(() => contacts(data), [data]);
  const unresolved = (r) => r.status === "Review" && !decisions[r.id];
  const ready = rows.filter(
    (r) =>
      r.status === "Passed" || ["keep", "primary"].includes(decisions[r.id]),
  );
  const held = rows.filter(unresolved);
  const valid = (r) => !/(Missing|Check email)/.test(r.reason);
  const dest = (id) => Object.values(decisions).includes("merge:" + id);
  const lookup = (id) => rows.find((x) => x.id === id);
  const label = (r) => {
    const v = decisions[r.id];
    return v === "primary"
      ? "Primary"
      : v === "keep"
        ? "Kept separate"
        : v === "exclude"
          ? "Excluded"
          : v?.startsWith("merge:")
            ? "Merged into " + v.slice(6)
            : r.status;
  };
  const shown = rows.filter(
    (r) =>
      (filter === "All" ||
        (filter === "Review" && r.status === "Review") ||
        (filter === "Unresolved" && unresolved(r)) ||
        (filter === "Ready" && ready.includes(r))) &&
      [r.id, r.name, r.email, r.company, r.phone]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  function update(next, msg) {
    S(next);
    record(msg);
    C("");
    P(false);
    E("");
    if (data === built)
      try {
        localStorage.setItem(keyCRM, JSON.stringify(next));
      } catch {
        W(true);
      }
  }
  function decide(r, value, target) {
    const next = { ...decisions };
    if (target) {
      next[target.id] = next[target.id] || "primary";
      next[r.id] = "merge:" + target.id;
    } else if (!value) {
      const to = next[r.id]?.split(":")[1];
      delete next[r.id];
      if (to && next[to] === "primary") delete next[to];
    } else next[r.id] = value;
    update(
      next,
      r.id +
        " · " +
        (target ? "Merged into " + target.id : value || "Decision reversed"),
    );
  }
  function change(next) {
    Data(next);
    S(next === built ? recallCRM() : {});
    P(false);
    Q("");
    F("Review");
    C("");
    setFile(null);
    E("");
    record(
      "Opened " +
        (next === built ? "built-in sample" : "file") +
        " · " +
        next.length +
        " rows",
    );
  }
  function load() {
    try {
      const records = mapContacts(file, map);
      contacts(records);
      change(records);
    } catch (e) {
      E(e.message);
    }
  }
  const exportRows = (name, subset) =>
    save(name, [
      [
        "ID",
        "Name",
        "Email",
        "Company",
        "Phone",
        "Decision",
        "Reason",
        "Merged IDs",
      ],
      ...subset.map((r) => [
        r.id,
        r.name,
        r.email,
        r.company,
        r.phone,
        label(r),
        r.reason,
        Object.keys(decisions)
          .filter((k) => decisions[k] === "merge:" + r.id)
          .join(" "),
      ]),
    ]);
  return (
    <>
      <Heading area="02 / CRM preparation" title="Keep the right contacts.">
        Review shared details before an import. Compare possible matches,
        preserve separate people and preview the records that would reach your
        CRM.
      </Heading>
      <Metrics
        values={{
          "Source IDs": rows.length,
          Ready: ready.length,
          Unresolved: held.length,
          Merged: rows.filter((r) => decisions[r.id]?.startsWith("merge:"))
            .length,
        }}
      />
      <section>
        <div className="row split">
          <h2>{data === built ? "Sample contacts" : "Imported contacts"}</h2>
          <button
            className="primary"
            onClick={() => {
              P(!preview);
              record("CRM preview · " + ready.length + " ready");
            }}
          >
            {preview ? "Close preview" : "Preview CRM import"}
          </button>
        </div>
        <div className="row">
          <button onClick={() => exportRows("ready", ready)}>
            Download ready ↓
          </button>
          <button onClick={() => exportRows("review", held)}>
            Export unresolved ↓
          </button>
          <button
            onClick={() => {
              const count = contacts([...data, ...data]).length;
              record("Replay · " + count + " unique IDs");
              E("");
              P(true);
            }}
          >
            Replay import
          </button>
        </div>
        {preview && (
          <div className="well">
            <h3>Simulated destination · {ready.length} unique IDs</h3>
            <p>
              One upsert per source ID. A retry updates the same row. No live
              CRM writes.
            </p>
            <PageRows
              rows={ready}
              render={(r) => (
                <p key={r.id}>
                  CRM-{r.id} · {r.name} · {r.email}
                </p>
              )}
            />
          </div>
        )}
        <details>
          <summary>Map columns from CSV or Excel</summary>
          <p>
            Fictional data only, up to 2,000 rows and 1 MB. Numeric IDs as text,
            example.org addresses and optional sample phone numbers such as +1
            214 555 0101 or +44 7700 900123. Choose a single sheet with values
            only. Custom decisions stay in this tab.
          </p>
          <div className="row">
            <a href="sample.csv" download>
              Portfolio CSV ↓
            </a>
            <button
              onClick={() =>
                save("contacts-template", [
                  ["id", "name", "email", "company", "phone"],
                  ...built.map((r) => [...r.slice(0, 4), r[4].slice(2)]),
                ])
              }
            >
              Phone sample ↓
            </button>
            <button onClick={() => change(built)}>
              Restore built-in sample
            </button>
          </div>
          <FileBox
            label="Load contact file"
            apply={(text) => {
              const f = parse(text);
              setFile(f);
              MapCols(mapping(f[0]));
              E("");
            }}
          />
          {file && (
            <>
              <div className="row">
                {Object.keys(map).map((k) => (
                  <label key={k}>
                    {k}
                    <select
                      value={map[k]}
                      onChange={(e) =>
                        MapCols({ ...map, [k]: +e.target.value })
                      }
                    >
                      <option value="-1">
                        {k === "phone" ? "Omit" : "Select column"}
                      </option>
                      {file[0].map((v, i) => (
                        <option key={i} value={i}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <button className="primary" onClick={load}>
                Apply mapping
              </button>
            </>
          )}
        </details>
        {error && <p role="alert">{error}</p>}
        {memory && <p>Storage unavailable. Decisions last for this session.</p>}
      </section>
      <section>
        <div className="row split">
          <h2>Review queue</h2>
          <button onClick={() => update({}, "Reset all decisions")}>
            Reset decisions
          </button>
        </div>
        <div className="row">
          {["Review", "Unresolved", "Ready", "All"].map((x) => (
            <button key={x} aria-pressed={filter === x} onClick={() => F(x)}>
              {x}
            </button>
          ))}
          <input
            type="search"
            aria-label="Search contacts"
            placeholder="Search contacts"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </div>
        <p>
          {shown.length} results · Similar names and shared phone numbers are
          signals for review. No automatic merges.
        </p>
        <PageRows
          key={q + filter}
          rows={shown}
          render={(r) => (
            <div className="person" key={r.id}>
              <div className="line">
                <div>
                  <b>
                    {r.id} · {r.name || "Name missing"}
                  </b>
                  <p>
                    {r.company} · {r.email || "Email missing"} {r.phone}
                  </p>
                </div>
                <Status good={!unresolved(r)}>{label(r)}</Status>
              </div>
              <div className="row">
                <span>{r.reason}</span>
                {unresolved(r) && (
                  <>
                    {valid(r) && (
                      <button onClick={() => decide(r, "keep")}>
                        Keep separate
                      </button>
                    )}
                    <button onClick={() => decide(r, "exclude")}>
                      Exclude
                    </button>
                  </>
                )}
                {decisions[r.id] && !dest(r.id) && (
                  <button onClick={() => decide(r, null)}>Undo decision</button>
                )}
                {dest(r.id) && <small>Undo linked merges first</small>}
                {unresolved(r) && r.matches.length > 0 && (
                  <button onClick={() => C(choice === r.id ? "" : r.id)}>
                    Compare matches
                  </button>
                )}
              </div>
              {choice === r.id &&
                r.matches.map((id) => {
                  const t = lookup(id);
                  return (
                    <div key={id} className="well">
                      <div className="pair">
                        {[r, t].map((v) => (
                          <div key={v.id}>
                            <small>ID {v.id}</small>
                            <h3>{v.name}</h3>
                            <p>
                              {v.company}
                              <br />
                              {v.email}
                              <br />
                              {v.phone}
                            </p>
                          </div>
                        ))}
                      </div>
                      {valid(r) &&
                      valid(t) &&
                      !dest(t.id) &&
                      (!decisions[t.id] || decisions[t.id] === "keep") ? (
                        <>
                          <p>
                            Keep all fields from {t.id} and link {r.id} as an
                            alias. The export will contain one record for this
                            pair. Undo restores the alias to review.
                          </p>
                          <button onClick={() => decide(r, null, t)}>
                            Merge {r.id} into {t.id}
                          </button>
                        </>
                      ) : (
                        <p>
                          Choose an eligible record or resolve missing data
                          first.
                        </p>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        />
        <History name="contacts" entries={log} />
      </section>
    </>
  );
}
const deliveryKey = "lpd-order-desk-22";
function Sync() {
  const [memory, W] = use(false);
  const [s, S] = use(() => {
    try {
      const v = JSON.parse(localStorage.getItem(deliveryKey));
      if (v && Array.isArray(v.events) && v.orders && v.records) return v;
    } catch {}
    return emptySync();
  });
  const k = summary(s);
  function update(next) {
    S(next);
    try {
      localStorage.setItem(deliveryKey, JSON.stringify(next));
    } catch {
      W(true);
    }
  }
  function send(...args) {
    update(advance(s, ...args));
  }
  const caption = {
    Queued: "Destination offline. Reconnect and retry.",
    Unconfirmed: "Saved but the reply was lost. Replay the same ID.",
    Conflict: "Different amounts. The destination is unchanged.",
    Confirmed: "Delivery acknowledged.",
  };
  return (
    <>
      <Heading
        area="03 / Integration monitor"
        title="Did the order get through?"
      >
        Send A to simulate a lost confirmation. Retry it to recover the receipt.
        Send B to see why two orders at the same price still count as separate
        sales.
      </Heading>
      <Metrics
        values={{
          "CRM total": usd(k.total),
          "CRM records": k.count,
          "Needs action": k.waiting.length,
          "Event count": k.attempts,
        }}
      />
      <section>
        <div className="row split">
          <h2>Order delivery</h2>
          <Status good={!s.offline}>
            {s.offline ? "Offline simulation" : "Browser simulation"}
          </Status>
        </div>
        <div className="flow">
          <div>
            <small>Store</small>
            <b>{Object.keys(s.orders).length} orders</b>
          </div>
          <span>→</span>
          <div>
            <small>Webhook</small>
            <b>{k.waiting.length} pending</b>
          </div>
          <span>→</span>
          <div>
            <small>CRM</small>
            <b>{k.confirmed} confirmed</b>
          </div>
        </div>
        <div className="row">
          <button
            className="primary"
            onClick={() => send(s.orders.A ? "retry" : "submit", "A")}
          >
            Send A / retry
          </button>
          <button onClick={() => send("submit", "B")}>Send B for $98</button>
          <button
            disabled={!s.records.A}
            onClick={() => send("submit", "A", 9900)}
          >
            Change A to $99
          </button>
          <button onClick={() => send("network")}>
            {s.offline ? "Reconnect" : "Simulate outage"}
          </button>
          <button onClick={() => update(emptySync())}>Reset ledger</button>
        </div>
        {memory && <p>Temporary tab. Storage unavailable.</p>}
      </section>
      <section>
        <div className="row split">
          <h2>Reconciliation</h2>
          <button
            disabled={
              s.offline || !k.waiting.some((o) => o.state !== "Conflict")
            }
            onClick={() =>
              update(
                k.waiting
                  .filter((o) => o.state !== "Conflict")
                  .reduce((d, o) => advance(d, "retry", o.id), s),
              )
            }
          >
            Retry queue
          </button>
        </div>
        {!k.attempts && <p>Send a sample order to compare the two systems.</p>}
        {Object.values(s.orders).map((o) => (
          <div key={o.id} className="line">
            <div>
              <b>
                Order {o.id} · {usd(o.amount)} → CRM{" "}
                {s.records[o.id] ? usd(s.records[o.id]) : "—"}
              </b>
              <p>
                {caption[o.state]} · {o.attempts} events
              </p>
            </div>
            <Status good={o.state === "Confirmed"}>{o.state}</Status>
            {o.state === "Conflict" ? (
              <button
                disabled={s.offline}
                onClick={() => send("resolve", o.id)}
              >
                Restore source to {usd(s.records[o.id])}
              </button>
            ) : (
              o.state !== "Confirmed" && (
                <button
                  disabled={s.offline}
                  onClick={() => send("retry", o.id)}
                >
                  Retry {o.id}
                </button>
              )
            )}
          </div>
        ))}
      </section>
      <section>
        <div className="row split">
          <h2>Webhook history</h2>
          <button
            disabled={!k.attempts}
            onClick={() =>
              save("order-events", [
                ["UTC", "Event", "Order", "Cents", "Result", "Action"],
                ...s.events.map((e) => [
                  e.at,
                  e.id + "-" + e.n,
                  e.id,
                  e.amount,
                  e.state,
                  e.action,
                ]),
              ])
            }
          >
            Export events ↓
          </button>
        </div>
        <PageRows
          rows={s.events}
          title="events yet"
          render={(e) => (
            <div className="line" key={e.id + e.n}>
              <div>
                <b>
                  {e.id}-{e.n} · {e.action} · {usd(e.amount)}
                </b>
                <p>{e.at}</p>
              </div>
              <Status good={e.state === "Confirmed"}>{e.state}</Status>
            </div>
          )}
        />
      </section>
      <section className="proof">
        <small>Separate test / Recorded evidence</small>
        <h2>WooCommerce → Tryton CRM</h2>
        <p>
          In a local integration test, the importer processed synthetic
          WooCommerce order #{evidence.order} twice. Both reads returned the
          same Tryton opportunity. The controls above do not call either system.
        </p>
        {[evidence.created, evidence.retried].map((e) => (
          <div className="line" key={e.result}>
            <b>
              {e.result} · opportunity #{e.opportunity_id}
            </b>
            <b>{usd(e.total_cents)}</b>
          </div>
        ))}
        <div className="row">
          <a href="checkout-test.json" download>
            Download recorded JSON ↓
          </a>
          <a href="https://github.com/LuisPazDev/portfolio#order-recovery-case-study">
            Reproduction notes ↗
          </a>
        </div>
      </section>
    </>
  );
}
createRoot(document.getElementById("lab")).render(<App />);
