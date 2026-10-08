import Fastify from "fastify";
import cors from "@fastify/cors";
import path from "path";
import { getRankedProducts } from "../engine/scoring.js";
import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync(path.resolve("data/stylist.db"));
const app = Fastify();

async function start() {
await app.register(cors, {
  origin: "http://localhost:5173"
});


app.get("/products", () => {
  return getRankedProducts(1);
});

app.listen({ port: 3000 }, (err, address) => {
  if (err) {
    console.error(err);
    process.exit(1);
  }
  console.log(`✅ Server running at ${address}`);
});
}
start().catch((err) => {
  console.error(err);
  process.exit(1);
});