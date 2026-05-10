export type AppRole = "admin" | "lecturer" | "student";

export type Profile = {
  user_id: string;
  role: AppRole;
  full_name: string;
  matric_no: string | null;
  staff_no: string | null;
};

export type Course = {
  id: string;
  code: string;
  title: string;
  lecturer_id: string;
  is_active: boolean;
};

export type AttendanceSession = {
  id: string;
  course_id: string;
  status: "draft" | "active" | "ended" | "cancelled";
  starts_at: string;
  ends_at: string | null;
  location_label: string | null;
  created_by: string;
};

export type AttendanceRecord = {
  id: string;
  session_id: string;
  student_id: string;
  scanned_by: string;
  scan_method: "lecturer_scan" | "delegate_scan" | "manual";
  scanned_at: string;
};

export type DelegatedPermission = {
  id: string;
  course_id: string;
  delegate_student_id: string;
  granted_by_lecturer_id: string;
  expires_at: string;
  revoked_at: string | null;
};

