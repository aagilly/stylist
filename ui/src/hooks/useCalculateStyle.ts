import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type {
  Measurements,
  CalculatedStyle,
  FormMeasurements,
  FormPreference,
} from "../types";
import { API_BASE_URL, MISSING_MEASUREMENTS_ERROR } from "../constants";

type UseCalculateStyleArgs = {
  measurements: FormMeasurements | null;
  preferences: FormPreference[];
  setPreferences: Dispatch<SetStateAction<FormPreference[]>>;
  setStatus: Dispatch<SetStateAction<string>>;
};

export function useCalculateStyle({
  measurements,
  preferences,
  setPreferences,
  setStatus,
}: UseCalculateStyleArgs) {
  const [calculating, setCalculating] = useState(false);
  const [styleError, setStyleError] = useState<string>("");
  const [calculatedStyle, setCalculatedStyle] = useState<CalculatedStyle | null>(null);
  // Preferences as they were before the calculation, so suggestions can be discarded
  const [preCalcPreferences, setPreCalcPreferences] = useState<FormPreference[] | null>(null);

  function calculateStyle() {
    if (!measurements) return;

    const body: Measurements = {
      bust_cm: Number(measurements.bust_cm),
      waist_cm: Number(measurements.waist_cm),
      hips_cm: Number(measurements.hips_cm),
      height_cm: Number(measurements.height_cm),
      top_size: measurements.top_size,
      bottom_size: measurements.bottom_size,
    };

    const bodyFields = [body.bust_cm, body.waist_cm, body.hips_cm, body.height_cm];
    if (bodyFields.some((v) => !Number.isFinite(v) || v <= 0)) {
      setStyleError(MISSING_MEASUREMENTS_ERROR);
      return;
    }

    setCalculating(true);
    setStyleError("");
    setStatus("");
    fetch(`${API_BASE_URL}/calculateStyle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then((res) => res.json().then((data) => {
        if (!res.ok) throw new Error(data.message ?? "Calculation failed");
        return data as CalculatedStyle;
      }))
      .then((data) => {
        setCalculatedStyle(data);
        setPreCalcPreferences((prev) => prev ?? preferences);
        // Overwrite the calculated attributes; keep any other existing preferences as they are
        const calculated = new Map(data.preferences.map((p) => [`${p.dimension}:${p.value}`, p]));
        setPreferences([
          ...preferences.filter((p) => !calculated.has(`${p.dimension}:${p.value}`)),
          ...data.preferences.map((p) => ({ ...p, points: String(p.points) })),
        ]);
      })
      .catch((err) => setStyleError(`Error: ${err.message}`))
      .finally(() => setCalculating(false));
  }

  function discardCalculation() {
    if (preCalcPreferences) setPreferences(preCalcPreferences);
    setPreCalcPreferences(null);
    setCalculatedStyle(null);
  }

  // Called after a successful save: the saved preferences become the new baseline
  function clearPreCalcPreferences() {
    setPreCalcPreferences(null);
  }

  return {
    calculating, styleError, calculatedStyle, preCalcPreferences,
    calculateStyle, discardCalculation, clearPreCalcPreferences,
  };
}
