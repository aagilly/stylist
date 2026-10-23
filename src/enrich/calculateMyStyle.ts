import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";
import type { Measurements, Preference } from "../repository/profileRepository.ts";

export type CalculatedStyle = {
  body_shape: string;
  body_type_desc: string;
  preferences: Preference[];
};

// The only dimensions/values the scoring engine understands
export const STYLE_DIMENSIONS: Record<string, string[]> = {
  waistline: ["empire", "natural", "drop", "elasticated", "none"],
  silhouette: ["a-line", "shift", "fit-and-flare", "slim", "wide-leg"],
  neckline: ["v", "boat", "square", "round", "scoop"],
  sleeve: ["sleeveless", "short", "long"],
  length: ["mini", "knee", "midi", "midaxi", "maxi"],
};

// Claude may only recommend these; -99 ("not for me") is a user-only choice
const ALLOWED_POINTS = [3, 1, 0];

export class StyleParseError extends Error {}

// The key is read from the server's environment only - never sent to the browser
const client = new Anthropic();

function buildPrompt(m: Measurements): string {
  const dimensionList = Object.entries(STYLE_DIMENSIONS)
    .map(([dim, values]) => `- ${dim}: ${values.join(", ")}`)
    .join("\n");

  return `You are a warm, encouraging personal stylist who celebrates every body shape. 
Using these body measurements, identify the person's body shape and write 2-4 sentences that:
- Name the body shape in a positive, affirming way
- Describe what makes this shape unique and beautiful
- Suggest which silhouettes and lengths will help them feel confident and comfortable
- Use inclusive, empowering language — no negative comparisons, no "flattering" used to imply hiding anything.

Measurements:
- Bust: ${m.bust_cm} cm
- Waist: ${m.waist_cm} cm
- Hips: ${m.hips_cm} cm
- Height: ${m.height_cm} cm
- Top size: ${m.top_size || "unknown"}
- Bottom size: ${m.bottom_size || "unknown"}

Score EVERY value of EVERY dimension below, using only these dimensions and values:
${dimensionList}

Points must be exactly one of:
- 3 = suits this body shape most
- 1 = suits this body shape ok
- 0 = neutral / least suiting
Never use any other number.

Respond with JSON only - no markdown, no code fences, no text before or after. Use exactly this shape:
{"body_shape":"<short name, e.g. pear, hourglass, apple, rectangle, inverted triangle>","body_type_desc":"<2-4 sentences describing the body type and what kinds of outfits suit it>","preferences":[{"dimension":"waistline","value":"empire","points":3}]}`;
}

function parseStyle(text: string): CalculatedStyle {
  let raw: any;
  try {
    raw = JSON.parse(text.replace(/```json|```/g, "").trim());
  } catch {
    throw new StyleParseError("Claude's response was not valid JSON");
  }

  if (typeof raw?.body_shape !== "string" || typeof raw?.body_type_desc !== "string" || !Array.isArray(raw?.preferences)) {
    throw new StyleParseError("Claude's response is missing body_shape, body_type_desc or preferences");
  }

  // Start every valid value at 0 so the result always covers the full attribute set
  const points = new Map<string, number>();
  for (const [dim, values] of Object.entries(STYLE_DIMENSIONS)) {
    for (const value of values) points.set(`${dim}:${value}`, 0);
  }

  for (const pref of raw.preferences) {
    const key = `${pref?.dimension}:${pref?.value}`;
    if (!points.has(key)) continue; // ignore anything outside the valid list
    if (!ALLOWED_POINTS.includes(pref.points)) {
      throw new StyleParseError(`Claude returned invalid points ${JSON.stringify(pref.points)} for ${key}`);
    }
    points.set(key, pref.points);
  }

  return {
    body_shape: raw.body_shape,
    body_type_desc: raw.body_type_desc,
    preferences: [...points].map(([key, p]) => {
      const [dimension, value] = key.split(":") as [string, string];
      return { dimension, value, points: p };
    }),
  };
}

export async function calculateMyStyle(measurements: Measurements): Promise<CalculatedStyle> {
  const message = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 2000,
    messages: [{ role: "user", content: buildPrompt(measurements) }],
  });

  if (message.stop_reason === "max_tokens") {
    throw new StyleParseError("Claude's response was cut off before it finished");
  }

  const text = message.content
    .filter(b => b.type === "text")
    .map(b => b.text)
    .join("");

  return parseStyle(text);
}
