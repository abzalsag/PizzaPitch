import test from "node:test";
import assert from "node:assert/strict";
import { series } from "../src/components/prices.ts";

const shop = { listing_id: null, external_id: 3, price: 8200 };
const event = (date, price, shopId = 3) => ({
  external_product_id: shopId,
  listing_id: null,
  price,
  recorded_at: new Date(date).toISOString(),
});

test("earlier price is carried into the range and different stores do not mix", () => {
  const result = series(
    shop,
    [
      event(18, 8200),
      event(7, 9000),
      event(15, 100, 9),
      event(2, 9950),
      event(32, 4500),
    ],
    10,
    20,
  );
  assert.deepEqual(result, [
    { time: 10, value: 9000 },
    { time: 18, value: 8200 },
    { time: 20, value: 8200 },
  ]);
});
test("a new offer has no invented history", () => {
  for (const data of [[], [event(19, 8200)]])
    assert.deepEqual(series(shop, data, 10, 20), [{ time: 20, value: 8200 }]);
});
test("local and external IDs may coincide", () => {
  const local = { listing_id: 3, external_id: null, price: 7300 };
  const history = [
    event(17, 8200),
    { ...event(12, 7500, null), listing_id: 3 },
  ];
  assert.deepEqual(series(local, history, 10, 20), [
    { time: 12, value: 7500 },
    { time: 20, value: 7300 },
  ]);
});
