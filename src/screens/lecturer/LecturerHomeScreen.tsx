import React from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../services/supabase/client";
import { Course } from "../../services/supabase/types";
import { useAuthStore } from "../../store/authStore";
import { Button } from "../../components/Button";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LecturerStackParamList } from "../../navigation/types";
import { toErrorMessage } from "../../utils/errors";
import { Screen } from "../../components/Screen";
import { Card } from "../../components/Card";
import { typography } from "../../theme/typography";
import { theme } from "../../theme/theme";

type Props = NativeStackScreenProps<LecturerStackParamList, "LecturerHome">;

async function fetchMyCourses() {
  const { data, error } = await supabase
    .from("courses")
    .select("id,code,title,lecturer_id,is_active")
    .eq("is_active", true)
    .order("code", { ascending: true });
  if (error) throw error;
  return data as Course[];
}

export function LecturerHomeScreen({ navigation }: Props) {
  const { signOut, profile } = useAuthStore();
  const coursesQuery = useQuery({
    queryKey: ["lecturerCourses"],
    queryFn: fetchMyCourses,
  });

  const onHelp = () => {
    Alert.alert("Help", "Please contact support at support@attendance.com for assistance.");
  };

  const onSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: () => void signOut() },
    ]);
  };

  return (
    <Screen scrollable={false}>
      <View style={styles.header}>
        <Image 
          source={require("../../../assets/lautech-logo.png")} 
          style={styles.logo} 
          resizeMode="contain"
        />
        <View style={{ flex: 1 }}>
          <Text style={typography.muted}>Lecturer Dashboard</Text>
          <Text style={typography.h2}>{profile?.full_name}</Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {profile?.full_name?.[0]?.toUpperCase() ?? "L"}
          </Text>
        </View>
      </View>

      <Text style={[typography.h3, { marginTop: 12, marginBottom: 8 }]}>
        Quick Actions
      </Text>
      <View style={styles.actionList}>
        <Pressable style={styles.actionItem} onPress={onHelp}>
          <View style={styles.actionIconBg}>
            <Ionicons name="help-circle" size={24} color={theme.colors.primary} />
          </View>
          <Text style={styles.actionItemText}>Help & Support</Text>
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

      <Text style={[typography.h3, { marginTop: 16, marginBottom: 8 }]}>
        My Active Courses
      </Text>
      {coursesQuery.isLoading ? (
        <ActivityIndicator color={theme.colors.primary} />
      ) : coursesQuery.isError ? (
        <Text style={styles.error}>{toErrorMessage(coursesQuery.error)}</Text>
      ) : (
        <FlatList
          data={coursesQuery.data}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ gap: 10, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <Card
              style={{ padding: 0 }}
              onPress={() =>
                navigation.navigate("CourseSessions", { course: item })
              }
            >
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.code}>{item.code}</Text>
                  <Text style={styles.title}>{item.title}</Text>
                </View>
                <Text style={styles.chev}>›</Text>
              </View>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 16,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.softPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 24,
    fontFamily: theme.typography.fontFamilyBold,
    color: theme.colors.primary,
  },

  logo: {
    width: 44,
    height: 44,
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

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
  },
  code: {
    fontSize: 16,
    fontFamily: theme.typography.fontFamilyBold,
    color: theme.colors.text,
  },
  title: {
    color: theme.colors.textMuted,
    fontFamily: theme.typography.fontFamily,
    marginTop: 4,
  },
  chev: { fontSize: 24, color: "rgba(229,231,235,0.35)" },
  error: {
    color: theme.colors.danger,
    fontFamily: theme.typography.fontFamily,
  },
});
