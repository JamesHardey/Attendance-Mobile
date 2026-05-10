import React, { useState } from "react";
import { Text, StyleSheet, Alert, View, Image } from "react-native";
import { TextField } from "../../components/TextField";
import { Button } from "../../components/Button";
import { supabase } from "../../services/supabase/client";
import { toErrorMessage } from "../../utils/errors";
import { Screen } from "../../components/Screen";
import { Card } from "../../components/Card";
import { typography } from "../../theme/typography";
import { theme } from "../../theme/theme";
import { Spacer } from "../../components/Spacer";

export function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onLogin = async () => {
    try {
      setLoading(true);
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
    } catch (e) {
      Alert.alert("Login failed", toErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <View style={styles.hero}>
        <Image
          source={require("../../../assets/lautech-logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={typography.h1}>LAUTECH Attendance</Text>
        <Text style={typography.muted}>
          Secure QR scanning | Realtime updates
        </Text>
      </View>

      <Card>
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@school.edu"
          keyboardType="email-address"
          disabled={loading}
        />
        <Spacer size={20} />
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          secureTextEntry
          disabled={loading}
        />
        <Spacer size={20} />
        <Button
          title="Sign in"
          onPress={onLogin}
          loading={loading}
          disabled={loading || !email || !password}
        />
        <Text style={styles.note}>
          Accounts are provisioned by your institution/admin.
        </Text>
      </Card>

      <Text style={styles.footer}>v1 | Powered by INF</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: 6, marginTop: 10, alignItems: "center", marginBottom: 12 },
  logo: { width: 120, height: 120, marginBottom: 8 },
  note: {
    color: theme.colors.textMuted,
    fontFamily: theme.typography.fontFamilyMedium,
    textAlign: "center",
    marginTop: 8,
  },
  footer: {
    color: theme.colors.textMuted,
    fontFamily: theme.typography.fontFamily,
    textAlign: "center",
    marginTop: 6,
  },
});
