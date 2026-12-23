export type Product = {
  id: number;
  name: string;
  sku: string;
  category: string;
  stock: number;
  price: number;
  location: string;
};

export type Query = { q: string; category: string };

export const ALL = "all";

/** URLの検索パラメータから条件を取り出す(想定外の値は空として扱う) */
export function parseQuery(params: { get(name: string): string | null }): Query {
  return {
    q: (params.get("q") ?? "").slice(0, 100),
    category: params.get("category") ?? ALL,
  };
}

/** 条件をURLクエリ文字列にする(空の条件は含めない) */
export function toQueryString(query: Query): string {
  const sp = new URLSearchParams();
  if (query.q.trim() !== "") sp.set("q", query.q);
  if (query.category !== ALL) sp.set("category", query.category);
  return sp.toString();
}

/** 全角半角・大文字小文字・ひらがなカタカナの違いをそろえる */
const norm = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

/** 商品名・品番・保管場所をスペース区切りのAND検索 + カテゴリ絞り込み */
export function filterProducts(products: Product[], query: Query): Product[] {
  const words = norm(query.q).split(/\s+/).filter(Boolean);
  return products.filter((p) => {
    if (query.category !== ALL && p.category !== query.category) return false;
    const target = norm(`${p.name} ${p.sku} ${p.location}`);
    return words.every((w) => target.includes(w));
  });
}

export function categoriesOf(products: Product[]): string[] {
  return Array.from(new Set(products.map((p) => p.category)));
}

/** 一覧に無いカテゴリ(名前を変える前の共有URLなど)は「すべて」として扱う */
export function normalizeCategory(query: Query, categories: string[]): Query {
  return categories.includes(query.category) ? query : { ...query, category: ALL };
}
