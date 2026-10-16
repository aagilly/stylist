console.log("🚀 Script started");

import { createReadStream } from "fs";
import { parse } from "csv-parse";
import path from "path";
import { createTables, upsertProduct, closeDb } from "../repository/productRepository.js";

console.log("🔌 Connecting to database...");
try {
  createTables();
} catch (err: any) {
  console.error("❌ DB setup failed:", err.message);
  process.exit(1);
}

  async function ingest() {
    let count = 0;
    await new Promise<void>((resolve, reject) => {
         console.log("📂 Opening feed file...");
         const stream = createReadStream(path.resolve("data/mock_awin_feed.csv"));
         stream.pipe(parse({ columns: true, trim: true}))
         .on("data", (row) => {
            upsertProduct({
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
    closeDb();
  }

  ingest().catch((err) => {
  console.error("❌ Error:", err.message);
  process.exit(1);
});

