import { Suspense } from "react";
import ProductSearch from "./product-search";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-12">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">在庫検索(サンプル)</h1>
        <p className="mt-2 text-sm text-slate-600">
          倉庫の備品30点を、キーワードとカテゴリで絞り込みます。検索条件はURLに残るので、
          リロードや共有でも同じ結果になります。商品データはすべて架空です。
        </p>
      </header>
      <Suspense fallback={<p className="py-10 text-center text-slate-500">読み込み中…</p>}>
        <ProductSearch />
      </Suspense>
    </main>
  );
}
