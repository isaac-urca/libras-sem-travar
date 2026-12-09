import type { Config } from "tailwindcss";

/**
 * Design System — Libras Sem Travar
 * Todos os tokens semânticos (cores, tipografia, raios, sombras) ficam
 * centralizados aqui e são consumidos via classes utilitárias no app.
 */
const config: Config = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        /* Primária — Acessibilidade & Comunicação */
        primary: {
          DEFAULT: "#0D9488",
          dark: "#0F766E",
          light: "#CCFBF1",
        },
        /* Destaque — Progresso & Conquistas */
        accent: {
          DEFAULT: "#F59E0B",
          hover: "#D97706",
          subtle: "#FEF3C7",
        },
        /* Semânticas */
        success: "#10B981",
        "success-subtle": "#D1FAE5",
        pending: "#94A3B8",

        /* Superfícies e texto (via CSS variables para alternar tema) */
        surface: {
          DEFAULT: "rgb(var(--surface) / <alpha-value>)",
          card: "rgb(var(--surface-card) / <alpha-value>)",
          muted: "rgb(var(--surface-muted) / <alpha-value>)",
        },
        content: {
          DEFAULT: "rgb(var(--content) / <alpha-value>)",
          muted: "rgb(var(--content-muted) / <alpha-value>)",
        },
        line: "rgb(var(--line) / <alpha-value>)",
        /* Bordas sutis acompanhando o tema (Slate 200 / Slate 800) */
        edge: {
          DEFAULT: "#E2E8F0",
          dark: "#1E293B",
        },
      },
      fontFamily: {
        sans: [
          "Plus Jakarta Sans",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
      },
      fontSize: {
        /* Hierarquia de textos pré-configurada */
        mission: ["1.375rem", { lineHeight: "1.75rem", fontWeight: "700" }], // ~22px
        signal: ["1.125rem", { lineHeight: "1.5rem", fontWeight: "600" }], // 18px
        guidance: ["0.9375rem", { lineHeight: "1.5rem", fontWeight: "400" }], // 15px
        label: ["0.75rem", { lineHeight: "1rem", letterSpacing: "0.06em", fontWeight: "600" }], // 12px
      },
      borderRadius: {
        "2xl": "1rem",
        xl: "0.75rem",
      },
      boxShadow: {
        shell: "0 25px 50px -12px rgb(15 23 42 / 0.25)",
      },
      spacing: {
        /* Área de toque acessível */
        touch: "2.75rem", // 44px
      },
      screens: {
        /* Breakpoint extra para telas muito estreitas (ex.: iPhone SE) */
        xs: "380px",
      },
      keyframes: {
        "progress-fill": {
          from: { width: "0%" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "slide-up": {
          from: { opacity: "0", transform: "translateY(24px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "confetti-fall": {
          "0%": { transform: "translateY(-10vh) rotate(0deg)", opacity: "1" },
          "100%": { transform: "translateY(110vh) rotate(540deg)", opacity: "0" },
        },
      },
      animation: {
        "progress-fill": "progress-fill 900ms ease-out forwards",
        "fade-up": "fade-up 320ms ease-out both",
        "fade-in": "fade-in 200ms ease-out both",
        "slide-up": "slide-up 280ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "confetti-fall": "confetti-fall 2600ms linear forwards",
      },
    },
  },
  plugins: [],
};

export default config;
