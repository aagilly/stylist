import "dotenv/config";
import { DatabaseSync } from "node:sqlite";
import path from "path";

// Opened on first use, so importing this file (e.g. in tests) doesn't touch the database.
let _db: DatabaseSync | undefined;
function getDb(): DatabaseSync {
  return (_db ??= new DatabaseSync(path.resolve("data/stylist.db")));
}

export type Product = {
  product_id: string;
  product_name: string;
  brand_name: string;
  category: string;
  price: number;
  currency: string;
  deeplink: string;
  image_url: string;
  description: string;
  colour: string;
  size: string;
  in_stock: number;
  garment_type: string;
  waistline: string;
  silhouette: string;
  length: string;
  sleeve: string;
  neckline: string;
};

export type ScoredProduct = Product & {
  score: number;
  reasons: string[];
};

export type Preference = {
  dimension: string;
  value: string;
  points: number;
};

function getPreferences(userId: number): Preference[] {
  return getDb().prepare(`
    SELECT dimension, value, points
    FROM scoring_preferences
    WHERE user_id = ?
  `).all(userId) as Preference[];
}

export function scoreProduct(product: Product, preferences: Preference[]): ScoredProduct {
  let points = 0;
  const reasons: string[] = [];

  for (const pref of preferences) {
    const productValue = product[pref.dimension as keyof Product];
    if (productValue === pref.value) {
      points += pref.points;
      if (pref.points > 0) {
        reasons.push(`${pref.dimension}: ${pref.value} (+${pref.points})`);
      }
    }
  }

  return { ...product, score: points, reasons };
}

/** Scores every product, hides those below zero, and sorts best first. */
export function rankProducts(products: Product[], preferences: Preference[]): ScoredProduct[] {
  return products
    .map(product => scoreProduct(product, preferences))
    .filter(product => product.score >= 0)
    .sort((a, b) => b.score - a.score);
}

export function getRankedProducts(userId: number = 1) {
  const preferences = getPreferences(userId);

  const rows = getDb().prepare(`
    SELECT p.*, f.garment_type, f.waistline, f.silhouette, f.length, f.sleeve, f.neckline
    FROM products p
    JOIN fit_attributes f ON p.product_id = f.product_id
    WHERE p.in_stock = 1
  `).all() as Product[];

  return rankProducts(rows, preferences);
}
