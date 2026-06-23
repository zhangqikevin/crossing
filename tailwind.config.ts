import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0f172a",
        // STORE accent (indigo) — full scale, aligned to Tailwind indigo
        brand: {
          DEFAULT: "#4f46e5",
          50: "#eef2ff",
          100: "#e0e7ff",
          200: "#c7d2fe",
          300: "#a5b4fc",
          400: "#818cf8",
          500: "#6366f1",
          600: "#4f46e5",
          700: "#4338ca",
          800: "#3730a3",
          900: "#312e81",
        },
        // PLATFORM accent (control room)
        console: {
          DEFAULT: "#7c3aed",
          fg: "#a78bfa", // links/accents on dark
          bg: "#0b1120", // sidebar / dark shell
          panel: "#111827", // dark cards
          line: "#1f2937", // dark borders
          cyan: "#22d3ee", // live-data accent + heatmap top
        },
        ok: "#059669", // 在库 / 盈利
        warn: "#d97706", // 已挂牌 / 注意
        info: "#0284c7", // 中性信息 / in-transit
        sold: "#64748b", // 已售 / 中性
        danger: "#dc2626", // 错误 / 负毛利
        // DOORS ONLY — Pokémon flair palettes (login, hero, showroom, empty watermark)
        energy: {
          fire: "#F08030",
          water: "#6890F0",
          grass: "#78C850",
          electric: "#F8D030",
          psychic: "#F85888",
        },
        poke: {
          red: "#ee1515",
          ink: "#111827",
        },
        foil: {
          gold: "#FBBF24",
          gold2: "#F59E0B",
        },
      },
      boxShadow: {
        card: "0 1px 2px 0 rgb(15 23 42 / 0.04), 0 1px 3px 0 rgb(15 23 42 / 0.06)",
        "card-hover": "0 4px 12px -2px rgb(15 23 42 / 0.10), 0 2px 6px -2px rgb(15 23 42 / 0.06)",
        modal: "0 25px 50px -12px rgb(15 23 42 / 0.25)",
        "brand-glow": "0 10px 25px -5px rgb(79 70 229 / 0.30)",
        "console-glow": "0 10px 25px -5px rgb(124 58 237 / 0.30)",
      },
      fontFamily: {
        sans: ['Inter', '"PingFang SC"', '"Hiragino Sans GB"', '"Microsoft YaHei"', "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
} satisfies Config;
