const owners = ["Workshop", "Sam", "Alex"];
const products = [
  {
    name: "Maple tags",
    material: "Maple veneer",
    supplier: "Trinity Woods",
    yield: 12,
    price: 900,
    bed: 8,
    cycle: 20,
    active: 5,
    pack: 30,
  },
  {
    name: "Acrylic signs",
    material: "Clear acrylic",
    supplier: "Lake Plastics",
    yield: 4,
    price: 1600,
    bed: 2,
    cycle: 12,
    active: 4,
    pack: 120,
  },
  {
    name: "Engraved tumblers",
    material: "Steel blanks",
    supplier: "River Metals",
    yield: 1,
    price: 550,
    bed: 1,
    cycle: 4,
    active: 2,
    pack: 85,
  },
];
const clients = ["Elm Market", "Oak & Field", "Stone Goods"];
const initial = {
  product: 0,
  client: 0,
  count: 22,
  lost: 2,
  margin: 35,
  rate: 24,
  machine: 18,
};
function int(x, min, max) {
  if (!Number.isSafeInteger(x) || x < min || x > max)
    throw Error("Use whole numbers from " + min + " to " + max + ".");
  return x;
}
function plan(q) {
  const { product, client, count, lost, margin, rate, machine } = q;
  const p = products[int(product, 0, 2)];
  int(client, 0, 2);
  int(count, 1, 500);
  int(lost, 0, 30);
  int(margin, 0, 75);
  int(rate, 1, 200);
  int(machine, 1, 200);
  const pieces = count + lost,
    sheets = Math.ceil(pieces / p.yield),
    cycles = Math.ceil(pieces / p.bed);
  const minutes = 15 + cycles * p.active,
    runtime = cycles * p.cycle;
  const parts = [
    sheets * p.price,
    Math.round((runtime * machine * 100) / 60),
    Math.round((minutes * rate * 100) / 60),
    count * p.pack,
    300,
  ];
  const cost = parts.reduce((a, b) => a + b);
  let unit = Math.ceil(((cost + 45) * 100) / ((90 - margin) * count));
  while (
    (unit * count - Math.round((unit * count) / 10) - 45 - cost) * 100 <
    unit * count * margin
  )
    unit++;
  const total = unit * count,
    profit = total - cost - Math.round(total / 10) - 45;
  return {
    product,
    client,
    count,
    lost,
    margin,
    rate,
    machine,
    sheets,
    cycles,
    minutes,
    runtime,
    parts,
    cost,
    unit,
    total,
    profit,
    cap: Math.min(p.yield * sheets, p.bed * cycles) - lost,
  };
}
function fresh() {
  return {
    scope: crypto.randomUUID(),
    jobs: [],
    history: [],
    lots: products.map((_, i) => ({
      product: i,
      id: "MAT-" + (701 + i),
      left: [12, 8, 40][i],
    })),
  };
}
function change(s, a) {
  const j = s.jobs.find((x) => x.id === a.id);
  if (a.op === "quote") {
    if (s.jobs.length >= 60) throw Error("Demo full. Export before resetting.");
    const q = plan(a);
    const id = "FD-" + (1042 + s.jobs.length);
    s.jobs.unshift({ ...q, id, stage: "Quoted", time: Date.now() });
    return id + " quoted for " + clients[q.client];
  }
  if (a.op === "receive") {
    const product = int(a.product, 0, 2),
      left = int(a.qty, 1, 500);
    if (s.lots.length >= 100) throw Error("Lot limit reached.");
    const id = "MAT-" + (701 + s.lots.length);
    s.lots.push({ product, left, id });
    return id + " received · " + left + " units";
  }
  if (!j) throw Error("Choose a saved job.");
  if (a.op === "assign") {
    j.owner = int(a.owner, 0, 2);
    return j.id + " assigned to " + owners[j.owner];
  }
  if (a.op === "start" && j.stage === "Quoted") {
    const stock = s.lots.filter((l) => l.product === j.product && l.left > 0);
    let need = j.sheets;
    if (stock.reduce((n, l) => n + l.left, 0) < need)
      throw Error("Insufficient material. Receive stock in Inventory first.");
    j.lots = [];
    for (const l of stock) {
      let used = Math.min(l.left, need);
      l.left -= used;
      need -= used;
      j.lots.push({ id: l.id, used });
      if (!need) break;
    }
    j.stage = "In production";
    return j.id + " started · " + j.sheets + " stock units issued";
  }
  if (a.op === "finish" && j.stage === "In production") {
    const mins = int(a.minutes, 1, 50000),
      run = int(a.runtime, 1, 50000);
    j.actualMinutes = mins;
    j.actualRuntime = run;
    j.actualCost =
      j.cost -
      j.parts[2] -
      j.parts[1] +
      Math.round((run * j.machine * 100) / 60) +
      Math.round((mins * j.rate * 100) / 60);
    j.stage = "Complete";
    return j.id + " completed · " + mins + " labor minutes";
  }
  throw Error("Action unavailable for this stage.");
}
