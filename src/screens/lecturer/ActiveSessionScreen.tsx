import React, { useEffect, useMemo } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Alert } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LecturerStackParamList } from "../../navigation/types";
import { AttendanceSession, Course } from "../../services/supabase/types";
import { Button } from "../../components/Button";
import { supabase } from "../../services/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toErrorMessage } from "../../utils/errors";
import { Screen } from "../../components/Screen";
import { Card } from "../../components/Card";
import { typography } from "../../theme/typography";
import { theme } from "../../theme/theme";

type Props = NativeStackScreenProps<LecturerStackParamList, "ActiveSession">;

async function fetchRecords(sessionId: string) {
  const { data, error } = await supabase
    .rpc("list_session_attendance_records", { p_session_id: sessionId });
  if (error) throw error;
  return data as any[];
}

async function stopSession(sessionId: string) {
  const { data, error } = await supabase.rpc("stop_attendance_session", { p_session_id: sessionId });
  if (error) throw error;
  return data as AttendanceSession;
}

export function ActiveSessionScreen({ route, navigation }: Props) {
  const course: Course = route.params.course;
  const session: AttendanceSession = route.params.session;
  const qc = useQueryClient();

  const recordsQuery = useQuery({
    queryKey: ["sessionRecords", session.id],
    queryFn: () => fetchRecords(session.id),
  });

  const stopMutation = useMutation({
    mutationFn: () => stopSession(session.id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["courseSessions", course.id] });
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel(`attendance_records:${session.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "attendance_records", filter: `session_id=eq.${session.id}` },
        () => {
          void qc.invalidateQueries({ queryKey: ["sessionRecords", session.id] });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [qc, session.id]);

  const presentCount = useMemo(() => recordsQuery.data?.length ?? 0, [recordsQuery.data]);

  const onStop = async () => {
    try {
      await stopMutation.mutateAsync();
      Alert.alert("Session ended");
      navigation.popToTop();
    } catch (e) {
      Alert.alert("Failed to stop session", toErrorMessage(e));
    }
  };

  return (
    <Screen scrollable={false}>
      <Card>
        <Text style={typography.h2}>{course.code}</Text>
        <Text style={typography.muted}>
          Started: {new Date(session.starts_at).toLocaleString()}
          {session.ends_at && ` • Ended: ${new Date(session.ends_at).toLocaleTimeString()}`}
        </Text>
        <Text style={styles.present}>{presentCount} present</Text>
        {session.status === "active" ? (
          <View style={styles.actions}>
            <Button title="Scan" onPress={() => navigation.navigate("Scanner", { sessionId: session.id })} />
            <Button title="Stop" variant="secondary" onPress={onStop} loading={stopMutation.isPending} />
          </View>
        ) : (
          <View style={[styles.actions, { marginTop: 12 }]}>
            <Text style={{ fontFamily: theme.typography.fontFamilyBold, color: theme.colors.textMuted }}>
              Session Ended
            </Text>
          </View>
        )}
      </Card>

      <Text style={typography.h3}>{session.status === "active" ? "Live attendance" : "Attendance records"}</Text>
      {recordsQuery.isLoading ? (
        <ActivityIndicator color={theme.colors.primary} />
      ) : recordsQuery.isError ? (
        <Text style={styles.error}>{toErrorMessage(recordsQuery.error)}</Text>
      ) : (
        <FlatList
          data={recordsQuery.data}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ gap: 10 }}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{item.student_full_name ?? item.student_id}</Text>
                <Text style={styles.rowMeta}>
                  {item.student_matric_no ?? "No matric no"} | {item.scan_method} | {new Date(item.scanned_at).toLocaleString()}
                  {item.scanner_full_name ? ` | Scanned by ${item.scanner_full_name}` : ""}
                </Text>
              </View>
            </View>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  present: { marginTop: 10, fontFamily: theme.typography.fontFamilyBold, fontSize: 18, color: theme.colors.primary2 },
  actions: { flexDirection: "row", gap: 12, marginTop: 10 },
  row: { padding: 12, borderRadius: 14, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
  rowTitle: { fontFamily: theme.typography.fontFamilySemiBold, color: theme.colors.text },
  rowMeta: { color: theme.colors.textMuted, fontFamily: theme.typography.fontFamily },
  error: { color: theme.colors.danger, fontFamily: theme.typography.fontFamily },
});
