import "dotenv/config";
import { DatabaseSync } from "node:sqlite";
import path from "path";

const db = new DatabaseSync(path.resolve("data/stylist.db"));

export type Measurements = {
  bust_cm: number;
  waist_cm: number;
  hips_cm: number;
  height_cm: number;
  top_size: string;
  bottom_size: string;
};

export type Preference = {
  dimension: string;
  value: string;
  points: number;
};

export type Profile = {
  measurements: Measurements;
  preferences: Preference[];
};

export function getProfile(userId: number): Profile {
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

export function saveProfile(userId: number, measurements: Measurements, preferences: Preference[]): Profile {
  const m = measurements;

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
}
