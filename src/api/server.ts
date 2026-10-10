import Fastify from "fastify";
import cors from "@fastify/cors";
import { getRankedProducts } from "../engine/scoring.js";
import { getProfile, saveProfile, type Profile } from "../repository/profileRepository.ts";

const app = Fastify();

async function start() {
await app.register(cors, {
  origin: "http://localhost:5173",
  methods: ["GET", "POST", "PUT", "DELETE"]
});


app.get("/products", () => {
  return getRankedProducts(1);
});

const profileBodySchema = {
  type: "object",
  required: ["measurements", "preferences"],
  properties: {
    measurements: {
      type: "object",
      required: ["bust_cm", "waist_cm", "hips_cm", "height_cm", "top_size", "bottom_size"],
      properties: {
        bust_cm: { type: "number" },
        waist_cm: { type: "number" },
        hips_cm: { type: "number" },
        height_cm: { type: "number" },
        top_size: { type: "string" },
        bottom_size: { type: "string" },
      },
    },
    preferences: {
      type: "array",
      items: {
        type: "object",
        required: ["dimension", "value", "points"],
        properties: {
          dimension: { type: "string" },
          value: { type: "string" },
          points: { type: "integer", minimum: -99, maximum: 10 },
        },
      },
    },
  },
};

app.get("/profile", () => {
  return getProfile(1);
});

app.put<{ Body: Profile }>("/profile", { schema: { body: profileBodySchema } }, (req) => {
  return saveProfile(1, req.body.measurements, req.body.preferences);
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
