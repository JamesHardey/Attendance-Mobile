import React, { useState, useMemo } from "react";
import { KeyboardAvoidingView, Platform, View, Text, StyleSheet, Alert, Modal, FlatList, Pressable, TextInput, ActivityIndicator } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LecturerStackParamList } from "../../navigation/types";
import { TextField } from "../../components/TextField";
import { Button } from "../../components/Button";
import { supabase } from "../../services/supabase/client";
import { toErrorMessage } from "../../utils/errors";
import { Screen } from "../../components/Screen";
import { Card } from "../../components/Card";
import { typography } from "../../theme/typography";
import { theme } from "../../theme/theme";
import { useAuthStore } from "../../store/authStore";
import { useQuery } from "@tanstack/react-query";
import { Course, Profile } from "../../services/supabase/types";
import { Ionicons } from "@expo/vector-icons";

type Props = NativeStackScreenProps<LecturerStackParamList, "Delegate">;

async function fetchMyCourses(lecturerId: string) {
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("lecturer_id", lecturerId)
    .eq("is_active", true);
  if (error) throw error;
  return data as Course[];
}

async function fetchStudents(courseId: string) {
  if (!courseId) return [];
  const { data, error } = await supabase
    .rpc("list_delegate_students_for_course", { p_course_id: courseId });
  if (error) throw error;
  return data as Profile[];
}

export function DelegateScreen({ route }: Props) {
  const { profile } = useAuthStore();
  const [courseId, setCourseId] = useState(route.params?.courseId ?? "");
  const [delegateStudentId, setDelegateStudentId] = useState("");
  const [minutes, setMinutes] = useState("60");
  const [loading, setLoading] = useState(false);

  const [courseModalVisible, setCourseModalVisible] = useState(false);
  const [studentModalVisible, setStudentModalVisible] = useState(false);
  const [studentSearch, setStudentSearch] = useState("");

  const coursesQuery = useQuery({
    queryKey: ["myCourses", profile?.user_id],
    queryFn: () => fetchMyCourses(profile?.user_id ?? ""),
    enabled: !!profile?.user_id,
  });

  const studentsQuery = useQuery({
    queryKey: ["delegateStudents", courseId],
    queryFn: () => fetchStudents(courseId),
    enabled: Boolean(courseId),
  });

  const selectedCourse = coursesQuery.data?.find((c) => c.id === courseId);
  const selectedStudent = studentsQuery.data?.find((s) => s.user_id === delegateStudentId);

  const filteredStudents = useMemo(() => {
    if (!studentsQuery.data) return [];
    const lowerSearch = studentSearch.toLowerCase();
    return studentsQuery.data.filter(
      (s) =>
        s.full_name.toLowerCase().includes(lowerSearch) ||
        s.matric_no?.toLowerCase().includes(lowerSearch)
    );
  }, [studentsQuery.data, studentSearch]);

  const onGrant = async () => {
    try {
      setLoading(true);
      const mins = Number(minutes);
      const expiresAt = new Date(Date.now() + mins * 60_000).toISOString();
      const { error } = await supabase.rpc("grant_delegation", {
        p_course_id: courseId,
        p_delegate_student_id: delegateStudentId,
        p_expires_at: expiresAt,
      });
      if (error) throw error;
      Alert.alert("Delegation granted", `Expires in ${mins} minutes`);
      setDelegateStudentId("");
    } catch (e) {
      Alert.alert("Failed", toErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Text style={typography.muted}>
        Grant a student temporary permission to scan for a course.
      </Text>
      <Card style={{ gap: 16 }}>
        <View style={{ gap: 8 }}>
          <Text style={styles.label}>Course</Text>
          <Pressable style={[styles.selector, loading && styles.selectorDisabled]} onPress={() => setCourseModalVisible(true)} disabled={loading}>
            <Text style={selectedCourse ? styles.selectorText : styles.selectorPlaceholder}>
              {selectedCourse ? `${selectedCourse.code} - ${selectedCourse.title}` : "Select Course"}
            </Text>
            <Ionicons name="chevron-down" size={20} color={theme.colors.textMuted} />
          </Pressable>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={styles.label}>Delegate Student</Text>
          <Pressable
            style={[styles.selector, (!courseId || loading) && styles.selectorDisabled]}
            onPress={() => setStudentModalVisible(true)}
            disabled={!courseId || loading}
          >
            <Text style={selectedStudent ? styles.selectorText : styles.selectorPlaceholder}>
              {selectedStudent ? `${selectedStudent.full_name} (${selectedStudent.matric_no})` : "Select Student"}
            </Text>
            <Ionicons name="chevron-down" size={20} color={theme.colors.textMuted} />
          </Pressable>
        </View>

        <TextField label="Expires in (minutes)" value={minutes} onChangeText={setMinutes} keyboardType="numeric" disabled={loading} />
        
        <Button
          title="Grant delegation"
          onPress={onGrant}
          loading={loading}
          disabled={loading || !courseId || !delegateStudentId || !minutes}
        />
        <Text style={styles.hint}>Revocation is instant (delegation policy is checked on every scan).</Text>
      </Card>

      {/* Course Modal */}
      <Modal visible={courseModalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setCourseModalVisible(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={typography.h2}>Select Course</Text>
            <Pressable onPress={() => setCourseModalVisible(false)} hitSlop={10}>
              <Ionicons name="close" size={28} color={theme.colors.text} />
            </Pressable>
          </View>
          {coursesQuery.isLoading && <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 20 }} />}
          <FlatList
            data={coursesQuery.data}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={!coursesQuery.isLoading ? <Text style={typography.muted}>No active courses found.</Text> : null}
            renderItem={({ item }) => (
              <Pressable
                style={styles.modalItem}
                onPress={() => {
                  setCourseId(item.id);
                  setDelegateStudentId("");
                  setStudentSearch("");
                  setCourseModalVisible(false);
                }}
              >
                <Text style={styles.modalItemTitle}>{item.code}</Text>
                <Text style={styles.modalItemSub}>{item.title}</Text>
              </Pressable>
            )}
          />
        </View>
      </Modal>

      {/* Student Modal */}
      <Modal visible={studentModalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setStudentModalVisible(false)}>
        <KeyboardAvoidingView
          style={styles.modalContainer}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={styles.modalHeader}>
            <Text style={typography.h2}>Select Student</Text>
            <Pressable onPress={() => setStudentModalVisible(false)} hitSlop={10}>
              <Ionicons name="close" size={28} color={theme.colors.text} />
            </Pressable>
          </View>
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color={theme.colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name or matric no..."
              value={studentSearch}
              onChangeText={setStudentSearch}
            />
          </View>
          {studentsQuery.isLoading && <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 20 }} />}
          {studentsQuery.isError && <Text style={styles.error}>{toErrorMessage(studentsQuery.error)}</Text>}
          <FlatList
            data={filteredStudents}
            keyExtractor={(item) => item.user_id}
            initialNumToRender={20}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              !studentsQuery.isLoading ? (
                <Text style={typography.muted}>
                  {courseId ? "No enrolled students found for this course." : "Select a course first."}
                </Text>
              ) : null
            }
            renderItem={({ item }) => (
              <Pressable
                style={styles.modalItem}
                onPress={() => {
                  setDelegateStudentId(item.user_id);
                  setStudentModalVisible(false);
                }}
              >
                <Text style={styles.modalItemTitle}>{item.full_name}</Text>
                <Text style={styles.modalItemSub}>{item.matric_no}</Text>
              </Pressable>
            )}
          />
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: theme.typography.fontFamilySemiBold,
    color: theme.colors.text,
    fontSize: 14,
  },
  selector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: 12,
    backgroundColor: theme.colors.bg,
  },
  selectorText: {
    fontFamily: theme.typography.fontFamily,
    color: theme.colors.text,
    fontSize: 16,
  },
  selectorPlaceholder: {
    fontFamily: theme.typography.fontFamily,
    color: theme.colors.textMuted,
    fontSize: 16,
  },
  selectorDisabled: {
    opacity: 0.65,
  },
  hint: { color: theme.colors.textMuted, fontFamily: theme.typography.fontFamily, marginTop: 6 },
  error: { color: theme.colors.danger, fontFamily: theme.typography.fontFamily, marginBottom: 12 },
  
  modalContainer: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    padding: theme.spacing.lg,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    fontFamily: theme.typography.fontFamily,
    fontSize: 16,
    color: theme.colors.text,
  },
  modalItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalItemTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 16,
    color: theme.colors.text,
  },
  modalItemSub: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
});
