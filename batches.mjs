import { classify, csv } from "./logic.mjs";
export const samples = [
  "vendor,document,cents,revision\nElm Bikes,INV-101,12550,1\nRiver Co,INV-102,34000,1\nElm Bikes,INV-101,12550,1\n,INV-103,9900,1\nRiver Co,INV-102,35000,2",
  "document,revision,vendor,cents\nINV-102,2,River Co,35000\nINV-101,1,Elm Bikes,12550\nINV-102,1,River Co,34000\nINV-103,1,,9900\nINV-101,1,Elm Bikes,12550",
  "cents,document,vendor,revision\n12550,INV-101,Elm Bikes,1\n500,INV-101,Oak Goods,1\n500,INV-101,Oak Goods,1\ninvalid,INV-7,Elm Bikes,1",
];
export const norm = (x) =>
  String(x ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
export function parse(text) {
  if (text.length > 1000000) throw Error("File exceeds 1 MB.");
  const rows = [];
  let row = [],
    cell = "",
    inside = false,
    closed = false;
  const push = () => {
    if (row.length >= 32 || cell.length > 1024)
      throw Error("Use up to 32 columns and 1,024 characters per cell.");
    row.push(cell.trim());
    cell = "";
    closed = false;
  };
  text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n") + "\n";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inside) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        inside = false;
        closed = true;
      }
    } else if (c === "," || c === "\n") {
      push();
      if (c === "\n") {
        if (row.length > 1 || row[0]) rows.push(row);
        row = [];
        if (rows.length > 2001) throw Error("Use up to 2,000 records.");
      }
    } else if (closed) {
      if (!/\s/.test(c)) throw Error("Unexpected text after quotes.");
    } else if (c === '"') {
      if (cell.trim()) throw Error("Invalid quotes.");
      cell = "";
      inside = true;
    } else cell += c;
  }
  if (inside || rows.length < 2)
    throw Error("Check quotes and include a header and at least one record.");
  const head = rows[0].map(norm);
  if (
    head.includes("") ||
    new Set(head).size !== head.length ||
    rows.some((r) => r.length !== head.length)
  )
    throw Error(
      "Use unique column names and the same number of fields on every row.",
    );
  return rows;
}
export const safeCSV = (rows) =>
  csv(
    rows.map((row) =>
      row.map((v) => (/^[\s]*[=+@-]/.test(String(v)) ? "'" + v : v)),
    ),
  );
export function invoices(text, approve = new Set()) {
  const [header, ...lines] = parse(text),
    fields = header.map(norm);
  if (
    !["cents", "document", "revision", "vendor"].every((x) =>
      fields.includes(x),
    ) ||
    fields.some(
      (x) =>
        !["cents", "document", "revision", "vendor", "vendor_id"].includes(x),
    )
  )
    throw Error(
      "Expected vendor, document, cents, revision and optional vendor_id.",
    );
  const groups = new Map(),
    events = [],
    ledger = [],
    pending = [],
    names = new Map();
  for (const values of lines) {
    const {
      vendor,
      document,
      cents,
      revision,
      vendor_id: id = "",
    } = Object.fromEntries(fields.map((k, i) => [k, values[i]]));
    const item = [vendor, document, cents, revision];
    if (
      !vendor ||
      !document ||
      (fields.includes("vendor_id") && !id) ||
      ![cents, revision].every(
        (x) => /^[1-9]\d*$/.test(x) && Number.isSafeInteger(+x),
      )
    ) {
      events.push([...item, "Held: missing or invalid field", id]);
      continue;
    }
    const key = JSON.stringify([id || norm(vendor), norm(document)]);
    if (!groups.has(key))
      groups.set(key, {
        vendor,
        document,
        id,
        revs: new Map(),
        variants: new Set(),
      });
    const g = groups.get(key);
    if (!names.has(id)) names.set(id, new Set());
    names.get(id).add(norm(vendor));
    g.variants.add(vendor);
    if (!g.revs.has(+revision)) g.revs.set(+revision, new Set());
    const amounts = g.revs.get(+revision);
    if (amounts.has(+cents))
      events.push([
        ...item,
        vendor !== g.vendor
          ? "Held: check vendor spelling"
          : "Skipped: exact repeat",
        id,
      ]);
    amounts.add(+cents);
  }
  let total = 0;
  for (const { vendor, document, id, revs, variants } of groups.values()) {
    let posted = 0;
    for (const [rev, values] of [...revs].sort(([a], [b]) => a - b)) {
      const amount = [...values][0];
      let reason = "Held: conflicting amounts";
      if (id && names.get(id).size > 1) reason = "Held: conflicting vendor ID";
      else if (values.size === 1) {
        const key = JSON.stringify([
          vendor,
          document,
          rev,
          amount,
          posted,
          ...(id ? [id] : []),
        ]);
        if (rev === 1) {
          posted = amount;
          reason = "Posted";
        } else if (rev === 2 && posted && (id || variants.size === 1)) {
          const accepted = approve.has(key);
          pending.push({ vendor, document, id, key, amount, posted, accepted });
          reason = accepted ? "Replacement approved" : "Held: review revision";
          if (accepted) posted = amount;
        } else reason = "Held: verify baseline, vendor or revision";
      }
      events.push([vendor, document, [...values].join(" / "), rev, reason, id]);
    }
    if (posted) ledger.push({ id, vendor, document, posted });
    total += posted;
  }
  if (!Number.isSafeInteger(total)) throw Error("Total exceeds safe range");
  return { total, events, ledger, pending };
}
export const aliases = {
  id: ["id", "key", "contact id"],
  name: ["name", "contact", "full name"],
  email: ["email", "mailbox", "email address"],
  company: ["company", "organization", "business"],
  phone: ["phone", "telephone", "mobile"],
};
export const mapping = (head) =>
  Object.fromEntries(
    Object.entries(aliases).map(([k, a]) => [
      k,
      head.findIndex((h) => a.includes(norm(h))),
    ]),
  );
export function phoneNumber(v) {
  if (!v) return "";
  const s = v.replace(/[\s().-]/g, "").replace(/^00/, "+");
  if (/^(?:\+?1)?[2-9]\d{2}55501\d{2}$/.test(s)) return "+1" + s.slice(-10);
  if (/^(?:\+44|0)7700900\d{3}$/.test(s)) return "+44" + s.slice(-10);
  throw Error(
    "Use fictional +1 214 555 01xx or +44 7700 900xxx numbers, or omit the phone column.",
  );
}
export function mapContacts([head, ...lines], m = mapping(head)) {
  const used = Object.values(m).filter((i) => i >= 0);
  if (
    new Set(used).size !== used.length ||
    ["id", "email", "name", "company"].some((k) => !head[m[k]])
  )
    throw Error("Assign each required column once.");
  return lines.map((r, i) => {
    const id = r[m.id],
      mail = r[m.email];
    if (
      !/^\d{1,12}$/.test(id) ||
      (mail && mail !== "user12@" && !/^[^@]+@example\.org$/i.test(mail))
    )
      throw Error(
        "Row " +
          (i + 2) +
          " needs a numeric ID and fictional example.org email or blank.",
      );
    return [id, r[m.name], mail, r[m.company], phoneNumber(r[m.phone])];
  });
}
export function contacts(rows) {
  const unique = new Map();
  for (const row of rows) {
    const previous = unique.get(row[0]);
    if (previous && JSON.stringify(previous) !== JSON.stringify(row))
      throw Error("Conflicting source ID " + row[0]);
    unique.set(row[0], row);
  }
  const people = classify([...unique.values()]),
    index = new Map();
  for (const r of people) {
    r.phone = unique.get(r.id)[4] || "";
    r.matches = new Set();
    const name = norm(r.name).replace(/[^a-z0-9]/g, "");
    const keys = [
      r.email && "mail:" + r.email,
      r.phone && "phone:" + r.phone,
      name && "name:" + norm(r.company) + "|" + name,
    ];
    if (
      name.length >= 6 &&
      name.length <= 60 &&
      !/\d/.test(name) &&
      r.company
    ) {
      for (let j = 0; j <= name.length; j++)
        keys.push(
          "similar:" +
            norm(r.company) +
            "|" +
            (name.slice(0, j) + name.slice(j + 1)),
        );
    }
    for (const k of new Set(keys.filter(Boolean))) {
      if (!index.has(k)) index.set(k, []);
      index.get(k).push(r);
    }
  }
  for (const [k, group] of index)
    if (group.length > 1) {
      for (const r of group) {
        const other = group[0] === r ? group[1] : group[0];
        for (const v of group.slice(0, 6)) if (v !== r) r.matches.add(v.id);
        const reason = k.startsWith("phone:")
          ? "Shared phone"
          : k.startsWith("similar:") && norm(r.name) !== norm(other.name)
            ? "Similar name"
            : k.startsWith("name:") && !r.reason.includes("Same name")
              ? "Similar name"
              : "";
        if (reason && !r.reason.includes(reason)) {
          r.reason = [r.reason, reason].filter(Boolean).join(", ");
          r.status = "Review";
        }
      }
    }
  return people.map((r) => ({ ...r, matches: [...r.matches] }));
}
