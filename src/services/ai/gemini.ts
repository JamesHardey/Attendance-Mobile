import { supabase } from "../supabase/client";
import type { Course } from "../supabase/types";

const GEMINI_API_KEY =
  process.env.EXPO_PUBLIC_GEMINI_API_KEY ||
  "AIzaSyDT2-j6_vdp9nMCCiKuKFijy6v6vJth7Lo";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

async function askGemini(prompt: string) {
  if (!GEMINI_API_KEY) {
    throw new Error(
      "Gemini API Key is missing. Please add EXPO_PUBLIC_GEMINI_API_KEY to your .env file.",
    );
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API Error: ${errText}`);
  }

  const data = await response.json();
  return (
    data.candidates?.[0]?.content?.parts?.[0]?.text ?? "No insight generated."
  );
}

export async function analyzeStudentAttendance(
  studentId: string,
  studentName: string,
) {
  // 1. Fetch courses the student is enrolled in
  const { data: enrollments, error: enrollErr } = await supabase
    .from("enrollments")
    .select("course_id, courses(code, title)")
    .eq("student_id", studentId);

  if (enrollErr) throw enrollErr;
  if (!enrollments || enrollments.length === 0)
    return "You are not enrolled in any courses yet.";

  const courseIds = enrollments.map((e) => e.course_id);

  // 2. Fetch total active/ended sessions for these courses
  const { data: sessions, error: sessionErr } = await supabase
    .from("attendance_sessions")
    .select("id, course_id")
    .in("course_id", courseIds)
    .neq("status", "draft");

  if (sessionErr) throw sessionErr;

  // 3. Fetch student's attendance records for these sessions
  const sessionIds = sessions?.map((s) => s.id) ?? [];
  let records: any[] = [];
  if (sessionIds.length > 0) {
    const { data: recs, error: recErr } = await supabase
      .from("attendance_records")
      .select("session_id")
      .eq("student_id", studentId)
      .in("session_id", sessionIds);
    if (recErr) throw recErr;
    records = recs ?? [];
  }

  // 4. Aggregate data
  const stats = enrollments.map((e) => {
    const rawCourseInfo = Array.isArray(e.courses) ? e.courses[0] : e.courses;
    const courseInfo = rawCourseInfo as Partial<Course> | null;
    const courseSessions =
      sessions?.filter((s) => s.course_id === e.course_id) ?? [];
    const courseRecords = records.filter((r) =>
      courseSessions.some((cs) => cs.id === r.session_id),
    );
    return {
      code: courseInfo?.code ?? "Unknown course",
      title: courseInfo?.title ?? "Course details unavailable",
      totalHeld: courseSessions.length,
      attended: courseRecords.length,
    };
  });

  // Prepare prompt
  const prompt = `
You are an academic advisor AI analyzing attendance data for a student named ${studentName}.
The threshold for acceptable attendance is 75%. 
Assume a standard semester consists of 13 total sessions per course.

Here is the student's current attendance data for courses they are enrolled in:
${stats.map((s) => `- ${s.code} (${s.title}): Attended ${s.attended} out of ${s.totalHeld} sessions held so far.`).join("\n")}

Based on this, please provide a short, encouraging summary for the student. 
Specifically, calculate and tell them how many MORE classes they need to attend in each course out of the remaining sessions (assuming 13 total per course) to achieve the 75% attendance mark (which requires 10 classes total). 
If they have already hit 10 classes, congratulate them.
Keep your response under 150 words, friendly, and concise. Do not use markdown formatting like asterisks or bolding, just plain text.
`;

  return askGemini(prompt);
}

export async function analyzeCourseAttendance(
  courseId: string,
  courseCode: string,
) {
  // 1. Fetch total sessions held
  const { data: sessions, error: sessionErr } = await supabase
    .from("attendance_sessions")
    .select("id")
    .eq("course_id", courseId)
    .neq("status", "draft");

  if (sessionErr) throw sessionErr;

  const totalHeld = sessions?.length ?? 0;
  if (totalHeld === 0)
    return "No sessions have been held for this course yet, so no predictions can be made.";

  const sessionIds = sessions!.map((s) => s.id);

  // 2. Fetch all enrollments for the course
  const { data: enrollments, error: enrollErr } = await supabase
    .from("enrollments")
    .select("student_id, profiles(full_name)")
    .eq("course_id", courseId);

  if (enrollErr) throw enrollErr;
  if (!enrollments || enrollments.length === 0)
    return "No students are enrolled in this course.";

  // 3. Fetch all attendance records for these sessions
  const { data: records, error: recErr } = await supabase
    .from("attendance_records")
    .select("student_id, session_id")
    .in("session_id", sessionIds);

  if (recErr) throw recErr;

  // 4. Aggregate
  let onTrackCount = 0;
  let fallingBehindCount = 0;

  enrollments.forEach((e) => {
    const studentRecords =
      records?.filter((r) => r.student_id === e.student_id) ?? [];
    const attended = studentRecords.length;
    // Simple logic: if they have attended >= 75% of classes held so far, they are on track.
    const attendancePercentage =
      totalHeld > 0 ? (attended / totalHeld) * 100 : 0;
    if (attendancePercentage >= 75) {
      onTrackCount++;
    } else {
      fallingBehindCount++;
    }
  });

  const prompt = `
You are an academic analysis AI assisting a lecturer for the course ${courseCode}.
The attendance threshold is 75%. 
Currently, ${totalHeld} sessions have been held.
There are ${enrollments.length} total students enrolled.
Based on current data, ${onTrackCount} students are maintaining >= 75% attendance ("on track"), and ${fallingBehindCount} students are falling behind (< 75%).

Provide a short, analytical summary for the lecturer. Give them a quick insight on the class's overall health and explicitly state the number of persons that are likely to make the 75% attendance threshold based on this trend.
Keep it under 100 words, professional, and directly state the numbers. Do not use markdown.
`;

  return askGemini(prompt);
}
