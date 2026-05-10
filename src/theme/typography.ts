import { StyleSheet } from "react-native";
import { theme } from "./theme";

export const typography = StyleSheet.create({
  h1: { fontFamily: theme.typography.fontFamilyBold, fontSize: 32, color: theme.colors.text, letterSpacing: -0.5 },
  h2: { fontFamily: theme.typography.fontFamilyBold, fontSize: 24, color: theme.colors.text, letterSpacing: -0.3 },
  h3: { fontFamily: theme.typography.fontFamilySemiBold, fontSize: 18, color: theme.colors.text, letterSpacing: -0.1 },
  body: { fontFamily: theme.typography.fontFamily, fontSize: 16, color: theme.colors.text, lineHeight: 24 },
  bodySm: { fontFamily: theme.typography.fontFamily, fontSize: 14, color: theme.colors.text, lineHeight: 20 },
  muted: { fontFamily: theme.typography.fontFamily, fontSize: 14, color: theme.colors.textMuted },
  caption: { fontFamily: theme.typography.fontFamilyMedium, fontSize: 12, color: theme.colors.textMuted },
});

