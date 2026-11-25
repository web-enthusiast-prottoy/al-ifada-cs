export const colors = {
  emerald950: "#022312",
  emerald900: "#04381C",
  emerald800: "#0A5C36",
  emerald700: "#127947",
  emerald600: "#1B975B",
  emerald100: "#D1E7DD",
  emerald50: "#F2F9F5",

  gold800: "#735307",
  gold700: "#9B7310",
  gold600: "#C4981D",
  gold500: "#E5B42C",
  gold400: "#F3CA4E",
  gold100: "#FDF3D6",
  gold50: "#FCF9EE",

  paper: "#FBFBF9",
  card: "#FFFFFF",
  mutedSurface: "#F3F4F6",
  border: "#E2E8F0",
  borderGold: "#E5D399",

  heading: "#091E13",
  body: "#1E293B",
  muted: "#64748B",

  success: "#0A5C36",
  successBg: "#D1E7DD",
  warning: "#D97706",
  warningBg: "#FEF3C7",
  warningText: "#92400E",
  danger: "#DC2626",
  dangerBg: "#FEE2E2",
  dangerText: "#991B1B",
} as const;

export const fonts = {
  heading: "ShohidShafkatSamir",
  headingItalic: "ShohidShafkatSamirItalic",
  body: "Kalpurush",
  english: "InterRegular",
  englishMedium: "InterMedium",
  englishSemiBold: "InterSemiBold",
  englishBold: "InterBold",
} as const;

export const typography = {
  xs: { fontSize: 13, lineHeight: 19 },
  sm: { fontSize: 14, lineHeight: 21 },
  base: { fontSize: 16, lineHeight: 24 },
  md: { fontSize: 17, lineHeight: 25 },
  lg: { fontSize: 19, lineHeight: 27 },
  xl: { fontSize: 22, lineHeight: 31 },
  xxl: { fontSize: 26, lineHeight: 36 },
  display: { fontSize: 34, lineHeight: 44 },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radius = {
  sm: 6,
  md: 8,
  lg: 12,
  pill: 9999,
} as const;
