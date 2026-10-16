import { DatabaseSync, type StatementSync } from "node:sqlite";
import path from "path";

const db = new DatabaseSync(path.resolve("data/stylist.db"));

export type ProductRow = {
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
};

export type UnclassifiedProduct = {
  product_id: string;
  product_name: string;
  description: string;
};

export type FitAttributes = {
  garment_type: string;
  waistline: string;
  silhouette: string;
  length: string;
  sleeve: string;
  neckline: string;
};

// Prepared lazily: the tables may not exist until createTables() has run.
let insertProduct: StatementSync | undefined;
let insertAttributes: StatementSync | undefined;

export function createTables(): void {
  db.exec("  CREATE TABLE IF NOT EXISTS products ("+
    "product_id TEXT PRIMARY KEY,"+
    "product_name TEXT,"+
    "brand_name TEXT,"+
    "category TEXT,"+
    "price REAL,"+
    "currency TEXT,"+
    "deeplink TEXT,"+
    "image_url TEXT,"+
    "description TEXT,"+
    "colour TEXT,"+
    "size TEXT,"+
    "in_stock INTEGER"+
  " )");

  db.exec(`
    CREATE TABLE IF NOT EXISTS fit_attributes (
      product_id TEXT PRIMARY KEY,
      garment_type TEXT,
      waistline TEXT,
      silhouette TEXT,
      length TEXT,
      sleeve TEXT,
      neckline TEXT
    )
  `);
}

export function upsertProduct(row: ProductRow): void {
  insertProduct ??= db.prepare(`INSERT OR REPLACE INTO products (product_id, product_name, brand_name, category, price, currency, deeplink, image_url, description, colour, size, in_stock) VALUES (@product_id, @product_name, @brand_name, @category, @price, @currency, @deeplink, @image_url, @description, @colour, @size, @in_stock)`);
  insertProduct.run(row);
}

export function getUnclassifiedProducts(): UnclassifiedProduct[] {
  return db.prepare(`
    SELECT p.product_id, p.product_name, p.description
    FROM products p
    WHERE NOT EXISTS (
      SELECT 1 FROM fit_attributes f WHERE f.product_id = p.product_id
    )
  `).all() as UnclassifiedProduct[];
}

export function upsertFitAttributes(productId: string, attrs: FitAttributes): void {
  insertAttributes ??= db.prepare(`
    INSERT OR REPLACE INTO fit_attributes
    (product_id, garment_type, waistline, silhouette, length, sleeve, neckline)
    VALUES
    (@product_id, @garment_type, @waistline, @silhouette, @length, @sleeve, @neckline)
  `);
  insertAttributes.run({
    product_id: productId,
    ...attrs
  });
}

export function closeDb(): void {
  db.close();
}
