// All amounts are integer cents. Only an explicit replacement changes a posted amount.
export const sample = [
  ["INV-101", "Elm Bikes", 12550],
  ["INV-102", "River Co.", 34000],
  ["INV-101", "Elm Bikes", 12550],
  ["INV-103", "", 9900],
  ["INV-102", "River Co.", 35000],
];
export function review({
  corrected = false,
  replace = false,
  repeat = false,
} = {}) {
  const ledger = new Map();
  const events = repeat ? [...sample, sample[0]] : sample;
  const rows = events.map(([id, name, amount], index) => {
    if (corrected && index === 3) name = "Oak Goods";
    const existing = ledger.get(id);
    let status = "Posted",
      reason = "New invoice";
    if (!name) {
      status = "Held";
      reason = "Missing supplier";
    } else if (existing) {
      if (existing.amount === amount && existing.name === name) {
        status = "Skipped";
        reason = "Exact repeat";
      } else if (replace && index === 4) {
        status = "Updated";
        reason = "Approved replacement";
        ledger.set(id, { name, amount });
      } else {
        status = "Held";
        reason = "Amount changed";
      }
    } else {
      ledger.set(id, { name, amount });
      if (index === 3) reason = "Supplier supplied";
    }
    return { id, name, amount, status, reason };
  });
  return {
    rows,
    ledger: [...ledger].map(([id, data]) => ({ id, ...data })),
    total: [...ledger.values()].reduce((n, r) => n + r.amount, 0),
  };
}
export function classify(input) {
  const entries = input.map(([id, name, email, company]) => ({
    id,
    name: name.trim().replace(/\s+/g, " "),
    email: email.trim().toLowerCase(),
    company: company.trim().replace(/\s+/g, " "),
  }));
  if (new Set(entries.map((x) => x.id)).size !== entries.length)
    throw Error("Repeated source ID");
  const frequencies = (key) => {
    const freq = new Map();
    for (const row of entries) {
      const k = key(row);
      if (k) freq.set(k, (freq.get(k) || 0) + 1);
    }
    return freq;
  };
  const pair = (x) =>
    JSON.stringify([x.name.toLowerCase(), x.company.toLowerCase()]);
  const names = frequencies(pair),
    emails = frequencies((x) => x.email);
  return entries.map((row) => {
    const issues = [];
    if (!row.name || !row.company) issues.push("Missing name or company");
    if (!/^[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+$/.test(row.email))
      issues.push(row.email ? "Check email" : "Missing email");
    if (emails.get(row.email) > 1) issues.push("Shared email");
    if (names.get(pair(row)) > 1) issues.push("Same name and company");
    return {
      ...row,
      status: issues.length ? "Review" : "Passed",
      reason: issues.join(", "),
    };
  });
}
export const csv = (rows) =>
  rows
    .map((r) =>
      r.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
    )
    .join("\r\n") + "\r\n";
export const usd = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    n / 100,
  );
