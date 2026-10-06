import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";
import { DatabaseSync } from "node:sqlite";
import path from "path";

const client = new Anthropic();
const db = new DatabaseSync(path.resolve("data/stylist.db"));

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

const getUnclassified = db.prepare(`
  SELECT p.product_id, p.product_name, p.description
  FROM products p
  WHERE NOT EXISTS (
    SELECT 1 FROM fit_attributes f WHERE f.product_id = p.product_id
  )
`);

const insertAttributes = db.prepare(`
  INSERT OR REPLACE INTO fit_attributes
  (product_id, garment_type, waistline, silhouette, length, sleeve, neckline)
  VALUES
  (@product_id, @garment_type, @waistline, @silhouette, @length, @sleeve, @neckline)
`);

async function classify() {
  const products = getUnclassified.all() as Array<{
    product_id: string;
    product_name: string;
    description: string;
  }>;

  console.log(`🔍 Classifying ${products.length} products...`);

  for (const product of products) {
    console.log(`  Processing: ${product.product_name}`);

    const message = await client.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 200,
      messages: [{
        role: "user",
        content: `Classify this garment. Respond ONLY with a JSON object, no other text:
{"garment_type":"dress|shorts|top|skirt|other","waistline":"empire|natural|drop|elasticated|none","silhouette":"a-line|shift|fit-and-flare|slim|wide-leg|other","length":"mini|knee|midi|midaxi|maxi|na","sleeve":"sleeveless|short|long|na","neckline":"v|boat|square|round|scoop|other"}

Name: ${product.product_name}
Description: ${product.description}`
      }]
    });

    const text = message.content
      .filter(b => b.type === "text")
      .map(b => b.text)
      .join("");

    try {
      const attrs = JSON.parse(text.replace(/```json|```/g, "").trim());
      insertAttributes.run({
        product_id: product.product_id,
        ...attrs
      });
      console.log(`  ✅ ${product.product_name}: ${attrs.waistline}, ${attrs.silhouette}`);
    } catch {
      console.error(`  ❌ Failed to parse response for ${product.product_name}: ${text}`);
    }
  }

  console.log("✅ Classification complete");
  db.close();
}

classify().catch((err) => {
  console.error("❌ Error:", err.message);
  process.exit(1);
});