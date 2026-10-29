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

export type CalculatedStyle = {
  body_shape: string;
  body_type_desc: string;
  preferences: Preference[];
};

export type Product = {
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

export type FormMeasurements = Record<keyof Measurements, string>;
export type FormPreference = { dimension: string; value: string; points: string };