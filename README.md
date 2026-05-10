# Mobile App (Expo / React Native)

## Setup

1. Create `.env` from `.env.example`:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
2. Install deps:
   - `npm i`
3. Run:
   - `npm run start`

## Backend expectations

- Supabase migrations `001`–`003` applied.
- Accounts are provisioned by admin/institution (recommended for production).
- Lecturer accounts: admin updates `public.profiles.role='lecturer'` and sets `staff_no`.
- Student accounts: admin ensures `matric_no` is set and user can sign in.

## Notes

- Scanning uses `expo-camera` with QR and common barcode formats.
- Attendance writes call RPC `mark_attendance(session_id, student_id)`; authorization is enforced by RLS/RPC on the backend.
