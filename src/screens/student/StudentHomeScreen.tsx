import React, { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Animated,
  Pressable,
  Alert,
  Image,
} from "react-native";
import { Button } from "../../components/Button";
import { useAuthStore } from "../../store/authStore";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { StudentStackParamList } from "../../navigation/types";
import { Screen } from "../../components/Screen";
import { Card } from "../../components/Card";
import { typography } from "../../theme/typography";
import { theme } from "../../theme/theme";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { analyzeStudentAttendance } from "../../services/ai/gemini";
import { toErrorMessage } from "../../utils/errors";
import { LinearGradient } from "expo-linear-gradient";
import QRCode from "react-native-qrcode-svg";

type Props = NativeStackScreenProps<StudentStackParamList, "StudentHome">;

export function StudentHomeScreen({ navigation }: Props) {
  const { profile, signOut } = useAuthStore();
  const [showAi, setShowAi] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);

  const onSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: () => void signOut() },
    ]);
  };

  const flipAnim = useRef(new Animated.Value(0)).current;

  const flipCard = () => {
    Animated.spring(flipAnim, {
      toValue: isFlipped ? 0 : 180,
      friction: 8,
      tension: 40,
      useNativeDriver: true,
    }).start();
    setIsFlipped(!isFlipped);
  };

  const frontInterpolate = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ["0deg", "180deg"],
  });

  const backInterpolate = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ["180deg", "360deg"],
  });

  const frontAnimatedStyle = { transform: [{ rotateY: frontInterpolate }] };
  const backAnimatedStyle = { transform: [{ rotateY: backInterpolate }] };

  const aiQuery = useQuery({
    queryKey: ["studentAi", profile?.user_id],
    queryFn: () =>
      analyzeStudentAttendance(
        profile?.user_id ?? "",
        profile?.full_name ?? "Student",
      ),
    enabled: showAi && !!profile?.user_id,
  });

  return (
    <Screen scrollable={false}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Animated ID Card */}
        <Pressable onPress={flipCard} style={styles.cardContainer}>
          <Animated.View
            style={[
              styles.idCard,
              frontAnimatedStyle,
              { zIndex: isFlipped ? 0 : 1 },
            ]}
          >
            <LinearGradient
              colors={["#3b82f6", "#1d4ed8"]}
              style={styles.cardGradient}
            >
              <View style={styles.cardTop}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Image 
                    source={require("../../../assets/lautech-logo.png")} 
                    style={{ width: 28, height: 28 }} 
                    resizeMode="contain"
                  />
                  <Text style={styles.cardUniversity}>LAUTECH</Text>
                </View>
                <Ionicons
                  name="school"
                  size={24}
                  color="rgba(255,255,255,0.8)"
                />
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.cardName}>
                  {profile?.full_name ?? "Student"}
                </Text>
                <Text style={styles.cardMatric}>
                  {profile?.matric_no ?? "No Matric Number"}
                </Text>
              </View>
              <View style={styles.cardBottom}>
                <Text style={styles.cardRole}>STUDENT ID</Text>
                <Text style={styles.cardHint}>Tap to view QR Code</Text>
              </View>
            </LinearGradient>
          </Animated.View>

          <Animated.View
            style={[
              styles.idCard,
              styles.idCardBack,
              backAnimatedStyle,
              { zIndex: isFlipped ? 1 : 0 },
            ]}
          >
            <View style={styles.qrContainer}>
              <Text style={styles.qrHeader}>Scan for Attendance</Text>
              <View style={styles.qrCodeWrapper}>
                {profile?.user_id ? (
                  <QRCode
                    value={profile.user_id}
                    size={160}
                    color="#0f172a"
                    backgroundColor="#ffffff"
                  />
                ) : null}
              </View>
              <Text style={styles.qrHint}>Tap to flip back</Text>
            </View>
          </Animated.View>
        </Pressable>

        {/* AI Insight Card */}
        <Card style={styles.aiCard}>
          <View style={styles.aiHeader}>
            <Ionicons name="sparkles" size={20} color={theme.colors.warning} />
            <Text style={styles.aiTitle}>Gemini AI Insights</Text>
          </View>

          {!showAi ? (
            <View style={styles.aiPrompt}>
              <Text style={styles.aiDesc}>
                Discover how many more classes you need to attend to secure your
                75% requirement.
              </Text>
              <Button
                title="Analyze My Attendance"
                onPress={() => setShowAi(true)}
              />
            </View>
          ) : aiQuery.isLoading ? (
            <View style={styles.aiLoading}>
              <ActivityIndicator color={theme.colors.primary} />
              <Text style={styles.aiLoadingText}>
                Analyzing your records...
              </Text>
            </View>
          ) : aiQuery.isError ? (
            <Text style={styles.errorText}>
              {toErrorMessage(aiQuery.error)}
            </Text>
          ) : (
            <View style={styles.aiResult}>
              <Text style={styles.aiResultText}>{aiQuery.data}</Text>
              <Button
                title="Refresh Analysis"
                variant="secondary"
                onPress={() => aiQuery.refetch()}
                loading={aiQuery.isFetching}
              />
            </View>
          )}
        </Card>

        {/* Quick Actions Grid */}
        <Text style={[typography.h3, { marginTop: 16 }]}>Quick Actions</Text>
        <View style={styles.actionList}>
          <Pressable style={styles.actionItem} onPress={() => navigation.navigate("DelegateScan")}>
            <View style={styles.actionIconBg}>
              <Ionicons name="people" size={24} color={theme.colors.primary} />
            </View>
            <Text style={styles.actionItemText}>Delegate Scan</Text>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.border} />
          </Pressable>
          
          <Pressable style={styles.actionItem} onPress={onSignOut}>
            <View style={[styles.actionIconBg, { backgroundColor: theme.colors.softDanger }]}>
              <Ionicons name="log-out" size={24} color={theme.colors.danger} />
            </View>
            <Text style={[styles.actionItemText, { color: theme.colors.danger }]}>Sign Out</Text>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.border} />
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 40 },

  cardContainer: { height: 220, marginBottom: 8 },
  idCard: {
    width: "100%",
    height: "100%",
    position: "absolute",
    backfaceVisibility: "hidden",
    borderRadius: 16,
    ...theme.shadow.float,
  },
  idCardBack: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardGradient: {
    flex: 1,
    borderRadius: 16,
    padding: 20,
    justifyContent: "space-between",
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardUniversity: {
    color: "rgba(255,255,255,0.9)",
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 16,
    letterSpacing: 1,
  },
  cardContent: { gap: 4 },
  cardName: {
    color: "white",
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 24,
  },
  cardMatric: {
    color: "rgba(255,255,255,0.8)",
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 16,
    letterSpacing: 1.5,
  },
  cardBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  cardRole: {
    color: "rgba(255,255,255,0.6)",
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 12,
    letterSpacing: 2,
  },
  cardHint: {
    color: "rgba(255,255,255,0.5)",
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
  },

  qrContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    gap: 12,
  },
  qrHeader: {
    fontFamily: theme.typography.fontFamilyBold,
    color: theme.colors.text,
    fontSize: 18,
  },
  qrCodeWrapper: {
    padding: 12,
    backgroundColor: "white",
    borderRadius: 12,
    ...theme.shadow.card,
  },
  qrHint: {
    fontFamily: theme.typography.fontFamily,
    color: theme.colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },

  aiCard: { backgroundColor: "#faf5ff", borderColor: "#e9d5ff" },
  aiHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  aiTitle: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 16,
    color: "#6b21a8",
  },
  aiDesc: {
    fontFamily: theme.typography.fontFamily,
    color: "#6b21a8",
    marginBottom: 16,
    lineHeight: 22,
  },
  aiPrompt: { gap: 8 },
  aiLoading: { paddingVertical: 20, alignItems: "center", gap: 12 },
  aiLoadingText: {
    fontFamily: theme.typography.fontFamily,
    color: theme.colors.textMuted,
  },
  aiResult: { gap: 16 },
  aiResultText: {
    fontFamily: theme.typography.fontFamily,
    color: "#4c1d95",
    lineHeight: 24,
    fontSize: 15,
  },
  errorText: {
    color: theme.colors.danger,
    fontFamily: theme.typography.fontFamily,
  },

  actionList: { gap: 12 },
  actionItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    padding: 12,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadow.card,
  },
  actionIconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.softPrimary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  actionItemText: {
    flex: 1,
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 16,
    color: theme.colors.text,
  },
});
