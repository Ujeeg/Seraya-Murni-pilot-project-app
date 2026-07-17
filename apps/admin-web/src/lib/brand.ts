/**
 * Seraya brand tokens — dari Collaterals Design eas.works.studio 2026
 * Sumber: public/brand/page-*.png
 */
export const brand = {
  name: "Seraya",
  tagline: "#SelaluAdaSeraya",
  product: "susu murni pasturisasi",
  contact: {
    instagram: "@seraya.susumurni",
    email: "admin.seraya@gmail.com",
    phone: "+62 813-1440-889",
  },
  colors: {
    background: "#F9F7F2",
    foreground: "#2D231E",
    primary: "#3C2A21",
    primaryDark: "#2D231E",
    primaryLight: "#5C4A3E",
    terracotta: "#B3541E",
    terracottaLight: "#D4763F",
    paper: "#E8DFD0",
    paperLight: "#F0E6D6",
    card: "#FFFFFF",
    border: "#E0D5C8",
    muted: "#6B5E54",
    danger: "#A63D2F",
    warning: "#C9851A",
    success: "#4A6741",
  },
  assets: {
    logo: "/logo.svg",
    logoMark: "/brand/logo-mark.svg",
    collateralDir: "/brand",
  },
} as const;

export type BrandColors = typeof brand.colors;
