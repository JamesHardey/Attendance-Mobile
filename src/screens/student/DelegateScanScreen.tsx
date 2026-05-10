import React from "react";
import { Text, StyleSheet, FlatList, ActivityIndicator, Alert } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../services/supabase/client";
import { AttendanceSession, DelegatedPermission } from "../../services/supabase/types";
import { useAuthStore } from "../../store/authStore";
import { toErrorMessage } from "../../utils/errors";
import { Screen } from "../../components/Screen";
import { Card } from "../../components/Card";
import { Button } from "../../components/Button";
import { typography } from "../../theme/typography";
import { theme } from "../../theme/theme";
import { StudentStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<StudentStackParamList, "DelegateScan">;

type DelegationWithSession = DelegatedPermission & { activeSession: AttendanceSession | null };

async function fetchActiveSession(courseId: string) {
  const { data, error } = await supabase
    .from("attendance_sessions")
    .select("id,course_id,status,starts_at,ends_at,location_label,created_by")
    .eq("course_id", courseId)
    .eq("status", "active")
    .order("starts_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data as AttendanceSession | null;
}

async function fetchMyDelegations(studentId: string) {
  const { data, error } = await supabase
    .from("delegated_permissions")
    .select("id,course_id,delegate_student_id,granted_by_lecturer_id,expires_at,revoked_at")
    .eq("delegate_student_id", studentId)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("expires_at", { ascending: true });

  if (error) throw error;
  const delegations = (data ?? []) as DelegatedPermission[];
  return Promise.all(
    delegations.map(async (delegation) => ({
      ...delegation,
      activeSession: await fetchActiveSession(delegation.course_id),
    })),
  );
}

export function DelegateScanScreen({ navigation }: Props) {
  const studentId = useAuthStore((s) => s.session?.user.id ?? "");
  const delegationsQuery = useQuery({
    queryKey: ["myDelegations", studentId],
    queryFn: () => fetchMyDelegations(studentId),
    enabled: Boolean(studentId),
    refetchInterval: 15_000,
  });

  return (
    <Screen scrollable={false}>
      <Text style={typography.h2}>Delegate scanning</Text>
      <Text style={typography.muted}>Use active delegation permissions to scan attendance for classmates.</Text>

      {delegationsQuery.isLoading ? (
        <ActivityIndicator color={theme.colors.primary} />
      ) : delegationsQuery.isError ? (
        <Text style={styles.error}>{toErrorMessage(delegationsQuery.error)}</Text>
      ) : (
        <FlatList<DelegationWithSession>
          data={delegationsQuery.data}
          keyExtractor={(d) => d.id}
          contentContainerStyle={{ gap: 10 }}
          ListEmptyComponent={<Text style={typography.muted}>You have no active delegation permissions.</Text>}
          renderItem={({ item }) => (
            <Card>
              <Text style={typography.h3}>Course {item.course_id.slice(0, 8)}...</Text>
              <Text style={styles.rowMeta}>Expires: {new Date(item.expires_at).toLocaleString()}</Text>
              <Button
                title={item.activeSession ? "Scan active session" : "No active session"}
                disabled={!item.activeSession}
                onPress={() => {
                  if (!item.activeSession) {
                    Alert.alert("No active session", "Ask the lecturer to start an attendance session first.");
                    return;
                  }
                  navigation.navigate("Scanner", { sessionId: item.activeSession.id });
                }}
              />
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowMeta: { color: theme.colors.textMuted, fontFamily: theme.typography.fontFamily, marginTop: 6, marginBottom: 12 },
  error: { color: theme.colors.danger, fontFamily: theme.typography.fontFamily },
});
