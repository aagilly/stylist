import Fastify from "fastify";
import cors from "@fastify/cors";
import { getRankedProducts } from "../engine/scoring.js";
import Anthropic from "@anthropic-ai/sdk";
import { getProfile, saveProfile, type Measurements, type Profile } from "../repository/profileRepository.ts";
import { calculateMyStyle, StyleParseError } from "../enrich/calculateMyStyle.ts";

const app = Fastify();

async function start() {
await app.register(cors, {
  origin: "http://localhost:5173",
  methods: ["GET", "POST", "PUT", "DELETE"]
});


app.get("/products", () => {
  return getRankedProducts(1);
});

const measurementsSchema = {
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
};

const profileBodySchema = {
  type: "object",
  required: ["measurements", "preferences"],
  properties: {
    measurements: measurementsSchema,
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

// Body measurements must be real values before we can calculate a body shape
const calculateStyleBodySchema = {
  ...measurementsSchema,
  properties: {
    ...measurementsSchema.properties,
    bust_cm: { type: "number", exclusiveMinimum: 0 },
    waist_cm: { type: "number", exclusiveMinimum: 0 },
    hips_cm: { type: "number", exclusiveMinimum: 0 },
    height_cm: { type: "number", exclusiveMinimum: 0 },
  },
};

app.post<{ Body: Measurements }>("/calculateStyle", { schema: { body: calculateStyleBodySchema } }, async (req, reply) => {
  try {
    return await calculateMyStyle(req.body);
  } catch (err) {
    if (err instanceof StyleParseError) {
      return reply.code(500).send({ message: `Could not read the style calculation: ${err.message}` });
    }
    if (err instanceof Anthropic.APIError) {
      // Log the detail server-side; the browser only gets a generic message
      console.error("Anthropic API error:", err.status, err.message);
      return reply.code(502).send({ message: "The style service is unavailable right now. Please try again." });
    }
    throw err;
  }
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
