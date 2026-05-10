import React from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { theme } from "../theme/theme";

export function Screen({
  children,
  noPadding,
  scrollable = true,
}: {
  children: React.ReactNode;
  noPadding?: boolean;
  scrollable?: boolean;
}) {
  const innerStyle = [styles.inner, noPadding && { padding: 0 }];

  return (
    <KeyboardAvoidingView
      style={styles.safe}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
    >
      {scrollable ? (
        <ScrollView
          contentContainerStyle={innerStyle}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={innerStyle}>
          {children}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.bg },
  inner: { flexGrow: 1, padding: theme.spacing.md, gap: theme.spacing.md },
});
