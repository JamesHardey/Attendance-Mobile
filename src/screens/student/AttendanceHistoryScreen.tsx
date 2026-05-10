import React from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../services/supabase/client";
import { toErrorMessage } from "../../utils/errors";
import { useAuthStore } from "../../store/authStore";
import { Screen } from "../../components/Screen";
import { Card } from "../../components/Card";
import { typography } from "../../theme/typography";
import { theme } from "../../theme/theme";

async function fetchMyRecords(studentId: string) {
  const { data, error } = await supabase
    .from("attendance_records")
    .select(`
      id,
      session_id,
      student_id,
      scanned_by,
      scan_method,
      scanned_at,
      attendance_sessions(
        id,
        status,
        starts_at,
        ends_at,
        location_label,
        courses(code,title)
      )
    `)
    .eq("student_id", studentId)
    .order("scanned_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return data as any[];
}

export function AttendanceHistoryScreen() {
  const studentId = useAuthStore((s) => s.session?.user.id ?? "");
  const recordsQuery = useQuery({
    queryKey: ["myRecords", studentId],
    queryFn: () => fetchMyRecords(studentId),
    enabled: Boolean(studentId),
  });

  return (
    <Screen scrollable={false}>
      {recordsQuery.isLoading ? (
        <ActivityIndicator color={theme.colors.primary} />
      ) : recordsQuery.isError ? (
        <Text style={styles.error}>{toErrorMessage(recordsQuery.error)}</Text>
      ) : (
        <FlatList
          data={recordsQuery.data}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ gap: 10 }}
          ListEmptyComponent={<Text style={typography.muted}>No attendance records yet.</Text>}
          renderItem={({ item }) => (
            <Card>
              <Text style={typography.h3}>
                {item.attendance_sessions?.courses?.code ?? "Course"} - {item.attendance_sessions?.courses?.title ?? "Attendance"}
              </Text>
              <Text style={styles.rowMeta}>
                Marked: {new Date(item.scanned_at).toLocaleString()}
              </Text>
              <Text style={styles.rowMeta}>Method: {item.scan_method}</Text>
              <Text style={styles.rowMeta}>
                Session: {new Date(item.attendance_sessions?.starts_at ?? item.scanned_at).toLocaleString()}
                {item.attendance_sessions?.ends_at ? ` - ${new Date(item.attendance_sessions.ends_at).toLocaleTimeString()}` : ""}
              </Text>
              {item.attendance_sessions?.location_label ? (
                <Text style={styles.rowMeta}>Location: {item.attendance_sessions.location_label}</Text>
              ) : null}
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowMeta: { color: theme.colors.textMuted, fontFamily: theme.typography.fontFamily, marginTop: 6 },
  error: { color: theme.colors.danger, fontFamily: theme.typography.fontFamily },
});
