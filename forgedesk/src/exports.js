function documentPDF(q, z) {
  let body = "",
    ink = "0.08 0.22 0.26",
    gold = "1 0.62 0.3";
  const fmt = (x) =>
    "$" +
    x.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  function label(x, y, s, size = 12, color = ink, font = "F") {
    let safe = Array.from(
      String(s),
      (c) =>
        String.fromCharCode(92) +
        (c === "’" ? 146 : c.charCodeAt(0)).toString(8).padStart(3, "0"),
    ).join("");
    body +=
      color +
      " rg BT /" +
      font +
      " " +
      size +
      " Tf " +
      x +
      " " +
      y +
      " Td (" +
      safe +
      ") Tj ET\n";
  }
  function rect(x, y, w, h, c) {
    body += c + " rg " + x + " " + y + " " + w + " " + h + " re f\n";
  }
  const fit = (x, y, s, w, size = 14, col = ink, font = "F") =>
    label(x, y, s, Math.min(size, w / Math.max(1, s.length)), col, font);
  const right = (x, y, s, size = 13, col = ink) =>
    label(x - s.length * 0.556 * size, y, s, size, col);
  rect(0, 0, 612, 792, "0.992 0.985 0.96");
  rect(0, 622, 612, 170, ink);
  rect(46, 743, 22, 3, gold);
  fit(79, 740, q.seller, 455, 13, gold);
  label(44, 665, q.preview ? "Estimate" : "Quote", 48, "1 1 1", "T");
  label(456, 703, "I S S U E D", 9, gold);
  label(456, 679, q.issued, 14, "1 1 1");
  label(46, 583, "P R E P A R E D   F O R", 9);
  fit(46, 555, q.customer, 520, 19);
  fit(46, 530, "Reference   /   " + q.ref, 510, 11);
  rect(45, 463, 522, 34, "0.90 0.93 0.89");
  label(55, 476, "ITEM", 9);
  label(303, 476, "QTY", 9);
  label(370, 476, "USD / EA", 9);
  label(502, 476, "AMOUNT", 9);
  label(55, 431, "Custom laser work", 16, "0.08 0.22 0.26", "T");
  fit(55, 410, q.recipe, 232, 11);
  right(336, 427, String(q.count), 11);
  right(431, 427, z.unit ? fmt(z.unit) : "Bundle", 11);
  right(557, 427, fmt(z.total), 11);
  rect(45, 383, 522, 1, gold);
  label(55, 347, "Total in USD", 24, ink, "T");
  right(556, 347, fmt(z.total), 23);
  label(55, 307, q.preview ? "Proposed deposit" : "Requested deposit", 12);
  right(556, 307, fmt(z.deposit));
  label(55, 278, "Balance after deposit", 12);
  right(556, 278, fmt(z.balance));
  rect(45, 171, 522, 1, gold);
  label(46, 143, "T E R M S", 9);
  label(
    46,
    118,
    "Prices exclude tax. Shipping and delivery dates are subject to confirmation.",
    11,
  );
  label(
    46,
    98,
    "Sample timeline   /   " +
      q.date +
      "   -   Confirm timing with the studio.",
    11,
  );
  label(46, 45, "Sample only - no payment or order.", 16, ink, "T");
  label(530, 45, "1   /   1", 10);
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F 4 0 R /T 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic /Encoding /WinAnsiEncoding >>",
    "<< /Length " + body.length + " >>\nstream\n" + body + "endstream",
  ];
  let pdf = "%PDF-1.4\n",
    xref = "xref\n0 7\n0000000000 65535 f \n";
  objects.forEach((o, i) => {
    xref += String(pdf.length).padStart(10, "0") + " 00000 n \n";
    pdf += i + 1 + " 0 obj\n" + o + "\nendobj\n";
  });
  return (
    pdf +
    xref +
    "trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n" +
    pdf.length +
    "\n%%EOF"
  );
}
function download(name, b) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(b);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function quotePDF(j) {
  const ref = j.id || "Draft",
    total = j.total / 100,
    deposit = Math.round(j.total / 4) / 100;
  const pdf = documentPDF(
    {
      seller: "ForgeDesk / Sample workshop",
      ref,
      preview: !j.id,
      customer: clients[j.client],
      count: j.count,
      issued: new Date(j.time || Date.now()).toISOString().slice(0, 10),
      date: "Pending",
      recipe: products[j.product].name,
    },
    { unit: j.unit / 100, total, deposit, balance: total - deposit },
  );
  download(ref + ".pdf", new Blob([pdf], { type: "application/pdf" }));
}
function zip(files) {
  const parts = [],
    dir = [],
    enc = new TextEncoder();
  const word = (x, n = 2) =>
    Uint8Array.from({ length: n }, (_, i) => (x >>> (8 * i)) & 255);
  let offset = 0;
  for (const [path, s] of Object.entries(files)) {
    const name = enc.encode(path),
      data = enc.encode(s);
    let crc = -1;
    for (const b of data) {
      crc ^= b;
      for (let i = 0; i < 8; i++)
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    const info = [
      word(20),
      word(0),
      word(0),
      word(0),
      word(33),
      word(~crc, 4),
      word(data.length, 4),
      word(data.length, 4),
      word(name.length),
      word(0),
    ];
    parts.push(word(0x04034b50, 4), ...info, name, data);
    dir.push(
      word(0x02014b50, 4),
      word(20),
      ...info,
      word(0),
      word(0),
      word(0),
      word(0, 4),
      word(offset, 4),
      name,
    );
    offset += 30 + name.length + data.length;
  }
  const n = word(Object.keys(files).length);
  return new Blob(
    [
      ...parts,
      ...dir,
      word(0x06054b50, 4),
      word(0),
      word(0),
      n,
      n,
      word(
        dir.reduce((n, d) => n + d.length, 0),
        4,
      ),
      word(offset, 4),
      word(0),
    ],
    {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  );
}
function workbook(s) {
  const rows = [
    [
      "Job",
      "Customer",
      "Product",
      "Qty",
      "Stage",
      "Quote USD",
      "Planned USD",
      "Actual USD",
      "Lots",
    ],
    ...s.jobs.map((j) => [
      j.id,
      clients[j.client],
      products[j.product].name,
      j.count,
      j.stage,
      j.total / 100,
      j.cost / 100,
      j.actualCost ? j.actualCost / 100 : "",
      j.lots?.map((l) => l.id + " x " + l.used).join(", ") || "",
    ]),
  ];
  const ns = "http://schemas.openxmlformats.org/",
    rel = ns + "officeDocument/2006/relationships",
    sheet = ns + "spreadsheetml/2006/main";
  const link = (type, target) =>
    '<Relationships xmlns="' +
    ns +
    'package/2006/relationships"><Relationship Id="rId1" Type="' +
    rel +
    "/" +
    type +
    '" Target="' +
    target +
    '"/></Relationships>';
  const xml = rows
    .map(
      (row) =>
        "<row>" +
        row
          .map((x) =>
            typeof x === "number"
              ? "<c><v>" + x + "</v></c>"
              : '<c t="inlineStr"><is><t>' +
                x.replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
                "</t></is></c>",
          )
          .join("") +
        "</row>",
    )
    .join("");
  download(
    "ForgeDesk.xlsx",
    zip({
      "[Content_Types].xml":
        '<Types xmlns="' +
        ns +
        'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      "_rels/.rels": link("officeDocument", "xl/workbook.xml"),
      "xl/workbook.xml":
        '<workbook xmlns="' +
        sheet +
        '" xmlns:r="' +
        rel +
        '"><sheets><sheet name="Jobs" sheetId="1" r:id="rId1"/></sheets></workbook>',
      "xl/_rels/workbook.xml.rels": link("worksheet", "worksheets/sheet1.xml"),
      "xl/worksheets/sheet1.xml":
        '<worksheet xmlns="' +
        sheet +
        '"><cols><col min="1" max="9" width="22" customWidth="1"/></cols><sheetData>' +
        xml +
        "</sheetData></worksheet>",
    }),
  );
}
