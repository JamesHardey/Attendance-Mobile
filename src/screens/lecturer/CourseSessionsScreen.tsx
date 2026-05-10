import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator, Alert } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LecturerStackParamList } from "../../navigation/types";
import { AttendanceSession, Course } from "../../services/supabase/types";
import { supabase } from "../../services/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "../../components/Button";
import { toErrorMessage } from "../../utils/errors";
import { Screen } from "../../components/Screen";
import { Card } from "../../components/Card";
import { typography } from "../../theme/typography";
import { theme } from "../../theme/theme";
import { Ionicons } from "@expo/vector-icons";
import { analyzeCourseAttendance } from "../../services/ai/gemini";

type Props = NativeStackScreenProps<LecturerStackParamList, "CourseSessions">;

async function fetchRecentSessions(courseId: string) {
  const { data, error } = await supabase
    .from("attendance_sessions")
    .select("id,course_id,status,starts_at,ends_at,location_label,created_by")
    .eq("course_id", courseId)
    .order("starts_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return data as AttendanceSession[];
}

async function startSession(courseId: string) {
  const { data, error } = await supabase.rpc("start_attendance_session", {
    p_course_id: courseId,
    p_ends_at: null,
    p_location_label: null,
  });
  if (error) throw error;
  return data as AttendanceSession;
}

export function CourseSessionsScreen({ route, navigation }: Props) {
  const course: Course = route.params.course;
  const [starting, setStarting] = useState(false);
  const [showAi, setShowAi] = useState(false);
  const qc = useQueryClient();
  
  const sessionsQuery = useQuery({
    queryKey: ["courseSessions", course.id],
    queryFn: () => fetchRecentSessions(course.id),
  });

  const aiQuery = useQuery({
    queryKey: ["courseAi", course.id],
    queryFn: () => analyzeCourseAttendance(course.id, course.code),
    enabled: showAi,
  });

  const activeSession = useMemo(
    () => sessionsQuery.data?.find((s) => s.status === "active") ?? null,
    [sessionsQuery.data],
  );

  const startMutation = useMutation({
    mutationFn: () => startSession(course.id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["courseSessions", course.id] });
    },
  });

  const onStart = async () => {
    try {
      setStarting(true);
      const session = await startMutation.mutateAsync();
      navigation.replace("ActiveSession", { course, session });
    } catch (e) {
      Alert.alert("Failed to start session", toErrorMessage(e));
    } finally {
      setStarting(false);
    }
  };

  return (
    <Screen scrollable={false}>
      <FlatList
        data={sessionsQuery.data}
        keyExtractor={(s) => s.id}
        contentContainerStyle={{ gap: 10, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={{ gap: 16, marginBottom: 16 }}>
            <Card>
              <View style={styles.top}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.code}>{course.code}</Text>
                  <Text style={styles.title}>{course.title}</Text>
                </View>
              </View>
            </Card>

            {/* AI Insight Card */}
            <Card style={styles.aiCard}>
              <View style={styles.aiHeader}>
                <Ionicons name="sparkles" size={20} color={theme.colors.warning} />
                <Text style={styles.aiTitle}>Gemini AI Course Analysis</Text>
              </View>
              
              {!showAi ? (
                <View style={styles.aiPrompt}>
                  <Text style={styles.aiDesc}>Analyze current student progress against the 75% threshold.</Text>
                  <Button title="Analyze Course" onPress={() => setShowAi(true)} loading={aiQuery.isFetching} />
                </View>
              ) : aiQuery.isLoading ? (
                <View style={styles.aiLoading}>
                  <ActivityIndicator color={theme.colors.primary} />
                  <Text style={styles.aiLoadingText}>Processing records...</Text>
                </View>
              ) : aiQuery.isError ? (
                <Text style={styles.errorText}>{toErrorMessage(aiQuery.error)}</Text>
              ) : (
                <View style={styles.aiResult}>
                  <Text style={styles.aiResultText}>{aiQuery.data}</Text>
                  <Button title="Refresh Analysis" variant="secondary" onPress={() => aiQuery.refetch()} loading={aiQuery.isFetching} />
                </View>
              )}
            </Card>

            {activeSession ? (
              <Pressable
                style={[styles.banner, { borderColor: "#10b981" }]}
                onPress={() => navigation.navigate("ActiveSession", { course, session: activeSession })}
              >
                <Text style={styles.bannerTitle}>Active session</Text>
                <Text style={styles.bannerMeta}>{new Date(activeSession.starts_at).toLocaleString()}</Text>
              </Pressable>
            ) : (
              <Button title="Start attendance session" onPress={onStart} loading={starting} />
            )}

            <Text style={typography.h3}>Recent sessions</Text>
            {sessionsQuery.isLoading && <ActivityIndicator color={theme.colors.primary} />}
            {sessionsQuery.isError && <Text style={styles.error}>{toErrorMessage(sessionsQuery.error)}</Text>}
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() => {
              navigation.navigate("ActiveSession", { course, session: item });
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>
                {item.status.toUpperCase()} • {new Date(item.starts_at).toLocaleString()}
              </Text>
              <Text style={styles.rowMeta}>Session ID: {item.id.slice(0, 8)}…</Text>
            </View>
            <Text style={styles.chev}>›</Text>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  code: { fontSize: 14, fontFamily: theme.typography.fontFamilyBold, color: theme.colors.text },
  title: { color: theme.colors.textMuted, fontFamily: theme.typography.fontFamily },
  banner: { padding: 12, borderRadius: 14, borderWidth: 1, backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
  bannerTitle: { fontFamily: theme.typography.fontFamilyBold, color: theme.colors.text },
  bannerMeta: { color: theme.colors.textMuted, marginTop: 2, fontFamily: theme.typography.fontFamily },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  rowTitle: { fontFamily: theme.typography.fontFamilySemiBold, color: theme.colors.text },
  rowMeta: { color: theme.colors.textMuted, fontFamily: theme.typography.fontFamily },
  chev: { fontSize: 22, color: "rgba(229,231,235,0.35)" },
  error: { color: theme.colors.danger, fontFamily: theme.typography.fontFamily },

  aiCard: { backgroundColor: "#faf5ff", borderColor: "#e9d5ff" },
  aiHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  aiTitle: { fontFamily: theme.typography.fontFamilyBold, fontSize: 16, color: "#6b21a8" },
  aiDesc: { fontFamily: theme.typography.fontFamily, color: "#6b21a8", marginBottom: 16, lineHeight: 22 },
  aiPrompt: { gap: 8 },
  aiLoading: { paddingVertical: 20, alignItems: "center", gap: 12 },
  aiLoadingText: { fontFamily: theme.typography.fontFamily, color: theme.colors.textMuted },
  aiResult: { gap: 16 },
  aiResultText: { fontFamily: theme.typography.fontFamily, color: "#4c1d95", lineHeight: 24, fontSize: 15 },
  errorText: { color: theme.colors.danger, fontFamily: theme.typography.fontFamily },
});
