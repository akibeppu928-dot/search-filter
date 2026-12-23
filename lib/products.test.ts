import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ALL,
  categoriesOf,
  filterProducts,
  normalizeCategory,
  parseQuery,
  toQueryString,
  type Product,
} from "./products.ts";

const products: Product[] = JSON.parse(
  readFileSync(new URL("../public/products.json", import.meta.url), "utf8"),
);

test("サンプルデータは30件", () => {
  assert.equal(products.length, 30);
});

test("条件なしなら全件", () => {
  assert.equal(filterProducts(products, { q: "", category: ALL }).length, 30);
});

test("テキスト検索(商品名・品番)", () => {
  const r = filterProducts(products, { q: "テープ", category: ALL });
  assert.ok(r.length > 0);
  assert.ok(r.every((p) => p.name.includes("テープ") || p.sku.includes("テープ")));
  assert.equal(filterProducts(products, { q: "tpe-048", category: ALL }).length, 1);
});

test("全角・半角と大文字・小文字の違いを吸収する", () => {
  const a = filterProducts(products, { q: "ＢＯＸ", category: ALL });
  const b = filterProducts(products, { q: "box", category: ALL });
  assert.equal(a.length, b.length);
  assert.ok(a.length > 0);
});

test("ひらがなでもカタカナの商品名が見つかる", () => {
  const hira = filterProducts(products, { q: "てーぷ", category: ALL });
  const kata = filterProducts(products, { q: "テープ", category: ALL });
  assert.ok(kata.length > 0);
  assert.deepEqual(hira, kata);
});

test("スペース区切りはAND検索", () => {
  const r = filterProducts(products, { q: "段ボール 80", category: ALL });
  assert.equal(r.length, 1);
});

test("カテゴリ絞り込みと検索の組み合わせ", () => {
  const r = filterProducts(products, { q: "手袋", category: "安全用品" });
  assert.equal(r.length, 2);
  assert.equal(filterProducts(products, { q: "手袋", category: "事務用品" }).length, 0);
});

test("0件のとき空配列", () => {
  assert.deepEqual(filterProducts(products, { q: "存在しない商品", category: ALL }), []);
});

test("URLクエリの往復で条件が再現される", () => {
  const query = { q: "段ボール 80", category: "梱包資材" };
  const qs = toQueryString(query);
  assert.deepEqual(parseQuery(new URLSearchParams(qs)), query);
  assert.equal(toQueryString({ q: "", category: ALL }), "");
});

test("カテゴリは6種類", () => {
  assert.equal(categoriesOf(products).length, 6);
});

test("一覧に無いカテゴリは「すべて」として扱う", () => {
  const categories = categoriesOf(products);
  const unknown = normalizeCategory({ q: "テープ", category: "旧カテゴリ" }, categories);
  assert.deepEqual(unknown, { q: "テープ", category: ALL });
  const known = { q: "", category: "安全用品" };
  assert.deepEqual(normalizeCategory(known, categories), known);
});

test("絞り込みは100ms以内(30件・1000回の最大値で確認)", () => {
  let max = 0;
  for (let i = 0; i < 1000; i++) {
    const t = performance.now();
    filterProducts(products, { q: "テープ 透明", category: "テープ・ラベル" });
    max = Math.max(max, performance.now() - t);
  }
  assert.ok(max < 100, `最大 ${max}ms`);
});
