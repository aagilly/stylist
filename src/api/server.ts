import Fastify from "fastify";
import path from "path";
import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync(path.resolve("data/stylist.db"));
const app = Fastify();

app.get("/products", () => {
  const rows = db.prepare("SELECT * FROM products").all();
  return rows;
});

app.listen({ port: 3000 }, (err, address) => {
  if (err) {
    console.error(err);
    process.exit(1);
  }
  console.log(`✅ Server running at ${address}`);
});