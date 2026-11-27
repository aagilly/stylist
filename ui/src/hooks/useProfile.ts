import { useCallback, useEffect, useState } from "react";
import type {
  Profile,
  Measurements,
  CalculatedStyle,
  FormMeasurements,
  FormPreference,
} from "../types";
import { DIMENSIONS, MISSING_MEASUREMENTS_ERROR } from "../constants";

export function useProfile(loadProducts: () => void) {
  const [measurements, setMeasurements] = useState<FormMeasurements | null>(null);
  const [preferences, setPreferences] = useState<FormPreference[]>([]);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [calculating, setCalculating] = useState(false);
  const [styleError, setStyleError] = useState<string>("");
  const [calculatedStyle, setCalculatedStyle] = useState<CalculatedStyle | null>(null);
  // Preferences as they were before the calculation, so suggestions can be discarded
  const [preCalcPreferences, setPreCalcPreferences] = useState<FormPreference[] | null>(null);

  const applyProfile = useCallback((data: Profile) => {
    const m = data.measurements;
    setMeasurements({
      bust_cm: String(m.bust_cm),
      waist_cm: String(m.waist_cm),
      hips_cm: String(m.hips_cm),
      height_cm: String(m.height_cm),
      top_size: m.top_size,
      bottom_size: m.bottom_size,
    });
    setPreferences(data.preferences.map((p) => ({ ...p, points: String(p.points) })));
  }, []);

  useEffect(() => {
    fetch("http://localhost:3000/profile")
      .then((res) => res.json())
      .then((data) => applyProfile(data));
  }, [applyProfile]);

  function saveProfile() {
    if (!measurements) return;

    const body: Profile = {
      measurements: {
        bust_cm: Number(measurements.bust_cm),
        waist_cm: Number(measurements.waist_cm),
        hips_cm: Number(measurements.hips_cm),
        height_cm: Number(measurements.height_cm),
        top_size: measurements.top_size,
        bottom_size: measurements.bottom_size,
      },
      preferences: preferences.map((p) => ({
        dimension: p.dimension,
        value: p.value,
        points: Math.min(10, Math.max(-99, Math.round(Number(p.points) || 0))),
      })),
    };

    setSaving(true);
    setStatus("");
    fetch("http://localhost:3000/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then((res) => res.json().then((data) => {
        if (!res.ok) throw new Error(data.message ?? "Save failed");
        return data;
      }))
      .then((data) => {
        applyProfile(data);
        loadProducts();
        setPreCalcPreferences(null);
        setStatus("Saved");
      })
      .catch((err) => setStatus(`Error: ${err.message}`))
      .finally(() => setSaving(false));
  }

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
    fetch("http://localhost:3000/calculateStyle", {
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

  function setPoints(dimension: string, value: string, points: number) {
    setPreferences((prev) => {
      const exists = prev.some((p) => p.dimension === dimension && p.value === value);
      return exists
        ? prev.map((p) => (p.dimension === dimension && p.value === value ? { ...p, points: String(points) } : p))
        : [...prev, { dimension, value, points: String(points) }];
    });
  }

  // Spec order first, then any other dimensions found in the data
  const dimensions = [
    ...DIMENSIONS,
    ...new Set(preferences.map((p) => p.dimension).filter((d) => !DIMENSIONS.includes(d))),
  ];

  return {
    measurements, setMeasurements, preferences, saving, status,
    calculating, styleError, calculatedStyle, preCalcPreferences,
    dimensions, calculateStyle, saveProfile, discardCalculation, setPoints,
  };
}