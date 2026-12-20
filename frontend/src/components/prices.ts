import type { Offer } from "./Market";
export type PricePoint = {
  listing_id: number | null;
  external_product_id: number | null;
  price: number;
  recorded_at: string;
};
export function series(
  offer: Offer,
  prices: PricePoint[],
  start: number,
  end: number,
) {
  const history = prices
    .filter((p) =>
      offer.listing_id !== null
        ? p.listing_id === offer.listing_id
        : p.external_product_id === offer.external_id,
    )
    .map((p) => ({ time: Date.parse(p.recorded_at), value: p.price }))
    .filter((p) => p.time <= end)
    .sort((a, b) => a.time - b.time);
  if (
    history.length < 2 &&
    (!history.length || history[0].value === offer.price)
  )
    return [{ time: end, value: offer.price }];
  const baseline = history.filter((p) => p.time <= start).at(-1);
  const points = history.filter((p) => p.time > start);
  if (baseline) points.unshift({ time: start, value: baseline.value });
  if (points.at(-1)?.time === end) points.pop();
  points.push({ time: end, value: offer.price });
  return points;
}
