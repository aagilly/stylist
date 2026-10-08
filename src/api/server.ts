import Fastify from "fastify";
import cors from "@fastify/cors";
import path from "path";
import { getRankedProducts } from "../engine/scoring.js";
import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync(path.resolve("data/stylist.db"));
const app = Fastify();

async function start() {
await app.register(cors, {
  origin: "http://localhost:5173",
  methods: ["GET", "POST", "PUT", "DELETE"]
});


app.get("/products", () => {
  return getRankedProducts(1);
});

type Measurements = {
  bust_cm: number;
  waist_cm: number;
  hips_cm: number;
  height_cm: number;
  top_size: string;
  bottom_size: string;
};

type Preference = {
  dimension: string;
  value: string;
  points: number;
};

type ProfileBody = {
  measurements: Measurements;
  preferences: Preference[];
};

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

function getProfile(userId: number): ProfileBody {
  const measurements = db.prepare(`
    SELECT bust_cm, waist_cm, hips_cm, height_cm, top_size, bottom_size
    FROM profile
    WHERE user_id = ?
  `).get(userId) as Measurements | undefined;

  const preferences = db.prepare(`
    SELECT dimension, value, points
    FROM scoring_preferences
    WHERE user_id = ?
    ORDER BY dimension, points DESC, value
  `).all(userId) as Preference[];

  return {
    measurements: measurements ?? {
      bust_cm: 0, waist_cm: 0, hips_cm: 0, height_cm: 0, top_size: "", bottom_size: "",
    },
    preferences,
  };
}

app.get("/profile", () => {
  return getProfile(1);
});

app.put<{ Body: ProfileBody }>("/profile", { schema: { body: profileBodySchema } }, (req) => {
  const userId = 1;
  const { measurements: m, preferences } = req.body;

  db.exec("BEGIN");
  try {
    const params = [m.bust_cm, m.waist_cm, m.hips_cm, m.height_cm, m.top_size, m.bottom_size, userId];
    const updated = db.prepare(`
      UPDATE profile
      SET bust_cm = ?, waist_cm = ?, hips_cm = ?, height_cm = ?, top_size = ?, bottom_size = ?
      WHERE user_id = ?
    `).run(...params);

    if (updated.changes === 0) {
      db.prepare(`
        INSERT INTO profile (bust_cm, waist_cm, hips_cm, height_cm, top_size, bottom_size, user_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(...params);
    }

    db.prepare(`DELETE FROM scoring_preferences WHERE user_id = ?`).run(userId);

    const insertPref = db.prepare(`
      INSERT INTO scoring_preferences (user_id, dimension, value, points)
      VALUES (?, ?, ?, ?)
    `);
    for (const pref of preferences) {
      insertPref.run(userId, pref.dimension, pref.value, pref.points);
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return getProfile(userId);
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