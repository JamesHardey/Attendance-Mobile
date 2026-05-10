import type { AttendanceSession, Course } from "../services/supabase/types";

export type AuthStackParamList = {
  Login: undefined;
};

export type LecturerStackParamList = {
  LecturerTabsRoot: undefined;
  LecturerHome: undefined;
  CourseSessions: { course: Course };
  ActiveSession: { course: Course; session: AttendanceSession };
  Scanner: { sessionId: string };
  Delegate: { courseId?: string };
};

export type StudentStackParamList = {
  StudentTabsRoot: undefined;
  StudentHome: undefined;
  AttendanceHistory: undefined;
  DelegateScan: undefined;
  Scanner: { sessionId: string };
};
