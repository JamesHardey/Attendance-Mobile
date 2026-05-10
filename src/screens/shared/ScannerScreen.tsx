import React, { useCallback, useMemo, useState } from "react";
import { View, Text, StyleSheet, Alert } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { CameraView, useCameraPermissions, BarcodeScanningResult } from "expo-camera";
import { LecturerStackParamList, StudentStackParamList } from "../../navigation/types";
import { Button } from "../../components/Button";
import { supabase } from "../../services/supabase/client";
import { toErrorMessage } from "../../utils/errors";
import { theme } from "../../theme/theme";
import { typography } from "../../theme/typography";

type Props =
  | NativeStackScreenProps<LecturerStackParamList, "Scanner">
  | NativeStackScreenProps<StudentStackParamList, "Scanner">;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function parseStudentId(result: BarcodeScanningResult): string | null {
  const raw = result.data?.trim();
  if (!raw) return null;

  if (raw.startsWith("{")) {
    try {
      const obj = JSON.parse(raw) as { student_id?: string; user_id?: string; id?: string };
      const id = obj.student_id ?? obj.user_id ?? obj.id ?? null;
      return id && UUID_RE.test(id) ? id : null;
    } catch {
      return null;
    }
  }

  return UUID_RE.test(raw) ? raw : null;
}

export function ScannerScreen({ route }: Props) {
  const { sessionId } = route.params;
  const [permission, requestPermission] = useCameraPermissions();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastScan, setLastScan] = useState<string | null>(null);
  const [message, setMessage] = useState("Ready to scan");

  const canUseCamera = useMemo(() => permission?.granted === true, [permission?.granted]);

  const onScan = useCallback(
    async (result: BarcodeScanningResult) => {
      if (isSubmitting) return;

      const studentId = parseStudentId(result);
      if (!studentId) {
        setMessage("QR detected, but it did not contain a valid student ID");
        return;
      }
      if (studentId === lastScan) return;

      try {
        setIsSubmitting(true);
        setMessage("Marking attendance...");
        setLastScan(studentId);
        const { error } = await supabase.rpc("mark_attendance", { p_session_id: sessionId, p_student_id: studentId });
        if (error) throw error;
        setMessage("Attendance marked");
      } catch (e) {
        setMessage("Scan failed");
        Alert.alert("Scan failed", toErrorMessage(e));
      } finally {
        setTimeout(() => setIsSubmitting(false), 900);
      }
    },
    [isSubmitting, lastScan, sessionId],
  );

  if (!permission) {
    return (
      <View style={styles.root}>
        <Text style={typography.body}>Loading camera permissions...</Text>
      </View>
    );
  }

  if (!canUseCamera) {
    return (
      <View style={styles.root}>
        <Text style={styles.title}>Camera permission required</Text>
        <Text style={styles.hint}>Camera access is needed to scan student QR codes and barcodes.</Text>
        <Button title="Grant permission" onPress={() => void requestPermission()} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.cameraWrap}>
        <CameraView
          style={StyleSheet.absoluteFill}
          onBarcodeScanned={isSubmitting ? undefined : onScan}
          barcodeScannerSettings={{ barcodeTypes: ["qr", "code128", "code39", "ean13", "ean8", "upc_a", "upc_e"] }}
        />
        <View style={styles.overlay}>
          <View style={styles.frame} />
          <Text style={styles.overlayText}>{isSubmitting ? "Processing..." : "Align QR or barcode inside the frame"}</Text>
        </View>
      </View>
      <Text style={styles.hint}>
        Scans call the secure `mark_attendance` RPC. Lecturers and active delegates are authorized by backend policy.
      </Text>
      {lastScan ? <Text style={styles.last}>Last scan: {lastScan}</Text> : null}
      <Text style={styles.status}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: theme.spacing.lg, backgroundColor: theme.colors.bg, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: 16, fontFamily: theme.typography.fontFamilyBold },
  cameraWrap: {
    flex: 1,
    borderRadius: theme.radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: "#000",
  },
  overlay: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", gap: 12, padding: 20 },
  frame: {
    width: "78%",
    aspectRatio: 1,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: theme.colors.primary,
    backgroundColor: "rgba(0,0,0,0.10)",
  },
  overlayText: { color: theme.colors.white, fontFamily: theme.typography.fontFamilyMedium, textAlign: "center" },
  hint: { color: theme.colors.textMuted, fontFamily: theme.typography.fontFamily },
  last: { color: theme.colors.primary, fontFamily: theme.typography.fontFamilySemiBold },
  status: { color: theme.colors.primary2, fontFamily: theme.typography.fontFamilySemiBold },
});
