import React, { useEffect, useRef } from "react";
import { Pressable, Text, ActivityIndicator, StyleSheet, Animated } from "react-native";
import { theme } from "../theme/theme";

export function Button({
  title,
  onPress,
  loading,
  disabled,
  variant,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "danger";
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!loading) {
      pulse.stopAnimation();
      pulse.setValue(1);
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.72, duration: 650, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [loading, pulse]);

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const palette =
    variant === "secondary"
      ? { bg: theme.colors.surface, border: theme.colors.border, fg: theme.colors.text }
      : variant === "danger"
        ? { bg: theme.colors.softDanger, border: theme.colors.softDanger, fg: theme.colors.danger }
        : { bg: theme.colors.primary, border: "transparent", fg: theme.colors.white };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: palette.bg, borderColor: palette.border },
          (disabled || loading) && styles.buttonDisabled,
          pressed && !disabled && !loading && { opacity: 0.8 },
        ]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        accessibilityRole="button"
      >
        {loading ? (
          <Animated.View style={{ opacity: pulse }}>
            <ActivityIndicator color={palette.fg} />
          </Animated.View>
        ) : (
          <Text style={[styles.text, { color: palette.fg }]}>{title}</Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 46,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: theme.radius.sm,
    alignItems: "center",
    borderWidth: 1,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  text: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
});
