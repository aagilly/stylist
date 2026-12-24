import type {Measurements} from "./types"

export const MEASUREMENT_FIELDS: { key: keyof Measurements; label: string }[] = [
  { key: "bust_cm", label: "Bust (cm)" },
  { key: "waist_cm", label: "Waist (cm)" },
  { key: "hips_cm", label: "Hips (cm)" },
  { key: "height_cm", label: "Height (cm)" },
  { key: "top_size", label: "Top size" },
  { key: "bottom_size", label: "Bottom size" },
];

// Valid attribute values per dimension - must match src/enrich/calculateMyStyle.ts
export const DIMENSION_VALUES: Record<string, string[]> = {
  waistline: ["empire", "natural", "drop", "elasticated", "none"],
  silhouette: ["a-line", "shift", "fit-and-flare", "slim", "wide-leg"],
  neckline: ["v", "boat", "square", "round", "scoop"],
  sleeve: ["sleeveless", "short", "long"],
  length: ["mini", "knee", "midi", "midaxi", "maxi"],
};

export const PREFERENCE_STATES = [
  { points: 3, icon: "❤️", label: "Love it" },
  { points: 1, icon: "👍", label: "Like it" },
  { points: 0, icon: "−", label: "No preference" },
  { points: -99, icon: "✗", label: "Not for me" },
];

export const DIMENSIONS = Object.keys(DIMENSION_VALUES);


export const MISSING_MEASUREMENTS_ERROR = "Please fill in your measurements so we can calculate your style";
// Base URL of the API. Set VITE_API_URL at build time for a deployed API.
export const API_BASE_URL: string =
  import.meta.env.VITE_API_URL ?? "http://localhost:3000";
