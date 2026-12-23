"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ALL,
  categoriesOf,
  filterProducts,
  normalizeCategory,
  parseQuery,
  toQueryString,
  type Product,
  type Query,
} from "@/lib/products";

export default function ProductSearch() {
  const searchParams = useSearchParams();
  // URLが条件の正本。入力中の文字は手元の状態で持ち、変更のたびURLへ反映する
  const [query, setQuery] = useState<Query>(() => parseQuery(searchParams));
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/products.json")
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<Product[]>;
      })
      .then(setProducts)
      .catch(() => setError(true));
  }, []);

  // 戻る/進むなどでURLが変わったときに画面の条件を合わせる(描画中の状態調整)
  const paramsKey = searchParams.toString();
  const [seenKey, setSeenKey] = useState(paramsKey);
  if (seenKey !== paramsKey) {
    setSeenKey(paramsKey);
    setQuery(parseQuery(searchParams));
  }

  function update(next: Query) {
    setQuery(next);
    const qs = toQueryString(next);
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }

  const categories = useMemo(() => (products ? categoriesOf(products) : []), [products]);
  // カテゴリの一覧は読み込み後に分かるので、表示と絞り込みに使う条件はここでそろえる
  const effective = normalizeCategory(query, categories);
  const results = products ? filterProducts(products, effective) : [];

  if (error) {
    return (
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
        商品データを読み込めませんでした。ページを再読み込みしてください。
      </p>
    );
  }
  if (!products) {
    return <p className="py-10 text-center text-slate-500">読み込み中…</p>;
  }

  const isFiltered = effective.q.trim() !== "" || effective.category !== ALL;

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="q" className="mb-1 block text-sm font-medium text-slate-700">
          キーワード(商品名・品番・保管場所。スペースで複数指定)
        </label>
        <input
          id="q"
          type="search"
          value={query.q}
          onChange={(e) => update({ ...effective, q: e.target.value })}
          placeholder="例: テープ、BOX-080、A-03"
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/30"
        />
      </div>

      <div role="group" aria-label="カテゴリ" className="flex flex-wrap gap-2">
        {[ALL, ...categories].map((c) => {
          const active = effective.category === c;
          return (
            <button
              key={c}
              type="button"
              aria-pressed={active}
              onClick={() => update({ ...effective, category: c })}
              className={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors ${
                active
                  ? "border-teal-700 bg-teal-700 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {c === ALL ? "すべて" : c}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-sm text-slate-600" aria-live="polite">
        <p>
          <strong className="text-base text-slate-900">{results.length}</strong> 件 / 全{" "}
          {products.length} 件
        </p>
        {isFiltered && (
          <button
            type="button"
            onClick={() => update({ q: "", category: ALL })}
            className="min-h-11 px-2 text-teal-700 underline underline-offset-2"
          >
            条件をクリア
          </button>
        )}
      </div>

      {results.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-lg font-medium text-slate-800">条件に合う商品がありません</p>
          <p className="mt-2 text-sm text-slate-500">
            キーワードを短くするか、カテゴリを「すべて」に戻してみてください。
          </p>
          <button
            type="button"
            onClick={() => update({ q: "", category: ALL })}
            className="mt-5 min-h-11 rounded-lg bg-teal-700 px-5 text-sm font-medium text-white hover:bg-teal-800"
          >
            条件をクリアして全件を表示
          </button>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((p) => (
            <li key={p.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-teal-700">{p.category}</p>
              <h2 className="mt-1 break-words text-base font-semibold text-slate-900">{p.name}</h2>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                <dt className="text-slate-500">品番</dt>
                <dd className="font-mono text-slate-800">{p.sku}</dd>
                <dt className="text-slate-500">在庫</dt>
                <dd className={p.stock <= 10 ? "font-semibold text-amber-700" : "text-slate-800"}>
                  {p.stock} 個{p.stock <= 10 && "(残りわずか)"}
                </dd>
                <dt className="text-slate-500">単価</dt>
                <dd className="text-slate-800">{p.price.toLocaleString("ja-JP")} 円</dd>
                <dt className="text-slate-500">保管場所</dt>
                <dd className="text-slate-800">{p.location}</dd>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
