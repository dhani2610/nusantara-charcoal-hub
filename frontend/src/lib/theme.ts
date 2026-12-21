export interface ThemePreset {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  description: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "emerald",
    name: "Hijau Nusantara (Default)",
    primary: "#059669",
    secondary: "#047857",
    accent: "#10b981",
    description: "Hijau zamrud segar & putih bersih",
  },
  {
    id: "forest",
    name: "Hijau Hutan Kelapa",
    primary: "#15803d",
    secondary: "#166534",
    accent: "#22c55e",
    description: "Hijau daun kelapa alami & profesional",
  },
  {
    id: "teal",
    name: "Teal Tropis",
    primary: "#0d9488",
    secondary: "#0f766e",
    accent: "#14b8a6",
    description: "Biru kehijauan modern pesisir Maluku",
  },
  {
    id: "ocean",
    name: "Biru Maritim",
    primary: "#0284c7",
    secondary: "#0369a1",
    accent: "#38bdf8",
    description: "Biru pelabuhan & logistik ekspor",
  },
  {
    id: "charcoal-gold",
    name: "Charcoal & Gold",
    primary: "#1c1917",
    secondary: "#292524",
    accent: "#d97706",
    description: "Hitam arang elegan dengan aksen emas",
  },
  {
    id: "olive",
    name: "Olive Organik",
    primary: "#4d7c0f",
    secondary: "#3f6212",
    accent: "#84cc16",
    description: "Hijau zaitun agribisnis modern",
  },
];

function hexToRgb(hex: string): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "5, 150, 105";
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return "5, 150, 105";
  return `${r}, ${g}, ${b}`;
}

export function applyThemeColors(
  primary: string,
  secondary: string,
  accent: string
) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--brand-primary", primary || "#059669");
  root.style.setProperty("--brand-secondary", secondary || "#047857");
  root.style.setProperty("--brand-accent", accent || "#10b981");
  root.style.setProperty("--brand-primary-rgb", hexToRgb(primary || "#059669"));
}
