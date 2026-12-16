import { describe, it, expect } from "vitest";
import { scoreProduct, rankProducts, type Product, type Preference } from "./scoring.js";

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    product_id: "p1",
    product_name: "Test dress",
    brand_name: "Brand",
    category: "Dresses",
    price: 50,
    currency: "GBP",
    deeplink: "https://example.com",
    image_url: "",
    description: "",
    colour: "Black",
    size: "12",
    in_stock: 1,
    garment_type: "dress",
    waistline: "high",
    silhouette: "a-line",
    length: "midi",
    sleeve: "short",
    neckline: "v-neck",
    ...overrides,
  };
}

const love = (dimension: string, value: string): Preference => ({ dimension, value, points: 3 });
const like = (dimension: string, value: string): Preference => ({ dimension, value, points: 1 });
const notForMe = (dimension: string, value: string): Preference => ({ dimension, value, points: -99 });

describe("scoreProduct", () => {
  it("scores 0 with no preferences", () => {
    const result = scoreProduct(makeProduct(), []);
    expect(result.score).toBe(0);
    expect(result.reasons).toEqual([]);
  });

  it("adds points for a matching preference", () => {
    expect(scoreProduct(makeProduct(), [love("waistline", "high")]).score).toBe(3);
    expect(scoreProduct(makeProduct(), [like("waistline", "high")]).score).toBe(1);
  });

  it("ignores preferences that don't match the product", () => {
    expect(scoreProduct(makeProduct(), [love("waistline", "low")]).score).toBe(0);
  });

  it("sums points across several matching dimensions", () => {
    const prefs = [love("waistline", "high"), like("sleeve", "short"), love("neckline", "v-neck")];
    expect(scoreProduct(makeProduct(), prefs).score).toBe(7);
  });

  it("a 'not for me' match drags the score below zero", () => {
    const prefs = [love("waistline", "high"), notForMe("sleeve", "short")];
    expect(scoreProduct(makeProduct(), prefs).score).toBe(-96);
  });

  it("records a reason only for positive matches", () => {
    const prefs = [love("waistline", "high"), like("sleeve", "short"), notForMe("neckline", "v-neck")];
    expect(scoreProduct(makeProduct(), prefs).reasons).toEqual([
      "waistline: high (+3)",
      "sleeve: short (+1)",
    ]);
  });

  it("keeps the original product fields", () => {
    const result = scoreProduct(makeProduct({ product_id: "abc" }), []);
    expect(result.product_id).toBe("abc");
  });

  it("does not match when the dimension name is unknown", () => {
    expect(scoreProduct(makeProduct(), [love("nonsense", "high")]).score).toBe(0);
  });
});

describe("rankProducts", () => {
  const prefs = [love("waistline", "high"), like("sleeve", "short"), notForMe("length", "mini")];

  it("sorts highest score first", () => {
    const a = makeProduct({ product_id: "a", waistline: "low", sleeve: "long" }); // 0
    const b = makeProduct({ product_id: "b" }); // 4
    const c = makeProduct({ product_id: "c", sleeve: "long" }); // 3
    expect(rankProducts([a, b, c], prefs).map(p => p.product_id)).toEqual(["b", "c", "a"]);
  });

  it("hides products with a negative score", () => {
    const hidden = makeProduct({ product_id: "hidden", length: "mini" }); // 4 - 99
    const shown = makeProduct({ product_id: "shown" });
    expect(rankProducts([hidden, shown], prefs).map(p => p.product_id)).toEqual(["shown"]);
  });

  it("keeps products that score exactly zero", () => {
    const zero = makeProduct({ waistline: "low", sleeve: "long" });
    expect(rankProducts([zero], prefs)).toHaveLength(1);
  });

  it("returns an empty list when given no products", () => {
    expect(rankProducts([], prefs)).toEqual([]);
  });

  it("does not mutate its input", () => {
    const products = [makeProduct({ product_id: "a", waistline: "low" }), makeProduct({ product_id: "b" })];
    rankProducts(products, prefs);
    expect(products.map(p => p.product_id)).toEqual(["a", "b"]);
  });
});
