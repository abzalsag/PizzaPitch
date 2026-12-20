import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url));
const manifest = JSON.parse(read("../../docs/api/product-photos.json"));
const seed = read("../../database/photos.sql").toString();

test("every seeded photo matches the credited model, source and local asset", () => {
  const matched = new Set();
  const row =
    /^\('([^']+)','((?:''|[^'])*)','((?:''|[^'])*)','([^']+)','[^']*','((?:''|[^'])*)',\d+\)[,;]/gm;
  for (const [, , brand, model, file, origin] of seed.matchAll(row)) {
    assert.match(file, /^[a-z0-9]+\.(jpg|webp|png)$/);
    assert.ok(!matched.has(file), file);
    matched.add(file);
    const ref = manifest[file];
    assert.ok(ref, file);
    assert.equal(ref.model, (brand + " " + model).replaceAll("''", "'"));
    assert.equal(ref.page, origin.replaceAll("''", "'"));
    for (const link of [ref.page, ref.image])
      assert.equal(new URL(link).protocol, "https:");
    const image = read("../public/products/" + file);
    const ext = file.split(".").pop();
    assert.ok(image.length > 2000, file);
    assert.equal(
      image.subarray(0, 2).toString("hex"),
      { jpg: "ffd8", png: "8950", webp: "5249" }[ext],
      file,
    );
  }
  assert.ok(matched.size > 0);
  assert.equal(matched.size, Object.keys(manifest).length);
});
