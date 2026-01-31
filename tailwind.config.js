import { display } from "html2canvas/dist/types/css/property-descriptors/display";

const config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./ui/**/*.{js,ts,jsx,tsx,mdx}",
    "./hooks/**/*.{js,ts,jsx,tsx,mdx}",
    "./index.html",
  ],
  theme: {
    extend: {
      screens: {
        xs: "540px",
        "3xl": "1770px",
      },
      boxShadow: {
        sidebar:
          "2px 1px 20px 0px rgba(0, 0, 0, 0.08), 0px 2px 4px 0px rgba(0, 0, 0, 0.16);",
        centered: "0 0 10px rgba(0, 0, 0, 0.15)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },

      colors: {
        currentColor: "currentColor",
        royal: {
          DEFAULT: "#590094",
          50: "#37005C",
          100: "#590094",
          200: "#9445C8",
          300: "#F3E9F9",
          400: "#9F0FFF",
        },
        "royal-dark": {
          DEFAULT: "#281C47",
          50: "#110C1F",
          100: "#281C47",
          200: "#7A6CA0",
          300: "#DED9EB",
        },
        "royal-light": {
          DEFAULT: "#6305E0",
          50: "#4B04A9",
          100: "#6305E0",
          200: "#8E3FF8",
          300: "#EBE2F8",
        },
        mint: {
          DEFAULT: "#00CBB2",
          50: "#009381",
          100: "#00CBB2",
          200: "#99E4DB",
          300: "#D6F5F1",
        },
        yellow: {
          DEFAULT: "#e4bb4f",
          50: "#CDA847",
          100: "#e4bb4f",
          200: "#FDEFC9",
          300: "#FFFCF3",
        },
        neutral: {
          DEFAULT: "#6B6A8D",
          50: "#303053",
          100: "#20262A",
          200: "#6B6A8D",
          300: "#A4A4B8",
          400: "#CCCCDD",
          500: "#E6E6F3",
          600: "#F6F6FF",
          white: "#FFFFFF",
        },
        green: {
          50: "#00989c",
          100: "#01BEC3",
          200: "#BDF6F8",
          300: "#EDFEFF",
        },
        blue: {
          50: "#25689c",
          100: "#2F82C4",
          200: "#C6DEF1",
          300: "#EEF6FC",
        },
        purple: {
          50: "#6c48a4",
          100: "#885ACE",
          200: "#DBCDF0",
          300: "#F7F1FF",
        },
        pink: {
          50: "#a4386d",
          100: "#CE4789",
          200: "#FAC3DE",
          300: "#FFEFF7",
        },
        extra: {
          100: "#4983B8",
          200: "#EFA298",
          300: "#67B86B",
          400: "#C780B3",
          500: "#C46A6A",
          600: "#49B89D",
          700: "#6649B8",
          800: "#B849B3",
          900: "#B84978",
          1000: "#B87E49",
        },
        error: {
          DEFAULT: "#D93C3C",
          50: "#B33A3A",
          100: "#D93C3C",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar))",
          foreground: "hsl(var(--sidebar-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      backgroundColor: {
        accent: "#E6E6F3",
        muted: "#f0f0f9",
      },
    },
  },
  plugins: [
    require("@tailwindcss/typography"),
    function ({ addVariant, addComponents, theme }) {
      for (let state of ["small", "large", "compact", "expanded"]) {
        addVariant(`ui-${state}`, [
          `&[data-ui-size~="${state}"]`,
          `:where([data-ui-size~="${state}"]) &`,
        ]);

        addVariant(`ui-not-${state}`, [
          `&[data-ui-size]:not([data-ui-size~="${state}"])`,
          `:where([data-ui-size]:not([data-ui-size~="${state}"])) &:not([data-ui-size])`,
        ]);
      }

      addComponents({
        ".text-h1": {
          fontSize: "32px",
          fontWeight: "400",
          lineHeight: "1.4",
          "&.sb": {
            fontWeight: "600",
          },
          "@screen sm": {
            fontSize: "40px",
          },
        },
        ".text-h2": {
          fontSize: "32px",
          fontWeight: "400",
          lineHeight: "1.4",
          "&.sb": {
            fontWeight: "600",
          },
        },
        ".text-h3": {
          fontSize: "24px",
          fontWeight: "400",
          lineHeight: "1.3",
          "&.sb": {
            fontWeight: "600",
          },
        },
        ".text-h4": {
          fontSize: "20px",
          fontWeight: "400",
          lineHeight: "1.2",
          "&.sb": {
            fontWeight: "600",
          },
        },
        ".text-h5": {
          fontSize: "16px",
          fontWeight: "400",
          lineHeight: "1.2",
          "&.sb": {
            fontWeight: "600",
          },
        },
        ".text-p": {
          fontSize: "14px",
          fontWeight: "400",
          lineHeight: "1.2",
          "&.sb": {
            fontWeight: "600",
          },
        },
        ".text-small": {
          fontSize: "12px",
          fontWeight: "400",
          lineHeight: "1.2",
          "&.sb": {
            fontWeight: "600",
          },
        },
        ".text-mini": {
          fontSize: "10px",
          fontWeight: "400",
          lineHeight: "1.2",
          "&.sb": {
            fontWeight: "600",
          },
        },
        ".input": {
          display: "flex",
          width: "100%",
          height: "2.5rem",
          borderRadius: "0.375rem",
          border: "1px solid",
          borderColor: theme("colors.neutral.300"),
          backgroundColor: "white",
          padding: "0.5rem",
          fontSize: "0.875rem",
          color: theme("colors.neutral.100"),
          "&::placeholder": {
            color: theme("colors.neutral.300"),
          },
          "&:focus": {
            outline: "none",
            borderColor: theme("colors.royal.200"),
            boxShadow: `0 0 0 2px ${theme("colors.royal.300")}`,
          },
          "&:disabled": {
            cursor: "not-allowed",
            opacity: 0.5,
          },
        },
      });
    },
    require("tailwind-scrollbar")({ nocompatible: true }),
    require("@headlessui/tailwindcss")({ prefix: "ui" }),
  ],
};
export default config;
