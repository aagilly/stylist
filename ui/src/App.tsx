import { useEffect, useState } from "react";

type Product = {
  product_id: string;
  product_name: string;
  brand_name: string;
  category: string;
  price: number;
  colour: string;
  size: string;
  deeplink: string;
  image_url: string;
  score: number;
  reasons: string[];
};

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

type Profile = {
  measurements: Measurements;
  preferences: Preference[];
};

type CalculatedStyle = {
  body_shape: string;
  body_type_desc: string;
  preferences: Preference[];
};

// Form inputs are held as strings so partial entries like "-" don't get clobbered while typing
type FormMeasurements = Record<keyof Measurements, string>;
type FormPreference = { dimension: string; value: string; points: string };

const MEASUREMENT_FIELDS: { key: keyof Measurements; label: string }[] = [
  { key: "bust_cm", label: "Bust (cm)" },
  { key: "waist_cm", label: "Waist (cm)" },
  { key: "hips_cm", label: "Hips (cm)" },
  { key: "height_cm", label: "Height (cm)" },
  { key: "top_size", label: "Top size" },
  { key: "bottom_size", label: "Bottom size" },
];

// Valid attribute values per dimension - must match src/enrich/calculateMyStyle.ts
const DIMENSION_VALUES: Record<string, string[]> = {
  waistline: ["empire", "natural", "drop", "elasticated", "none"],
  silhouette: ["a-line", "shift", "fit-and-flare", "slim", "wide-leg"],
  neckline: ["v", "boat", "square", "round", "scoop"],
  sleeve: ["sleeveless", "short", "long"],
  length: ["mini", "knee", "midi", "midaxi", "maxi"],
};

const DIMENSIONS = Object.keys(DIMENSION_VALUES);

const PREFERENCE_STATES = [
  { points: 3, icon: "❤️", label: "Love it" },
  { points: 1, icon: "👍", label: "Like it" },
  { points: 0, icon: "−", label: "No preference" },
  { points: -99, icon: "✗", label: "Not for me" },
];

const MISSING_MEASUREMENTS_ERROR = "Please fill in your measurements so we can calculate your style";

const inputStyle = {
  width: "100%",
  padding: "6px 8px",
  border: "1px solid #e0ddd4",
  borderRadius: 4,
  fontSize: 14,
  boxSizing: "border-box" as const,
};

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

      {showProfile ? (
        <div style={{ background: "#fff", border: "0.5px solid #e0ddd4", borderRadius: 12, padding: 16 }}>
          {!measurements ? (
            <p style={{ color: "#666" }}>Loading profile…</p>
          ) : (
            <>
              <h2 style={{ fontSize: 18, marginTop: 0 }}>Measurements</h2>
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
                gap: 12,
                marginBottom: 24,
              }}>
                {MEASUREMENT_FIELDS.map(({ key, label }) => (
                  <label key={key} style={{ fontSize: 13, color: "#555" }}>
                    {label}
                    <input
                      type="number"
                      min={0}
                      value={measurements[key]}
                      onChange={(e) => setMeasurements({ ...measurements, [key]: e.target.value })}
                      style={{ ...inputStyle, marginTop: 4 }}
                    />
                  </label>
                ))}
              </div>

              <div style={{ marginBottom: 24 }}>
                <button
                  onClick={calculateStyle}
                  disabled={calculating}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "8px 16px",
                    borderRadius: 20,
                    border: "1px solid #F5C2D8",
                    background: "#F5C2D8",
                    color: "#6a2a46",
                    cursor: calculating ? "default" : "pointer",
                    opacity: calculating ? 0.6 : 1,
                  }}
                >
                  {calculating && (
                    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="3"
                        strokeDasharray="42 100" strokeLinecap="round">
                        <animateTransform attributeName="transform" type="rotate"
                          from="0 12 12" to="360 12 12" dur="0.8s" repeatCount="indefinite" />
                      </circle>
                    </svg>
                  )}
                  {calculating ? "Calculating your style…" : "Calculate my style"}
                </button>
                {styleError && (
                  <p role="alert" style={{ fontSize: 13, color: "#c00", margin: "8px 0 0" }}>{styleError}</p>
                )}
                {calculatedStyle && (
                  <div style={{
                    marginTop: 12,
                    padding: 12,
                    borderRadius: 8,
                    background: "#FAF8F2",
                    border: "1px solid #e0ddd4",
                  }}>
                    <h3 style={{ fontSize: 15, margin: "0 0 6px", textTransform: "capitalize", color: "#6a2a46" }}>
                      Your body shape: {calculatedStyle.body_shape}
                    </h3>
                    <p style={{ fontSize: 14, color: "#444", margin: "0 0 8px", lineHeight: 1.5 }}>
                      {calculatedStyle.body_type_desc}
                    </p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center" }}>
                      <span style={{ fontSize: 12, color: "#666", marginRight: 4 }}>Suits you best:</span>
                      {calculatedStyle.preferences.filter((p) => p.points === 3).map((p) => (
                        <span key={`${p.dimension}:${p.value}`} style={{
                          background: "#D4EDAA",
                          border: "1px solid #D4EDAA",
                          borderRadius: 4,
                          padding: "2px 6px",
                          fontSize: 12,
                          color: "#3a5a1a",
                        }}>
                          {p.value} {p.dimension}
                        </span>
                      ))}
                    </div>
                    <p style={{ fontSize: 12, color: "#666", margin: "8px 0 0" }}>
                      Your scoring preferences below have been filled in from this result.
                      Adjust anything you like, then save.{" "}
                      {preCalcPreferences && (
                        <button
                          onClick={discardCalculation}
                          style={{
                            background: "none",
                            border: "none",
                            padding: 0,
                            color: "#6a2a46",
                            fontSize: 12,
                            cursor: "pointer",
                            textDecoration: "underline",
                          }}
                        >
                          Discard suggestions
                        </button>
                      )}
                    </p>
                  </div>
                )}
              </div>

              <h2 style={{ fontSize: 18 }}>Scoring preferences</h2>
              <p style={{ color: "#666", fontSize: 13, marginTop: 0 }}>
                {PREFERENCE_STATES.map((s) => `${s.icon} ${s.label} (${s.points > 0 ? "+" : ""}${s.points})`).join(" · ")}.
                Items marked “Not for me” are hidden.
              </p>
              {dimensions.map((dim) => {
                // Every valid value for this dimension, plus any other values already saved
                const values = [
                  ...(DIMENSION_VALUES[dim] ?? []),
                  ...preferences
                    .filter((p) => p.dimension === dim && !(DIMENSION_VALUES[dim] ?? []).includes(p.value))
                    .map((p) => p.value),
                ];
                if (values.length === 0) return null;
                return (
                  <div key={dim} style={{ marginBottom: 16 }}>
                    <h3 style={{ fontSize: 14, textTransform: "capitalize", margin: "0 0 6px" }}>{dim}</h3>
                    {values.map((value) => {
                      const saved = preferences.find((p) => p.dimension === dim && p.value === value);
                      const points = saved ? Number(saved.points) : 0;
                      const isCustom = !PREFERENCE_STATES.some((s) => s.points === points);
                      return (
                        <div
                          key={value}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "4px 0",
                            borderBottom: "1px solid #f0f0f0",
                          }}
                        >
                          <span style={{ fontSize: 14 }}>
                            {value}
                            {isCustom && (
                              <span style={{ fontSize: 12, color: "#999", marginLeft: 6 }}>
                                (custom: {points > 0 ? "+" : ""}{points})
                              </span>
                            )}
                          </span>
                          <div role="radiogroup" aria-label={`${dim} ${value}`} style={{ display: "flex", gap: 4 }}>
                            {PREFERENCE_STATES.map((s) => {
                              const selected = points === s.points;
                              return (
                                <button
                                  key={s.points}
                                  role="radio"
                                  aria-checked={selected}
                                  title={`${s.label} (${s.points > 0 ? "+" : ""}${s.points})`}
                                  onClick={() => setPoints(dim, value, s.points)}
                                  style={{
                                    width: 32,
                                    height: 28,
                                    borderRadius: 6,
                                    border: `1px solid ${selected ? "#2c4a10" : "#e0ddd4"}`,
                                    background: selected ? "#D4EDAA" : "#fff",
                                    color: s.points === -99 ? "#c00" : "#2c4a10",
                                    fontSize: 14,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                    opacity: selected ? 1 : 0.45,
                                  }}
                                >
                                  {s.icon}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}

              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <button
                  onClick={saveProfile}
                  disabled={saving}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 20,
                    border: "1px solid #D4EDAA",
                    background: "#D4EDAA",
                    color: "#2c4a10",
                    cursor: saving ? "default" : "pointer",
                    opacity: saving ? 0.6 : 1,
                  }}
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
                {status && (
                  <span style={{ fontSize: 13, color: status.startsWith("Error") ? "#c00" : "#3a5a1a" }}>
                    {status}
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      ) : (
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {filtered.map((p) => (
          <div
            key={p.product_id}
            style={{
              background: "#fff",
              border: "0.5px solid #e0ddd4",
              borderRadius: 12,
              padding: 16,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <h2 style={{ fontSize: 16, margin: 0 }}>{p.product_name}</h2>
                <span style={{
                  background: "#F5C2D8",
                  color: "#6a2a46",
                  borderRadius: 12,
                  padding: "2px 8px",
                  fontSize: 12,
                  fontWeight: 600
                }}>
                  Score: {p.score}
                </span>
              </div>
              <p style={{ color: "#666", fontSize: 14, margin: "0 0 8px" }}>
                {p.brand_name} · {p.colour} · Size {p.size} · £{p.price}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 8 }}>
                {p.reasons.map((r, i) => (
                  <span key={i} style={{
                    background: "#D4EDAA",
                    borderRadius: 4,
                    padding: "2px 6px",
                    fontSize: 11,
                    color: "#3a5a1a"
                  }}>
                    {r}
                  </span>
                ))}
              </div>
              <a
                href={p.deeplink}
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: 13, color: "#6a2a46" }}
              >
                View product →
              </a>
            </div>
          </div>
        ))}
      </div>
      )}
      </main>
    </div>
  );
}

export default App;