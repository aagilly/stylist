import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";
import { createTables, getUnclassifiedProducts, upsertFitAttributes, closeDb } from "../repository/productRepository.js";

const client = new Anthropic();

createTables();

async function classify() {
  const products = getUnclassifiedProducts();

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
      upsertFitAttributes(product.product_id, attrs);
      console.log(`  ✅ ${product.product_name}: ${attrs.waistline}, ${attrs.silhouette}`);
    } catch {
      console.error(`  ❌ Failed to parse response for ${product.product_name}: ${text}`);
    }
  }

  console.log("✅ Classification complete");
  closeDb();
}

classify().catch((err) => {
  console.error("❌ Error:", err.message);
  process.exit(1);
});
