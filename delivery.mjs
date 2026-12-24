export const emptySync = () => ({
  orders: {},
  records: {},
  events: [],
  offline: false,
});
export function advance(s, op, id = "A", amount = 9800) {
  const d = structuredClone(s);
  if (op === "network") {
    d.offline = !d.offline;
    return d;
  }
  if (!["A", "B"].includes(id) || !["submit", "retry", "resolve"].includes(op))
    throw Error("Unknown event");
  const existing = d.orders[id];
  if (op === "retry") {
    if (!existing) throw Error("Missing source");
    amount = existing.amount;
  }
  if (op === "resolve") {
    if (!d.records[id]) throw Error("Missing destination");
    amount = d.records[id];
  }
  if (![9800, 9900].includes(amount)) throw Error("Invalid amount");
  const stored = d.records[id];
  let state = "Confirmed";
  if (d.offline) state = "Queued";
  else if (stored && stored !== amount) state = "Conflict";
  else if (!stored) {
    d.records[id] = amount;
    if (id === "A") state = "Unconfirmed";
  }
  const n = (existing?.attempts || 0) + 1;
  d.orders[id] = { id, amount, state, attempts: n };
  d.events.unshift({
    at: new Date().toISOString(),
    id,
    amount,
    state,
    n,
    action:
      op === "resolve"
        ? "Restore source"
        : d.offline
          ? "Delivery deferred"
          : stored === amount
            ? "Matched existing"
            : stored
              ? "Amount mismatch"
              : "Created record",
  });
  return d;
}
export function summary(s) {
  const rows = Object.values(s.orders),
    amounts = Object.values(s.records);
  return {
    total: amounts.reduce((a, b) => a + b, 0),
    count: amounts.length,
    waiting: rows.filter((o) => o.state !== "Confirmed"),
    confirmed: rows.filter((o) => o.state === "Confirmed").length,
    attempts: s.events.length,
  };
}
