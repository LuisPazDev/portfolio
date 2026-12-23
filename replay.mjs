// Rehearse a lost acknowledgement. Only the receipt key identifies a sale.
export const receipt = Object.freeze({ id: "ES-1042", cents: 9800 });
export function deliver(previous, order, acknowledged = true) {
  const existing = previous.find(item => item.id === order.id);
  if (existing && existing.cents !== order.cents)
    throw new Error("Conflicting total");
  if (!Number.isSafeInteger(order.cents) || order.cents < 1 || !order.id)
    throw new Error("Invalid receipt");
  return {
    records: existing ? previous : [...previous, { ...order }],
    attempts: 1,
    confirmed: acknowledged,
    repeated: Boolean(existing)
  };
}
export const start = () => deliver([], receipt, false);
export function retry(state) {
  return { ...deliver(state.records, receipt), attempts: state.attempts + 1 };
}
