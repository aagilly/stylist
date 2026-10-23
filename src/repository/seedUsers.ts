import "dotenv/config";
import { DatabaseSync } from "node:sqlite";
import path from "path";

const db = new DatabaseSync(path.resolve("data/stylist.db"));

// Users
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    user_id INTEGER PRIMARY KEY,
    name TEXT,
    email TEXT
  )
`);

// Profile
db.exec(`
  CREATE TABLE IF NOT EXISTS profile (
    user_id INTEGER REFERENCES users(user_id),
    bust_cm REAL,
    waist_cm REAL,
    hips_cm REAL,
    height_cm REAL,
    top_size TEXT,
    bottom_size TEXT
  )
`);

// Scoring preferences
db.exec(`
  CREATE TABLE IF NOT EXISTS scoring_preferences (
    user_id INTEGER REFERENCES users(user_id),
    dimension TEXT,
    value TEXT,
    points INTEGER,
    PRIMARY KEY (user_id, dimension, value)
  )
`);

// Seed user
db.prepare(`INSERT OR IGNORE INTO users (user_id, name, email) VALUES (1, 'Ana', 'ana@example.com')`).run();

// Seed profile
db.prepare(`
  INSERT OR REPLACE INTO profile (user_id, bust_cm, waist_cm, hips_cm, height_cm, top_size, bottom_size)
  VALUES (1, 91, 90, 106, 160, '12', '16')
`).run();

// Seed scoring preferences
const insertPref = db.prepare(`
  INSERT OR REPLACE INTO scoring_preferences (user_id, dimension, value, points)
  VALUES (@user_id, @dimension, @value, @points)
`);

const preferences = [
  { dimension: "waistline",  value: "on the hip",        points: 3   },
  { dimension: "waistline",  value: "empire",        points: 3   },
  { dimension: "waistline",  value: "elasticated",   points: 2   },
  { dimension: "waistline",  value: "natural",       points: -99 },
  { dimension: "silhouette", value: "wide-leg",      points: 3   },
  { dimension: "silhouette", value: "a-line",        points: 2   },
  { dimension: "silhouette", value: "shift",         points: 2   },
  { dimension: "silhouette", value: "fit-and-flare", points: 2   },
  { dimension: "silhouette", value: "slim",          points: -99 },
  { dimension: "neckline",   value: "v",             points: 2   },
  { dimension: "neckline",   value: "boat",          points: 2   },
  { dimension: "neckline",   value: "square",        points: 2   },
  { dimension: "length",     value: "midi",          points: 2   },
  { dimension: "length",     value: "midaxi",        points: 2   },
  { dimension: "length",     value: "knee",          points: 2   },
  { dimension: "length",     value: "mini",          points: -99 },
  { dimension: "sleeve",     value: "short",         points: 1   },
  { dimension: "sleeve",     value: "puff",          points: -1  },
];

for (const pref of preferences) {
  insertPref.run({ user_id: 1, ...pref });
}

console.log("✅ Users and preferences seeded");
db.close();