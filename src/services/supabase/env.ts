import { z } from "zod";

const EnvSchema = z.object({
  EXPO_PUBLIC_SUPABASE_URL: z.string().url(),
  EXPO_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
});

export const env = EnvSchema.parse({
  EXPO_PUBLIC_SUPABASE_URL:
    process.env.EXPO_PUBLIC_SUPABASE_URL ||
    "https://wjpeudahxifwcxobuqie.supabase.co",
  EXPO_PUBLIC_SUPABASE_ANON_KEY:
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndqcGV1ZGFoeGlmd2N4b2J1cWllIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2MzUwMzEsImV4cCI6MjA5MzIxMTAzMX0.uC4uB98AS2wQLGs7PlduYMz-NY38LY4R2egwNG7TzWk",
});
