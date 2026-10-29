import { useEffect, useState } from "react";
import type { Product, Measurements, Profile, CalculatedStyle } from "./types";
import ProductCard from "./components/ProductCard/ProductCard";
import { DIMENSION_VALUES } from "./constants";
import ProfilePanel from "./components/ProfilePanel/ProfilePanel";
// Form inputs are held as strings so partial entries like "-" don't get clobbered while typing
type FormMeasurements = Record<keyof Measurements, string>;
type FormPreference = { dimension: string; value: string; points: string };



const DIMENSIONS = Object.keys(DIMENSION_VALUES);


const MISSING_MEASUREMENTS_ERROR = "Please fill in your measurements so we can calculate your style";

// const inputStyle = {
//   width: "100%",
//   padding: "6px 8px",
//   border: "1px solid #e0ddd4",
//   borderRadius: 4,
//   fontSize: 14,
//   boxSizing: "border-box" as const,
// };

function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filter, setFilter] = useState<string>("All");
  const [showProfile, setShowProfile] = useState(false);
  const [measurements, setMeasurements] = useState<FormMeasurements | null>(null);
  const [preferences, setPreferences] = useState<FormPreference[]>([]);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [calculating, setCalculating] = useState(false);
  const [styleError, setStyleError] = useState<string>("");
  const [calculatedStyle, setCalculatedStyle] = useState<CalculatedStyle | null>(null);
  // Preferences as they were before the calculation, so suggestions can be discarded
  const [preCalcPreferences, setPreCalcPreferences] = useState<FormPreference[] | null>(null);

  function loadProducts() {
    fetch("http://localhost:3000/products")
      .then((res) => res.json())
      .then((data) => setProducts(data));
  }

  function applyProfile(data: Profile) {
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
  }

  useEffect(() => {
    loadProducts();
    fetch("http://localhost:3000/profile")
      .then((res) => res.json())
      .then((data) => applyProfile(data));
  }, []);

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

  const categories = ["All", "Dresses", "Shorts", "Tops"];

  // Spec order first, then any other dimensions found in the data
  const dimensions = [
    ...DIMENSIONS,
    ...new Set(preferences.map((p) => p.dimension).filter((d) => !DIMENSIONS.includes(d))),
  ];

  const filtered = filter === "All"
    ? products
    : products.filter((p) => p.category === filter);

  return (
    <div style={{ fontFamily: "sans-serif", textAlign: "left" }}>
      <header style={{ background: "#D4EDAA", color: "#2c4a10", borderBottom: "1px solid #e0ddd4" }}>
        <div style={{
          maxWidth: 800,
          margin: "0 auto",
          padding: "16px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}>
          <div>
            <h1 style={{ fontSize: 24, margin: 0, color: "#2c4a10" }}>Personal Stylist</h1>
            <p style={{ color: "#2c4a10", fontSize: 13, margin: "4px 0 0" }}>
              Ranked by how well each item suits you
            </p>
          </div>
          <button
            onClick={() => setShowProfile(true)}
            aria-pressed={showProfile}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 12px",
              borderRadius: 6,
              border: `1px solid ${showProfile ? "#2c4a10" : "rgba(44, 74, 16, 0.3)"}`,
              background: showProfile ? "#FAF8F2" : "transparent",
              color: "#2c4a10",
              fontWeight: showProfile ? 600 : 400,
              fontSize: 14,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4 4-7 8-7s8 3 8 7" />
            </svg>
            My profile
          </button>
        </div>
      </header>

      <main style={{ maxWidth: 800, margin: "0 auto", padding: 24 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
        {categories.map((cat) => {
          const active = !showProfile && filter === cat;
          return (
            <button
              key={cat}
              onClick={() => {
                setFilter(cat);
                setShowProfile(false);
              }}
              style={{
                padding: "8px 16px",
                borderRadius: 20,
                border: `1px solid ${active ? "#D4EDAA" : "#ccc"}`,
                background: active ? "#D4EDAA" : "#fff",
                color: active ? "#2c4a10" : "#222",
                cursor: "pointer",
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {showProfile ? (<ProfilePanel     measurements={measurements}
          setMeasurements={setMeasurements}
          preferences={preferences}
          saving={saving}
          status={status}
          calculating={calculating}
          styleError={styleError}
          calculatedStyle={calculatedStyle}
          preCalcPreferences={preCalcPreferences}
          dimensions={dimensions}
          calculateStyle={calculateStyle}
          saveProfile={saveProfile}
          discardCalculation={discardCalculation}
          setPoints={setPoints}/>) : (
        
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {filtered.map((p) => (
          <ProductCard key={p.product_id} product={p} />
        ))}
        </div>
      )}
      </main>
    </div>
  );
}

export default App;