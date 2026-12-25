import { csv } from "./logic.mjs";
// Values-only OOXML. Read fixed parts without writing archive entries to disk.
export async function fileText(file) {
  if (!file || file.size > 1000000) throw Error("Choose a sample under 1 MB.");
  if (/\.csv$/i.test(file.name)) return file.text();
  if (!/\.xlsx$/i.test(file.name))
    throw Error("Use CSV or a single-sheet .xlsx file.");
  const a = new Uint8Array(await file.arrayBuffer()),
    v = new DataView(a.buffer),
    decoder = new TextDecoder("utf-8", { fatal: true });
  const u16 = (i) => v.getUint16(i, true),
    u32 = (i) => v.getUint32(i, true);
  function check(b) {
    if (!b)
      throw Error(
        "Use one plain Excel worksheet with values only, no formulas, macros or merged cells.",
      );
  }
  let end = a.length - 22;
  check(end >= 0 && u32(end) === 0x06054b50 && u16(end + 10) <= 128);
  let pos = u32(end + 16);
  const parts = new Map();
  for (let i = 0; i < u16(end + 10); i++) {
    check(u32(pos) === 0x02014b50);
    const name = decoder.decode(a.slice(pos + 46, pos + 46 + u16(pos + 28)));
    check(
      !/vbaProject|externalLinks|worksheets\/sheet(?!1\.xml$)\d/i.test(name),
    );
    if (["xl/sharedStrings.xml", "xl/worksheets/sheet1.xml"].includes(name)) {
      const offset = u32(pos + 42),
        method = u16(pos + 10),
        size = u32(pos + 20);
      check(
        !parts.has(name) &&
          !(u16(pos + 8) & 1) &&
          [0, 8].includes(method) &&
          u32(offset) === 0x04034b50 &&
          u32(pos + 24) < 4000000,
      );
      const start = offset + 30 + u16(offset + 26) + u16(offset + 28);
      check(start + size <= a.length);
      let stream = new Blob([a.slice(start, start + size)]).stream();
      if (method === 8)
        stream = stream.pipeThrough(new DecompressionStream("deflate-raw"));
      const reader = stream.getReader(),
        chunks = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > 4000000) {
          await reader.cancel();
          check(false);
        }
        chunks.push(value);
      }
      check(total === u32(pos + 24));
      const xml = decoder.decode(await new Blob(chunks).arrayBuffer());
      check(!/<!(DOCTYPE|ENTITY)/i.test(xml));
      const doc = new DOMParser().parseFromString(xml, "application/xml");
      check(!doc.querySelector("parsererror, f, mergeCell"));
      parts.set(name, doc);
    }
    pos += 46 + u16(pos + 28) + u16(pos + 30) + u16(pos + 32);
  }
  const sheet = parts.get("xl/worksheets/sheet1.xml");
  check(sheet);
  const many = (x, name) => [...x.getElementsByTagNameNS("*", name)];
  check(!many(sheet, "f").length && !many(sheet, "mergeCell").length);
  const strings = parts.has("xl/sharedStrings.xml")
    ? many(parts.get("xl/sharedStrings.xml"), "si").map((s) => s.textContent)
    : [];
  const rows = many(sheet, "row");
  check(rows.length <= 2001);
  const data = [];
  for (const r of rows) {
    const row = Array(data[0]?.length || 0).fill("");
    for (const c of many(r, "c")) {
      const ref = /^([A-Z]{1,2})\d+$/.exec(c.getAttribute("r"));
      check(ref);
      const j =
        [...ref[1]].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0) - 1;
      check(j < 32 && (!data.length || j < row.length));
      const type = c.getAttribute("t"),
        value = many(c, "v")[0]?.textContent ?? "";
      check([null, "n", "s", "inlineStr", "str"].includes(type));
      row[j] =
        type === "s"
          ? strings[+value]
          : type === "inlineStr"
            ? many(c, "t")
                .map((t) => t.textContent)
                .join("")
            : value;
      check(typeof row[j] === "string");
    }
    if (row.some(Boolean)) data.push(row);
  }
  return csv(data);
}
