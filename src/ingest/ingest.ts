console.log("🚀 Script started");

import { createReadStream } from "fs";
import { parse } from "csv-parse";
import path from "path";
import { DatabaseSync } from "node:sqlite";

console.log("Creating DB Sync");
const db = new DatabaseSync(path.resolve("data/stylist.db"));
console.log("🔌 Connecting to database...");
try {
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
 } catch (err: any) {
  console.error("❌ DB setup failed:", err.message);
  process.exit(1);
}

const insert = db.prepare(`INSERT OR REPLACE INTO products (product_id, product_name, brand_name, category, price, currency, deeplink, image_url, description, colour, size, in_stock) VALUES (@product_id, @product_name, @brand_name, @category, @price, @currency, @deeplink, @image_url, @description, @colour, @size, @in_stock)`);

  async function ingest() {
    let count = 0;
    await new Promise<void>((resolve, reject) => {
         console.log("📂 Opening feed file...");
         const stream = createReadStream(path.resolve("data/mock_awin_feed.csv"));
         stream.pipe(parse({ columns: true, trim: true}))
         .on("data", (row) => { 
            insert.run({
                product_id: row.product_id,
                product_name: row.product_name,
                brand_name: row.brand_name,
                category: row.merchant_category,
                price: parseFloat(row.search_price),
                currency: row.currency,
                deeplink: row.aw_deep_link,
                image_url: row.merchant_image_url,
                description: row.description,
                colour: row.colour,
                size: row.size,
                in_stock: parseInt(row.in_stock)
            });
            count++;
        })
        .on("end", () => resolve())
        .on("error", reject);
    });
    console.log(`✅ Ingested ${count} rows into products table`);
    db.close();
  }
  
  ingest().catch((err) => {
  console.error("❌ Error:", err.message);
  process.exit(1);
});
  
