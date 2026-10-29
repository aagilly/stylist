import type { CalculatedStyle, FormMeasurements, FormPreference } from "../../types" 
import {MEASUREMENT_FIELDS, DIMENSION_VALUES, PREFERENCE_STATES} from "../../constants"



type ProfilePanelProps = {
  measurements: FormMeasurements | null;
  setMeasurements: (m: FormMeasurements) => void;
  preferences: FormPreference[];
  saving: boolean;
  status: string;
  calculating: boolean;
  styleError: string;
  calculatedStyle: CalculatedStyle | null;
  preCalcPreferences: FormPreference[] | null;
  dimensions: string[];
  calculateStyle: () => void;
  saveProfile: () => void;
  discardCalculation: () => void;
  setPoints: (dimension: string, value: string, points: number) => void;
};


function ProfilePanel ({
  measurements,
  setMeasurements,
  preferences,
  saving,
  status,
  calculating,
  styleError,
  calculatedStyle,
  preCalcPreferences,
  dimensions,
  calculateStyle,
  saveProfile,
  discardCalculation,
  setPoints,
}: ProfilePanelProps){
    return (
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
                      style={{  width: "100%",
                                padding: "6px 8px",
                                border: "1px solid #e0ddd4",
                                borderRadius: 4,
                                fontSize: 14,
                                boxSizing: "border-box" as const, marginTop: 4 }}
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
);}
export default ProfilePanel;